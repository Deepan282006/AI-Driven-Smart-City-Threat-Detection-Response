import React, { useState, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, EffectComposer, Bloom } from '@react-three/drei';
import { GridNetwork } from './components/GridNetwork';
import { Overlay } from './components/Overlay';

function App() {
  const [nodes, setNodes] = useState([]);

  useEffect(() => {
    // Initial fetch for layout/nodes could go here, but we'll rely on the WS for simplicity
    const ws = new WebSocket('ws://localhost:8000/ws/grid');

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === 'GRID_UPDATE') {
        // Need to merge layout with incoming streaming data if layout isn't included.
        // In our python script, we generate x,y,z in layout but we didn't send it in streaming to save bandwidth.
        // Wait, the simulation loop in python does NOT send x, y, z in GRID_UPDATE. 
        // We need to fetch layout first.
      }
    };

    return () => ws.close();
  }, []);

  // Fetch layout once on mount
  useEffect(() => {
    const fetchLayoutAndConnectWS = async () => {
      try {
        const res = await fetch('http://localhost:8000/api/layout');
        const layout = await res.json();
        
        // Connect WS after getting layout
        const ws = new WebSocket('ws://localhost:8000/ws/grid');
        ws.onmessage = (event) => {
          const message = JSON.parse(event.data);
          if (message.type === 'GRID_UPDATE') {
            const updatedData = message.data;
            // Merge layout coordinates with dynamic data
            setNodes(layout.map(layoutNode => {
              const dynamicNode = updatedData.find(d => d.id === layoutNode.id);
              return { ...layoutNode, ...dynamicNode };
            }));
          }
        };

        // Cleanup
        return () => ws.close();
      } catch (err) {
        console.error("Failed to connect to simulation engine:", err);
      }
    };

    const cleanup = fetchLayoutAndConnectWS();
    return () => {
      if (cleanup && typeof cleanup.then === 'function') {
        cleanup.then(fn => fn && fn());
      }
    };
  }, []);

  const handleTriggerAttack = useCallback(async () => {
    if (nodes.length === 0) return;
    
    // Pick a random normal node to attack
    const normalNodes = nodes.filter(n => n.status === 'NORMAL');
    if (normalNodes.length === 0) return;
    
    const targetNode = normalNodes[Math.floor(Math.random() * normalNodes.length)];
    
    try {
      await fetch(`http://localhost:8000/api/inject-attack/${targetNode.id}`, {
        method: 'POST'
      });
      console.log(`Attack injected on ${targetNode.id}`);
    } catch (err) {
      console.error("Failed to inject attack:", err);
    }
  }, [nodes]);

  return (
    <div className="w-screen h-screen bg-[#050505] relative font-sans overflow-hidden">
      <Overlay nodes={nodes} onTriggerAttack={handleTriggerAttack} />
      
      <Canvas camera={{ position: [0, 20, 60], fov: 60 }}>
        <color attach="background" args={['#050505']} />
        
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={0.5} />
        
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        <GridNetwork nodes={nodes} />
        
        <OrbitControls 
          enablePan={false}
          maxPolarAngle={Math.PI / 2 + 0.1} 
          minDistance={10} 
          maxDistance={100}
          autoRotate
          autoRotateSpeed={0.5}
        />
        
        {/* Adds a nice glow effect for the nodes */}
        {/* We need to import EffectComposer and Bloom from @react-three/postprocessing for this, but standard setup is okay too */}
      </Canvas>
    </div>
  );
}

export default App;
