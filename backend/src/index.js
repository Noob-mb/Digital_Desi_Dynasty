
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import Engine from './simulation/Engine.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Digital Desi Dynasty backend is running.');
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// --------------------------------------------------
// NORMAL SIMULATION
// --------------------------------------------------

const engine = new Engine(20, 20, 42);
engine.initialize(20, 42);

// --------------------------------------------------
// AID VS NO-AID EXPERIMENT
// --------------------------------------------------

const EXPERIMENT_SEED = 42;
const EXPERIMENT_POPULATION = 20;

const withAidEngine = new Engine(20, 20, EXPERIMENT_SEED);
const withoutAidEngine = new Engine(20, 20, EXPERIMENT_SEED);

let experimentRunning = false;
let experimentInterval = null;

function stopExperiment() {
  const wasRunning =
    experimentRunning || experimentInterval !== null;

  experimentRunning = false;

  if (experimentInterval !== null) {
    clearInterval(experimentInterval);
    experimentInterval = null;
  }

  if (wasRunning) {
    console.log('Aid vs No-Aid experiment stopped.');
  }
}

function getExperimentState() {
  const aidState = withAidEngine.getState();
  const noAidState = withoutAidEngine.getState();

  return {
    experimentRunning,
    seed: EXPERIMENT_SEED,

    withAid: aidState,
    withoutAid: noAidState,

    comparison: {
      populationDifference:
        aidState.population - noAidState.population,

      birthsDifference:
        aidState.totalBirths - noAidState.totalBirths,

      deathsDifference:
        aidState.totalDeaths - noAidState.totalDeaths,

      foodSupplyDifference:
        aidState.foodSupply - noAidState.foodSupply,

      healthyCitizensDifference:
        aidState.healthyCitizens - noAidState.healthyCitizens,

      starvationDeathsDifference:
        aidState.totalStarvationDeaths -
        noAidState.totalStarvationDeaths
    }
  };
}

function broadcastExperimentState() {
  const state = getExperimentState();

  io.emit('experiment-state', state);
  io.emit('experimentState', state);
}

function initializeExperiment() {
  stopExperiment();

  withAidEngine.initialize(
    EXPERIMENT_POPULATION,
    EXPERIMENT_SEED
  );

  withoutAidEngine.initialize(
    EXPERIMENT_POPULATION,
    EXPERIMENT_SEED
  );

  console.log('Aid vs No-Aid experiment initialized.');
  console.log('Seed:', EXPERIMENT_SEED);

  return getExperimentState();
}

function startExperiment() {
  if (experimentRunning) return;

  // Normal simulation is NOT stopped here.

  if (
    withAidEngine.agents.size === 0 &&
    withoutAidEngine.agents.size === 0
  ) {
    initializeExperiment();
  }

  experimentRunning = true;

  withAidEngine.recordEvent(
    'AID EXPERIMENT: Civilization started with external aid available.'
  );

  withoutAidEngine.recordEvent(
    'NO-AID EXPERIMENT: Civilization started without external aid.'
  );

  experimentInterval = setInterval(() => {
    if (withAidEngine.agents.size > 0) {
      withAidEngine.step();
    }

    if (withoutAidEngine.agents.size > 0) {
      withoutAidEngine.step();
    }

    broadcastExperimentState();

    if (
      withAidEngine.agents.size === 0 &&
      withoutAidEngine.agents.size === 0
    ) {
      stopExperiment();
      broadcastExperimentState();
    }
  }, 1000);

  console.log('Aid vs No-Aid experiment started.');

  broadcastExperimentState();
}

// --------------------------------------------------
// EXTERNAL AID INTERVENTION
// --------------------------------------------------

