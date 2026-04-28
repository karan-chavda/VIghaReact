import React from 'react';
import './CircularProgress.css';

const CircularProgress = ({ step, total }) => {
  const degrees = (step / total) * 360;

  return (
    <div
      className="circular-progress"
      style={{ background: `conic-gradient(#0f766e ${degrees}deg, #e2e8f0 0deg)` }}
    >
      <span>{step}/{total}</span>
    </div>
  );
};

export default CircularProgress;

