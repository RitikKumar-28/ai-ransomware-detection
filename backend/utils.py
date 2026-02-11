import math
import collections
import os

def calculate_entropy(data):
    """Calculates the Shannon entropy of a byte string."""
    if not data:
        return 0
    
    counter = collections.Counter(data)
    len_data = len(data)
    entropy = 0
    
    for count in counter.values():
        p_x = count / len_data
        entropy += - p_x * math.log2(p_x)
        
    return entropy

def get_file_entropy(file_path):
    """Calculates the entropy of a file's content."""
    try:
        if not os.path.exists(file_path):
            return 0
        
        with open(file_path, "rb") as f:
            # Read first 1MB to keep it fast
            data = f.read(1024 * 1024)
            return calculate_entropy(data)
    except Exception:
        return 0

def is_suspicious_extension(filename):
    """Checks if the file extension is commonly associated with ransomware."""
    suspicious_exts = {'.locked', '.encrypted', '.crypt', '.crypted', '.wncry', '.wannacry', '.osiris', '.locky'}
    _, ext = os.path.splitext(filename)
    return 1 if ext.lower() in suspicious_exts else 0
