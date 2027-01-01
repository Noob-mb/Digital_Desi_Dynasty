
import React, { useEffect, useRef, useState } from 'react';
import { renderCanvas } from './CivilizationCanvas';

function ExperimentPanel({ socket }) {
  const aidCanvasRef = useRef(null);
  const noAidCanvasRef = useRef(null);

  const [experiment, setExperiment] = useState(null);
  const [aidType, setAidType] = useState('food');
  const [aidAmount, setAidAmount] = useState(25);
  const [aidAgentId, setAidAgentId] = useState('');

  useEffect(() => {
    if (!socket) return;

    const handleExperimentState = data => {
      if (!data) return;

      setExperiment(data);

      if (data.withAid && aidCanvasRef.current) {
        renderCanvas(data.withAid, aidCanvasRef.current);
      }

      if (data.withoutAid && noAidCanvasRef.current) {
        renderCanvas(data.withoutAid, noAidCanvasRef.current);
      }
    };

    socket.on('experimentState', handleExperimentState);
    socket.on('experiment-state', handleExperimentState);

    return () => {
      socket.off('experimentState', handleExperimentState);
      socket.off('experiment-state', handleExperimentState);
    };
  }, [socket]);

  const getPopulation = state => {
    if (!state) return 0;

    if (typeof state.population === 'number') {
      return state.population;
    }

    return (state.agents || []).filter(agent => agent.alive).length;
  };

  const getMetric = (state, key) => {
    if (!state) return 0;
    return state[key] ?? 0;
  };

  const withAid = experiment?.withAid;
  const withoutAid = experiment?.withoutAid;

  const populationA = getPopulation(withAid);
  const populationB = getPopulation(withoutAid);

  const comparisonRows = [
    {
      label: 'Current Population',
      a: populationA,
      b: populationB
    },
    {
      label: 'Total Births',
      a: getMetric(withAid, 'totalBirths'),
      b: getMetric(withoutAid, 'totalBirths')
    },
    {
      label: 'Total Deaths',
      a: getMetric(withAid, 'totalDeaths'),
      b: getMetric(withoutAid, 'totalDeaths')
    },
    {
      label: 'Food Supply',
      a: getMetric(withAid, 'foodSupply'),
      b: getMetric(withoutAid, 'foodSupply')
    },
    {
      label: 'Healthy Citizens',
      a: getMetric(withAid, 'healthyCitizens'),
      b: getMetric(withoutAid, 'healthyCitizens')
    },
    {
      label: 'Starvation Deaths',
      a: getMetric(withAid, 'totalStarvationDeaths'),
      b: getMetric(withoutAid, 'totalStarvationDeaths')
    }
  ];

  const handleProvideAid = () => {
    if (!socket?.connected) return;

    socket.emit('provide-experiment-aid', {
      type: aidType,
      amount: Number(aidAmount),
      agentId: aidAgentId.trim() || null
    });
  };

  return (
    <section className="experiment-panel">
      <div className="experiment-heading">
        <div>
          <h2>Aid vs No-Aid Experiment</h2>
          <p>
            Compare two civilizations initialized with the same
            population and random seed.
          </p>
        </div>

        <span className={`experiment-status ${
          experiment?.experimentRunning ? 'experiment-active' : ''
        }`}>
          {experiment?.experimentRunning ? 'RUNNING' : 'STOPPED'}
        </span>
      </div>

      <div className="experiment-controls">
        <button
          className="btn btn-start"
          onClick={() => socket.emit('start-experiment')}
          disabled={!socket?.connected || experiment?.experimentRunning}
        >
          Start Experiment
        </button>

        <button
          className="btn btn-stop"
          onClick={() => socket.emit('stop-experiment')}
          disabled={!socket?.connected || !experiment?.experimentRunning}
        >
          Stop Experiment
        </button>

        <button
          className="btn btn-reset"
          onClick={() => socket.emit('reset-experiment')}
          disabled={!socket?.connected}
        >
          Reset Experiment
        </button>

        <span className="experiment-seed">
          Seed: {experiment?.seed ?? 42}
        </span>
      </div>

      <div className="experiment-civilizations">
        <div className="experiment-civilization aid-civilization">
          <h3>Civilization A — With Aid</h3>
          <p>Can receive external humanitarian assistance.</p>
          <canvas
            ref={aidCanvasRef}
            className="experiment-canvas"
          />
          <div className="experiment-population">
            Population: <strong>{populationA}</strong>
          </div>
        </div>

        <div className="experiment-civilization no-aid-civilization">
          <h3>Civilization B — Without Aid</h3>
          <p>Survives using only its internal resources.</p>
          <canvas
            ref={noAidCanvasRef}
            className="experiment-canvas"
          />
          <div className="experiment-population">
            Population: <strong>{populationB}</strong>
          </div>
        </div>
      </div>

      <div className="experiment-aid-controls">
        <h3>Humanitarian Aid Intervention</h3>
        <p>
          Assistance is applied only to Civilization A.
          Civilization B never receives external aid.
        </p>

        <div className="aid-form">
          <label>
            Aid Type
            <select
              value={aidType}
              onChange={event => setAidType(event.target.value)}
            >
              <option value="food">Food</option>
              <option value="energy">Energy</option>
              <option value="medicine">Medicine</option>
            </select>
          </label>

          <label>
            Amount
            <input
              type="number"
              min="1"
              max="100"
              value={aidAmount}
              onChange={event => {
                const value = Number(event.target.value);
                setAidAmount(Math.max(1, Math.min(100, value)));
              }}
            />
          </label>

          <label>
            Citizen ID (optional)
            <input
              type="text"
              placeholder="Leave blank for general aid"
              value={aidAgentId}
              onChange={event => setAidAgentId(event.target.value)}
            />
          </label>

          <button
            className="btn btn-start"
            onClick={handleProvideAid}
            disabled={
              !socket?.connected ||
              !experiment?.experimentRunning
            }
          >
            Provide Aid to Civilization A
          </button>
        </div>
      </div>

      <div className="experiment-comparison">
        <h3>Live Civilization Comparison</h3>

        <div className="experiment-table-wrapper">
          <table className="experiment-table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>With Aid</th>
                <th>Without Aid</th>
                <th>Difference (A - B)</th>
              </tr>
            </thead>

            <tbody>
              {comparisonRows.map(row => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>{row.a}</td>
                  <td>{row.b}</td>
                  <td>{row.a - row.b > 0 ? '+' : ''}{row.a - row.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default ExperimentPanel;
