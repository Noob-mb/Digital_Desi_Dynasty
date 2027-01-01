
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { renderCanvas } from './components/CivilizationCanvas';
import ExperimentPanel from './components/ExperimentPanel';
import './App.css';
const socket = io(
  process.env.REACT_APP_SERVER_URL || 'http://localhost:4000'
);

const NAV_ITEMS = [
  'World',
  'Overview',
  'Population',
  'Economy',
  'Citizens',
  'Experiments',
  'Event Log'
];

function getAgentColor(id) {
  const colors = [
    '#91b58a', '#c4a66a', '#d4776b',
    '#8ba6a0', '#b49a78', '#a5a0c2', '#d2a16e'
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
    Growing: '#91b58a',
    Stable: '#c4a66a',
    Declining: '#d99a65',
    Critical: '#d4776b',
    Recovering: '#8ba6a0',
    Collapsed: '#b94f48'
  };

  return colors[status] || '#aab5a7';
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

function MetricCard({ label, value, detail, accent = 'default' }) {
  return (
    <div className={`metric-card metric-${accent}`}>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      {detail && <span className="metric-detail">{detail}</span>}
    </div>
  );
}

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
    </div>
  );
}

function DataRow({ label, value, color }) {
  return (
    <div className="data-row">
      <span>{label}</span>
      <strong style={color ? { color } : undefined}>{value}</strong>
    </div>
  );
}

