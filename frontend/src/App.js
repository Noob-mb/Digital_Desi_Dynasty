import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';
import Sidebar, { TABS } from './components/Sidebar';
import ControlBar from './components/ControlBar';
import ExperimentPanel from './components/ExperimentPanel';
import WorldView from './views/WorldView';
import OverviewView from './views/OverviewView';
import PopulationView from './views/PopulationView';
import EconomyView from './views/EconomyView';
import CitizensView from './views/CitizensView';
import EventLogView from './views/EventLogView';
import useSimulation from './hooks/useSimulation';
import useExperiment from './hooks/useExperiment';
import { aliveAgents } from './lib/sim';

const TAB_COPY = {
  world: ['The Realm', 'Observe your citizens as they live, work and die in real time.'],
  overview: ['Civilization Overview', 'The state of the dynasty at a glance.'],
  population: ['Population Analytics', 'Births, deaths, ageing and recovery.'],
  economy: ['Economy & Resources', 'Food, gathering, trade and wealth.'],
  citizens: ['Citizen Registry', 'Every soul in the dynasty, living and fallen.'],
  experiments: ['Experiment Lab', 'Aid vs No-Aid: two civilizations, one seed.'],
  events: ['Chronicle', 'A chronological record of everything that happens.']
};

function App() {
  const simulation = useSimulation();
  const experimentApi = useExperiment();
  const [activeTab, setActiveTab] = useState('world');
  const [selectedId, setSelectedId] = useState(null);
  const [numAgents, setNumAgents] = useState(20);

  const { state, connected, events, timeline, fallen } = simulation;
  const alive = useMemo(() => aliveAgents(state), [state]);

  const selectedAgent = useMemo(
    () =>
      alive.find(agent => agent.id === selectedId) ||
      fallen.find(agent => agent.id === selectedId) ||
      null,
    [alive, fallen, selectedId]
  );

  useEffect(() => {
    const handleKey = event => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < TABS.length) setActiveTab(TABS[index].id);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const handleReset = useCallback(() => {
    setSelectedId(null);
    simulation.reset(numAgents);
  }, [simulation, numAgents]);

  const handleLocate = useCallback(id => {
    setSelectedId(id);
    setActiveTab('world');
  }, []);

  const [title, subtitle] = TAB_COPY[activeTab];

  const renderView = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewView state={state} />;
      case 'population':
        return <PopulationView state={state} timeline={timeline} />;
      case 'economy':
        return <EconomyView state={state} timeline={timeline} />;
      case 'citizens':
        return (
          <CitizensView
            state={state}
            fallen={fallen}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onLocate={handleLocate}
          />
        );
      case 'experiments':
        return (
          <ExperimentPanel
            experiment={experimentApi.experiment}
            connected={connected}
            onStart={experimentApi.startExperiment}
            onStop={experimentApi.stopExperiment}
            onReset={experimentApi.resetExperiment}
            onProvideAid={experimentApi.provideAid}
          />
        );
      case 'events':
        return <EventLogView events={events} />;
      case 'world':
      default:
        return (
          <WorldView
            state={state}
            selectedAgent={selectedAgent}
            selectedId={selectedId}
            onSelect={setSelectedId}
            events={events}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onChange={setActiveTab}
        connected={connected}
        step={state?.stepCount ?? 0}
        experimentRunning={Boolean(experimentApi.experiment?.experimentRunning)}
        eventCount={events.length}
      />

      <div className="main-column">
        <ControlBar
          title={title}
          subtitle={subtitle}
          connected={connected}
          running={Boolean(state?.isRunning)}
          canStart={alive.length > 0}
          civilizationStatus={state?.civilizationStatus}
          numAgents={numAgents}
          onNumAgentsChange={setNumAgents}
          onStart={simulation.start}
          onStop={simulation.stop}
          onReset={handleReset}
        />

        {!connected && (
          <div className="offline-banner" role="alert">
            Connection to the simulation server is lost. Attempting to reconnect…
          </div>
        )}

        <main className="content" id="main-content">
          {renderView()}
        </main>
      </div>
    </div>
  );
}

export default App;
