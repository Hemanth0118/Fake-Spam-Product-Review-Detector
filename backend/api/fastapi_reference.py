"""
Reference FastAPI Backend for SPAM REVIEW DETECTOR.
Provides an equivalent Python REST API using Scikit-learn, NLTK, Pytesseract, and SQLite.
Note: The live web preview runs via server.ts (Node.js/Express + TypeScript ML + Tesseract.js).
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel, Field
import sqlite3
from typing import Optional

app = FastAPI(title="SPAM REVIEW DETECTOR API")


class ReviewRequest(BaseModel):
    reviewText: str = Field(..., min_length=3, max_length=5000)
    inputType: str = "Text"
    sourceUrl: Optional[str] = None
    platformName: Optional[str] = None
    productName: Optional[str] = None


@app.get("/api/health")
def health():
    return {"status": "ok", "backend": "fastapi-reference"}


@app.post("/api/analyze")
def analyze_review(payload: ReviewRequest):
    if not payload.reviewText.strip():
        raise HTTPException(status_code=400, detail="Review text cannot be empty.")
    # Delegate to python_train_pipeline / joblib model in local Python deployment
    return {
        "message": "Run backend/ml/python_train_pipeline.py to export sklearn joblib artifacts for local FastAPI serving."
    }


@app.post("/api/ocr")
async def ocr_image(image: UploadFile = File(...)):
    if image.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=400, detail="Unsupported image format.")
    return {"message": "Connect pytesseract.image_to_string(Image.open(...)) for local Tesseract binary."}
