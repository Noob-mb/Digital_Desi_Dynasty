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

const engine = new Engine(20, 20);
engine.initialize(20);

const broadcastState = () => {
  const state = engine.getState();
  io.emit('simulationState', state);
  io.emit('simulation-state', state);
};

io.on('connection', socket => {
  console.log('Client connected:', socket.id);

  socket.emit('simulationState', engine.getState());

  const start = () => {
    engine.start(io);
    broadcastState();
  };

  const stop = () => {
    engine.stop();
    broadcastState();
  };

  const reset = data => {
    const requestedCount =
      typeof data === 'number' ? data : Number(data?.numAgents);

    const count =
      Number.isInteger(requestedCount) &&
      requestedCount >= 1 &&
      requestedCount <= 100
        ? requestedCount
        : engine.initialPopulation;

    engine.initialize(count);
    broadcastState();
  };

  socket.on('start', start);
  socket.on('start-simulation', start);

  socket.on('stop', stop);
  socket.on('stop-simulation', stop);

  socket.on('reset', reset);
  socket.on('reset-simulation', reset);

  const handleAid = data => {
    const { agentId, amount } = data || {};
    const success = engine.provideAid(agentId, amount);

    if (success) broadcastState();
  };

  socket.on('provide-aid', handleAid);
  socket.on('provideAid', handleAid);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});