
import Grid from './Grid.js';
import CivilAgent from '../agents/CivilAgent.js';

export default class Engine {
  constructor(width = 20, height = 20) {
    this.grid = new Grid(width, height);
    this.agents = new Map();
    this.resources = new Map();

    this.stepCount = 0;
    this.totalDeaths = 0;
    this.replenishmentCount = 0;
    this.totalResourcesGathered = 0;

    this.initialPopulation = 20;
    this.isRunning = false;
    this.intervalId = null;
    this.tickRate = 1000;
    this.nextAgentId = 1;
  }

  initialize(numAgents = 20) {
    this.stop();

    this.grid.clear();
    this.agents.clear();
    this.resources.clear();

    this.stepCount = 0;
    this.totalDeaths = 0;
    this.replenishmentCount = 0;
    this.totalResourcesGathered = 0;
    this.nextAgentId = 1;
    this.initialPopulation = numAgents;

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

    for (let i = 0; i < numAgents; i++) {
      this.spawnAgent();
    }

    return this.getState();
  }

  spawnAgent() {
    const id = `agent_${this.nextAgentId++}`;
    const agent = new CivilAgent(id, this);

    this.agents.set(id, agent);
    this.grid.addAgent(agent);

    return agent;
  }

  step() {
    this.stepCount++;

    for (const agent of Array.from(this.agents.values())) {
      if (!agent.alive) continue;

      agent.step();

      if (!agent.alive) {
        this.grid.removeAgent(agent);
        this.agents.delete(agent.id);
        this.totalDeaths++;
      }
    }

    // Resource regeneration every 5 simulation steps.
    if (this.stepCount % 5 === 0) {
      for (const [key, amount] of this.resources.entries()) {
        if (amount < 100) {
          this.resources.set(key, Math.min(100, amount + 2));
        }
      }
    }

    // Emergency population replenishment, not reproduction.
    if (this.agents.size < 3) {
      this.spawnAgent();
      this.replenishmentCount++;
    }

    return this.getState();
  }

  start(io) {
    if (this.isRunning) return;

    this.isRunning = true;

    this.intervalId = setInterval(() => {
      this.step();

      if (io) {
        io.emit('simulation-state', this.getState());
        io.emit('simulationState', this.getState());
      }
    }, this.tickRate);
  }

  stop() {
    this.isRunning = false;

    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  reset() {
    this.stop();
    return this.initialize(this.initialPopulation);
  }

  provideAid(agentId, amount = 25) {
    const safeAmount = Math.max(0, Math.min(100, Number(amount) || 0));

    if (agentId) {
      const agent = this.agents.get(agentId);

      if (agent && agent.alive) {
        agent.energy = Math.min(100, agent.energy + safeAmount);
        return true;
      }

      return false;
    }

    for (const agent of this.agents.values()) {
      if (agent.alive) {
        agent.energy = Math.min(100, agent.energy + safeAmount);
      }
    }

    return true;
  }

  getState() {
    return {
      stepCount: this.stepCount,
      population: this.agents.size,
      totalDeaths: this.totalDeaths,
      replenishmentCount: this.replenishmentCount,
      totalResourcesGathered: this.totalResourcesGathered,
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
