package main

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"time"
)

// Alert struct represents the payload from Anomaly Detector
type Alert struct {
	NodeID      string `json:"node_id"`
	ThreatLevel string `json:"threat_level"`
	Description string `json:"description"`
}

const SIMULATION_API_URL = "http://localhost:8000/api/lockdown/"

func main() {
	http.HandleFunc("/api/alert", alertHandler)

	fmt.Println("🛡️ Guardian Service (Go) started on :8080")
	fmt.Println("Listening for threat alerts...")
	if err := http.ListenAndServe(":8080", nil); err != nil {
		log.Fatal(err)
	}
}

func alertHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var alert Alert
	err := json.NewDecoder(r.Body).Decode(&alert)
	if err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	fmt.Printf("\n[🚨 THREAT DETECTED] Node: %s | Level: %s | %s\n", alert.NodeID, alert.ThreatLevel, alert.Description)
	
	// 1. Simulate AES-256 Encryption of the channel
	fmt.Printf("[🔒 INITIATING LOCKDOWN] Generating AES-256 state-lock for %s...\n", alert.NodeID)
	simulateAES256Encryption(alert.NodeID)
	
	// 2. Notify Simulation Engine to lock the node
	lockdownNode(alert.NodeID)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]string{"status": "LOCKED", "message": "AES-256 lockdown successful"})
}

func simulateAES256Encryption(nodeID string) {
	// Generate a random 32 byte key for AES-256
	key := make([]byte, 32)
	if _, err := io.ReadFull(rand.Reader, key); err != nil {
		log.Println("Error generating AES key:", err)
		return
	}

	// Create cipher block
	block, err := aes.NewCipher(key)
	if err != nil {
		log.Println("Error creating AES cipher:", err)
		return
	}

	// Simulated payload to encrypt
	plaintext := []byte(fmt.Sprintf("STATE_DATA_%s_SECURED", nodeID))
	
	// IV needs to be unique, but not secure
	ciphertext := make([]byte, aes.BlockSize+len(plaintext))
	iv := ciphertext[:aes.BlockSize]
	if _, err := io.ReadFull(rand.Reader, iv); err != nil {
		log.Println("Error generating IV:", err)
		return
	}

	stream := cipher.NewCFBEncrypter(block, iv)
	stream.XORKeyStream(ciphertext[aes.BlockSize:], plaintext)

	fmt.Printf("[✅ ENCRYPTED] Node %s communication channel secured.\n", nodeID)
	// We simulate this taking a few milliseconds like a real high-speed microservice
	time.Sleep(50 * time.Millisecond)
}

func lockdownNode(nodeID string) {
	url := SIMULATION_API_URL + nodeID
	resp, err := http.Post(url, "application/json", bytes.NewBuffer([]byte{}))
	if err != nil {
		log.Printf("Failed to lockdown node %s on simulation engine: %v\n", nodeID, err)
		return
	}
	defer resp.Body.Close()
	
	if resp.StatusCode == http.StatusOK {
		fmt.Printf("[🛑 LOCKDOWN CONFIRMED] Node %s is now isolated from the grid.\n", nodeID)
	} else {
		fmt.Printf("Warning: Simulation engine returned status %d for lockdown\n", resp.StatusCode)
	}
}
