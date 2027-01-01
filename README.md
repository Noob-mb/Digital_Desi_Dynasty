# 🌍 Digital Desi Dynasty
### Autonomous Civilization Lifecycle Simulator

An interactive, agent-based civilization simulator where autonomous citizens live, work, reproduce, trade, consume resources, age, and survive in a continuously evolving virtual society.

Digital Desi Dynasty explores how individual decisions, resource availability, occupational responsibilities, and external assistance influence the growth, stability, and survival of an entire civilization.

---

## 📌 Overview

Digital Desi Dynasty is a full-stack autonomous civilization simulation built around an agent-based modelling approach.

Instead of controlling every individual manually, the system creates independent citizens (agents) that operate according to their attributes, needs, occupations, and environmental conditions.

Every citizen contributes to the civilization through different activities. Farmers produce food, workers gather resources, traders participate in economic interactions, and doctors provide healthcare.

As the simulation progresses, citizens experience resource shortages, health deterioration, reproduction, ageing, and mortality. These individual-level activities collectively influence the civilization's population and overall stability.

The project also includes an **Aid vs No-Aid Experiment**, allowing users to compare two independently controlled civilization simulations under different resource-assistance conditions.

---

## ✨ Key Features

### 1. Autonomous Citizen Simulation
- Individual citizens represented as autonomous agents.
- Independent movement and resource-seeking behaviour.
- Citizen attributes including age, gender, health, energy, wealth, and occupation.
- Agent behaviour influenced by individual conditions and environmental factors.

### 2. Occupation-Based Society

The simulation currently supports four primary occupations:

| Occupation | Responsibilities |
|---|---|
| 🌾 Farmer | Produces food for the civilization. |
| 🔨 Worker | Gathers resources. |
| 💰 Trader | Participates in economic interactions and energy-related trading. |
| 🏥 Doctor | Performs healthcare checkups and treatments. |

Each occupation contributes differently to the functioning and sustainability of the civilization.

### 3. Resource Management
- Food production and consumption.
- Resource gathering.
- Food supply monitoring.
- Hunger and food-shortage tracking.
- Resource-dependent citizen survival.

### 4. Population Lifecycle Simulation

The system models the complete lifecycle of citizens:

- Birth and population growth.
- Age progression.
- Life-stage classification.
- Health deterioration.
- Starvation and mortality.
- Natural ageing and death.
- Population decline and recovery.

**Life Stages**

| Stage | Age Range |
|---|---|
| Children | 0–12 years |
| Teenagers | 13–17 years |
| Adults | 18–59 years |
| Elderly | 60+ years |

### 5. Autonomous Reproduction
- Reproduction based on eligibility conditions.
- Partner proximity and gender compatibility.
- Health, energy, and feeding requirements.
- Reproduction probability and cooldown.
- Newborn citizens introduced into the simulation.

### 6. Healthcare and Survival
- Citizen health monitoring.
- Energy and health deterioration.
- Starvation-related mortality.
- Healthcare checkups and treatments.
- Tracking of different causes of death.

### 7. Civilization Stability Monitoring

The simulation monitors important population indicators:

- Total population.
- Births and deaths.
- Population growth rate.
- Natural and actual population change.
- Age distribution.
- Occupation distribution.
- Healthy and unhealthy citizens.
- Population trends and historical data.
- Critical population conditions and civilization collapse.

### 8. Real-Time Simulation

The frontend communicates with the backend through Socket.IO.

Simulation updates are delivered in real time, allowing the interface to display changing population information, agent activities, and civilization statistics without requiring manual page refreshes.

### 9. Aid vs No-Aid Experiment

A controlled experiment designed to explore the potential impact of external assistance on civilization survival.

**Aid Simulation**
- Receives selected resource assistance.
- Supports food and healthcare interventions.
- Allows targeted assistance through available experiment controls.

**No-Aid Simulation**
- Operates without external assistance.
- Depends on internal resource production and autonomous citizen activities.

Both simulations use consistent seeded initialization to support comparison.

Independent simulation engines and controls ensure that starting, stopping, or resetting one experiment does not unintentionally interrupt the other.

---

## 🧠 How the Simulation Works

The civilization operates through continuous simulation updates.

1. **Initialization:** The engine creates the virtual environment and initializes citizens with individual attributes.
2. **Autonomous Behaviour:** Citizens move, seek resources, and perform activities according to their occupations.
3. **Resource Production:** Farmers produce food while workers gather resources.
4. **Resource Consumption:** Citizens consume food at configured intervals.
5. **Survival:** Food shortages can cause energy and health deterioration, potentially leading to death.
6. **Reproduction:** Eligible citizens can reproduce when the required conditions are satisfied.
7. **Ageing:** Citizens progress through different life stages as simulation time advances.
8. **Population Dynamics:** Births, deaths, and other lifecycle activities influence population size.
9. **Civilization Monitoring:** The engine tracks population stability and critical conditions.
10. **Visualization:** Updated simulation information is communicated to the frontend through Socket.IO.

These interactions allow large-scale civilization behaviour to emerge from individual agent activities.

---

## 🏗️ System Architecture

The application follows a client-server architecture.

```text
                 DIGITAL DESI DYNASTY
                          |
              +-----------+-----------+
              |                       |
         FRONTEND                  BACKEND
          React.js                 Node.js
              |                       |
       Canvas Renderer          Express Server
              |                       |
       React State & UI          Simulation Engine
              |                       |
              |                 +-----+------+
              |                 |            |
              |             CivilAgent     Grid
              |                 |            |
              |                 +-----+------+
              |                       |
              +------ Socket.IO ------+
                      Real-Time
                   Communication
```

