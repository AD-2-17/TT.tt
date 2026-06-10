declare module 'react-dom-confetti' {
  import React from 'react';

  export interface ConfettiConfig {
    angle?: number;
    spread?: number;
    startVelocity?: number;
    elementCount?: number;
    dragFriction?: number;
    duration?: number;
    stagger?: number;
    width?: string;
    height?: string;
    colors?: string[];
  }

  export interface ConfettiProps {
    active: boolean;
    config?: ConfettiConfig;
    className?: string;
  }

  const Confetti: React.FC<ConfettiProps>;
  export default Confetti;
}
