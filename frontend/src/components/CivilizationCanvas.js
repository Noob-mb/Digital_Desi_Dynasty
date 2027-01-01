import { occupationStyle } from '../lib/sim';

const DEFAULT_CELL_SIZE = 20;

const PALETTE = {
  ground: '#070c16',
  groundAlt: '#0a1120',
  gridLine: 'rgba(56, 189, 248, 0.07)',
  gridMajor: 'rgba(56, 189, 248, 0.14)',
  resource: [16, 185, 129],
  selection: '#e0f2fe'
};

function cellNoise(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function drawAgentShape(ctx, shape, cx, cy, radius) {
  ctx.beginPath();

  if (shape === 'diamond') {
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx + radius, cy);
    ctx.lineTo(cx, cy + radius);
    ctx.lineTo(cx - radius, cy);
    ctx.closePath();
  } else if (shape === 'square') {
    const side = radius * 1.6;
    ctx.rect(cx - side / 2, cy - side / 2, side, side);
  } else if (shape === 'cross') {
    const arm = radius * 0.42;
    ctx.rect(cx - arm, cy - radius, arm * 2, radius * 2);
    ctx.rect(cx - radius, cy - arm, radius * 2, arm * 2);
  } else {
    ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2);
  }

  ctx.fill();
}

/**
 * Draws a civilization state onto a canvas.
 *
 * options.cellSize   – pixels per grid cell (logical)
 * options.positions  – Map of agent id -> { x, y } for smoothly interpolated positions
 * options.selectedId – highlights the selected citizen
 * options.hoverId    – highlights the hovered citizen
 * options.time       – timestamp (ms) used for ambient pulse effects
 * options.pixelRatio – device pixel ratio for crisp rendering
 */
