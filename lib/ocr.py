try:
    from PIL import Image
except ImportError:
    import Image
import pytesseract

def extract_text_from_image(filepath):
    """
    Extracts text from an image file using Tesseract OCR.
    """
    try:
        return pytesseract.image_to_string(Image.open(filepath), lang='eng')
    except Exception as e:
        print(f"Error extracting text from image: {e}")
        return None
