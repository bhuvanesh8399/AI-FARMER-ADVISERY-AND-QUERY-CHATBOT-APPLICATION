# core/image_model.py
import keras
import numpy as np
from pathlib import Path

# Define the root path of the project
ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "core" / "models" / "disease_cnn.h5"
IMG_SIZE = (64, 64)
# You can expand this list if your model is trained on more classes
CLASS_NAMES = ["healthy", "blight", "leaf_spot"]

class DiseaseModel:
    def __init__(self, model_path=MODEL_PATH):
        """Initializes the disease detection model."""
        if not Path(model_path).exists():
            print(f"WARNING: Model not found at {model_path}")
            self.model = None
            self.class_names = []
        else:
            try:
                self.model = keras.models.load_model(model_path)
                self.class_names = CLASS_NAMES
                print(f"INFO: Disease detection model loaded from {model_path}")
            except Exception as e:
                print(f"ERROR: Failed to load disease model: {e}")
                self.model = None
                self.class_names = []

    def predict_image(self, img_path: str):
        """Predicts the class of a single image."""
        if not self.model:
            return {"error": "Disease model is not loaded."}
        
        try:
            # Load and preprocess the image using Keras utilities
            img = keras.utils.load_img(img_path, target_size=IMG_SIZE)
            arr = keras.utils.img_to_array(img)
            arr = np.expand_dims(arr, 0) / 255.0  # Normalize and add batch dimension

            # Make prediction
            predictions = self.model.predict(arr)
            
            # Process the output
            predicted_index = int(np.argmax(predictions))
            confidence = float(np.max(predictions))
            label = self.class_names[predicted_index]

            return {"label": label, "confidence": confidence}
        except Exception as e:
            print(f"ERROR: Failed during image prediction: {e}")
            return {"error": "Failed to process the image."}