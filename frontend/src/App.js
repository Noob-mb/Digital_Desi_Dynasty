import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import CivilizationCanvas from './components/CivilizationCanvas';
import './App.css';

const socket = io('http://localhost:3001');

function App() {
  const [simulationState, setSimulationState] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  
  useEffect(() => {
    socket.on('simulationState', (state) => {
      setSimulationState(state);
    });
    
    return () => {
      socket.off('simulationState');
    };
  }, []);
  
  const handleStart = () => {
    socket.emit('start');
    setIsRunning(true);
  };
  
  const handleStop = () => {
    socket.emit('stop');
    setIsRunning(false);
  };
  
  const handleReset = () => {
    socket.emit('reset', 20);
    setIsRunning(false);
  };
  
  const aliveAgents = simulationState?.agents?.filter(a => a.alive).length || 0;
  
  return (
    <div className="App">
      <header className="App-header">
        <h1>AI Civilization Simulation</h1>
      </header>
      <main className="App-main">
        <div className="controls">
          <button onClick={handleStart} disabled={isRunning}>▶ Start</button>
          <button onClick={handleStop} disabled={!isRunning}>⏹ Stop</button>
          <button onClick={handleReset}>🔄 Reset</button>
        </div>
        <div className="stats">
          <p>Step: {simulationState?.stepCount || 0}</p>
          <p>Agents Alive: {aliveAgents}/{simulationState?.agents?.length || 0}</p>
        </div>
        <div className="canvas-container">
          {simulationState && <CivilizationCanvas state={simulationState} />}
        </div>
      </main>
    </div>
  );
}

export default App;
