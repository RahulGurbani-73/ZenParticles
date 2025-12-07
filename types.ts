export enum ShapeType {
  HEART = 'HEART',
  FLOWER = 'FLOWER',
  SATURN = 'SATURN',
  BUDDHA = 'BUDDHA',
  FIREWORKS = 'FIREWORKS'
}

export interface ParticleConfig {
  count: number;
  size: number;
  color: string;
  shape: ShapeType;
  tension: number; // 0.0 to 1.0
}

export interface HandState {
  tension: number;
  description: string;
}
