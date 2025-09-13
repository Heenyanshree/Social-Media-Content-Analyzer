from flask import Flask, request, jsonify, render_template
from werkzeug.exceptions import RequestEntityTooLarge
import os
from werkzeug.utils import secure_filename
import mimetypes
from lib.pdf import extract_text_from_pdf
from lib.ocr import extract_text_from_image
from lib.analyze import analyze_content

app = Flask(__name__, static_folder='static', template_folder='templates')

# Configuration
MAX_UPLOAD_MB = 10
app.config['MAX_CONTENT_LENGTH'] = MAX_UPLOAD_MB * 1024 * 1024
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg'}
UPLOAD_FOLDER = 'uploads'

# Create an uploads directory if it doesn't exist
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def index():
    return render_template('index.html', max_upload_mb=MAX_UPLOAD_MB, allowed_ext=sorted(list(ALLOWED_EXTENSIONS)))

@app.route('/api/health')
def health_check():
    return jsonify({"status": "ok"})

@app.route('/api/upload', methods=['POST'])
def upload_file():
    try:
        if 'file' not in request.files:
            return jsonify({"error": "No file part"}), 400
        file = request.files['file']
        if file.filename == '':
            return jsonify({"error": "No selected file"}), 400

        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)

            file_type = mimetypes.guess_type(filepath)[0]
            extracted_text = ""

            if file_type == 'application/pdf':
                extracted_text = extract_text_from_pdf(filepath)
                file_type_detected = 'pdf'
            elif file_type in ['image/png', 'image/jpeg']:
                extracted_text = extract_text_from_image(filepath)
                file_type_detected = 'image'
            else:
                os.remove(filepath)
                return jsonify({"error": "Unsupported file type after deeper check"}), 400

            os.remove(filepath)

            if extracted_text is None:
                if file_type_detected == 'pdf':
                    return jsonify({"error": "Failed to extract text from PDF"}), 422
                else:
                    return jsonify({"error": "Failed to extract text from image"}), 422

            if not extracted_text.strip():
                return jsonify({
                    "fileName": filename,
                    "type": file_type_detected,
                    "extractedText": "",
                    "analysis": {},
                    "message": "No text found in the document."
                }), 200

            analysis = analyze_content(extracted_text)

            return jsonify({
                "fileName": filename,
                "type": file_type_detected,
                "extractedText": extracted_text,
                "analysis": analysis
            }), 200
        else:
            return jsonify({"error": "Unsupported file type"}), 400
    except Exception as e:
        return jsonify({"error": f"An unexpected error occurred: {str(e)}"}), 500

@app.errorhandler(413)
def request_entity_too_large(error):
    return jsonify({"error": f"File is too large. Max size is {MAX_UPLOAD_MB}MB."}), 413

@app.errorhandler(500)
def internal_server_error(error):
    return jsonify({"error": "An unexpected server error occurred."}), 500

if __name__ == '__main__':
    app.run(debug=True)
