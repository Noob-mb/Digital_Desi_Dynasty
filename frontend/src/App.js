
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { renderCanvas } from './components/CivilizationCanvas';
import ExperimentPanel from './components/ExperimentPanel';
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

function calculateAgeGroup(age) {
  const numericAge = Number(age);

  if (!Number.isFinite(numericAge)) return 'Unknown';
  if (numericAge <= 12) return 'Child';
  if (numericAge <= 17) return 'Teenager';
  if (numericAge <= 59) return 'Adult';

  return 'Elderly';
}

function getCivilizationStatusColor(status) {
  const colors = {
    Growing: '#2e9d61',
    Stable: '#d69e2e',
    Declining: '#e67e22',
    Critical: '#d9534f',
    Recovering: '#2196F3',
    Collapsed: '#8e0000'
  };

  return colors[status] || '#888888';
}

function getCivilizationDescription(status) {
  const descriptions = {
    Growing: 'Population is increasing. The civilization is expanding.',
    Stable: 'Population is relatively stable.',
    Declining: 'Population is decreasing. Survival conditions need attention.',
    Critical: 'Population has reached a critical level. Collapse is a risk.',
    Recovering: 'Population is increasing after entering a critical phase.',
    Collapsed: 'No surviving citizens remain. The civilization has collapsed.'
  };

  return descriptions[status] || 'Waiting for civilization data...';
}

