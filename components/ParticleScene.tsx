import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { ShapeType, ParticleConfig } from '../types';
import { generateParticles } from '../utils/shapes';

interface SceneProps {
  config: ParticleConfig;
}

const Particles: React.FC<SceneProps> = ({ config }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  // Memoize target positions so we don't regenerate on every render, only on shape change
  const targetPositions = useMemo(() => {
    return generateParticles(config.shape, config.count);
  }, [config.shape, config.count]);

  // Current positions buffer
  const positions = useMemo(() => {
    return new Float32Array(config.count * 3);
  }, [config.count]);

  // Velocities for "explosion" effects
  const velocities = useMemo(() => {
    const v = new Float32Array(config.count * 3);
    for(let i=0; i<config.count*3; i++) {
        v[i] = (Math.random() - 0.5) * 0.02;
    }
    return v;
  }, [config.count]);

  // Initialize positions to target immediately on first load
  useEffect(() => {
    if (pointsRef.current) {
        const geo = pointsRef.current.geometry;
        geo.setAttribute('position', new THREE.BufferAttribute(targetPositions, 3));
    }
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;

    const geo = pointsRef.current.geometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const currentPos = posAttr.array as Float32Array;

    const time = state.clock.getElapsedTime();
    const tension = config.tension; // 0 to 1

    // Morph logic
    for (let i = 0; i < config.count; i++) {
      const i3 = i * 3;
      
      const tx = targetPositions[i3];
      const ty = targetPositions[i3 + 1];
      const tz = targetPositions[i3 + 2];

      let cx = currentPos[i3];
      let cy = currentPos[i3 + 1];
      let cz = currentPos[i3 + 2];

      // 1. Morph towards target shape
      // Interpolate factor based on stiffness.
      const morphSpeed = 0.05;
      cx += (tx - cx) * morphSpeed;
      cy += (ty - cy) * morphSpeed;
      cz += (tz - cz) * morphSpeed;

      // 2. Apply Tension/Expansion effect
      // If tension is high, particles expand outwards or jitter violently
      // If tension is low, they might contract or stay calm
      
      // Calculate vector from center
      const dist = Math.sqrt(cx*cx + cy*cy + cz*cz) || 0.001;
      const nx = cx / dist;
      const ny = cy / dist;
      const nz = cz / dist;

      // Expansion factor: 
      // Base expansion on the shape itself.
      // Tension 0 -> 0.8 scale (compressed)
      // Tension 1 -> 1.5 scale (expanded)
      const expansionScale = 0.8 + (tension * 0.8); 
      
      // Apply scale to the base morph position
      // However, we are iteratively updating cx/cy/cz. 
      // To properly scale, we should likely scale the *target* influence or add a force.
      // Let's add an offset based on tension.
      
      const noise = Math.sin(time * 2 + i) * 0.05 * tension;
      
      // Explosion effect for fireworks or high tension
      const explosion = tension * tension * 2.0; 
      
      // Final computed position for this frame
      // We pull it towards the scaled target
      const targetX = tx * expansionScale + nx * explosion * Math.sin(time + i);
      const targetY = ty * expansionScale + ny * explosion * Math.cos(time + i*0.5);
      const targetZ = tz * expansionScale + nz * explosion * Math.sin(time * 1.5);
      
      // Soft approach to the expanded state
      currentPos[i3] += (targetX - currentPos[i3]) * 0.1;
      currentPos[i3+1] += (targetY - currentPos[i3+1]) * 0.1;
      currentPos[i3+2] += (targetZ - currentPos[i3+2]) * 0.1;

      // Add simple rotation based on tension
      if (config.shape === ShapeType.SATURN || config.shape === ShapeType.FLOWER) {
         const rotSpeed = 0.001 + tension * 0.01;
         const x = currentPos[i3];
         const z = currentPos[i3+2];
         currentPos[i3] = x * Math.cos(rotSpeed) - z * Math.sin(rotSpeed);
         currentPos[i3+2] = x * Math.sin(rotSpeed) + z * Math.cos(rotSpeed);
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={config.count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={config.size}
        color={config.color}
        sizeAttenuation={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        transparent={true}
        opacity={0.8}
      />
    </points>
  );
};

const ParticleScene: React.FC<SceneProps> = (props) => {
  return (
    <div className="w-full h-full relative">
      <Canvas camera={{ position: [0, 0, 8], fov: 60 }}>
        <color attach="background" args={['#050505']} />
        <ambientLight intensity={0.5} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Particles {...props} />
        <OrbitControls enablePan={false} autoRotate={false} />
      </Canvas>
    </div>
  );
};

export default ParticleScene;
