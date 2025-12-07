import React, { useState, useEffect } from 'react';
import ParticleScene from './components/ParticleScene';
import GeminiLiveManager from './components/GeminiLiveManager';
import { ShapeType } from './types';
import { Heart, Flower, Globe, User, Zap, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  const [shape, setShape] = useState<ShapeType>(ShapeType.HEART);
  const [color, setColor] = useState<string>('#ff0055');
  const [tension, setTension] = useState<number>(0.5); // 0 to 1
  const [targetTension, setTargetTension] = useState<number>(0.5);

  // Smooth tension interpolation loop
  useEffect(() => {
    let animId: number;
    const animate = () => {
      setTension(prev => {
        const diff = targetTension - prev;
        if (Math.abs(diff) < 0.001) return targetTension;
        return prev + diff * 0.05; // Smooth factor
      });
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [targetTension]);

  // Handler for Gemini updates
  const handleTensionUpdate = (newTension: number, reason: string) => {
    console.log(`AI Update: ${newTension.toFixed(2)} - ${reason}`);
    setTargetTension(newTension);
  };

  const menuItems = [
    { id: ShapeType.HEART, label: 'Heart', icon: Heart },
    { id: ShapeType.FLOWER, label: 'Flower', icon: Flower },
    { id: ShapeType.SATURN, label: 'Saturn', icon: Globe },
    { id: ShapeType.BUDDHA, label: 'Spirit', icon: User },
    { id: ShapeType.FIREWORKS, label: 'Fireworks', icon: Zap },
  ];

  return (
    <div className="w-full h-screen bg-[#050505] text-white overflow-hidden relative selection:bg-pink-500/30">
      
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0">
        <ParticleScene 
          config={{
            count: 8000,
            size: 0.05,
            color: color,
            shape: shape,
            tension: tension
          }} 
        />
      </div>

      {/* Header / Title */}
      <div className="absolute top-6 left-8 z-10 pointer-events-none select-none">
        <h1 className="text-4xl font-light tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
          ZenParticles
        </h1>
        <p className="text-sm text-gray-500 mt-1 flex items-center gap-2">
          <Sparkles size={12} />
          Interactive AI Particle System
        </p>
      </div>

      {/* Gemini Live Manager (Top Right) */}
      <GeminiLiveManager onTensionUpdate={handleTensionUpdate} />

      {/* Main Controls (Bottom Center) */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 w-full max-w-2xl px-4">
        <div className="bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl flex flex-col md:flex-row items-center gap-6 justify-between transition-all hover:bg-black/70">
          
          {/* Shape Selectors */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 w-full md:w-auto no-scrollbar">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = shape === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setShape(item.id)}
                  className={`flex flex-col items-center gap-1 p-3 rounded-xl transition-all min-w-[70px] ${
                    isActive 
                      ? 'bg-white/10 text-white shadow-inner scale-105' 
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={24} className={isActive ? 'stroke-2' : 'stroke-1'} />
                  <span className="text-[10px] uppercase tracking-wider font-medium">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="w-px h-12 bg-white/10 hidden md:block"></div>

          {/* Color & Tension Indicator */}
          <div className="flex items-center gap-6 w-full md:w-auto justify-center">
            
            {/* Color Picker */}
            <div className="flex flex-col gap-2 items-center">
              <label className="text-[10px] uppercase text-gray-500 tracking-wider">Color</label>
              <div className="relative group cursor-pointer">
                <input 
                  type="color" 
                  value={color} 
                  onChange={(e) => setColor(e.target.value)}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
                />
                <div 
                  className="w-10 h-10 rounded-full border-2 border-white/20 shadow-lg transition-transform group-hover:scale-110" 
                  style={{ backgroundColor: color }}
                />
              </div>
            </div>

            {/* Tension Visualizer */}
            <div className="flex flex-col gap-2 items-center w-32">
              <div className="flex justify-between w-full text-[10px] uppercase text-gray-500 tracking-wider">
                <span>Relax</span>
                <span>Tense</span>
              </div>
              <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden relative">
                 {/* Background track */}
                 <div className="absolute inset-0 bg-white/5"></div>
                 {/* Fill */}
                 <div 
                    className="h-full bg-gradient-to-r from-blue-500 to-pink-500 transition-all duration-300 ease-out"
                    style={{ width: `${tension * 100}%` }}
                 ></div>
              </div>
              <span className="text-xs font-mono text-gray-300">{(tension * 100).toFixed(0)}%</span>
            </div>

          </div>
        </div>
      </div>
      
      {/* Instructions Overlay (Bottom Left) */}
      <div className="absolute bottom-8 left-8 hidden lg:block z-10 opacity-60 hover:opacity-100 transition-opacity">
        <div className="text-xs text-gray-400 space-y-1">
          <p><span className="text-white font-semibold">Tip:</span> Enable camera to control particles.</p>
          <p>Spread hands to <span className="text-blue-300">expand</span>.</p>
          <p>Close hands to <span className="text-pink-300">contract</span>.</p>
        </div>
      </div>

    </div>
  );
};

export default App;
