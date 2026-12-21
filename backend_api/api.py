"""
Skribix minimal prediction API (deploy-minimal branch).

Only the path that /predict actually used on `prod` is kept:
base64 PNG -> grayscale 256x256 -> 128x128, inverted, [0,1] -> ANN (.h5) -> label.

Model file is NOT in git (too big, see .gitignore); place it next to this file
or set MODEL_PATH.

Run locally:   python api.py
Run on server: gunicorn -w 1 -b 127.0.0.1:7001 --timeout 120 api:app
"""
import base64
import io
import os

import cv2
import numpy as np
import tensorflow as tf
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image

final_labels = {0: 'airplane', 1: 'book', 2: 'cup', 3: 'envelope', 4: 'fan', 5: 'fork', 6: 'hat',
                7: 'key', 8: 'laptop', 9: 'leaf', 10: 'moon', 11: 'pizza', 12: 't-shirt',
                13: 'traffic light', 14: 'wineglass'}

MODEL_PATH = os.environ.get(
    "MODEL_PATH",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "best_ann_model_4.h5"),
)

# Load once at startup (prod loaded it on every request).
model = tf.keras.models.load_model(MODEL_PATH, compile=False)

app = Flask(__name__)
CORS(app)


def base64_to_image(base64_str, size=256):
    """Same as prod: decode, grayscale, resize to 256x256, float32."""
    image_bytes = base64.b64decode(base64_str)
    img = Image.open(io.BytesIO(image_bytes))
    img = np.array(img.convert('L'))
    img_resized = cv2.resize(img, (size, size))
    return img_resized.astype(np.float32)


def preprocess_image_fn(img):
    """Same as prod: resize to 128x128, invert, scale to [0,1], add channel dim."""
    if len(img.shape) == 3 and img.shape[-1] == 3:
        img = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    img_resized = cv2.resize(img, (128, 128), interpolation=cv2.INTER_LINEAR)
    img_inverted = 255 - img_resized
    img_norm = img_inverted.astype("float32") / 255.0
    return np.expand_dims(img_norm, axis=-1)


@app.route('/', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})


@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(silent=True) or {}
    if 'image' not in data:
        return jsonify({'error': 'No image data provided'}), 400
    try:
        # Remove the data URL prefix (e.g. "data:image/png;base64,...")
        base64_data = data['image'].split(",")[1]
        img = preprocess_image_fn(base64_to_image(base64_data))
        predictions = model.predict(np.expand_dims(img, axis=0), verbose=0)
        predicted_idx = int(np.argmax(predictions))
        return jsonify({'prediction': final_labels.get(predicted_idx, predicted_idx)})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 7001)))
