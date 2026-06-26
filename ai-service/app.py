from flask import Flask, request, jsonify
from flask_cors import CORS
import random
import io
from PIL import Image
from transformers import pipeline
from deep_translator import GoogleTranslator

app = Flask(__name__)
CORS(app)

print("Loading AI Vision Model... This may take a moment.")
try:
    # Use zero-shot-image-classification so we can just pass strings
    vision_classifier = pipeline("zero-shot-image-classification", model="openai/clip-vit-base-patch32")
    print("AI Vision Model Loaded Successfully.")
except Exception as e:
    print(f"Error loading vision model: {e}")
    vision_classifier = None

DEPARTMENTS = [
    "Roads & Infrastructure",
    "Electricity",
    "Water Supply",
    "Sanitation",
    "Waste Management",
    "Public Safety",
    "Others"
]

@app.route('/api/ai/predict-department', methods=['POST'])
def predict_department():
    data = request.get_json(silent=True) or {}
    text = str(data.get('text') or '').lower()
    
    # Simple heuristic to mock AI classification
    department = "Others" # default
    if "water" in text or "pipe" in text or "leak" in text:
        department = "Water Supply"
    elif "light" in text or "power" in text or "electricity" in text:
        department = "Electricity"
    elif "road" in text or "pothole" in text or "street" in text:
        department = "Roads & Infrastructure"
    elif "garbage" in text or "trash" in text or "waste" in text:
        department = "Waste Management"
    elif "sewage" in text or "drain" in text or "toilet" in text:
        department = "Sanitation"
    elif "health" in text or "hospital" in text or "disease" in text or "police" in text or "theft" in text or "crime" in text:
        department = "Public Safety"
        
    return jsonify({
        "department": department,
        "confidence": round(random.uniform(0.7, 0.99), 2)
    })

@app.route('/api/ai/translate', methods=['POST'])
def translate_text():
    data = request.get_json(silent=True) or {}
    text = data.get('text') or ''
    target_lang = data.get('target') or 'en'
    if not text:
        return jsonify({"original": "", "translatedText": "", "sourceLanguage": "auto"})
    
    try:
        translated = GoogleTranslator(source='auto', target=target_lang).translate(text)
        return jsonify({
            "original": text,
            "translatedText": translated,
            "sourceLanguage": "auto-detected"
        })
    except Exception as e:
        print(f"Translation error: {e}")
        return jsonify({
            "original": text,
            "translatedText": text,
            "sourceLanguage": "error"
        })

@app.route('/api/ai/analyze-image', methods=['POST'])
def mock_image_classification():
    # Mocks analyzing uploaded image to detect department
    data = request.get_json(silent=True) or {}
    image_url = str(data.get('imageUrl') or '').lower()
    
    # Default fallback
    department = "Others"
    features = ["unknown structure"]
    confidence = 0.50
    
    # Keyword heuristics based on the image URL/filename
    if "water" in image_url or "pipe" in image_url or "leak" in image_url:
        department = "Water Supply"
        features = ["water leakage", "burst pipe"]
        confidence = round(random.uniform(0.85, 0.95), 2)
    elif "light" in image_url or "power" in image_url or "electricity" in image_url or "wire" in image_url:
        department = "Electricity"
        features = ["broken street light", "exposed wiring"]
        confidence = round(random.uniform(0.85, 0.95), 2)
    elif "road" in image_url or "pothole" in image_url or "street" in image_url or "asphalt" in image_url:
        department = "Roads & Infrastructure"
        features = ["pothole", "asphalt damage"]
        confidence = round(random.uniform(0.85, 0.95), 2)
    elif "garbage" in image_url or "trash" in image_url or "waste" in image_url or "bin" in image_url:
        department = "Waste Management"
        features = ["overflowing garbage", "litter"]
        confidence = round(random.uniform(0.85, 0.95), 2)
    elif "sewage" in image_url or "drain" in image_url or "toilet" in image_url or "clog" in image_url:
        department = "Sanitation"
        features = ["clogged drainage", "sewage overflow"]
        confidence = round(random.uniform(0.85, 0.95), 2)
    elif "health" in image_url or "hospital" in image_url or "police" in image_url or "crime" in image_url or "accident" in image_url:
        department = "Public Safety"
        features = ["public hazard", "accident scene"]
        confidence = round(random.uniform(0.85, 0.95), 2)
        
    return jsonify({
        "detectedFeatures": features,
        "suggestedDepartment": department,
        "confidence": confidence
    })

