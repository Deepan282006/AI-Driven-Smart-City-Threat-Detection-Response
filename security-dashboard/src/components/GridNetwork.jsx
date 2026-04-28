import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Line, Html } from '@react-three/drei';
import * as THREE from 'three';

const Node = ({ id, position, status, temperature, traffic }) => {
  const meshRef = useRef();
  
  // Colors based on status
  const color = useMemo(() => {
    switch(status) {
      case 'ATTACK': return '#ff003c';
      case 'LOCKED': return '#0044ff';
      case 'NORMAL': 
      default: return '#00ffaa';
    }
  }, [status]);

  useFrame(({ clock }) => {
    if (status === 'ATTACK' && meshRef.current) {
      // Pulse effect for nodes under attack
      const scale = 1 + Math.sin(clock.elapsedTime * 10) * 0.3;
      meshRef.current.scale.set(scale, scale, scale);
    } else if (meshRef.current) {
      meshRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group position={[position.x, position.y, position.z]}>
      <Sphere ref={meshRef} args={[0.5, 32, 32]}>
        <meshStandardMaterial 
          color={color} 
          emissive={color}
          emissiveIntensity={status === 'ATTACK' ? 2 : 0.8}
          transparent
          opacity={0.9}
        />
      </Sphere>
      {/* Optional: Add small HTML labels for nodes under attack or locked for better UX */}
      {(status === 'ATTACK' || status === 'LOCKED') && (
        <Html distanceFactor={15}>
          <div className="bg-black/80 text-white text-[10px] px-2 py-1 rounded border border-white/20 whitespace-nowrap">
            {id} <br/> 
            {status === 'ATTACK' && <span className="text-[#ff003c] animate-pulse">BREACH</span>}
            {status === 'LOCKED' && <span className="text-[#0044ff]">SECURED</span>}
          </div>
        </Html>
      )}
    </group>
  );
};

export const GridNetwork = ({ nodes }) => {
  // Generate random lines between nodes to look like a network
  const lines = useMemo(() => {
    const connections = [];
    if (nodes.length === 0) return connections;
    
    // Connect each node to 2-3 random other nodes
    for (let i = 0; i < nodes.length; i++) {
      const numConnections = Math.floor(Math.random() * 2) + 1;
      for (let j = 0; j < numConnections; j++) {
        const targetIdx = Math.floor(Math.random() * nodes.length);
        if (targetIdx !== i) {
          connections.push([
            [nodes[i].x, nodes[i].y, nodes[i].z],
            [nodes[targetIdx].x, nodes[targetIdx].y, nodes[targetIdx].z]
          ]);
        }
      }
    }
    return connections;
  }, [nodes]);

  return (
    <group>
      {/* Render connections */}
      {lines.map((line, idx) => (
        <Line 
          key={idx}
          points={line}
          color="#ffffff"
          opacity={0.1}
          transparent
          lineWidth={1}
        />
      ))}
      
      {/* Render nodes */}
      {nodes.map(node => (
        <Node 
          key={node.id}
          id={node.id}
          position={{ x: node.x || 0, y: node.y || 0, z: node.z || 0 }}
          status={node.status}
          temperature={node.temperature}
          traffic={node.traffic}
        />
      ))}
    </group>
  );
};
