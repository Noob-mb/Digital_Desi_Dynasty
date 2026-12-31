
import Grid from './Grid.js';
import CivilAgent from '../agents/CivilAgent.js';

export default class Engine {
  constructor(width = 20, height = 20) {
    this.grid = new Grid(width, height);
    this.agents = new Map();
    this.resources = new Map();

    this.stepCount = 0;

    this.totalDeaths = 0;
    this.totalNaturalDeaths = 0;
    this.totalStarvationDeaths = 0;
    this.totalEnergyDeaths = 0;
    this.totalHealthDeaths = 0;

    this.totalBirths = 0;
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

    this.reproductionInterval = 10;
    this.reproductionCooldown = 120;
    this.reproductionChance = 0.75;
    this.reproductionRadius = 20;
    this.maxPopulation = 100;

    this.reproductionStats = {
      eligibleMales: 0,
      eligibleFemales: 0,
      oppositeSexPairs: 0,
      nearbyPairs: 0,
      attempts: 0,
      failedAttempts: 0,
      successfulBirths: 0
    };

    this.initialPopulation = 20;

    // Population history: one snapshot every five simulation steps.
    this.populationHistory = [];
    this.populationHistoryInterval = 5;
    this.maxPopulationHistory = 60;

    this.events = [];
    this.nextEventId = 1;

    this.isRunning = false;
    this.intervalId = null;
    this.tickRate = 1000;

    // 60 simulation steps = 1 simulated year.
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
    this.totalNaturalDeaths = 0;
    this.totalStarvationDeaths = 0;
    this.totalEnergyDeaths = 0;
    this.totalHealthDeaths = 0;

    this.totalBirths = 0;
    this.replenishmentCount = 0;

    this.totalResourcesGathered = 0;
    this.totalFoodProduced = 0;
    this.totalFoodConsumed = 0;
    this.totalFoodShortages = 0;

    this.totalTrades = 0;
    this.totalTreatments = 0;
    this.totalCheckups = 0;

    this.reproductionStats = {
      eligibleMales: 0,
      eligibleFemales: 0,
      oppositeSexPairs: 0,
      nearbyPairs: 0,
      attempts: 0,
      failedAttempts: 0,
      successfulBirths: 0
    };

    this.foodSupply = numAgents;

    this.events = [];
    this.nextEventId = 1;

    this.nextAgentId = 1;
    this.initialPopulation = numAgents;

    this.populationHistory = [];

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

    // Start with approximately balanced sexes.
    for (let i = 0; i < numAgents; i++) {
      const sex = i % 2 === 0 ? 'Female' : 'Male';
      this.spawnAgent({ sex });
    }

    this.recordPopulationSnapshot();

    this.recordEvent(
      `Civilization initialized with ${numAgents} citizens, balanced initial sex distribution, and ${this.foodSupply} starting food units.`
    );

    return this.getState();
  }

  spawnAgent(options = {}) {
    const id = `agent_${this.nextAgentId++}`;

    const agent = new CivilAgent(id, this, options);

    this.agents.set(id, agent);
    this.grid.addAgent(agent);

    return agent;
  }

  removeDeadAgents() {
    for (const agent of Array.from(this.agents.values())) {
      if (!agent.alive) {
        this.totalDeaths++;

        if (agent.deathCause === 'old age') {
          this.totalNaturalDeaths++;
        } else if (agent.deathCause === 'starvation') {
          this.totalStarvationDeaths++;
        } else if (agent.deathCause === 'energy depletion') {
          this.totalEnergyDeaths++;
        } else if (agent.deathCause === 'health depletion') {
          this.totalHealthDeaths++;
        }

        this.grid.removeAgent(agent);
        this.agents.delete(agent.id);
      }
    }
  }

  // Save population data for the population trend chart.
  recordPopulationSnapshot() {
    const snapshot = {
      step: this.stepCount,
      population: this.agents.size,
      births: this.totalBirths,
      deaths: this.totalDeaths,
      replenishments: this.replenishmentCount
    };

    const lastSnapshot =
      this.populationHistory[this.populationHistory.length - 1];

    // Update an existing snapshot instead of duplicating its step.
    if (lastSnapshot && lastSnapshot.step === this.stepCount) {
      this.populationHistory[
        this.populationHistory.length - 1
      ] = snapshot;

      return;
    }

    this.populationHistory.push(snapshot);

    if (this.populationHistory.length > this.maxPopulationHistory) {
      this.populationHistory.shift();
    }
  }

