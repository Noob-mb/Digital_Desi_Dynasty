
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { renderCanvas } from './components/CivilizationCanvas';
import './App.css';

const socket = io('http://localhost:4000');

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

function App() {
  const canvasRef = useRef(null);

  // Reference to the activity log container only
  const logContainerRef = useRef(null);

  // Tracks the latest processed backend event
  const lastEventIdRef = useRef(0);

  // Automatically scroll only when user is already near the bottom
  const shouldAutoScrollRef = useRef(true);

  const [stats, setStats] = useState({
    step: 0,
    agents: 0,
    resources: 0,
    population: [],
    deaths: 0,
    gathered: 0,
    foodProduced: 0,
    trades: 0,
    treatments: 0,
    healthyCitizens: 0,
    unhealthyCitizens: 0,

    occupations: {
      Farmer: 0,
      Trader: 0,
      Worker: 0,
      Doctor: 0
    }
  });

  const [running, setRunning] = useState(false);
  const [connected, setConnected] = useState(false);
  const [log, setLog] = useState([]);
  const [numAgents, setNumAgents] = useState(20);

  const addLog = useCallback(message => {
    setLog(prev => [...prev.slice(-199), message]);
  }, []);

  // Detect whether the user is near the bottom of the log
  const handleLogScroll = () => {
    const container = logContainerRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    shouldAutoScrollRef.current = distanceFromBottom < 50;
  };

  useEffect(() => {
    const handleConnect = () => {
      setConnected(true);
      addLog('Connected to simulation server');
    };

    const handleDisconnect = () => {
      setConnected(false);
      setRunning(false);
      addLog('Disconnected from simulation server');
    };

    const handleState = state => {
      if (!state) return;

      const alive = (state.agents || []).filter(
        agent => agent.alive
      );

      if (canvasRef.current) {
        renderCanvas(state, canvasRef.current);
      }

      const occupations = {
        Farmer: 0,
        Trader: 0,
        Worker: 0,
        Doctor: 0
      };

      alive.forEach(agent => {
        if (occupations[agent.occupation] !== undefined) {
          occupations[agent.occupation]++;
        }
      });

      const healthyCitizens = alive.filter(
        agent => (agent.health ?? 100) >= 90
      ).length;

      const unhealthyCitizens = alive.filter(
        agent => (agent.health ?? 100) < 90
      ).length;

      setStats({
        step: state.stepCount ?? 0,
        agents: alive.length,

        resources: Object.values(state.resources || {})
          .filter(amount => amount > 0).length,

        population: alive.map(agent => ({
          id: agent.id,
          name: agent.name || agent.id,
          occupation: agent.occupation || 'Citizen',
          energy: agent.energy ?? 0,
          health: agent.health ?? 100,
          wealth: agent.wealth ?? 0,
          color: getAgentColor(agent.id)
        })),

        deaths: state.totalDeaths ?? 0,
        gathered: state.totalResourcesGathered ?? 0,
        foodProduced: state.totalFoodProduced ?? 0,
        trades: state.totalTrades ?? 0,
        treatments: state.totalTreatments ?? 0,

        healthyCitizens:
          state.healthyCitizens ?? healthyCitizens,

        unhealthyCitizens:
          state.unhealthyCitizens ?? unhealthyCitizens,

        occupations: state.occupationCounts || occupations
      });

      setRunning(Boolean(state.isRunning));

      // Display only new unique events
      if (Array.isArray(state.events)) {
        const newEvents = state.events.filter(
          event => event.id > lastEventIdRef.current
        );

        newEvents.forEach(event => {
          addLog(
            `[Step ${event.step}] ${event.message}`
          );

          lastEventIdRef.current = Math.max(
            lastEventIdRef.current,
            event.id
          );
        });
      }
    };

    const handleEvent = event => {
      addLog(
        typeof event === 'string'
          ? event
          : JSON.stringify(event)
      );
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    socket.on('simulationState', handleState);
    socket.on('simulation-state', handleState);

    socket.on('event', handleEvent);

    if (socket.connected) {
      setConnected(true);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);

      socket.off('simulationState', handleState);
      socket.off('simulation-state', handleState);

      socket.off('event', handleEvent);
    };
  }, [addLog]);

  // Scroll only the log container, never the entire webpage
  useEffect(() => {
    const container = logContainerRef.current;

    if (container && shouldAutoScrollRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [log]);

  const handleStart = () => {
    socket.emit('start');
  };

  const handleStop = () => {
    socket.emit('stop');
  };

  const handleReset = () => {
    socket.emit('reset', numAgents);

    setLog([]);
    shouldAutoScrollRef.current = true;
  };

  return (
    <div className="game-container">

      <div className="header">

        <h1>Digital Desi Dynasty</h1>

        <div className="controls">

          <input
            type="number"
            min="1"
            max="100"
            value={numAgents}
            onChange={e =>
              setNumAgents(
                Math.max(
                  1,
                  Math.min(100, Number(e.target.value))
                )
              )
            }
            className="agent-input"
            title="Number of agents"
          />

          <button
            className={`btn ${running ? 'btn-stop' : 'btn-start'}`}
            onClick={running ? handleStop : handleStart}
            disabled={!connected}
          >
            {running ? 'Stop' : 'Start'}
          </button>

          <button
            className="btn btn-reset"
            onClick={handleReset}
            disabled={!connected}
          >
            Reset
          </button>

        </div>

        <div className="stats-bar">

          <span>Step: <strong>{stats.step}</strong></span>
          <span>Population: <strong>{stats.agents}</strong></span>
          <span>Resource Cells: <strong>{stats.resources}</strong></span>
          <span>Deaths: <strong>{stats.deaths}</strong></span>
          <span>Resources Gathered: <strong>{stats.gathered}</strong></span>
          <span>Food Produced: <strong>{stats.foodProduced}</strong></span>
          <span>Total Trades: <strong>{stats.trades}</strong></span>
          <span>Total Treatments: <strong>{stats.treatments}</strong></span>

          <span>
            Server: <strong>{connected ? 'Connected' : 'Disconnected'}</strong>
          </span>

        </div>
      </div>

      <div className="main-area">

        <div className="canvas-wrapper">
          <canvas
            ref={canvasRef}
            className="game-canvas"
          />
        </div>

        <div className="sidebar">

          {/* HEALTH MONITORING */}
          <div className="health-panel">

            <h3>Citizen Health Monitoring</h3>

            <div className="health-summary">

              <div className="health-stat">
                <span>Healthy Citizens</span>
                <strong>{stats.healthyCitizens}</strong>
              </div>

              <div className="health-stat">
                <span>Unhealthy Citizens</span>
                <strong>{stats.unhealthyCitizens}</strong>
              </div>

            </div>

            <div className="health-stat">
              <span>Successful Treatments</span>
              <strong>{stats.treatments}</strong>
            </div>

          </div>

          {/* CITIZEN PROFILES */}
          <div className="population-panel">

            <h3>Citizen Profiles</h3>

            <ul>
              {stats.population.map(agent => (

                <li key={agent.id}>

                  <span
                    className="agent-dot"
                    style={{ backgroundColor: agent.color }}
                  />

                  <div className="citizen-details">

                    <strong>{agent.name}</strong>

                    <span>Occupation: {agent.occupation}</span>
                    <span>Energy: {Math.round(agent.energy)}</span>
                    <span>Health: {Math.round(agent.health)}</span>
                    <span>Wealth: {agent.wealth}</span>

                  </div>

                </li>

              ))}
            </ul>

            {stats.population.length === 0 && (
              <p>No citizens available.</p>
            )}

          </div>

          {/* OCCUPATION DISTRIBUTION */}
          <div className="occupation-panel">

            <h3>Occupation Distribution</h3>

            {Object.entries(stats.occupations).map(
              ([occupation, count]) => (

                <div
                  className="occupation-row"
                  key={occupation}
                >
                  <span>{occupation}</span>
                  <strong>{count}</strong>
                </div>

              )
            )}

          </div>

          {/* LIVE ACTIVITY LOG */}
          <div className="log-panel">

            <h3>Live Citizen Activity Log</h3>

            <div
              className="log-content"
              ref={logContainerRef}
              onScroll={handleLogScroll}
            >

              {log.map((entry, index) => (

                <div
                  key={index}
                  className="log-entry"
                >
                  {entry}
                </div>

              ))}

              {log.length === 0 && (
                <p>Waiting for citizen activities...</p>
              )}

            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

export default App;