function provideExperimentAid(data = {}) {
  const type = String(data.type || 'energy').toLowerCase();

  const amount = Math.max(
    0,
    Math.min(100, Number(data.amount) || 25)
  );

  const agentId = data.agentId || null;

  if (withAidEngine.agents.size === 0) {
    return false;
  }

  if (type === 'energy') {
    return withAidEngine.provideAid(agentId, amount);
  }

  if (type === 'food') {
    withAidEngine.foodSupply += amount;

    withAidEngine.recordEvent(
      `EXTERNAL AID: ${amount} food units supplied to the civilization. Food supply: ${withAidEngine.foodSupply}.`
    );

    return true;
  }

  if (type === 'medicine') {
    if (agentId) {
      const agent = withAidEngine.agents.get(agentId);

      if (!agent || !agent.alive) return false;

      const previousHealth = agent.health;

      agent.health = Math.min(
        100,
        agent.health + amount
      );

      withAidEngine.recordEvent(
        `EXTERNAL MEDICAL AID: ${agent.name} received treatment. Health: ${previousHealth} -> ${agent.health}.`
      );

      return true;
    }

    let treated = 0;

    for (const agent of withAidEngine.agents.values()) {
      if (!agent.alive || agent.health >= 100) continue;

      agent.health = Math.min(
        100,
        agent.health + amount
      );

      treated++;
    }

    withAidEngine.recordEvent(
      `EXTERNAL MEDICAL AID: Medicine supplied to ${treated} citizens.`
    );

    return true;
  }

  console.log('Unknown aid type:', type);

  return false;
}

// Initialize experiment at server startup.
initializeExperiment();

// --------------------------------------------------
// BROADCAST FUNCTIONS
// --------------------------------------------------

const broadcastState = () => {
  const state = engine.getState();

  io.emit('simulationState', state);
  io.emit('simulation-state', state);
};

// --------------------------------------------------
// SOCKET CONNECTIONS
// --------------------------------------------------

io.on('connection', socket => {
  console.log('Client connected:', socket.id);

  socket.emit('simulationState', engine.getState());
  socket.emit('experimentState', getExperimentState());

  // NORMAL SIMULATION CONTROLS

  const start = () => {
    // Experiment is NOT stopped here.
    engine.start(io);
    broadcastState();
  };

  const stop = () => {
    engine.stop();
    broadcastState();
  };

  const reset = data => {
    // Experiment is NOT stopped here.

    const requestedCount =
      typeof data === 'number'
        ? data
        : Number(data?.numAgents);

    const count =
      Number.isInteger(requestedCount) &&
      requestedCount >= 1 &&
      requestedCount <= 100
        ? requestedCount
        : engine.initialPopulation;

    engine.initialize(count, engine.seed);

    broadcastState();
  };

  const handleAid = data => {
    const { agentId, amount } = data || {};

    const success = engine.provideAid(agentId, amount);

    if (success) broadcastState();
  };

  // EXPERIMENT CONTROLS

  const handleStartExperiment = () => {
    startExperiment();
  };

  const handleStopExperiment = () => {
    stopExperiment();
    broadcastExperimentState();
  };

  const handleResetExperiment = () => {
    initializeExperiment();
    broadcastExperimentState();
  };

  const handleExperimentAid = data => {
    const success = provideExperimentAid(data);

    if (success) {
      broadcastExperimentState();
    }
  };

  // Normal simulation events
  socket.on('start', start);
  socket.on('start-simulation', start);

  socket.on('stop', stop);
  socket.on('stop-simulation', stop);

  socket.on('reset', reset);
  socket.on('reset-simulation', reset);

  socket.on('provide-aid', handleAid);
  socket.on('provideAid', handleAid);

  // Experiment events
  socket.on('start-experiment', handleStartExperiment);
  socket.on('startExperiment', handleStartExperiment);

  socket.on('stop-experiment', handleStopExperiment);
  socket.on('stopExperiment', handleStopExperiment);

  socket.on('reset-experiment', handleResetExperiment);
  socket.on('resetExperiment', handleResetExperiment);

  socket.on('provide-experiment-aid', handleExperimentAid);
  socket.on('provideExperimentAid', handleExperimentAid);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// --------------------------------------------------
// SERVER
// --------------------------------------------------

const PORT = Number(process.env.PORT) || 4000;

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend running on port ${PORT}`);
});
