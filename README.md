# Digital Desi Dynasty

## Project Overview
Digital Desi Dynasty is an autonomous civilization lifecycle simulator developed for OpenVerse '26 Round 2.

The project simulates a virtual civilization populated by autonomous agents (citizens) that make independent decisions and interact with their environment.

## Core Concept
Humans do not directly control individual citizens. They can provide resources and observe how the civilization responds autonomously.

## Technology Stack
- Frontend: React.js
- Visualization: HTML5 Canvas
- Backend: Node.js and Express
- Real-time Communication: Socket.IO
- Language: JavaScript

## Project Structure

### Backend
- backend/src/index.js: Backend server and Socket.IO setup.
- backend/src/agents/CivilAgent.js: Individual citizen behaviour.
- backend/src/simulation/Engine.js: Simulation lifecycle and orchestration.
- backend/src/simulation/Grid.js: World grid and spatial management.

### Frontend
- frontend/src/App.js: Main application.
- frontend/src/components/CivilizationCanvas.js: Civilization visualization.
- frontend/src/App.css: Application styling.
- frontend/src/index.css: Global styling.

## Planned Features
1. Autonomous citizens.
2. Resource gathering and consumption.
3. Agent trading.
4. Birth and death mechanics.
5. Resource regeneration.
6. Civilization collapse and recovery.
7. One-button resource aid.
8. Real-time simulation.
9. Population and resource analytics.
10. Aid vs No-Aid experiment.

## Development Objective
Build a functional, real-time autonomous civilization simulator with observable population dynamics, resource scarcity, survival and recovery.