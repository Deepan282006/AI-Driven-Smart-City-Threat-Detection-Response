const { spawn } = require('child_process');
const path = require('path');

function runService(name, command, args, cwd) {
    const proc = spawn(command, args, { cwd: path.join(__dirname, cwd), shell: true });

    proc.stdout.on('data', (data) => console.log(`[${name}] ${data.toString().trim()}`));
    proc.stderr.on('data', (data) => console.error(`[${name}] ERROR: ${data.toString().trim()}`));
    proc.on('close', (code) => console.log(`[${name}] exited with code ${code}`));

    return proc;
}

console.log("Starting all Sentinel-Grid services...");

runService('Simulation', 'python', ['-m', 'uvicorn', 'main:app', '--reload', '--port', '8000'], 'simulation-engine');
runService('Guardian', 'node', ['index.js'], 'guardian-service');

// Delay detector to ensure simulation is up
setTimeout(() => {
    runService('Detector', 'python', ['detector.py'], 'anomaly-detector');
}, 3000);

runService('Dashboard', 'node', ['./node_modules/vite/bin/vite.js', '--port', '5174'], 'security-dashboard');

console.log("All services have been instructed to start.");
console.log("Dashboard will be available at: http://localhost:5174/");
