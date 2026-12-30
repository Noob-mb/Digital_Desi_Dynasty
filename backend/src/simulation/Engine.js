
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
    this.totalFoodProduced = 0;
    this.totalFoodConsumed = 0;
    this.totalFoodShortages = 0;

    this.totalTrades = 0;
    this.totalTreatments = 0;
    this.totalCheckups = 0;

    this.foodSupply = 0;
    this.foodProductionInterval = 5;
    this.foodProductionAmount = 5;
    this.foodConsumptionInterval = 5;
    this.foodConsumptionAmount = 1;

    this.events = [];
    this.nextEventId = 1;

    this.initialPopulation = 20;
    this.isRunning = false;
    this.intervalId = null;
    this.tickRate = 1000;
    this.ageInterval = 60;
    this.nextAgentId = 1;
  }

  recordEvent(message) {
    const event = {
      id: this.nextEventId++,
      step: this.stepCount,
      message
    };

    this.events.push(event);

    if (this.events.length > 200) {
      this.events.shift();
    }

    return event;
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
    this.totalFoodProduced = 0;
    this.totalFoodConsumed = 0;
    this.totalFoodShortages = 0;

    this.totalTrades = 0;
    this.totalTreatments = 0;
    this.totalCheckups = 0;

    this.foodSupply = numAgents;

    this.events = [];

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

    this.recordEvent(
      `Civilization initialized with ${numAgents} citizens and ${this.foodSupply} starting food units.`
    );

    return this.getState();
  }

  spawnAgent() {
    const id = `agent_${this.nextAgentId++}`;
    const agent = new CivilAgent(id, this);

    this.agents.set(id, agent);
    this.grid.addAgent(agent);

    return agent;
  }

  removeDeadAgents() {
    for (const agent of this.agents.values()) {
      if (!agent.alive) {
        this.grid.removeAgent(agent);
        this.agents.delete(agent.id);
        this.totalDeaths++;
      }
    }
  }

  step() {
    this.stepCount++;

    for (const agent of Array.from(this.agents.values())) {
      if (!agent.alive) continue;
      agent.step();
    }

    this.removeDeadAgents();

    if (this.stepCount % this.foodProductionInterval === 0) {
      this.produceFood();
    }

    if (this.stepCount % this.foodConsumptionInterval === 0) {
      this.consumeFood();
    }

    // Remove citizens who died from starvation.
    this.removeDeadAgents();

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

    if (this.agents.size < 3) {
      const newAgent = this.spawnAgent();
      this.replenishmentCount++;

      this.recordEvent(
        `POPULATION: ${newAgent.name} joined the civilization through emergency replenishment.`
      );
    }

    return this.getState();
  }

  produceFood() {
    let foodProducedThisCycle = 0;

    for (const farmer of this.agents.values()) {
      if (!farmer.alive || farmer.occupation !== 'Farmer') {
        continue;
      }

      const actualProduction = this.foodProductionAmount;

      this.foodSupply += actualProduction;
      this.totalFoodProduced += actualProduction;
      foodProducedThisCycle += actualProduction;

      this.recordEvent(
        `FARMING: ${farmer.name} produced ${actualProduction} food. Total food supply: ${this.foodSupply}.`
      );
    }

    if (foodProducedThisCycle === 0) {
      this.recordEvent(
        'FARMING: No living farmers available. No food was produced.'
      );
    }
  }

  consumeFood() {
    let citizensFed = 0;
    let citizensHungry = 0;

    const hungryCitizens = [];

    for (const agent of this.agents.values()) {
      if (!agent.alive) continue;

      if (this.foodSupply >= this.foodConsumptionAmount) {
        this.foodSupply -= this.foodConsumptionAmount;

        agent.receiveFood();

        citizensFed++;
        this.totalFoodConsumed += this.foodConsumptionAmount;
      } else {
        agent.experienceFoodShortage();

        citizensHungry++;
        hungryCitizens.push(agent.name);
        this.totalFoodShortages++;
      }
    }

    this.recordEvent(
      `FOOD: ${citizensFed} citizens received food. ${citizensHungry} citizens could not receive food. Food consumed: ${citizensFed * this.foodConsumptionAmount}. Remaining food: ${this.foodSupply}.`
    );

    if (hungryCitizens.length > 0) {
      this.recordEvent(
        `FOOD SHORTAGE: Citizens without food: ${hungryCitizens.join(', ')}.`
      );
    }
  }

  start(io) {
    if (this.isRunning) return;

    this.isRunning = true;

    this.recordEvent('Simulation started.');

    this.intervalId = setInterval(() => {
      this.step();

      if (io) {
        const state = this.getState();

        io.emit('simulation-state', state);
        io.emit('simulationState', state);
      }
    }, this.tickRate);
  }

  stop() {
    if (this.isRunning) {
      this.recordEvent('Simulation stopped.');
    }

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
    const safeAmount = Math.max(
      0,
      Math.min(100, Number(amount) || 0)
    );

    if (agentId) {
      const agent = this.agents.get(agentId);

      if (agent && agent.alive) {
        const previousEnergy = agent.energy;

        agent.energy = Math.min(
          100,
          agent.energy + safeAmount
        );

        this.recordEvent(
          `AID: ${agent.name} received ${agent.energy - previousEnergy} energy support.`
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

    this.recordEvent(
      `AID: All living citizens received up to ${safeAmount} energy support.`
    );

    return true;
  }

  getState() {
    const occupationCounts = {
      Farmer: 0,
      Trader: 0,
      Worker: 0,
      Doctor: 0
    };

    let healthyCitizens = 0;
    let childCitizens = 0;
    let adultCitizens = 0;
    let elderlyCitizens = 0;
    let unhealthyCitizens = 0;
    let fedCitizens = 0;
    let hungryCitizens = 0;

    for (const agent of this.agents.values()) {
      if (!agent.alive) continue;

      if (occupationCounts[agent.occupation] !== undefined) {
        occupationCounts[agent.occupation]++;
      }

      if (agent.health >= 90) {
        healthyCitizens++;
      } else {
        unhealthyCitizens++;
      }
      if (agent.ageGroup === 'Child') {
  childCitizens++;
} else if (agent.ageGroup === 'Adult') {
  adultCitizens++;
} else if (agent.ageGroup === 'Elderly') {
  elderlyCitizens++;
}

      if (agent.fed) {
        fedCitizens++;
      } else {
        hungryCitizens++;
      }
    }

    return {
      stepCount: this.stepCount,
      population: this.agents.size,

      totalDeaths: this.totalDeaths,
      replenishmentCount: this.replenishmentCount,

      totalResourcesGathered: this.totalResourcesGathered,

      totalFoodProduced: this.totalFoodProduced,
      totalFoodConsumed: this.totalFoodConsumed,
      totalFoodShortages: this.totalFoodShortages,
      foodSupply: this.foodSupply,

      fedCitizens,
      hungryCitizens,

      totalTrades: this.totalTrades,
      totalTreatments: this.totalTreatments,
      totalCheckups: this.totalCheckups,

      healthyCitizens,
      ageGroups: {
  children: childCitizens,
  adults: adultCitizens,
  elderly: elderlyCitizens
},
      unhealthyCitizens,

      occupationCounts,

      isRunning: this.isRunning,

      gridSize: {
        width: this.grid.width,
        height: this.grid.height
      },

      agents: Array.from(this.agents.values()).map(
        agent => agent.getState()
      ),

      resources: Object.fromEntries(this.resources),

      events: [...this.events]
    };
  }
}