### Frontend
Responsible for:
- Rendering the simulation environment.
- Displaying moving citizens.
- Showing population and resource analytics.
- Providing simulation and experiment controls.
- Presenting live simulation events.

### Backend
Responsible for:
- Managing the simulation engine.
- Initializing and updating autonomous agents.
- Managing the grid environment.
- Processing resources and population lifecycle mechanics.
- Maintaining civilization statistics.
- Managing independent experiment simulations.

### Communication
Socket.IO enables real-time data exchange between the frontend and backend.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| JavaScript | Application and simulation logic |
| Node.js | Backend runtime |
| Express.js | Server and HTTP endpoints |
| Socket.IO | Real-time communication |
| HTML5 Canvas | Agent and world visualization |
| CSS | Interface styling |
| Git & GitHub | Version control |
| npm | Package management |

---

## 📂 Project Structure

```text
Digital-Desi-Dynasty/
│
├── backend/
│   ├── src/
│   │   ├── agents/
│   │   │   └── CivilAgent.js
│   │   │
│   │   ├── simulation/
│   │   │   ├── Engine.js
│   │   │   └── Grid.js
│   │   │
│   │   └── index.js
│   │
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CivilizationCanvas.js
│   │   │   └── ExperimentPanel.js
│   │   │
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.css
│   │   └── index.js
│   │
│   └── package.json
│
└── README.md
```

---

## ⚙️ Getting Started

Follow these instructions to run the project locally.

### Prerequisites

Make sure the following are installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- [Git](https://git-scm.com/)
- A code editor such as [Visual Studio Code](https://code.visualstudio.com/)

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd Digital-Desi-Dynasty
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Start the Backend

```bash
npm start
```

The backend should start on:

```text
http://localhost:4000
```

Expected terminal output:

```text
Backend running on port 4000
```

### 4. Install Frontend Dependencies

Open a second terminal from the project root:

```bash
cd frontend
npm install
```

### 5. Start the Frontend

```bash
npm start
```

The React application should open at:

```text
http://localhost:3000
```

**Important:** Keep both backend and frontend terminals running simultaneously for the application to work correctly.

The frontend connects to the backend through the Socket.IO connection configured in the application.

---

## 🔬 Simulation Configuration

The following are the currently implemented simulation parameters:

| Parameter | Configuration |
|---|---:|
| Initial agent population | 20 (default frontend setting) |
| Simulation grid | 20 × 20 |
| Random seed | 42 |
| Food consumption interval | 5 simulation steps |
| Food consumed per citizen | 1 unit |
| Farmer food production | 5 units per 5 steps |
| Ageing interval | 60 simulation steps |
| Natural lifespan threshold | 80 years |
| Reproduction interval | 10 simulation steps |
| Reproduction cooldown | 120 simulation steps |
| Reproduction probability | 75% |
| Reproduction radius | 10 grid units |
| Maximum population | 100 |

These parameters can be adjusted through the simulation configuration in the backend.

---

## 🧪 Experiments

### Aid vs No-Aid Comparison

The experiment evaluates how external assistance may influence civilization development and survival.

The two scenarios operate independently and use consistent seeded initialization to support comparison.

The experiment can be used to observe:

- Population growth and decline.
- Birth and mortality patterns.
- Resource availability.
- Effects of food assistance.
- Effects of healthcare interventions.
- Civilization stability under different conditions.

The objective is to understand how external intervention can affect a resource-dependent autonomous society.

---

## 🧩 Core Backend Components

| Component | Description |
|---|---|
| `Engine.js` | Controls simulation updates, agents, resources, and civilization state. |
| `CivilAgent.js` | Defines individual citizen attributes and autonomous behaviour. |
| `Grid.js` | Manages the simulation environment and agent positioning. |
| `index.js` | Initializes the backend server and Socket.IO communication. |

---

## 🧪 Testing

The project has been developed and validated incrementally.

The following areas have been tested during development:

- Backend initialization and execution.
- Frontend-backend Socket.IO connection.
- Autonomous citizen activities.
- Occupation-specific behaviour.
- Food production and consumption.
- Starvation and mortality.
- Citizen ageing and life-stage transitions.
- Reproduction eligibility and successful births.
- Population tracking and analytics.
- Independent simulation controls.
- Aid and resource-assistance mechanisms.

Final end-to-end testing should be performed after the latest frontend changes to verify all interface controls and real-time integration together.

---

## 🚀 Future Improvements

Potential enhancements include:

- More advanced AI-driven citizen decision-making.
- Expanded economic systems with currency and markets.
- Social relationships and family structures.
- Environmental conditions and natural disasters.
- More occupations and resource types.
- Advanced healthcare and demographic systems.
- Historical simulation playback.
- Exportable simulation reports and analytics.
- Larger civilization environments and scalability improvements.
- More experimental scenarios involving resource policies and interventions.

---

## 🎯 Project Vision

Digital Desi Dynasty aims to demonstrate how complex civilizations can emerge from simple individual behaviours and interconnected systems.

By combining autonomous agents, population dynamics, resource management, and controlled experimentation, the project provides an interactive environment for exploring the factors that influence the growth, stability, and survival of a society.

**A civilization is not controlled by one individual. It evolves through the actions of everyone within it.**

---

## 👩‍💻 Development

Built using a modular full-stack architecture with React.js, Node.js, Express.js, Socket.IO, and HTML5 Canvas.

**Digital Desi Dynasty — Simulating the lifecycle of an autonomous civilization.**
