# Social Media Content Analyzer

This tool analyzes text from PDF and image files to provide content suggestions, sentiment analysis, and readability scores. It's designed to help content creators improve their social media posts.

## Features

- **File Upload**: Upload PDF, PNG, JPG, or JPEG files.
- **Text Extraction**: Extracts text from PDFs and images using OCR.
- **Content Analysis**:
  - Sentiment analysis (positive, negative, neutral).
  - Readability scores (Flesch Reading Ease, Gunning Fog).
  - Word and character counts.
  - Keyword and hashtag suggestions.
  - Actionable suggestions for improvement.

## How to Run

1.  **Install Dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

2.  **Run the Application**:
    ```bash
    python app.py
    ```

3.  **Open in Browser**:
    - Navigate to `http://127.0.0.1:5000` in your web browser.

## API Endpoints

- `GET /`: Serves the frontend application.
- `POST /api/upload`: Upload a file for analysis.
- `GET /api/health`: Health check endpoint.

## Project Structure

- `app.py`: The main Flask application.
- `lib/`: Contains the core logic for PDF/image processing and analysis.
- `static/`: Contains the CSS and JavaScript files for the frontend.
- `templates/`: Contains the `index.html` file for the frontend.
- `uploads/`: A temporary directory for file uploads.
