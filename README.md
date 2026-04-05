# NutriScan

NutriScan is a packaged food label analysis web app that lets users upload a nutrition label image, extract key nutrient values with OCR, and receive a health verdict with reasoning.

The project combines:

- a static frontend built with `HTML`, `CSS`, and `JavaScript`
- a `FastAPI` backend for OCR and prediction
- an `EasyOCR` pipeline for extracting label text
- a trained classification model for predicting whether a product is `Healthy`, `Moderate`, or `Unhealthy`

## Features

- Upload a nutrition label image from the gallery
- Extract nutrition values from label text using OCR
- Detect and classify:
  - `Sugar`
  - `Total Fat`
  - `Sodium`
  - `Energy`
- Generate a result verdict with:
  - a visual gauge
  - an explanation of why the item received that result
  - a recommendation message
  - nutrient-level status cards
- Support light and dark theme modes
- Responsive layout for both mobile and desktop

## Tech Stack

- Frontend: `HTML`, `CSS`, `JavaScript`
- Backend: `FastAPI`, `Uvicorn`
- OCR: `EasyOCR`
- ML / Data: `scikit-learn`, `NumPy`, `joblib`
- Image processing support: `opencv-python-headless`

## Project Structure

```text
.
├── app.js                  # Shared frontend logic and interactions
├── index.html              # Landing page
├── scan.html               # Upload / scan page
├── result.html             # Result page UI
├── result.js               # Result page rendering logic
├── style.css               # Shared styling across pages
├── main.py                 # FastAPI backend and OCR/model pipeline
├── requirements.txt        # Python dependencies
├── health_model.pkl        # Trained classification model
├── scaler.pkl              # Feature scaler
├── label_encoder.pkl       # Encoded output labels
└── .gitignore              # Git exclusions
```

## How It Works

1. A user opens the scan page and uploads a nutrition label image.
2. The frontend sends the image to the backend `POST /predict` endpoint.
3. The backend:
   - reads the image with `EasyOCR`
   - cleans and groups OCR text into rows
   - identifies valid nutrient labels
   - extracts the most likely nutrient values
   - scales those values for the model
   - predicts the health category
4. The backend returns:
   - `prediction`
   - `explanations`
   - extracted nutrient `values`
5. The frontend renders the result page with the gauge, reasoning, recommendation, and extracted nutrient cards.

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/aditi24patil/Finaly-year-project-NUTRISCAN-.git
cd Finaly-year-project-NUTRISCAN-
```

### 2. Create and activate a virtual environment

On macOS / Linux:

```bash
python3 -m venv venv
source venv/bin/activate
```

On Windows:

```bash
python -m venv venv
venv\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Run the backend

```bash
uvicorn main:app --reload
```

The backend will usually be available at:

```text
http://127.0.0.1:8000
```

### 5. Run the frontend

You can open `index.html` directly in the browser, but using a small local server is cleaner.

Example:

```bash
python3 -m http.server 5500
```

Then open:

```text
http://127.0.0.1:5500
```

## API

### `POST /predict`

Uploads a nutrition label image and returns the predicted health verdict.

#### Request

- Content type: `multipart/form-data`
- Field:
  - `image`: uploaded image file

#### Example response

```json
{
  "prediction": "Healthy",
  "explanations": [
    "High calories (407.0kcal)"
  ],
  "values": {
    "sugar": 2.2,
    "fat": 9.0,
    "sodium": 117.0,
    "energy": 407.0
  }
}
```

## Health Logic Used

The frontend and backend both use threshold-based nutrient interpretation for the displayed explanation/status behavior:

- Sugar: above `22g`
- Total Fat: above `17.5g`
- Sodium: above `600mg`
- Energy: above `300kcal`

These thresholds are used for UI reasoning and guidance. Final verdict classification is produced by the trained ML model.

## Deployment Plan

A practical deployment setup for this project is:

- Frontend on `Vercel`
- Backend on `Render`

### Frontend on Vercel

- Import this GitHub repository into Vercel
- Deploy the static frontend files
- Make sure the frontend uses your deployed backend URL instead of localhost

### Backend on Render

- Create a new Web Service from this GitHub repository
- Install dependencies from `requirements.txt`
- Use a start command such as:

```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

## Notes

- Do not commit your local virtual environment folder. This repository already ignores `venv/`.
- The OCR pipeline works best with:
  - straight images
  - clear lighting
  - readable nutrition tables
- This project currently uses `allow_origins=["*"]` in CORS for development convenience. You may want to restrict that in production.

## Future Improvements

- Add model confidence or richer explanation logic
- Improve OCR handling for harder label layouts
- Add product comparison history
- Add hosted frontend-backend environment configuration
- Add tests for API and extraction logic

## Author

Built as part of the NutriScan final year project.
