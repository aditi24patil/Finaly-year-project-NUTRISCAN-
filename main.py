from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import shutil, os, re, joblib
import easyocr
import numpy as np

app = FastAPI()

# ---------------- CORS ----------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- MODEL ----------------
model   = joblib.load("health_model.pkl")
scaler  = joblib.load("scaler.pkl")
encoder = joblib.load("label_encoder.pkl")

# ---------------- OCR ----------------
reader = easyocr.Reader(['en'])

# ---------------- CLEAN ----------------
def clean_text(t):
    t = t.lower()
    t = t.replace(",", ".")
    t = re.sub(r"[^a-z0-9.\s]", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t

# ---------------- OCR ----------------
def extract_text(path):
    results = reader.readtext(path, detail=1)
    data = []

    for (bbox, text, prob) in results:
        if prob < 0.35:
            continue

        text = clean_text(text)

        cx = (bbox[0][0] + bbox[1][0]) / 2
        cy = (bbox[0][1] + bbox[2][1]) / 2

        data.append((text, cx, cy))

    return data

# ---------------- VALUE ----------------
def extract_value(text):
    m = re.search(r"(\d+\.?\d*)", text)
    return float(m.group(1)) if m else None

# ---------------- LABEL ----------------
def classify(text):

    text = text.lower()

    # ENERGY
    if "energy" in text:
        return "energy"

    # SODIUM
    if "sodium" in text:
        return "sodium"

    # SUGAR (ONLY TOTAL SUGAR)
    if "total sugar" in text:
        return "sugar"

    # IGNORE WRONG LABELS
    if "added sugar" in text:
        return "ignore"

    if "carbohydrate" in text:
        return "ignore"

    # FAT (ONLY TOTAL FAT)
    if "total fat" in text:
        return "fat"

    if "saturated" in text or "trans" in text:
        return "ignore"

    return None

# ---------------- VALID ----------------
def valid(val, label):
    if label == "energy":
        return 50 <= val <= 1000
    if label == "sodium":
        return val >= 10
    if label in ["fat", "sugar"]:
        return val <= 100
    return True

# ---------------- MAIN EXTRACTION ----------------
def extract(data):

    # -------- STEP 1: GROUP INTO ROWS --------
    rows = []

    for text, x, y in data:
        placed = False

        for row in rows:
            if abs(row[0][2] - y) < 25:
                row.append((text, x, y))
                placed = True
                break

        if not placed:
            rows.append([(text, x, y)])

    rows.sort(key=lambda r: np.mean([item[2] for item in r]))

    result = {
        "energy": 0,
        "fat": 0,
        "sugar": 0,
        "sodium": 0
    }

    # -------- STEP 2: PROCESS ROWS --------
    for row in rows:

        row.sort(key=lambda x: x[1])  # left → right

        label = None
        label_x = None
        values = []

        for text, x, y in row:

            cls = classify(text)
            val = extract_value(text)

            if cls == "ignore":
                continue

            if cls:
                label = cls
                label_x = x

            if val is not None:
                if any(k in text for k in ["%", "trans", "saturated"]):
                    continue
                values.append((x, val))

        # 🔥 FIX 1: Only allow valid labels
        if label not in ["energy", "fat", "sugar", "sodium"]:
            continue

        if not values:
            continue

        # -------- STEP 3: PICK VALUE AFTER LABEL --------
        candidates = [v for v in values if v[0] > label_x]

        if not candidates:
            continue

        candidates.sort(key=lambda x: x[0])
        best_val = candidates[0][1]

        if not valid(best_val, label):
            continue

        result[label] = max(result[label], best_val)

    return [
        round(result["sugar"], 2),
        round(result["fat"], 2),
        round(result["sodium"], 2),
        round(result["energy"], 2),
        0, 0
    ]

# ---------------- EXPLAIN ----------------
def explain(nutrients):
    sugar, fat, sodium, energy, _, _ = nutrients

    reasons = []

    if sugar > 22:
        reasons.append(f"High sugar ({sugar}g)")

    if fat > 17.5:
        reasons.append(f"High fat ({fat}g)")

    if sodium > 600:
        reasons.append(f"High sodium ({sodium}mg)")

    if energy > 300:
        reasons.append(f"High calories ({energy}kcal)")

    if not reasons:
        reasons.append("Within healthy limits")

    return reasons

# ---------------- API ----------------
@app.post("/predict")
async def predict(image: UploadFile = File(...)):

    path = f"temp_{image.filename}"

    try:
        with open(path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)

        data = extract_text(path)
        nutrients = extract(data)

        scaled = scaler.transform(np.array([nutrients]))
        pred = model.predict(scaled)
        label = encoder.inverse_transform(pred)[0]

    finally:
        if os.path.exists(path):
            os.remove(path)

    return {
        "prediction": label,
        "explanations": explain(nutrients),
        "values": {
            "sugar": nutrients[0],
            "fat": nutrients[1],
            "sodium": nutrients[2],
            "energy": nutrients[3],
        }
    }