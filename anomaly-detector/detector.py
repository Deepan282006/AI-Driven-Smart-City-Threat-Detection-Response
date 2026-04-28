import asyncio
import websockets
import json
import requests
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest

# Configuration
SIMULATION_WS_URL = "ws://localhost:8000/ws/grid"
GUARDIAN_API_URL = "http://localhost:8080/api/alert"

# Global states
model = IsolationForest(contamination=0.01, random_state=42) # Expect ~1% anomalies
is_model_trained = False
data_buffer = []
TRAINING_THRESHOLD = 200  # Number of data points before training

def extract_features(node_data):
    # Features we care about for anomaly detection
    return [node_data["temperature"], node_data["voltage"], node_data["traffic"]]

async def detect_anomalies():
    global is_model_trained, model, data_buffer
    
    async with websockets.connect(SIMULATION_WS_URL) as websocket:
        print(f"Connected to Simulation Engine at {SIMULATION_WS_URL}")
        
        while True:
            try:
                message = await websocket.recv()
                payload = json.loads(message)
                
                if payload.get("type") == "GRID_UPDATE":
                    grid_data = payload.get("data", [])
                    
                    for node in grid_data:
                        # Skip already locked nodes
                        if node["status"] == "LOCKED":
                            continue
                            
                        features = extract_features(node)
                        
                        if not is_model_trained:
                            # We collect data during the 'normal' period
                            if node["status"] == "NORMAL":
                                data_buffer.append(features)
                            
                            # Train model once we have enough data
                            if len(data_buffer) >= TRAINING_THRESHOLD:
                                print(f"Training Isolation Forest with {len(data_buffer)} samples...")
                                df = pd.DataFrame(data_buffer)
                                model.fit(df)
                                is_model_trained = True
                                print("Model training complete. Monitoring for threats.")
                        else:
                            # Predict (-1 is anomaly, 1 is normal)
                            df_pred = pd.DataFrame([features])
                            prediction = model.predict(df_pred)[0]
                            
                            if prediction == -1 and node["status"] != "LOCKED":
                                print(f"⚠️ ANOMALY DETECTED on {node['id']}! Temp: {node['temperature']:.1f}, Volts: {node['voltage']:.1f}, Traffic: {node['traffic']}")
                                # Send alert to Guardian Service
                                try:
                                    response = requests.post(
                                        GUARDIAN_API_URL, 
                                        json={
                                            "node_id": node["id"],
                                            "threat_level": "CRITICAL",
                                            "description": "Behavioral deviation detected (Potential DDoS/MITM)"
                                        }
                                    )
                                    print(f"Alert sent to Guardian: {response.status_code}")
                                except Exception as e:
                                    print(f"Failed to contact Guardian Service: {e}")
            
            except websockets.exceptions.ConnectionClosed:
                print("Connection to Simulation Engine lost. Retrying...")
                await asyncio.sleep(5)
                break # Break inner loop to reconnect

if __name__ == "__main__":
    print("Starting Anomaly Detection Engine...")
    while True:
        try:
            asyncio.run(detect_anomalies())
        except Exception as e:
            print(f"Error: {e}. Restarting...")
            import time
            time.sleep(2)
