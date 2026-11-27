"""
Reference Python Scikit-Learn Training Pipeline for SPAM REVIEW DETECTOR.
Use this script when training on large external labeled datasets (e.g., CSV with `text` and `label` columns).
"""

import json
from pathlib import Path
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix


def run_training(dataset_path: str = "data/datasets/reviews_dataset.json"):
    raw = json.loads(Path(dataset_path).read_text(encoding="utf-8"))
    df = pd.DataFrame(raw)

    # Prevent duplicate leakage across splits
    df["norm"] = df["text"].str.lower().str.replace(r"[^a-z0-9]", "", regex=True)
    df = df.drop_duplicates(subset=["norm"]).drop(columns=["norm"])

    # Stratified 70 / 15 / 15 split
    train_df, temp_df = train_test_split(df, test_size=0.30, stratify=df["label"], random_state=42)
    val_df, test_df = train_test_split(temp_df, test_size=0.50, stratify=temp_df["label"], random_state=42)

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True, stop_words="english")
    X_train = vectorizer.fit_transform(train_df["text"])
    X_val = vectorizer.transform(val_df["text"])
    X_test = vectorizer.transform(test_df["text"])

    y_train, y_val, y_test = train_df["label"], val_df["label"], test_df["label"]

    lr = LogisticRegression(max_iter=1000, C=1.5)
    lr.fit(X_train, y_train)
    lr_f1 = f1_score(y_val, lr.predict(X_val))

    svm = CalibratedClassifierCV(LinearSVC(C=1.0), cv=3)
    svm.fit(X_train, y_train)
    svm_f1 = f1_score(y_val, svm.predict(X_val))

    best_model = svm if svm_f1 > lr_f1 else lr
    best_name = "LinearSVM" if svm_f1 > lr_f1 else "LogisticRegression"

    test_pred = best_model.predict(X_test)
    print(f"Selected Model: {best_name}")
    print(f"Test Accuracy:  {accuracy_score(y_test, test_pred):.4f}")
    print(f"Test Precision: {precision_score(y_test, test_pred):.4f}")
    print(f"Test Recall:    {recall_score(y_test, test_pred):.4f}")
    print(f"Test F1 Score:  {f1_score(y_test, test_pred):.4f}")
    print("Confusion Matrix:\n", confusion_matrix(y_test, test_pred))


if __name__ == "__main__":
    run_training()
