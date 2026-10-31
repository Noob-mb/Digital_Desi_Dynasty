import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import SimulationEngine from './simulation/Engine.js';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

const PORT = 3001;

// Initialize simulation
const engine = new SimulationEngine(20, 20);
engine.initialize(15);

let simulationRunning = false;
let intervalId = null;

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Send current state on connect
  socket.emit('simulationState', engine.getState());

  // Start simulation
  socket.on('start', () => {
    if (!simulationRunning) {
      simulationRunning = true;
      console.log('Simulation started');
      runSimulation();
    }
  });

  // Stop simulation
  socket.on('stop', () => {
    simulationRunning = false;
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
    console.log('Simulation stopped');
  });

  // Reset simulation
  socket.on('reset', (numAgents = 15) => {
    engine.initialize(numAgents);
    io.emit('simulationState', engine.getState());
    console.log('Simulation reset');
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

async function runSimulation() {
  intervalId = setInterval(async () => {
    if (!simulationRunning) return;
    const state = await engine.step();
    io.emit('simulationState', state);
  }, 200); // 5 steps per second
}

// Simple health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', agents: engine.agents.length, step: engine.stepCount });
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