  getPopulationMetrics() {
    const currentPopulation = this.agents.size;

    const actualPopulationChange =
      currentPopulation - this.initialPopulation;

    const naturalPopulationChange =
      this.totalBirths - this.totalDeaths;

    const populationGrowthRate =
      this.initialPopulation > 0
        ? (actualPopulationChange / this.initialPopulation) * 100
        : 0;

    let populationStatus = 'Stable';

    if (actualPopulationChange > 0) {
      populationStatus = 'Growing';
    } else if (actualPopulationChange < 0) {
      populationStatus = 'Declining';
    }

    const historyLength = this.populationHistory.length;

    let recentPopulationChange = 0;
    let populationTrend = 'Stable';

    if (historyLength >= 2) {
      const latest =
        this.populationHistory[historyLength - 1];

      const previous =
        this.populationHistory[historyLength - 2];

      recentPopulationChange =
        latest.population - previous.population;

      if (recentPopulationChange > 0) {
        populationTrend = 'Growing';
      } else if (recentPopulationChange < 0) {
        populationTrend = 'Declining';
      }
    }

    return {
      initialPopulation: this.initialPopulation,
      currentPopulation,

      totalBirths: this.totalBirths,
      totalDeaths: this.totalDeaths,
      replenishmentCount: this.replenishmentCount,

      actualPopulationChange,
      naturalPopulationChange,
      populationGrowthRate: Number(
        populationGrowthRate.toFixed(2)
      ),

      populationStatus,
      recentPopulationChange,
      populationTrend
    };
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

    this.removeDeadAgents();

    // Natural resource regeneration.
    if (this.stepCount % 5 === 0) {
      for (const [key, amount] of this.resources.entries()) {
        if (amount < 100) {
          this.resources.set(key, Math.min(100, amount + 2));
        }
      }
    }

    if (this.stepCount % this.reproductionInterval === 0) {
      this.processReproduction();
    }

    // Emergency replenishment is tracked separately from births.
    if (this.agents.size < 3) {
      const newAgent = this.spawnAgent({ age: 18 });

      this.replenishmentCount++;

      this.recordEvent(
        `POPULATION: ${newAgent.name} joined through emergency replenishment. Replenishments: ${this.replenishmentCount}.`
      );
    }

    // Record the population after all events for this step.
    if (this.stepCount % this.populationHistoryInterval === 0) {
      this.recordPopulationSnapshot();
    }

    return this.getState();
  }