@app.route('/api/ai/classify-image', methods=['POST'])
def classify_real_image():
    if 'image' not in request.files:
        return jsonify({"error": "No image uploaded"}), 400
        
    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "No image selected"}), 400
        
    try:
        image_bytes = file.read()
        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        
        if not vision_classifier:
            # Fallback if model didn't load
            return jsonify({
                "department": "Others",
                "confidence": 0.5,
                "detected_objects": ["Model unavailable"]
            })
            
        candidate_labels = [
            "pothole", "garbage", "broken streetlight", "water leakage", 
            "damaged road", "open drainage", "fallen tree", "public safety hazard",
            "normal street", "clean road"
        ]
        
        predictions = vision_classifier(image, candidate_labels=candidate_labels)
        # Predictions return a list of dicts: [{'score': 0.99, 'label': 'pothole'}, ...]
        
        top_prediction = predictions[0]
        label = top_prediction['label']
        score = top_prediction['score']
        
        # Map objects to department
        department = "Others"
        if label in ["pothole", "broken road", "damaged road", "damaged pavement"]:
            department = "Roads & Infrastructure"
        elif label in ["garbage", "trash piles"]:
            department = "Waste Management"
        elif label in ["broken streetlight", "electric pole damage"]:
            department = "Electricity"
        elif label in ["water leakage", "flooded road", "pipeline break"]:
            department = "Water Supply"  # Note: Requirement says "Water", backend schema uses "Water Supply"
        elif label in ["drainage issues", "sewage overflow", "open drainage"]:
            department = "Sanitation"
        elif label in ["fallen tree", "dangerous structures", "public safety hazard", "fallen trees"]:
            department = "Public Safety"
            
        return jsonify({
            "department": department,
            "confidence": round(score, 2),
            "detected_objects": [label]
        })
        
    except Exception as e:
        print(f"Image classification error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/ai/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok", "message": "Civix AI Service is running"})

import re

@app.route('/api/ai/generate-title', methods=['POST'])
def generate_title():
    data = request.get_json(silent=True) or {}
    text = data.get('text') or ''
    if not text:
        return jsonify({"title": "Civic Issue"})
        
    text_lower = text.lower()
    
    # Specific NLP keyword rules for common civic issues
    if "pothole" in text_lower:
        if "main road" in text_lower: return jsonify({"title": "Pothole in Main Road"})
        return jsonify({"title": "Pothole on Road"})
        
    if "garbage" in text_lower or "waste" in text_lower or "trash" in text_lower:
        if "not collected" in text_lower or "not been collected" in text_lower:
            return jsonify({"title": "Garbage Not Collected"})
        return jsonify({"title": "Garbage Accumulation"})
        
    if "water" in text_lower and ("leak" in text_lower or "pipe" in text_lower):
        return jsonify({"title": "Water Pipe Leakage"})
        
    if "light" in text_lower or "electricity" in text_lower:
        if "not working" in text_lower or "broken" in text_lower:
            return jsonify({"title": "Broken Streetlight"})
        return jsonify({"title": "Power Outage Issue"})
        
    if "drain" in text_lower or "sewage" in text_lower:
        if "block" in text_lower or "clog" in text_lower:
            return jsonify({"title": "Clogged Drainage"})
        return jsonify({"title": "Sewage Overflow"})
        
    # Generic Fallback: remove filler words and take 3-6 keywords
    words = text.split()
    fillers = {"there", "is", "are", "a", "an", "the", "we", "have", "i", "am", "facing", "issue", "with", "please", "fix", "causing", "problems"}
    
    clean_words = []
    for w in words:
        clean_w = re.sub(r'[^\w\s]', '', w)
        if clean_w and clean_w.lower() not in fillers:
            clean_words.append(clean_w.capitalize())
            
    title = " ".join(clean_words[:5])
    return jsonify({"title": title if title else "Civic Issue"})

if __name__ == '__main__':
    app.run(port=8000, debug=True)
