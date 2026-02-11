from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import psutil
import time
import threading
from utils import get_file_entropy, is_suspicious_extension
import os

class RansomwareMonitor(FileSystemEventHandler):
    def __init__(self, detector, callback, watch_path="."):
        self.detector = detector
        self.callback = callback
        self.watch_path = watch_path
        self.observer = Observer()
        self.write_counts = {} # process_id -> count
        self.last_entropy = {} # file_path -> entropy
        self._stop_event = threading.Event()

    def on_modified(self, event):
        if event.is_directory:
            return
        self.analyze_event(event.src_path)

    def on_created(self, event):
        if event.is_directory:
            return
        self.analyze_event(event.src_path)

    def analyze_event(self, file_path):
        print(f"[*] Analyzing file: {file_path}")
        # Calculate features
        new_entropy = get_file_entropy(file_path)
        old_entropy = self.last_entropy.get(file_path, 0)
        entropy_change = max(0, new_entropy - old_entropy)
        self.last_entropy[file_path] = new_entropy

        # Get current system activity
        cpu_usage = psutil.cpu_percent()
        mem_usage = psutil.virtual_memory().percent
        ext_change = is_suspicious_extension(file_path)
        
        # Suspect process identification (Heuristic: process with highest CPU)
        suspect_pid = None
        suspect_name = "Unknown"
        try:
            # Find the process using the most CPU at this moment (likely the encryptor)
            processes = sorted(psutil.process_iter(['pid', 'name', 'cpu_percent']), 
                             key=lambda p: p.info['cpu_percent'], reverse=True)
            if processes:
                suspect_pid = processes[0].info['pid']
                suspect_name = processes[0].info['name']
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass

        # Approximate write frequency (mocked for demo)
        write_freq = 10 

        features = [entropy_change, write_freq, cpu_usage, mem_usage, ext_change]
        is_malicious, probability = self.detector.predict(features)

        result = {
            "file": file_path,
            "entropy": round(new_entropy, 2),
            "entropy_change": round(entropy_change, 2),
            "probability": round(probability, 4),
            "is_malicious": is_malicious,
            "suspect_pid": suspect_pid,
            "suspect_name": suspect_name,
            "timestamp": time.time()
        }

        # Auto-Kill implementation (Simulated/Optional)
        if is_malicious and suspect_pid:
            print(f"⚠️ THREAT DETECTED: {suspect_name} (PID: {suspect_pid})")
            # In a real app, we might call self.kill_process(suspect_pid)
            # For safety, we'll send it to the UI first

        if self.callback:
            self.callback(result)

    def kill_process(self, pid):
        """Kills a suspected process."""
        try:
            proc = psutil.Process(pid)
            name = proc.name()
            proc.terminate()
            return True, f"Terminated {name} (PID: {pid})"
        except Exception as e:
            return False, str(e)

    def start(self):
        self.observer.schedule(self, self.watch_path, recursive=True)
        self.observer.start()
        print(f"Monitoring started on {self.watch_path}")

    def stop(self):
        self.observer.stop()
        self.observer.join()
