import asyncio
import random
import time
from typing import List, Dict, Any
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json

app = FastAPI(title="Sentinel-Grid Simulation Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simulate 50 nodes in a grid network
NUM_NODES = 50
nodes: List[Dict[str, Any]] = []

for i in range(NUM_NODES):
    # Distribute nodes in a 3D coordinate space (for the UI)
    x = random.uniform(-50, 50)
    y = random.uniform(-10, 10)
    z = random.uniform(-50, 50)
    nodes.append({
        "id": f"node-{i}",
        "x": x,
        "y": y,
        "z": z,
        "status": "NORMAL", # NORMAL, ATTACK, LOCKED
        "temperature": 25.0,
        "voltage": 220.0,
        "traffic_packets_per_sec": 100
    })

# Global state for attacks
active_attacks = set()
locked_nodes = set()

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception:
                pass # Handle disconnected clients gracefully

manager = ConnectionManager()

def generate_node_data(node: Dict[str, Any]) -> Dict[str, Any]:
    node_id = node["id"]
    
    # If locked, data drops to 0 (simulating AES-256 state lock / shutdown)
    if node_id in locked_nodes:
        node["status"] = "LOCKED"
        node["temperature"] = 0.0
        node["voltage"] = 0.0
        node["traffic_packets_per_sec"] = 0
        return node

    # Normal behavior
    if node_id not in active_attacks:
        node["status"] = "NORMAL"
        # Small random walk
        node["temperature"] = max(0, min(100, node["temperature"] + random.uniform(-0.5, 0.5)))
        node["voltage"] = max(200, min(240, 220 + random.uniform(-2, 2)))
        node["traffic_packets_per_sec"] = int(max(50, min(200, node["traffic_packets_per_sec"] + random.uniform(-5, 5))))
    
    # Anomalous behavior (Packet Injection / DDoS)
    else:
        node["status"] = "ATTACK"
        node["temperature"] += random.uniform(1.0, 5.0) # Temp spikes
        node["voltage"] -= random.uniform(5.0, 15.0)    # Voltage drops
        node["traffic_packets_per_sec"] += int(random.uniform(100, 500)) # Traffic spikes
        
    return node

async def simulation_loop():
    while True:
        simulated_data = []
        for node in nodes:
            updated_node = generate_node_data(node)
            simulated_data.append({
                "id": updated_node["id"],
                "status": updated_node["status"],
                "temperature": updated_node["temperature"],
                "voltage": updated_node["voltage"],
                "traffic": updated_node["traffic_packets_per_sec"],
                "timestamp": time.time()
            })
        
        # Broadcast all node data
        await manager.broadcast(json.dumps({"type": "GRID_UPDATE", "data": simulated_data}))
        
        # Broadcast config info (coordinates) less frequently? We'll just send everything for simplicity, 
        # or have a separate endpoint for layout. Let's make an endpoint for layout.
        
        await asyncio.sleep(1.0) # 1 update per second

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulation_loop())

@app.get("/api/layout")
async def get_layout():
    """Returns the static layout (coordinates) of the nodes."""
    return [{"id": n["id"], "x": n["x"], "y": n["y"], "z": n["z"]} for n in nodes]

@app.post("/api/inject-attack/{node_id}")
async def inject_attack(node_id: str):
    """Simulates an attack on a specific node."""
    if any(n["id"] == node_id for n in nodes):
        active_attacks.add(node_id)
        # Auto stop attack after 15 seconds if not locked
        async def stop_attack():
            await asyncio.sleep(15)
            if node_id in active_attacks:
                active_attacks.remove(node_id)
        asyncio.create_task(stop_attack())
        return {"message": f"Attack initiated on {node_id}"}
    return {"error": "Node not found"}

@app.post("/api/lockdown/{node_id}")
async def lockdown_node(node_id: str):
    """Simulates the Guardian service locking down a node."""
    if any(n["id"] == node_id for n in nodes):
        locked_nodes.add(node_id)
        if node_id in active_attacks:
            active_attacks.remove(node_id)
        return {"message": f"Node {node_id} locked down (AES-256 Encrypted State)"}
    return {"error": "Node not found"}

@app.websocket("/ws/grid")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive, listen for any messages from client if needed
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
