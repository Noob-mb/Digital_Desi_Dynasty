
import Grid from './Grid.js';
import CivilAgent from '../agents/CivilAgent.js';

export default class Engine {
  constructor(width = 20, height = 20) {
    this.grid = new Grid(width, height);
    this.agents = new Map();
    this.resources = new Map();

    // Simulation statistics
    this.stepCount = 0;
    this.totalDeaths = 0;
    this.replenishmentCount = 0;
    this.totalResourcesGathered = 0;
    this.totalFoodProduced = 0;
    this.totalTrades = 0;

    // Farmer production settings
    this.foodProductionInterval = 5;
    this.foodProductionAmount = 5;

    this.initialPopulation = 20;
    this.isRunning = false;
    this.intervalId = null;
    this.tickRate = 1000;
    this.nextAgentId = 1;
  }

  // 1. Initialize Civilization
  initialize(numAgents = 20) {
    this.stop();

    this.grid.clear();
    this.agents.clear();
    this.resources.clear();

    this.stepCount = 0;
    this.totalDeaths = 0;
    this.replenishmentCount = 0;
    this.totalResourcesGathered = 0;
    this.totalFoodProduced = 0;
    this.totalTrades = 0;

    this.nextAgentId = 1;
    this.initialPopulation = numAgents;

    // Generate initial resources
    for (let x = 0; x < this.grid.width; x++) {
      for (let y = 0; y < this.grid.height; y++) {
        if (Math.random() < 0.15) {
          this.resources.set(
            `${x},${y}`,
            Math.floor(Math.random() * 41) + 10
          );
        }
      }
    }

    // Spawn citizens
    for (let i = 0; i < numAgents; i++) {
      this.spawnAgent();
    }

    return this.getState();
  }

  // 2. Spawn Citizen
  spawnAgent() {
    const id = `agent_${this.nextAgentId++}`;
    const agent = new CivilAgent(id, this);

    this.agents.set(id, agent);
    this.grid.addAgent(agent);

    return agent;
  }

  // 3. Main Simulation Step
  step() {
    this.stepCount++;

    // Update all living citizens
    for (const agent of Array.from(this.agents.values())) {
      if (!agent.alive) continue;

      agent.step();

      if (!agent.alive) {
        this.grid.removeAgent(agent);
        this.agents.delete(agent.id);
        this.totalDeaths++;
      }
    }

    // Farmer food production every 5 steps
    if (this.stepCount % this.foodProductionInterval === 0) {
      this.produceFood();
    }

    // Natural resource regeneration every 5 steps
    if (this.stepCount % 5 === 0) {
      for (const [key, amount] of this.resources.entries()) {
        if (amount < 100) {
          this.resources.set(
            key,
            Math.min(100, amount + 2)
          );
        }
      }
    }

    // Emergency population replenishment
    if (this.agents.size < 3) {
      this.spawnAgent();
      this.replenishmentCount++;
    }

    return this.getState();
  }

  // 4. Farmer Food Production
  produceFood() {
    for (const farmer of this.agents.values()) {
      if (!farmer.alive || farmer.occupation !== 'Farmer') {
        continue;
      }

      const key = `${farmer.x},${farmer.y}`;
      const currentAmount = this.resources.get(key) || 0;

      const actualProduction = Math.min(
        this.foodProductionAmount,
        100 - currentAmount
      );

      if (actualProduction > 0) {
        this.resources.set(
          key,
          currentAmount + actualProduction
        );

        this.totalFoodProduced += actualProduction;
      }
    }
  }

  // 5. Start Simulation
  start(io) {
    if (this.isRunning) return;

    this.isRunning = true;

    this.intervalId = setInterval(() => {
      this.step();

      if (io) {
        const state = this.getState();

        io.emit('simulation-state', state);
        io.emit('simulationState', state);
      }
    }, this.tickRate);
  }

  // 6. Stop Simulation
  stop() {
    this.isRunning = false;

    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // 7. Reset Simulation
  reset() {
    this.stop();
    return this.initialize(this.initialPopulation);
  }

  // 8. Humanitarian Aid
  provideAid(agentId, amount = 25) {
    const safeAmount = Math.max(
      0,
      Math.min(100, Number(amount) || 0)
    );

    if (agentId) {
      const agent = this.agents.get(agentId);

      if (agent && agent.alive) {
        agent.energy = Math.min(
          100,
          agent.energy + safeAmount
        );

        return true;
      }

      return false;
    }

    for (const agent of this.agents.values()) {
      if (agent.alive) {
        agent.energy = Math.min(
          100,
          agent.energy + safeAmount
        );
      }
    }

    return true;
  }

  // 9. Get Complete Simulation State
  getState() {
    const occupationCounts = {
      Farmer: 0,
      Trader: 0,
      Worker: 0,
      Doctor: 0
    };

    for (const agent of this.agents.values()) {
      if (agent.alive && occupationCounts[agent.occupation] !== undefined) {
        occupationCounts[agent.occupation]++;
      }
    }

    return {
      stepCount: this.stepCount,
      population: this.agents.size,

      totalDeaths: this.totalDeaths,
      replenishmentCount: this.replenishmentCount,

      totalResourcesGathered: this.totalResourcesGathered,
      totalFoodProduced: this.totalFoodProduced,
      totalTrades: this.totalTrades,

      occupationCounts,

      isRunning: this.isRunning,

      gridSize: {
        width: this.grid.width,
        height: this.grid.height
      },

      agents: Array.from(this.agents.values()).map(
        agent => agent.getState()
      ),

      resources: Object.fromEntries(this.resources)
    };
  }
}
