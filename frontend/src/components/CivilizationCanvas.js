import React, { useRef, useEffect } from 'react';

const CivilizationCanvas = ({ state }) => {
  const canvasRef = useRef(null);
  
  useEffect(() => {
    if (!state || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const gridSize = 20;
    const cellSize = canvas.width / gridSize;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#ddd';
    for (let i = 0; i <= gridSize; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }
    
    // Draw  (state.resources) {
      Object.entries(state.resources).forEach(([key, amount]) => {
        const [x, y] = key.split(',').map(Number);
        const oph.min(1, amount / 100);
        ctx.fillStyle = `rgba(76, 175, 80, ${opacity})`;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      });
    Draw agents
    if (state.agents) {
      state.agents.forEach(agent => {
        if (!agent.alive) return;
        
        // Color based on wealth
        const health = Math.min(00);
        const wealth = Math.min(1, agent.wealth / 100);
        ctx.fillStyle = `rgb(255∗(1−health),{255 * (1 - health)},255∗(1−health),{25lth}, ${255 * (1 - wealth)})`;
        
        // Draw agent as circle
        ctx.beginPath();
        ctx.arc(
          agent.x * cellSize + cellSize/2,
          agent.y * cellSize + cellSize/2,
          cellSize/3,
          0,
          2 * Math.PI
        );
        ctx.fill();
        
        // Draw agent ID
        ctx.fillStyle = 'white';
        ctx.font = '8px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(agent.id, agent.x * cellSize + cellSize/2, agent.y * cellSize + cellSize/2 + 3);
      });
    }
  }, [state]);
  
  return (
    <canvas
      ref={canvasRef}
      width={600}
      height={600}
      style={{ border: '1px solid #ccc' }}
    />
  );
};

export default CivilizationCanvas;
