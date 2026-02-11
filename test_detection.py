import os
import time

# DEFINITIVE PATH to project root
base_dir = os.path.dirname(os.path.abspath(__file__))
watch_path = os.path.join(base_dir, "threat_sandbox")

if not os.path.exists(watch_path):
    os.makedirs(watch_path)

def create_benign_file(name):
    # Use double separators for safety
    path = os.path.join(watch_path, name)
    with open(path, "w") as f:
        f.write("This is a normal text file with very low entropy. It has patterns and logic. " * 50)
    print(f"[+] Created benign file: {name}")

def create_malicious_file(name):
    path = os.path.join(watch_path, name)
    # 100KB of random data
    data = os.urandom(1024 * 100) 
    with open(path, "wb") as f:
        f.write(data)
    print(f"[!] Created high-entropy file: {name}")

if __name__ == "__main__":
    print("="*50)
    print(f"TESTING DIRECTORY: {watch_path}")
    print("="*50)
    
    # Create multiple events to ensure visibility
    create_benign_file("test_document.docx")
    time.sleep(1)
    create_benign_file("notes.txt")
    time.sleep(1)
    create_malicious_file("urgent_payment.locked")
    
    print("\n[FINISH] Test files generated. Check the Dashboard (V2)!")
