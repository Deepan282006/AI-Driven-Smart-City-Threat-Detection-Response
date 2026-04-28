import React from 'react';
import { Shield, ShieldAlert, Activity, Cpu, Server, WifiOff } from 'lucide-react';

export const Overlay = ({ nodes, onTriggerAttack }) => {
  const totalNodes = nodes.length;
  const normalNodes = nodes.filter(n => n.status === 'NORMAL').length;
  const attackNodes = nodes.filter(n => n.status === 'ATTACK').length;
  const lockedNodes = nodes.filter(n => n.status === 'LOCKED').length;
  
  const systemStatus = attackNodes > 0 ? 'CRITICAL' : 'OPTIMAL';

  return (
    <div className="absolute inset-0 pointer-events-none p-6 flex flex-col justify-between z-10">
      {/* Header Stats */}
      <div className="flex justify-between items-start">
        <div className="glass-panel p-6 rounded-xl w-80">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="text-[#00f0ff] w-8 h-8" />
            <div>
              <h1 className="text-xl font-bold tracking-wider text-white">SENTINEL-GRID</h1>
              <p className="text-xs text-gray-400 uppercase tracking-widest">Digital Twin Security</p>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <span className="text-gray-400 text-sm flex items-center gap-2"><Server className="w-4 h-4"/> Total Nodes</span>
              <span className="font-mono text-white font-bold">{totalNodes}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <span className="text-[#00ffaa] text-sm flex items-center gap-2"><Activity className="w-4 h-4"/> Normal</span>
              <span className="font-mono text-[#00ffaa] font-bold">{normalNodes}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/10 pb-2">
              <span className="text-[#ff003c] text-sm flex items-center gap-2"><ShieldAlert className="w-4 h-4"/> Under Attack</span>
              <span className="font-mono text-[#ff003c] font-bold">{attackNodes}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#0044ff] text-sm flex items-center gap-2"><WifiOff className="w-4 h-4"/> AES-Locked</span>
              <span className="font-mono text-[#0044ff] font-bold">{lockedNodes}</span>
            </div>
          </div>
        </div>

        {/* Global Status Indicator */}
        <div className="glass-panel px-6 py-4 rounded-full flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-gray-400 uppercase tracking-widest">System Status</p>
            <p className={`text-lg font-bold tracking-widest ${systemStatus === 'CRITICAL' ? 'text-[#ff003c] animate-pulse' : 'text-[#00ffaa]'}`}>
              {systemStatus}
            </p>
          </div>
          <div className={`w-3 h-3 rounded-full ${systemStatus === 'CRITICAL' ? 'bg-[#ff003c] animate-ping' : 'bg-[#00ffaa] shadow-[0_0_10px_#00ffaa]'}`} />
        </div>
      </div>

      {/* Footer Controls & Feed */}
      <div className="flex justify-between items-end">
        {/* Event Feed (simplified for demo) */}
        <div className="glass-panel p-4 rounded-xl w-96 max-h-48 overflow-y-auto pointer-events-auto">
          <h3 className="text-xs text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Cpu className="w-4 h-4"/> Live Neural Feed
          </h3>
          <div className="space-y-2 text-sm font-mono">
            {nodes.slice(0, 5).map((node, i) => (
              <div key={i} className="flex justify-between text-gray-300">
                <span>{node.id}</span>
                <span className={node.status === 'NORMAL' ? 'text-[#00ffaa]' : node.status === 'ATTACK' ? 'text-[#ff003c]' : 'text-[#0044ff]'}>
                  {node.status}
                </span>
                <span>{node.traffic} pkg/s</span>
              </div>
            ))}
            {/* Gradient fade out effect */}
            <div className="absolute bottom-4 left-4 right-4 h-8 bg-gradient-to-t from-[var(--card)] to-transparent pointer-events-none" />
          </div>
        </div>

        {/* Attack Simulator Control */}
        <div className="glass-panel p-6 rounded-xl pointer-events-auto flex flex-col items-end">
          <p className="text-xs text-gray-400 uppercase tracking-widest mb-4">Simulation Controls</p>
          <button 
            onClick={onTriggerAttack}
            className="bg-[#ff003c]/20 hover:bg-[#ff003c]/40 text-[#ff003c] border border-[#ff003c] px-6 py-3 rounded uppercase tracking-widest text-sm font-bold transition-all hover:shadow-[0_0_15px_rgba(255,0,60,0.5)] active:scale-95 flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4" />
            Inject Threat (MITM)
          </button>
        </div>
      </div>
    </div>
  );
};
