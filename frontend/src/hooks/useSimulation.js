import { useCallback, useEffect, useRef, useState } from 'react';
import socket from '../socket';
import { aliveAgents, average, classifyEvent } from '../lib/sim';

const MAX_EVENTS = 500;
const MAX_TIMELINE = 240;
const MAX_FALLEN = 150;

let localEventId = 0;

function systemEvent(message) {
  localEventId += 1;
  return {
    id: `local-${localEventId}`,
    step: null,
    message,
    type: 'system',
    receivedAt: Date.now()
  };
}

function sampleTimeline(state) {
  const alive = aliveAgents(state);
  return {
    step: state.stepCount ?? 0,
    population: alive.length,
    foodSupply: state.foodSupply ?? 0,
    foodProduced: state.totalFoodProduced ?? 0,
    foodConsumed: state.totalFoodConsumed ?? 0,
    foodShortages: state.totalFoodShortages ?? 0,
    trades: state.totalTrades ?? 0,
    gathered: state.totalResourcesGathered ?? 0,
    treatments: state.totalTreatments ?? 0,
    checkups: state.totalCheckups ?? 0,
    healthy: state.healthyCitizens ?? 0,
    unhealthy: state.unhealthyCitizens ?? 0,
    fed: state.fedCitizens ?? 0,
    hungry: state.hungryCitizens ?? 0,
    avgHealth: Number(average(alive.map(a => a.health ?? 0)).toFixed(1)),
    avgEnergy: Number(average(alive.map(a => a.energy ?? 0)).toFixed(1)),
    totalWealth: alive.reduce((sum, a) => sum + (a.wealth ?? 0), 0),
    resourceCells: Object.values(state.resources || {}).filter(v => v > 0).length,
    resourceStock: Object.values(state.resources || {}).reduce(
      (sum, v) => sum + Math.max(0, v),
      0
    )
  };
}

/**
 * Owns the single set of main-simulation socket listeners for the app.
 * Lives at the App level so switching tabs never drops data or re-subscribes.
 */
export default function useSimulation() {
  const [connected, setConnected] = useState(socket.connected);
  const [state, setState] = useState(null);
  const [events, setEvents] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [fallen, setFallen] = useState([]);

  const lastEventIdRef = useRef(0);
  const lastStepRef = useRef(-1);
  const knownAgentsRef = useRef(new Map());

  const clearHistory = useCallback(() => {
    lastEventIdRef.current = 0;
    lastStepRef.current = -1;
    knownAgentsRef.current = new Map();
    setEvents([]);
    setTimeline([]);
    setFallen([]);
  }, []);

  useEffect(() => {
    const handleConnect = () => {
      setConnected(true);
      setEvents(prev => [...prev, systemEvent('Connected to simulation server')]);
    };

    const handleDisconnect = () => {
      setConnected(false);
      setState(prev => (prev ? { ...prev, isRunning: false } : prev));
      setEvents(prev => [
        ...prev,
        systemEvent('Disconnected from simulation server')
      ]);
    };

    const handleState = incoming => {
      if (!incoming) return;

      const step = incoming.stepCount ?? 0;
      const incomingEvents = Array.isArray(incoming.events) ? incoming.events : [];
      const maxIncomingId = incomingEvents.reduce(
        (max, event) => Math.max(max, event.id ?? 0),
        0
      );

      // The backend restarts step and event ids on reset (from any client).
      const wasReset =
        step < lastStepRef.current ||
        (incomingEvents.length > 0 && maxIncomingId < lastEventIdRef.current);

      if (wasReset) {
        lastEventIdRef.current = 0;
        knownAgentsRef.current = new Map();
        setTimeline([]);
        setFallen([]);
        setEvents([]);
      }

      lastStepRef.current = step;

      const newEvents = incomingEvents
        .filter(event => event.id > lastEventIdRef.current)
        .map(event => ({
          ...event,
          type: classifyEvent(event.message),
          receivedAt: Date.now()
        }));

      if (newEvents.length > 0) {
        lastEventIdRef.current = Math.max(lastEventIdRef.current, maxIncomingId);
        setEvents(prev => [...prev, ...newEvents].slice(-MAX_EVENTS));
      }

      // Citizens removed by the engine died since the last tick.
      const alive = aliveAgents(incoming);
      const aliveIds = new Set(alive.map(agent => agent.id));
      const departed = [];

      knownAgentsRef.current.forEach((agent, id) => {
        if (!aliveIds.has(id)) {
          const deathEvent = newEvents.find(
            event =>
              (event.type === 'death') &&
              event.message.includes(`${agent.name} `)
          );
          departed.push({
            ...agent,
            alive: false,
            diedAtStep: step,
            deathNote: deathEvent ? deathEvent.message : null
          });
        }
      });

      knownAgentsRef.current = new Map(alive.map(agent => [agent.id, agent]));

      if (departed.length > 0) {
        setFallen(prev => [...departed, ...prev].slice(0, MAX_FALLEN));
      }

      setTimeline(prev => {
        const sample = sampleTimeline(incoming);
        const last = prev[prev.length - 1];
        if (last && last.step === sample.step) {
          return [...prev.slice(0, -1), sample];
        }
        return [...prev, sample].slice(-MAX_TIMELINE);
      });

      setState(incoming);
    };

    const handleEvent = event => {
      setEvents(prev =>
        [
          ...prev,
          systemEvent(typeof event === 'string' ? event : JSON.stringify(event))
        ].slice(-MAX_EVENTS)
      );
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('simulationState', handleState);
    socket.on('simulation-state', handleState);
    socket.on('event', handleEvent);

    if (socket.connected) setConnected(true);
    else socket.connect();

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('simulationState', handleState);
      socket.off('simulation-state', handleState);
      socket.off('event', handleEvent);
    };
  }, []);

  const start = useCallback(() => socket.emit('start'), []);
  const stop = useCallback(() => socket.emit('stop'), []);
  const reset = useCallback(
    numAgents => {
      socket.emit('reset', numAgents);
      clearHistory();
    },
    [clearHistory]
  );

  return {
    connected,
    state,
    events,
    timeline,
    fallen,
    start,
    stop,
    reset
  };
}
