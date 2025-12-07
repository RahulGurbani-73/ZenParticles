import * as THREE from 'three';
import { ShapeType } from '../types';

export const generateParticles = (shape: ShapeType, count: number): Float32Array => {
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0;
    const i3 = i * 3;

    switch (shape) {
      case ShapeType.HEART: {
        // Parametric Heart
        const t = Math.random() * Math.PI * 2;
        const r = Math.random(); // volume factor
        // Heart curve
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        
        // Spread into volume
        const scale = 0.15;
        x = hx * scale * (0.8 + r * 0.2);
        y = hy * scale * (0.8 + r * 0.2);
        z = (Math.random() - 0.5) * 2; // Thickness
        break;
      }
      
      case ShapeType.SATURN: {
        const type = Math.random();
        if (type > 0.4) {
          // Planet Body (Sphere)
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const r = 1.5 * Math.cbrt(Math.random()); 
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.sin(phi) * Math.sin(theta);
          z = r * Math.cos(phi);
        } else {
          // Rings (Annulus)
          const theta = Math.random() * Math.PI * 2;
          const r = 2.2 + Math.random() * 1.5;
          x = r * Math.cos(theta);
          z = r * Math.sin(theta);
          y = (Math.random() - 0.5) * 0.1; // Thin disk
          
          // Tilt the rings
          const tilt = Math.PI / 6;
          const xt = x;
          const yt = y * Math.cos(tilt) - z * Math.sin(tilt);
          const zt = y * Math.sin(tilt) + z * Math.cos(tilt);
          x = xt; y = yt; z = zt;
        }
        break;
      }

      case ShapeType.FLOWER: {
        // Polar Rose / Lotus abstract
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI;
        const k = 4; // Number of petals
        const r = 3 * Math.cos(k * theta) * Math.sin(phi) + 1;
        
        // Convert polar to cartesian
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.cos(phi) * 0.5 + 1; // Lift up
        z = r * Math.sin(phi) * Math.sin(theta);
        break;
      }

      case ShapeType.BUDDHA: {
        // Abstract Meditating Figure (Stacked primitives)
        const part = Math.random();
        if (part < 0.2) {
          // Head
          const r = 0.6;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          x = r * Math.sin(phi) * Math.cos(theta);
          y = r * Math.sin(phi) * Math.sin(theta) + 2.0;
          z = r * Math.cos(phi);
        } else if (part < 0.6) {
          // Body (Rounded Cone/Ellipsoid)
          const theta = Math.random() * Math.PI * 2;
          const h = Math.random() * 2; 
          const r = 0.8 * (1 - h/2.5) + 0.3; // Taper up
          x = r * Math.cos(theta);
          y = h;
          z = r * Math.sin(theta);
        } else {
          // Legs (Torus section)
          const u = Math.random() * Math.PI * 2;
          const v = Math.random() * Math.PI * 2;
          const R = 1.2;
          const r = 0.4;
          x = (R + r * Math.cos(v)) * Math.cos(u);
          y = r * Math.sin(v) - 0.2;
          z = (R + r * Math.cos(v)) * Math.sin(u);
        }
        break;
      }

      case ShapeType.FIREWORKS: {
        // Sphere volume, heavily concentrated in center
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 0.2 + Math.pow(Math.random(), 3) * 3; // Exploding look
        x = r * Math.sin(phi) * Math.cos(theta);
        y = r * Math.sin(phi) * Math.sin(theta);
        z = r * Math.cos(phi);
        break;
      }
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;
  }
  
  return positions;
};