export function renderCanvas(state, canvas, options = {}) {
  if (!canvas || !state) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const {
    cellSize = DEFAULT_CELL_SIZE,
    positions = null,
    selectedId = null,
    hoverId = null,
    time = 0,
    pixelRatio = 1
  } = options;

  const gridWidth = state.gridSize?.width || 20;
  const gridHeight = state.gridSize?.height || 20;

  const width = gridWidth * cellSize;
  const height = gridHeight * cellSize;

  const pixelWidth = Math.round(width * pixelRatio);
  const pixelHeight = Math.round(height * pixelRatio);

  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }

  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // Terrain
  for (let x = 0; x < gridWidth; x++) {
    for (let y = 0; y < gridHeight; y++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.ground : PALETTE.groundAlt;
      ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);

      const noise = cellNoise(x, y);
      if (noise > 0.82) {
        ctx.fillStyle = `rgba(56, 189, 248, ${0.015 + (noise - 0.82) * 0.12})`;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }
  }

  // Resources
  const pulse = 0.5 + 0.5 * Math.sin(time / 900);
  const [rr, rg, rb] = PALETTE.resource;

  if (state.resources) {
    Object.entries(state.resources).forEach(([key, amount]) => {
      if (amount <= 0) return;

      const [x, y] = key.split(',').map(Number);
      const level = Math.min(1, amount / 100);
      const inset = Math.max(1, cellSize * 0.08);
      const px = x * cellSize + inset;
      const py = y * cellSize + inset;
      const size = cellSize - inset * 2;

      ctx.fillStyle = `rgba(${rr}, ${rg}, ${rb}, ${0.12 + level * 0.38})`;
      ctx.fillRect(px, py, size, size);

      ctx.strokeStyle = `rgba(${rr}, ${rg}, ${rb}, ${0.25 + level * 0.35 + pulse * 0.15})`;
      ctx.lineWidth = Math.max(0.5, cellSize * 0.04);
      ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);

      // Resource stock indicator
      const barHeight = Math.max(1, cellSize * 0.07);
      ctx.fillStyle = `rgba(110, 231, 183, ${0.55 + pulse * 0.25})`;
      ctx.fillRect(px + 1, py + size - barHeight - 1, (size - 2) * level, barHeight);
    });
  }

  // Grid lines
  ctx.lineWidth = 1;
  for (let x = 0; x <= gridWidth; x++) {
    ctx.strokeStyle = x % 5 === 0 ? PALETTE.gridMajor : PALETTE.gridLine;
    ctx.beginPath();
    ctx.moveTo(x * cellSize + 0.5, 0);
    ctx.lineTo(x * cellSize + 0.5, height);
    ctx.stroke();
  }
  for (let y = 0; y <= gridHeight; y++) {
    ctx.strokeStyle = y % 5 === 0 ? PALETTE.gridMajor : PALETTE.gridLine;
    ctx.beginPath();
    ctx.moveTo(0, y * cellSize + 0.5);
    ctx.lineTo(width, y * cellSize + 0.5);
    ctx.stroke();
  }

  // Living agents
  if (Array.isArray(state.agents)) {
    state.agents.forEach(agent => {
      if (!agent.alive) return;

      const position = positions?.get(agent.id) || agent;
      const cx = position.x * cellSize + cellSize / 2;
      const cy = position.y * cellSize + cellSize / 2;
      const style = occupationStyle(agent.occupation);
      const isChild = Number(agent.age) < 13;
      const radius = cellSize * (isChild ? 0.24 : 0.32);

      // Ambient halo
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, cellSize * 0.85);
      halo.addColorStop(0, `${style.color}55`);
      halo.addColorStop(1, `${style.color}00`);
      ctx.fillStyle = halo;
      ctx.fillRect(cx - cellSize, cy - cellSize, cellSize * 2, cellSize * 2);

      ctx.save();
      ctx.shadowColor = style.color;
      ctx.shadowBlur = cellSize * 0.35;
      ctx.fillStyle = style.color;
      drawAgentShape(ctx, style.shape, cx, cy, radius);
      ctx.restore();

      // Hunger marker
      if (agent.fed === false) {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(cx + radius, cy - radius, Math.max(1.5, cellSize * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }

      // Energy bar
      const energy = Math.max(0, Math.min(100, agent.energy ?? 0));
      const barWidth = cellSize * 0.72;
      const barHeight = Math.max(1.5, cellSize * 0.08);
      const barX = cx - barWidth / 2;
      const barY = cy + radius + Math.max(1.5, cellSize * 0.08);

      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillRect(barX, barY, barWidth, barHeight);
      ctx.fillStyle = energy > 50 ? '#34d399' : energy > 20 ? '#f59e0b' : '#f43f5e';
      ctx.fillRect(barX, barY, barWidth * (energy / 100), barHeight);

      // Selection / hover rings
      if (agent.id === selectedId || agent.id === hoverId) {
        const isSelected = agent.id === selectedId;
        const ringPulse = isSelected ? 0.5 + 0.5 * Math.sin(time / 220) : 0;
        ctx.strokeStyle = isSelected ? PALETTE.selection : 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = isSelected ? Math.max(1.5, cellSize * 0.07) : 1;
        ctx.beginPath();
        ctx.arc(cx, cy, cellSize * (0.55 + ringPulse * 0.12), 0, Math.PI * 2);
        ctx.stroke();

        if (isSelected) {
          const tick = cellSize * 0.25;
          const reach = cellSize * 0.85;
          ctx.beginPath();
          ctx.moveTo(cx - reach, cy);
          ctx.lineTo(cx - reach + tick, cy);
          ctx.moveTo(cx + reach, cy);
          ctx.lineTo(cx + reach - tick, cy);
          ctx.moveTo(cx, cy - reach);
          ctx.lineTo(cx, cy - reach + tick);
          ctx.moveTo(cx, cy + reach);
          ctx.lineTo(cx, cy + reach - tick);
          ctx.stroke();
        }
      }
    });
  }
}