  processReproduction() {
    const eligibleCitizens = Array.from(
      this.agents.values()
    ).filter(agent =>
      agent.alive &&
      agent.age >= 18 &&
      agent.age <= 40 &&
      agent.health >= 70 &&
      agent.energy >= 50 &&
      agent.fed &&
      this.stepCount - agent.lastReproductionStep >=
        this.reproductionCooldown
    );

    const males = eligibleCitizens.filter(
      agent => agent.sex === 'Male'
    );

    const females = eligibleCitizens.filter(
      agent => agent.sex === 'Female'
    );

    let oppositeSexPairs = 0;
    let nearbyPairs = 0;

    for (const male of males) {
      for (const female of females) {
        oppositeSexPairs++;

        const distance = Math.max(
          Math.abs(male.x - female.x),
          Math.abs(male.y - female.y)
        );

        if (distance <= this.reproductionRadius) {
          nearbyPairs++;
        }
      }
    }

    this.reproductionStats.eligibleMales = males.length;
    this.reproductionStats.eligibleFemales = females.length;
    this.reproductionStats.oppositeSexPairs = oppositeSexPairs;
    this.reproductionStats.nearbyPairs = nearbyPairs;

    this.recordEvent(
      `REPRODUCTION CHECK: Eligible males: ${males.length}, eligible females: ${females.length}, opposite-sex pairs: ${oppositeSexPairs}, nearby pairs: ${nearbyPairs}.`
    );

    if (this.agents.size >= this.maxPopulation) {
      this.recordEvent(
        'REPRODUCTION: Maximum population limit reached.'
      );

      return;
    }

    const pairedCitizens = new Set();

    for (const citizen of eligibleCitizens) {
      if (
        pairedCitizens.has(citizen.id) ||
        this.agents.size >= this.maxPopulation
      ) {
        continue;
      }

      const potentialPartners = eligibleCitizens.filter(partner => {
        if (
          partner.id === citizen.id ||
          pairedCitizens.has(partner.id) ||
          partner.sex === citizen.sex
        ) {
          return false;
        }

        const distance = Math.max(
          Math.abs(partner.x - citizen.x),
          Math.abs(partner.y - citizen.y)
        );

        return distance <= this.reproductionRadius;
      });

      if (potentialPartners.length === 0) continue;

      const partner =
        potentialPartners[
          Math.floor(Math.random() * potentialPartners.length)
        ];

      pairedCitizens.add(citizen.id);
      pairedCitizens.add(partner.id);

      this.reproductionStats.attempts++;

      if (Math.random() > this.reproductionChance) {
        this.reproductionStats.failedAttempts++;

        this.recordEvent(
          `REPRODUCTION FAILED: ${citizen.name} and ${partner.name} did not produce a birth in this attempt.`
        );

        continue;
      }

      citizen.lastReproductionStep = this.stepCount;
      partner.lastReproductionStep = this.stepCount;

      const newborn = this.spawnAgent({
        age: 0,
        x: citizen.x,
        y: citizen.y,
        parentIds: [citizen.id, partner.id]
      });

      this.totalBirths++;
      this.reproductionStats.successfulBirths++;

      this.recordEvent(
        `BIRTH: ${newborn.name} was born to ${citizen.name} and ${partner.name}. Newborn age: 0 years. Population: ${this.agents.size}.`
      );
    }
  }

  produceFood() {
    let foodProducedThisCycle = 0;

    for (const farmer of this.agents.values()) {
      if (
        !farmer.alive ||
        farmer.age < 18 ||
        farmer.occupation !== 'Farmer'
      ) {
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
        'FARMING: No living adult farmers available. No food was produced.'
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

        if (!agent.alive) continue;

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
    let teenagerCitizens = 0;
    let adultCitizens = 0;
    let elderlyCitizens = 0;
    let unhealthyCitizens = 0;
    let fedCitizens = 0;
    let hungryCitizens = 0;

    for (const agent of this.agents.values()) {
      if (!agent.alive) continue;

      if (
        agent.occupation &&
        occupationCounts[agent.occupation] !== undefined
      ) {
        occupationCounts[agent.occupation]++;
      }

      if (agent.health >= 90) {
        healthyCitizens++;
      } else {
        unhealthyCitizens++;
      }

      const ageGroup = agent.getAgeGroup();

      if (ageGroup === 'Child') {
        childCitizens++;
      } else if (ageGroup === 'Teenager') {
        teenagerCitizens++;
      } else if (ageGroup === 'Adult') {
        adultCitizens++;
      } else if (ageGroup === 'Elderly') {
        elderlyCitizens++;
      }

      if (agent.fed) {
        fedCitizens++;
      } else {
        hungryCitizens++;
      }
    }

    const populationMetrics = this.getPopulationMetrics();

    return {
      stepCount: this.stepCount,
      population: this.agents.size,

      ...populationMetrics,

      totalNaturalDeaths: this.totalNaturalDeaths,
      totalStarvationDeaths: this.totalStarvationDeaths,
      totalEnergyDeaths: this.totalEnergyDeaths,
      totalHealthDeaths: this.totalHealthDeaths,

      reproductionStats: { ...this.reproductionStats },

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
      unhealthyCitizens,

      ageGroups: {
        children: childCitizens,
        teenagers: teenagerCitizens,
        adults: adultCitizens,
        elderly: elderlyCitizens
      },

      occupationCounts,

      populationHistory: this.populationHistory.map(
        snapshot => ({ ...snapshot })
      ),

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
