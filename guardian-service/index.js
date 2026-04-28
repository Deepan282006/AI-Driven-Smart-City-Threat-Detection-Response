const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 8080;
const SIMULATION_API_URL = "http://localhost:8000/api/lockdown/";

app.post('/api/alert', async (req, res) => {
    const { node_id, threat_level, description } = req.body;
    
    if (!node_id) {
        return res.status(400).json({ error: "Missing node_id" });
    }

    console.log(`\n[🚨 THREAT DETECTED] Node: ${node_id} | Level: ${threat_level} | ${description}`);
    
    // 1. Simulate AES-256 Encryption
    console.log(`[🔒 INITIATING LOCKDOWN] Generating AES-256 state-lock for ${node_id}...`);
    simulateAES256Encryption(node_id);
    
    // 2. Notify Simulation Engine
    await lockdownNode(node_id);

    res.status(200).json({ status: "LOCKED", message: "AES-256 lockdown successful" });
});

function simulateAES256Encryption(nodeID) {
    const key = crypto.randomBytes(32); // 256 bits
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    
    const plaintext = `STATE_DATA_${nodeID}_SECURED`;
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    console.log(`[✅ ENCRYPTED] Node ${nodeID} communication channel secured. Payload: ${encrypted.substring(0, 20)}...`);
}

async function lockdownNode(nodeID) {
    try {
        const response = await axios.post(`${SIMULATION_API_URL}${nodeID}`);
        if (response.status === 200) {
            console.log(`[🛑 LOCKDOWN CONFIRMED] Node ${nodeID} is now isolated from the grid.`);
        }
    } catch (error) {
        console.error(`Failed to lockdown node ${nodeID} on simulation engine:`, error.message);
    }
}

app.listen(PORT, () => {
    console.log(`🛡️ Guardian Service (Node.js) started on port ${PORT}`);
    console.log(`Listening for threat alerts...`);
});
