import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
import pickle
import os

class RansomwareDetector:
    def __init__(self, model_path="model.pkl"):
        self.model_path = model_path
        self.model = None
        self.features = ['entropy_change', 'write_freq', 'cpu_usage', 'mem_usage', 'file_extension_change']
        
        if os.path.exists(model_path):
            with open(model_path, 'rb') as f:
                self.model = pickle.load(f)
        else:
            self.train_initial_model()

    def train_initial_model(self):
        """Train a model with synthetic data for baseline detection"""
        # Benign data: low entropy change, low write freq, moderate cpu/mem
        benign = np.random.rand(100, 5) * [0.2, 5, 10, 50, 0]
        benign_labels = np.zeros(100)

        # Malicious data: high entropy change, high write freq, high cpu
        malicious = np.random.rand(100, 5) * [0.8, 50, 80, 100, 1] + [0.6, 20, 40, 0, 0]
        malicious_labels = np.ones(100)

        X = np.vstack([benign, malicious])
        y = np.concatenate([benign_labels, malicious_labels])

        self.model = RandomForestClassifier(n_estimators=100)
        self.model.fit(X, y)

        with open(self.model_path, 'wb') as f:
            pickle.dump(self.model, f)

    def predict(self, data):
        """
        data: list of features [entropy_change, write_freq, cpu_usage, mem_usage, file_extension_change]
        returns: (is_malicious, probability)
        """
        if self.model is None:
            return False, 0.0
            
        X = np.array([data])
        prob = self.model.predict_proba(X)[0][1]
        prediction = self.model.predict(X)[0]
        
        return bool(prediction), float(prob)

if __name__ == "__main__":
    detector = RansomwareDetector()
    print("Model trained and saved.")
    test_data = [0.8, 45, 70, 80, 1] # Suspicious
    print(f"Prediction for {test_data}: {detector.predict(test_data)}")