function App() {
  const canvasRef = useRef(null);
  const logContainerRef = useRef(null);
  const lastEventIdRef = useRef(0);
  const shouldAutoScrollRef = useRef(true);
  const latestStateRef = useRef(null);

  const [activeTab, setActiveTab] = useState('World');
  const [search, setSearch] = useState('');
  const [occupationFilter, setOccupationFilter] = useState('All');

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

      latestStateRef.current = state;

      if (canvasRef.current && activeTab === 'World') {
        renderCanvas(state, canvasRef.current);
      }

      const alive = (state.agents || []).filter(agent => agent.alive);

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
          consecutiveHungryCycles: agent.consecutiveHungryCycles ?? 0,
          color: getAgentColor(agent.id)
        };
      });

      const ageGroups = {
        children: population.filter(a => a.ageGroup === 'Child').length,
        teenagers: population.filter(a => a.ageGroup === 'Teenager').length,
        adults: population.filter(a => a.ageGroup === 'Adult').length,
        elderly: population.filter(a => a.ageGroup === 'Elderly').length,
        unknown: population.filter(a => a.ageGroup === 'Unknown').length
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
        actualPopulationChange: state.actualPopulationChange ?? 0,
        naturalPopulationChange: state.naturalPopulationChange ?? 0,
        populationGrowthRate: state.populationGrowthRate ?? 0,
        populationStatus: state.populationStatus ?? 'Stable',
        civilizationStatus:
          state.civilizationStatus ?? state.populationStatus ?? 'Stable',
        criticalPopulationThreshold:
          state.criticalPopulationThreshold ??
          Math.max(1, Math.ceil(initialPopulation * 0.25)),
        hasEnteredCritical: state.hasEnteredCritical ?? false,
        collapseStep: state.collapseStep ?? null,
        recentPopulationChange: state.recentPopulationChange ?? 0,
        populationTrend: state.populationTrend ?? 'Stable',
        populationHistory: state.populationHistory ?? [],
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
        healthyCitizens: state.healthyCitizens ?? healthyCitizens,
        unhealthyCitizens: state.unhealthyCitizens ?? unhealthyCitizens,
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
      addLog(typeof event === 'string' ? event : JSON.stringify(event));
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('simulationState', handleState);
    socket.on('simulation-state', handleState);
    socket.on('event', handleEvent);

    if (socket.connected) setConnected(true);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('simulationState', handleState);
      socket.off('simulation-state', handleState);
      socket.off('event', handleEvent);
    };
  }, [addLog, numAgents, activeTab]);

  useEffect(() => {
    if (activeTab === 'World' && canvasRef.current && latestStateRef.current) {
      renderCanvas(latestStateRef.current, canvasRef.current);
    }
  }, [activeTab]);

  useEffect(() => {
    const container = logContainerRef.current;
    if (container && shouldAutoScrollRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [log]);

  const handleStart = () => socket.emit('start');
  const handleStop = () => socket.emit('stop');

  const handleReset = () => {
    socket.emit('reset', numAgents);
    setLog([]);
    lastEventIdRef.current = 0;
    shouldAutoScrollRef.current = true;
  };

  const history = stats.populationHistory.slice(-30);
  const maxHistoryPopulation = Math.max(
    1,
    ...history.map(item => item.population)
  );

  const statusColor = getCivilizationStatusColor(stats.civilizationStatus);

  const thresholdProgress = stats.initialPopulation > 0
    ? Math.min(100, (stats.agents / stats.initialPopulation) * 100)
    : 0;

  const populationAboveThreshold = Math.max(
    0,
    stats.agents - stats.criticalPopulationThreshold
  );

  const filteredCitizens = stats.population.filter(agent => {
    const matchesSearch =
      agent.name.toLowerCase().includes(search.toLowerCase()) ||
      String(agent.id).toLowerCase().includes(search.toLowerCase());

    const matchesOccupation =
      occupationFilter === 'All' || agent.occupation === occupationFilter;

    return matchesSearch && matchesOccupation;
  });

  const renderStatus = () => (
    <span className="status-indicator" style={{ color: statusColor }}>
      <span className="status-dot" style={{ background: statusColor }} />
      {stats.civilizationStatus}
    </span>
  );

  const renderWorld = () => (
    <>
      <SectionHeading
        eyebrow="LIVE SIMULATION"
        title="Your civilization, in motion."
        description="Observe autonomous citizens as they move, work, interact and survive."
      />

      <div className="world-layout">
        <div className="world-main">
          <div className="panel world-panel">
            <div className="panel-topline">
              <div>
                <span className="eyebrow">WORLD MAP</span>
                <h3>Living Environment</h3>
              </div>
              <span className={`live-label ${running ? 'is-live' : ''}`}>
                <span className="status-dot" />
                {running ? 'SIMULATION RUNNING' : 'SIMULATION PAUSED'}
              </span>
            </div>

            <div className="canvas-wrapper">
              <canvas ref={canvasRef} className="game-canvas" />
            </div>

            <div className="world-legend">
              <span><i className="legend-dot farmer" /> Farmer</span>
              <span><i className="legend-dot trader" /> Trader</span>
              <span><i className="legend-dot worker" /> Worker</span>
              <span><i className="legend-dot doctor" /> Doctor</span>
            </div>
          </div>

          <div className="world-metrics">
            <MetricCard label="POPULATION" value={stats.agents} detail="Living citizens" />
            <MetricCard label="FOOD SUPPLY" value={stats.foodSupply} detail="Available food" accent="gold" />
            <MetricCard label="BIRTHS" value={stats.births} detail="Total recorded" accent="green" />
            <MetricCard label="DEATHS" value={stats.deaths} detail="Total recorded" accent="red" />
          </div>
        </div>

        <div className="world-aside">
          <div className="panel status-panel">
            <span className="eyebrow">CIVILIZATION HEALTH</span>
            <div className="status-large">{renderStatus()}</div>
            <p>{getCivilizationDescription(stats.civilizationStatus)}</p>
            <div className="progress-heading">
              <span>Population vs initial</span>
              <strong>{thresholdProgress.toFixed(1)}%</strong>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${thresholdProgress}%`, background: statusColor }}
              />
            </div>
            <DataRow label="Critical threshold" value={stats.criticalPopulationThreshold} />
            <DataRow label="Above threshold" value={populationAboveThreshold} />
            <DataRow label="Current step" value={stats.step} />
          </div>

          <div className="panel">
            <span className="eyebrow">OCCUPATION BREAKDOWN</span>
            <h3>Citizen workforce</h3>
            {Object.entries(stats.occupations).map(([occupation, count]) => (
              <div className="occupation-item" key={occupation}>
                <div className="occupation-label">
                  <span>{occupation}</span>
                  <strong>{count}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill occupation-${occupation.toLowerCase()}`}
                    style={{
                      width: `${stats.agents ? (count / stats.agents) * 100 : 0}%`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <span className="eyebrow">SERVER CONNECTION</span>
            <div className="connection-row">
              <span className={`connection-dot ${connected ? 'connected' : ''}`} />
              <strong>{connected ? 'Connected' : 'Disconnected'}</strong>
            </div>
            <p className="muted-text">
              {connected
                ? 'Live simulation data is being received.'
                : 'Start the backend server to connect.'}
            </p>
          </div>
        </div>
      </div>
    </>
  );

  const renderOverview = () => (
    <>
      <SectionHeading
        eyebrow="CIVILIZATION REPORT"
        title="Overview"
        description="A high-level picture of your civilization's progress and survival."
      />

      <div className="metrics-grid">
        <MetricCard label="CURRENT POPULATION" value={stats.agents} detail={`Initial: ${stats.initialPopulation}`} />
        <MetricCard label="TOTAL BIRTHS" value={stats.births} detail="New citizens" accent="green" />
        <MetricCard label="TOTAL DEATHS" value={stats.deaths} detail="All recorded deaths" accent="red" />
        <MetricCard label="POPULATION GROWTH" value={`${stats.populationGrowthRate}%`} detail={stats.populationTrend} accent="gold" />
        <MetricCard label="RESOURCES GATHERED" value={stats.gathered} />
        <MetricCard label="FOOD PRODUCED" value={stats.foodProduced} accent="green" />
        <MetricCard label="DOCTOR CHECKUPS" value={stats.checkups} />
        <MetricCard label="SUCCESSFUL TREATMENTS" value={stats.treatments} accent="gold" />
      </div>

      <div className="content-grid two-columns">
        <div className="panel">
          <span className="eyebrow">CURRENT CONDITION</span>
          <h3>Civilization status</h3>
          <div className="status-large">{renderStatus()}</div>
          <p>{getCivilizationDescription(stats.civilizationStatus)}</p>
          <DataRow label="Population change" value={`${stats.actualPopulationChange > 0 ? '+' : ''}${stats.actualPopulationChange}`} />
          <DataRow label="Natural population change" value={stats.naturalPopulationChange} />
          <DataRow label="Critical phase reached" value={stats.hasEnteredCritical ? 'Yes' : 'No'} />
          <DataRow label="Collapse step" value={stats.collapseStep ?? 'Not collapsed'} />
        </div>

        <div className="panel">
          <span className="eyebrow">SURVIVAL BREAKDOWN</span>
          <h3>Death analytics</h3>
          <DataRow label="Starvation deaths" value={stats.starvationDeaths} />
          <DataRow label="Health deaths" value={stats.healthDeaths} />
          <DataRow label="Energy deaths" value={stats.energyDeaths} />
          <DataRow label="Natural deaths" value={stats.naturalDeaths} />
          <DataRow label="Total deaths" value={stats.deaths} />
        </div>
      </div>
    </>
  );

  const renderPopulation = () => (
    <>
      <SectionHeading
        eyebrow="DEMOGRAPHICS & SURVIVAL"
        title="Population"
        description="Track population changes, age distribution and the factors affecting survival."
      />

      <div className="metrics-grid">
        <MetricCard label="LIVING CITIZENS" value={stats.agents} />
        <MetricCard label="BIRTHS" value={stats.births} accent="green" />
        <MetricCard label="DEATHS" value={stats.deaths} accent="red" />
        <MetricCard label="GROWTH RATE" value={`${stats.populationGrowthRate}%`} accent="gold" />
      </div>

      <div className="panel chart-panel">
        <div className="panel-topline">
          <div>
            <span className="eyebrow">HISTORICAL DATA</span>
            <h3>Population history</h3>
          </div>
          <span className="subtle-tag">{history.length} recorded points</span>
        </div>

        {history.length > 0 ? (
          <>
            <div className="population-chart">
              {history.map((item, index) => (
                <div className="chart-column" key={`${item.step}-${index}`}>
                  <div className="chart-value">{item.population}</div>
                  <div
                    className={`chart-bar ${item.population >= stats.initialPopulation ? 'above' : 'below'}`}
                    style={{
                      height: `${Math.max(3, (item.population / maxHistoryPopulation) * 100)}%`
                    }}
                    title={`Step ${item.step}: ${item.population} citizens`}
                  />
                  <span className="chart-step">{item.step}</span>
                </div>
              ))}
            </div>
            <div className="chart-legend">
              <span><i className="legend-dot green-dot" /> At or above initial population</span>
              <span><i className="legend-dot red-dot" /> Below initial population</span>
            </div>
          </>
        ) : (
          <div className="empty-state">Population history will appear as the simulation progresses.</div>
        )}
      </div>

      <div className="content-grid two-columns">
        <div className="panel">
          <span className="eyebrow">AGE DISTRIBUTION</span>
          <h3>Citizen life stages</h3>
          <DataRow label="Children (0–12)" value={stats.ageGroups.children} />
          <DataRow label="Teenagers (13–17)" value={stats.ageGroups.teenagers} />
          <DataRow label="Adults (18–59)" value={stats.ageGroups.adults} />
          <DataRow label="Elderly (60+)" value={stats.ageGroups.elderly} />
          {stats.ageGroups.unknown > 0 && (
            <DataRow label="Unknown age" value={stats.ageGroups.unknown} />
          )}
        </div>

        <div className="panel">
          <span className="eyebrow">HEALTH MONITORING</span>
          <h3>Population wellbeing</h3>
          <div className="health-cards">
            <div className="health-card">
              <span>Healthy citizens</span>
              <strong>{stats.healthyCitizens}</strong>
            </div>
            <div className="health-card">
              <span>Unhealthy citizens</span>
              <strong>{stats.unhealthyCitizens}</strong>
            </div>
          </div>
          <DataRow label="Doctor checkups" value={stats.checkups} />
          <DataRow label="Successful treatments" value={stats.treatments} />
          <DataRow label="Food shortages" value={stats.foodShortages} />
        </div>
      </div>
    </>
  );

  const renderEconomy = () => (
    <>
      <SectionHeading
        eyebrow="RESOURCES & PRODUCTION"
        title="Economy"
        description="Monitor the resource supply, production, consumption and economic activity."
      />

      <div className="metrics-grid">
        <MetricCard label="RESOURCE CELLS" value={stats.resources} />
        <MetricCard label="FOOD AVAILABLE" value={stats.foodSupply} accent="gold" />
        <MetricCard label="FOOD PRODUCED" value={stats.foodProduced} accent="green" />
        <MetricCard label="FOOD CONSUMED" value={stats.foodConsumed} />
      </div>

      <div className="content-grid two-columns">
        <div className="panel">
          <span className="eyebrow">RESOURCE ACTIVITY</span>
          <h3>Production & consumption</h3>
          <DataRow label="Resources gathered" value={stats.gathered} />
          <DataRow label="Food produced" value={stats.foodProduced} />
          <DataRow label="Food consumed" value={stats.foodConsumed} />
          <DataRow label="Current food supply" value={stats.foodSupply} />
          <DataRow label="Food shortages" value={stats.foodShortages} />
          <DataRow label="Resource cells" value={stats.resources} />
        </div>

        <div className="panel">
          <span className="eyebrow">ECONOMIC INTERACTIONS</span>
          <h3>Trade & workforce</h3>
          <DataRow label="Total trades" value={stats.trades} />
          {Object.entries(stats.occupations).map(([occupation, count]) => (
            <DataRow key={occupation} label={occupation} value={count} />
          ))}
        </div>
      </div>
    </>
  );

  const renderCitizens = () => (
    <>
      <SectionHeading
        eyebrow="CITIZEN DIRECTORY"
        title="Citizens"
        description="Explore the living members of your civilization and their individual condition."
      />

      <div className="citizen-toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search citizen by name or ID..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={occupationFilter}
          onChange={e => setOccupationFilter(e.target.value)}
        >
          <option value="All">All occupations</option>
          <option value="Farmer">Farmer</option>
          <option value="Trader">Trader</option>
          <option value="Worker">Worker</option>
          <option value="Doctor">Doctor</option>
        </select>
        <span className="subtle-tag">
          {filteredCitizens.length} of {stats.population.length} citizens
        </span>
      </div>

      {filteredCitizens.length > 0 ? (
        <div className="citizen-grid">
          {filteredCitizens.map(agent => (
            <div className="citizen-card" key={agent.id}>
              <div className="citizen-card-header">
                <div className="citizen-avatar" style={{ background: agent.color }}>
                  {agent.name.charAt(0).toUpperCase()}
                </div>
                <div className="citizen-identity">
                  <strong>{agent.name}</strong>
                  <span>{agent.id}</span>
                </div>
                <span className="occupation-badge">{agent.occupation}</span>
              </div>

              <div className="citizen-stats">
                <div><span>Age</span><strong>{agent.age} years</strong></div>
                <div><span>Life stage</span><strong>{agent.ageGroup}</strong></div>
                <div><span>Energy</span><strong>{Math.round(agent.energy)}</strong></div>
                <div><span>Health</span><strong>{Math.round(agent.health)}</strong></div>
                <div><span>Wealth</span><strong>{agent.wealth}</strong></div>
                <div><span>Food status</span><strong>{agent.fed ? 'Fed' : 'Hungry'}</strong></div>
              </div>

              <div className="citizen-progress">
                <div className="progress-heading">
                  <span>Health</span><strong>{Math.round(agent.health)}%</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${Math.max(0, Math.min(100, agent.health))}%`,
                      background: agent.health >= 70 ? '#91b58a' : '#d4776b'
                    }}
                  />
                </div>
              </div>

              <div className="citizen-footer">
                <span>{agent.fed ? 'Food secured' : 'Needs food'}</span>
                <span>Hungry cycles: {agent.consecutiveHungryCycles}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel empty-state">
          {stats.population.length === 0
            ? 'No citizens available. Start or reset the simulation.'
            : 'No citizens match your search or filter.'}
        </div>
      )}
    </>
  );

  const renderExperiments = () => (
    <>
      <SectionHeading
        eyebrow="CONTROLLED COMPARISON"
        title="Experiments"
        description="Compare the independent Aid and No-Aid civilization simulations."
      />
      <ExperimentPanel socket={socket} />
    </>
  );

  const renderEventLog = () => (
    <>
      <SectionHeading
        eyebrow="SIMULATION RECORD"
        title="Event Log"
        description="A chronological feed of events received from the simulation server."
      />

      <div className="panel event-log-panel">
        <div className="panel-topline">
          <div>
            <span className="eyebrow">LIVE ACTIVITY</span>
            <h3>Citizen activity and system events</h3>
          </div>
          <span className="subtle-tag">{log.length} entries</span>
        </div>

        <div
          className="log-content"
          ref={logContainerRef}
          onScroll={handleLogScroll}
        >
          {log.map((entry, index) => (
            <div className="log-entry" key={index}>
              <span className="log-index">{String(index + 1).padStart(3, '0')}</span>
              <span>{entry}</span>
            </div>
          ))}
          {log.length === 0 && (
            <div className="empty-state">Waiting for citizen activities...</div>
          )}
        </div>
      </div>
    </>
  );

  const renderActiveView = () => {
    switch (activeTab) {
      case 'World': return renderWorld();
      case 'Overview': return renderOverview();
      case 'Population': return renderPopulation();
      case 'Economy': return renderEconomy();
      case 'Citizens': return renderCitizens();
      case 'Experiments': return renderExperiments();
      case 'Event Log': return renderEventLog();
      default: return renderWorld();
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <div className="brand-mark">DD</div>
          <div>
            <h1>Digital Desi Dynasty</h1>
            <span>Autonomous Civilization Simulator</span>
          </div>
        </div>

        <div className="header-controls">
          <div className="server-status">
            <span className={`connection-dot ${connected ? 'connected' : ''}`} />
            {connected ? 'SERVER ONLINE' : 'SERVER OFFLINE'}
          </div>

          <label className="agent-control">
            <span>Citizens</span>
            <input
              type="number"
              min="1"
              max="100"
              value={numAgents}
              onChange={e =>
                setNumAgents(Math.max(1, Math.min(100, Number(e.target.value))))
              }
              className="agent-input"
              title="Initial number of citizens"
            />
          </label>

          <button
            className={`btn ${running ? 'btn-stop' : 'btn-start'}`}
            onClick={running ? handleStop : handleStart}
            disabled={!connected}
          >
            {running ? 'Pause' : 'Start'}
          </button>

          <button
            className="btn btn-reset"
            onClick={handleReset}
            disabled={!connected}
          >
            Reset
          </button>
        </div>
      </header>

      <nav className="top-navigation">
        {NAV_ITEMS.map(item => (
          <button
            key={item}
            className={`nav-item ${activeTab === item ? 'active' : ''}`}
            onClick={() => setActiveTab(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="simulation-strip">
        <div><span>STEP</span><strong>{stats.step}</strong></div>
        <div><span>POPULATION</span><strong>{stats.agents}</strong></div>
        <div><span>FOOD SUPPLY</span><strong>{stats.foodSupply}</strong></div>
        <div><span>BIRTHS</span><strong>{stats.births}</strong></div>
        <div><span>DEATHS</span><strong>{stats.deaths}</strong></div>
        <div className="strip-status">
          <span>CIVILIZATION</span>
          <strong style={{ color: statusColor }}>{stats.civilizationStatus}</strong>
        </div>
      </div>

      <main className="page-content" key={activeTab}>
        {renderActiveView()}
      </main>

      <footer className="app-footer">
        <span>Digital Desi Dynasty</span>
        <span>Autonomous systems · Population dynamics · Resource management</span>
      </footer>
    </div>
  );
}

export default App;