function App() {
  const canvasRef = useRef(null);
  const logContainerRef = useRef(null);
  const lastEventIdRef = useRef(0);
  const shouldAutoScrollRef = useRef(true);

  const [stats, setStats] = useState({
    step: 0,
    agents: 0,
    resources: 0,
    population: [],

    initialPopulation: 20,
    deaths: 0,
    births: 0,
    replenishments: 0,

    actualPopulationChange: 0,
    naturalPopulationChange: 0,
    populationGrowthRate: 0,
    populationStatus: 'Stable',
    civilizationStatus: 'Stable',
    criticalPopulationThreshold: 5,
    hasEnteredCritical: false,
    collapseStep: null,

    recentPopulationChange: 0,
    populationTrend: 'Stable',
    populationHistory: [],

    starvationDeaths: 0,
    healthDeaths: 0,
    energyDeaths: 0,
    naturalDeaths: 0,

    gathered: 0,
    foodProduced: 0,
    foodSupply: 0,
    foodConsumed: 0,
    foodShortages: 0,

    trades: 0,
    treatments: 0,
    checkups: 0,

    healthyCitizens: 0,
    unhealthyCitizens: 0,

    ageGroups: {
      children: 0,
      teenagers: 0,
      adults: 0,
      elderly: 0,
      unknown: 0
    },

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

      const population = alive.map(agent => {
        const age = Number(agent.age);
        const validAge = Number.isFinite(age);

        return {
          id: agent.id,
          name: agent.name || agent.id,
          occupation: agent.occupation || 'None',
          energy: agent.energy ?? 0,
          health: agent.health ?? 100,
          wealth: agent.wealth ?? 0,
          age: validAge ? age : 'N/A',
          ageGroup: calculateAgeGroup(agent.age),
          ageProgress: agent.ageProgress ?? 0,
          fed: agent.fed ?? true,
          consecutiveHungryCycles:
            agent.consecutiveHungryCycles ?? 0,
          color: getAgentColor(agent.id)
        };
      });

      const ageGroups = {
        children: population.filter(
          agent => agent.ageGroup === 'Child'
        ).length,

        teenagers: population.filter(
          agent => agent.ageGroup === 'Teenager'
        ).length,

        adults: population.filter(
          agent => agent.ageGroup === 'Adult'
        ).length,

        elderly: population.filter(
          agent => agent.ageGroup === 'Elderly'
        ).length,

        unknown: population.filter(
          agent => agent.ageGroup === 'Unknown'
        ).length
      };

      const initialPopulation = state.initialPopulation ?? numAgents;

      setStats({
        step: state.stepCount ?? 0,
        agents: alive.length,

        resources: Object.values(state.resources || {})
          .filter(amount => amount > 0).length,

        population,

        initialPopulation,
        deaths: state.totalDeaths ?? 0,
        births: state.totalBirths ?? 0,
        replenishments: state.replenishmentCount ?? 0,

        actualPopulationChange:
          state.actualPopulationChange ?? 0,

        naturalPopulationChange:
          state.naturalPopulationChange ?? 0,

        populationGrowthRate:
          state.populationGrowthRate ?? 0,

        populationStatus:
          state.populationStatus ?? 'Stable',

        civilizationStatus:
          state.civilizationStatus ??
          state.populationStatus ??
          'Stable',

        criticalPopulationThreshold:
          state.criticalPopulationThreshold ??
          Math.max(1, Math.ceil(initialPopulation * 0.25)),

        hasEnteredCritical:
          state.hasEnteredCritical ?? false,

        collapseStep: state.collapseStep ?? null,

        recentPopulationChange:
          state.recentPopulationChange ?? 0,

        populationTrend:
          state.populationTrend ?? 'Stable',

        populationHistory:
          state.populationHistory ?? [],

        starvationDeaths: state.totalStarvationDeaths ?? 0,
        healthDeaths: state.totalHealthDeaths ?? 0,
        energyDeaths: state.totalEnergyDeaths ?? 0,
        naturalDeaths: state.totalNaturalDeaths ?? 0,

        gathered: state.totalResourcesGathered ?? 0,
        foodProduced: state.totalFoodProduced ?? 0,
        foodSupply: state.foodSupply ?? 0,
        foodConsumed: state.totalFoodConsumed ?? 0,
        foodShortages: state.totalFoodShortages ?? 0,

        trades: state.totalTrades ?? 0,
        treatments: state.totalTreatments ?? 0,
        checkups: state.totalCheckups ?? 0,

        healthyCitizens:
          state.healthyCitizens ?? healthyCitizens,

        unhealthyCitizens:
          state.unhealthyCitizens ?? unhealthyCitizens,

        ageGroups,
        occupations: state.occupationCounts || occupations
      });

      setRunning(Boolean(state.isRunning));

      if (Array.isArray(state.events)) {
        const newEvents = state.events.filter(
          event => event.id > lastEventIdRef.current
        );

        newEvents.forEach(event => {
          addLog(`[Step ${event.step}] ${event.message}`);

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
  }, [addLog, numAgents]);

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
    lastEventIdRef.current = 0;
    shouldAutoScrollRef.current = true;
  };

  const history = stats.populationHistory.slice(-20);

  const maxHistoryPopulation = Math.max(
    1,
    ...history.map(item => item.population)
  );

  const statusColor = getCivilizationStatusColor(
    stats.civilizationStatus
  );

  const thresholdProgress = stats.initialPopulation > 0
    ? Math.min(
        100,
        (stats.agents / stats.initialPopulation) * 100
      )
    : 0;

  const populationAboveThreshold =
    Math.max(0, stats.agents - stats.criticalPopulationThreshold);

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
                Math.max(1, Math.min(100, Number(e.target.value)))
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

          <span>Total Births: <strong>{stats.births}</strong></span>
          <span>Starvation Deaths: <strong>{stats.starvationDeaths}</strong></span>
          <span>Health Deaths: <strong>{stats.healthDeaths}</strong></span>
          <span>Energy Deaths: <strong>{stats.energyDeaths}</strong></span>

          <span>Resources Gathered: <strong>{stats.gathered}</strong></span>
          <span>Food Produced: <strong>{stats.foodProduced}</strong></span>
          <span>Food Supply: <strong>{stats.foodSupply}</strong></span>
          <span>Total Trades: <strong>{stats.trades}</strong></span>
          <span>Total Checkups: <strong>{stats.checkups}</strong></span>
          <span>Total Treatments: <strong>{stats.treatments}</strong></span>

          <span>
            Server: <strong>{connected ? 'Connected' : 'Disconnected'}</strong>
          </span>
        </div>
      </div>
      <ExperimentPanel socket={socket} />

      <div className="main-area">
        <div className="canvas-wrapper">
          <canvas
            ref={canvasRef}
            className="game-canvas"
          />
        </div>

        <div className="sidebar">

          {/* CIVILIZATION STATUS DASHBOARD */}
          <div
            className="population-panel"
            style={{
              border: `2px solid ${statusColor}`,
              padding: '15px'
            }}
          >
            <h3>Civilization Status Dashboard</h3>

            <div
              style={{
                textAlign: 'center',
                padding: '15px 8px',
                marginBottom: '12px',
                borderRadius: '8px',
                backgroundColor: `${statusColor}18`
              }}
            >
              <div style={{ fontSize: '12px', marginBottom: '6px' }}>
                CURRENT CIVILIZATION STATUS
              </div>

              <strong
                style={{
                  color: statusColor,
                  fontSize: '25px'
                }}
              >
                {stats.civilizationStatus}
              </strong>

              <p style={{ fontSize: '12px', marginBottom: 0 }}>
                {getCivilizationDescription(stats.civilizationStatus)}
              </p>
            </div>

            <div className="occupation-row">
              <span>Current Population</span>
              <strong>{stats.agents}</strong>
            </div>

            <div className="occupation-row">
              <span>Initial Population</span>
              <strong>{stats.initialPopulation}</strong>
            </div>

            <div className="occupation-row">
              <span>Critical Threshold</span>
              <strong>{stats.criticalPopulationThreshold}</strong>
            </div>

            <div className="occupation-row">
              <span>Citizens Above Threshold</span>
              <strong>{populationAboveThreshold}</strong>
            </div>

            <div
              style={{
                height: '12px',
                background: '#dddddd',
                borderRadius: '10px',
                overflow: 'hidden',
                margin: '10px 0'
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${thresholdProgress}%`,
                  backgroundColor: statusColor,
                  borderRadius: '10px',
                  transition: 'width 0.3s ease'
                }}
              />
            </div>

            <p style={{ fontSize: '12px', marginTop: 0 }}>
              Population relative to initial population: {thresholdProgress.toFixed(1)}%
            </p>

            <div className="occupation-row">
              <span>Births</span>
              <strong style={{ color: '#2e9d61' }}>
                +{stats.births}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Total Deaths</span>
              <strong style={{ color: '#d9534f' }}>
                {stats.deaths}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Net Population Change</span>
              <strong
                style={{
                  color:
                    stats.actualPopulationChange >= 0
                      ? '#2e9d61'
                      : '#d9534f'
                }}
              >
                {stats.actualPopulationChange > 0 ? '+' : ''}
                {stats.actualPopulationChange}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Population Growth Rate</span>
              <strong>{stats.populationGrowthRate}%</strong>
            </div>

            <div className="occupation-row">
              <span>Critical Phase Reached</span>
              <strong>
                {stats.hasEnteredCritical ? 'Yes' : 'No'}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Collapse Step</span>
              <strong>
                {stats.collapseStep ?? 'Not collapsed'}
              </strong>
            </div>
          </div>

          {/* DEATH ANALYTICS */}
          <div className="population-panel">
            <h3>Death Analytics</h3>

            <div className="occupation-row">
              <span>Starvation Deaths</span>
              <strong>{stats.starvationDeaths}</strong>
            </div>

            <div className="occupation-row">
              <span>Health Deaths</span>
              <strong>{stats.healthDeaths}</strong>
            </div>

            <div className="occupation-row">
              <span>Energy Deaths</span>
              <strong>{stats.energyDeaths}</strong>
            </div>

            <div className="occupation-row">
              <span>Natural Deaths</span>
              <strong>{stats.naturalDeaths}</strong>
            </div>

            <div className="occupation-row">
              <span>Total Deaths</span>
              <strong>{stats.deaths}</strong>
            </div>
          </div>

          {/* POPULATION DYNAMICS */}
          <div className="population-panel">
            <h3>Population Dynamics</h3>

            <div className="occupation-row">
              <span>Initial Population</span>
              <strong>{stats.initialPopulation}</strong>
            </div>

            <div className="occupation-row">
              <span>Current Population</span>
              <strong>{stats.agents}</strong>
            </div>

            <div className="occupation-row">
              <span>Total Births</span>
              <strong>{stats.births}</strong>
            </div>

            <div className="occupation-row">
              <span>Total Deaths</span>
              <strong>{stats.deaths}</strong>
            </div>

            <div className="occupation-row">
              <span>Emergency Replenishments</span>
              <strong>{stats.replenishments}</strong>
            </div>

            <div className="occupation-row">
              <span>Natural Population Change</span>
              <strong>
                {stats.naturalPopulationChange > 0 ? '+' : ''}
                {stats.naturalPopulationChange}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Actual Population Change</span>
              <strong>
                {stats.actualPopulationChange > 0 ? '+' : ''}
                {stats.actualPopulationChange}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Population Growth Rate</span>
              <strong>
                {stats.populationGrowthRate > 0 ? '+' : ''}
                {stats.populationGrowthRate}%
              </strong>
            </div>

            <div className="occupation-row">
              <span>Population Status</span>
              <strong
                style={{
                  color: getCivilizationStatusColor(stats.populationStatus)
                }}
              >
                {stats.populationStatus}
              </strong>
            </div>

            <div className="occupation-row">
              <span>Recent Population Trend</span>
              <strong
                style={{
                  color: getCivilizationStatusColor(stats.populationTrend)
                }}
              >
                {stats.populationTrend}
                {' '}
                ({stats.recentPopulationChange > 0 ? '+' : ''}
                {stats.recentPopulationChange})
              </strong>
            </div>

            <h4>Population History</h4>

            {history.length > 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '5px',
                  height: '120px',
                  padding: '10px 4px',
                  overflowX: 'auto',
                  borderBottom: '1px solid #888'
                }}
              >
                {history.map((item, index) => (
                  <div
                    key={`${item.step}-${index}`}
                    title={`Step ${item.step}: ${item.population} citizens`}
                    style={{
                      minWidth: '13px',
                      flex: '1',
                      height: `${Math.max(
                        4,
                        (item.population / maxHistoryPopulation) * 100
                      )}%`,
                      backgroundColor:
                        item.population >= stats.initialPopulation
                          ? '#2e9d61'
                          : '#d9534f',
                      borderRadius: '3px 3px 0 0'
                    }}
                  />
                ))}
              </div>
            ) : (
              <p>Waiting for population data...</p>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                marginTop: '5px'
              }}
            >
              <span>
                {history.length > 0
                  ? `Step ${history[0].step}`
                  : 'Step 0'}
              </span>

              <span>
                {history.length > 0
                  ? `Step ${history[history.length - 1].step}`
                  : 'No history'}
              </span>
            </div>

            <p style={{ fontSize: '12px', marginTop: '8px' }}>
              Green: population at or above initial level.
              Red: population below initial level.
            </p>
          </div>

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

            <div className="health-stat">
              <span>Total Doctor Checkups</span>
              <strong>{stats.checkups}</strong>
            </div>
          </div>

          {/* AGE DISTRIBUTION */}
          <div className="population-panel">
            <h3>Population Age Distribution</h3>

            <div className="occupation-row">
              <span>Children (0–12)</span>
              <strong>{stats.ageGroups.children}</strong>
            </div>

            <div className="occupation-row">
              <span>Teenagers (13–17)</span>
              <strong>{stats.ageGroups.teenagers}</strong>
            </div>

            <div className="occupation-row">
              <span>Adults (18–59)</span>
              <strong>{stats.ageGroups.adults}</strong>
            </div>

            <div className="occupation-row">
              <span>Elderly (60+)</span>
              <strong>{stats.ageGroups.elderly}</strong>
            </div>

            {stats.ageGroups.unknown > 0 && (
              <div className="occupation-row">
                <span>Unknown Age</span>
                <strong>{stats.ageGroups.unknown}</strong>
              </div>
            )}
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
                    <span>Age: {agent.age} years</span>
                    <span>Life Stage: {agent.ageGroup}</span>
                    <span>Energy: {Math.round(agent.energy)}</span>
                    <span>Health: {Math.round(agent.health)}</span>
                    <span>Wealth: {agent.wealth}</span>

                    <span>
                      Food Status: {agent.fed ? 'Fed' : 'Hungry'}
                    </span>

                    <span>
                      Consecutive Hungry Cycles:
                      {' '}{agent.consecutiveHungryCycles}
                    </span>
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
