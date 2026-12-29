const cellSize = 20;

function getAgentColor(id) {
  const colors = [
    '#2196F3',
    '#E91E63',
    '#9C27B0',
    '#FF9800',
    '#00BCD4',
    '#8BC34A',
    '#FF5722'
  ];

  const value = String(id)
    .split('')
    .reduce((total, char) => total + char.charCodeAt(0), 0);

  return colors[value % colors.length];
}

export function renderCanvas(state, canvas) {
  if (!canvas || !state) return;

  const ctx = canvas.getContext('2d');

  if (!ctx) return;

  const gridWidth = state.gridSize?.width || 20;
  const gridHeight = state.gridSize?.height || 20;

  const width = gridWidth * cellSize;
  const height = gridHeight * cellSize;

  canvas.width = width;
  canvas.height = height;

  ctx.clearRect(0, 0, width, height);

  // Draw resources
  if (state.resources) {
    Object.entries(state.resources).forEach(([key, amount]) => {
      if (amount <= 0) return;

      const [x, y] = key.split(',').map(Number);

      const opacity = Math.min(0.85, amount / 100);

      ctx.fillStyle = `rgba(76, 175, 80, ${opacity})`;

      ctx.fillRect(
        x * cellSize + 1,
        y * cellSize + 1,
        cellSize - 2,
        cellSize - 2
      );
    });
  }

  // Draw living agents
  if (Array.isArray(state.agents)) {
    state.agents.forEach(agent => {
      if (!agent.alive) return;

      const x = agent.x * cellSize;
      const y = agent.y * cellSize;

      ctx.fillStyle = getAgentColor(agent.id);

      ctx.fillRect(
        x + 3,
        y + 3,
        cellSize - 6,
        cellSize - 6
      );

      // Energy bar
      const energy = Math.max(
        0,
        Math.min(100, agent.energy)
      );

      ctx.fillStyle =
        energy > 50
          ? '#4CAF50'
          : energy > 20
            ? '#FF9800'
            : '#F44336';

      ctx.fillRect(
        x + 2,
        y + cellSize - 4,
        (cellSize - 4) * (energy / 100),
        3
      );
    });
  }

  // Draw grid lines
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 0.5;

  for (let x = 0; x <= gridWidth; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cellSize, 0);
    ctx.lineTo(x * cellSize, height);
    ctx.stroke();
  }

  for (let y = 0; y <= gridHeight; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * cellSize);
    ctx.lineTo(width, y * cellSize);
    ctx.stroke();
  }
}