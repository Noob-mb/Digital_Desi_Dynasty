import React from 'react';
import { Play, Pause, RotateCcw, Users } from 'lucide-react';
import { StatusBadge } from './ui';

function ControlBar({
  title,
  subtitle,
  connected,
  running,
  canStart,
  civilizationStatus,
  numAgents,
  onNumAgentsChange,
  onStart,
  onStop,
  onReset
}) {
  return (
    <header className="topbar">
      <div className="topbar-title">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="topbar-controls" role="group" aria-label="Simulation controls">
        {civilizationStatus && <StatusBadge status={civilizationStatus} />}

        <span
          className={`run-indicator ${running ? 'is-running' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span className="run-dot" aria-hidden="true" />
          {!connected ? 'Offline' : running ? 'Running' : 'Paused'}
        </span>

        <div className="control-cluster">
          <button
            type="button"
            className={`btn ${running ? 'btn-warn' : 'btn-primary'}`}
            onClick={running ? onStop : onStart}
            disabled={!connected || (!running && !canStart)}
          >
            {running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
            {running ? 'Pause' : 'Start'}
          </button>

          <label className="agent-field" title="Citizens to spawn on reset">
            <Users size={14} aria-hidden="true" />
            <span className="sr-only">Citizens to spawn on reset</span>
            <input
              type="number"
              min="1"
              max="100"
              value={numAgents}
              onChange={event =>
                onNumAgentsChange(
                  Math.max(1, Math.min(100, Number(event.target.value) || 1))
                )
              }
            />
          </label>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={onReset}
            disabled={!connected}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </header>
  );
}

export default ControlBar;
