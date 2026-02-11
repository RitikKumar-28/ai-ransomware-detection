# AI Ransomware Detection Tool 🛡️

A powerful, AI-driven ransomware detection system that monitors file system activity in real-time and uses Machine Learning to identify malicious encryption patterns.

## 🚀 Features
- **AI-Powered Detection**: Uses a Random Forest classifier trained on file entropy, write frequency, and system behavior.
- **Real-time Monitoring**: Watches folders for suspicious modifications using `watchdog`.
- **High-Tech Dashboard**: Premium React-based UI with live activity feeds and threat visualizations.
- **Heuristic Analysis**: Detects sudden spikes in file entropy (a hallmark of ransomware).

## 🛠️ Tech Stack
- **Backend**: Python, FastAPI, Scikit-Learn, Watchdog, Psutil
- **Frontend**: React, Vite, Lucide-React, Recharts, Framer Motion

## 🚦 How to Run

### 1. Start the Backend
```bash
# Install dependencies
pip install fastapi uvicorn watchdog psutil scikit-learn numpy pandas python-multipart

# Run the engine
python -m backend.main
```

### 2. Start the Dashboard
```bash
cd frontend
npm install
npm run dev
```

### 3. Test the Detection
Once both are running, open the dashboard at `http://localhost:5173`. Then run:
```bash
python test_detection.py
```
This will create a dummy "malicious" file on your Desktop in the `TestWatch` folder, and you will see the AI flag it in real-time on the dashboard!

## 🧠 How it Works
1. **Feature Extraction**: Every time a file is modified, the tool calculates the change in Shannon Entropy.
2. **AI Inference**: The entropy change, along with current CPU usage and file extension checks, is fed into a Random Forest model.
3. **Alerting**: If the model predicts a high probability of ransomware activity, a critical alert is sent to the dashboard via WebSockets.
