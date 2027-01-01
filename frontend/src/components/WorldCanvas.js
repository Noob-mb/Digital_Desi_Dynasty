import React, { useCallback, useEffect, useRef, useState } from 'react';
import { renderCanvas } from './CivilizationCanvas';

const MOVE_DURATION = 650;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Interactive wrapper around renderCanvas. Agents glide between the real
 * backend positions received each tick; clicking picks the nearest citizen.
 */
function WorldCanvas({
  state,
  cellSize = 32,
  selectedId = null,
  onSelect,
  label = 'Civilization world grid',
  className = ''
}) {
  const canvasRef = useRef(null);
  const stateRef = useRef(state);
  const fromRef = useRef(new Map());
  const currentRef = useRef(new Map());
  const startRef = useRef(0);
  const selectedRef = useRef(selectedId);
  const hoverRef = useRef(null);
  const [hover, setHover] = useState(null);

  selectedRef.current = selectedId;

  useEffect(() => {
    fromRef.current = new Map(currentRef.current);
    stateRef.current = state;
    startRef.current = performance.now();
  }, [state]);

  useEffect(() => {
    let frameId = null;
    const reduced = prefersReducedMotion();

    const draw = now => {
      const current = stateRef.current;
      const canvas = canvasRef.current;

      if (current && canvas) {
        const progress = reduced
          ? 1
          : easeInOut(Math.min(1, (now - startRef.current) / MOVE_DURATION));
        const positions = new Map();

        (current.agents || []).forEach(agent => {
          if (!agent.alive) return;
          const from = fromRef.current.get(agent.id);
          if (!from) {
            positions.set(agent.id, { x: agent.x, y: agent.y });
            return;
          }
          positions.set(agent.id, {
            x: from.x + (agent.x - from.x) * progress,
            y: from.y + (agent.y - from.y) * progress
          });
        });

        currentRef.current = positions;

        renderCanvas(current, canvas, {
          cellSize,
          positions,
          selectedId: selectedRef.current,
          hoverId: hoverRef.current,
          time: reduced ? 0 : now,
          pixelRatio: Math.min(2, window.devicePixelRatio || 1)
        });
      }

      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
  }, [cellSize]);

  const pickAgent = useCallback(
    event => {
      const canvas = canvasRef.current;
      const current = stateRef.current;
      if (!canvas || !current) return null;

      const rect = canvas.getBoundingClientRect();
      const gridWidth = current.gridSize?.width || 20;
      const gridHeight = current.gridSize?.height || 20;
      const gx = ((event.clientX - rect.left) / rect.width) * gridWidth;
      const gy = ((event.clientY - rect.top) / rect.height) * gridHeight;

      let best = null;
      let bestDistance = 0.9;

      (current.agents || []).forEach(agent => {
        if (!agent.alive) return;
        const pos = currentRef.current.get(agent.id) || agent;
        const distance = Math.hypot(pos.x + 0.5 - gx, pos.y + 0.5 - gy);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = agent;
        }
      });

      return best
        ? {
            agent: best,
            left: event.clientX - rect.left,
            top: event.clientY - rect.top
          }
        : null;
    },
    []
  );

  const handleMove = event => {
    if (!onSelect) return;
    const hit = pickAgent(event);
    hoverRef.current = hit ? hit.agent.id : null;
    setHover(hit);
  };

  const handleLeave = () => {
    hoverRef.current = null;
    setHover(null);
  };

  const handleClick = event => {
    if (!onSelect) return;
    const hit = pickAgent(event);
    onSelect(hit ? hit.agent.id : null);
  };

  return (
    <div className={`world-canvas ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        style={{ cursor: hover ? 'pointer' : onSelect ? 'crosshair' : 'default' }}
      />
      {hover && (
        <div
          className="world-tooltip"
          style={{ left: hover.left, top: hover.top }}
          aria-hidden="true"
        >
          <strong>{hover.agent.name}</strong>
          <span>{hover.agent.occupation}</span>
        </div>
      )}
    </div>
  );
}

export default WorldCanvas;
