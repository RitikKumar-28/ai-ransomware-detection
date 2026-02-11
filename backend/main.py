from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from ai_model import RansomwareDetector
from monitor import RansomwareMonitor
import asyncio
import json
import os
from contextlib import asynccontextmanager

# Global state
detector = RansomwareDetector(model_path=os.path.join(os.path.dirname(__file__), "model.pkl"))
active_connections = set()
message_queue = asyncio.Queue()

def monitor_callback(result):
    """Called from the Watchdog thread"""
    # Simply put the result in a thread-safe way into the async queue
    # This is handled by a listener task in the main loop
    asyncio.run_coroutine_threadsafe(message_queue.put(result), loop)

# Path setup
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
watch_path = os.path.join(project_root, "threat_sandbox")
if not os.path.exists(watch_path):
    os.makedirs(watch_path)

monitor = RansomwareMonitor(detector, monitor_callback, watch_path=watch_path)

async def broadcaster():
    """Task that waits for messages in the queue and sends them to all clients"""
    while True:
        result = await message_queue.get()
        if not active_connections:
            print(f"[!] Threat detected but no dashboard connected: {result.get('file')}")
            continue
            
        print(f"[→] Broadcasting to {len(active_connections)} clients...")
        message = json.dumps(result)
        for websocket in list(active_connections):
            try:
                await websocket.send_text(message)
            except Exception as e:
                print(f"[!] Failed to send to a client: {e}")
                active_connections.remove(websocket)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    monitor.start()
    asyncio.create_task(broadcaster())
    yield
    # Shutdown
    monitor.stop()

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared loop reference for the thread-safe call
loop = None

@app.get("/")
async def get_status():
    return {"status": "AI Guard V3 Online", "watching": watch_path, "clients": len(active_connections)}

@app.post("/kill/{pid}")
async def kill_proc(pid: int):
    success, msg = monitor.kill_process(pid)
    if not success:
        raise HTTPException(status_code=400, detail=msg)
    return {"status": "success", "message": msg}

@app.post("/scan")
async def scan_files():
    """Manually scan all files in the watch path"""
    print(f"[SCAN] Starting manual scan of: {watch_path}")
    count = 0
    for root, dirs, files in os.walk(watch_path):
        for file in files:
            file_path = os.path.join(root, file)
            monitor.analyze_event(file_path)
            count += 1
    return {"status": "success", "message": f"Scan completed. Analyzed {count} files."}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.add(websocket)
    print(f"[WS] Connection established. Total clients: {len(active_connections)}")
    try:
        while True:
            # Keep the connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        active_connections.remove(websocket)
        print(f"[WS] Client disconnected. Total clients: {len(active_connections)}")
    except Exception as e:
        if websocket in active_connections:
            active_connections.remove(websocket)
        print(f"[WS] Error: {e}")

if __name__ == "__main__":
    import uvicorn
    # Capture the loop
    loop = asyncio.new_event_loop()
    asyncio.set_event_loop(loop)
    
    print("="*50)
    print("   AI RANSOMWARE GUARD - ENGINE V3.0 (STABLE)   ")
    print("   WATCHING: " + watch_path)
    print("="*50)
    
    config = uvicorn.Config(app, host="0.0.0.0", port=8000, loop=loop)
    server = uvicorn.Server(config)
    loop.run_until_complete(server.serve())
