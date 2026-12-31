
export default class CivilAgent {
  constructor(id, engine, options = {}) {
    this.id = id;
    this.engine = engine;
    this.name = `Citizen-${id.split('_')[1]}`;

    this.energy = 100;
    this.wealth = 0;
    this.health = 100;
    this.alive = true;
    this.deathCause = null;

    this.age = options.age ?? (Math.floor(Math.random() * 28) + 18);
    this.ageProgress = 0;
    this.lastAgeGroup = this.getAgeGroup();

    this.sex = options.sex || (
      Math.random() < 0.5 ? 'Female' : 'Male'
    );

    this.lastReproductionStep = -Infinity;
    this.parentIds = options.parentIds || [];

    this.stepCount = 0;
    this.fed = true;
    this.consecutiveHungryCycles = 0;

    this.lastTradeStep = -5;
    this.lastDoctorVisitStep = -5;

    this.x = options.x ?? Math.floor(Math.random() * engine.grid.width);
    this.y = options.y ?? Math.floor(Math.random() * engine.grid.height);

    // Children and teenagers do not receive occupations.
    this.occupation = null;

    if (this.age >= 18) {
      this.assignOccupation();
    }
  }

  assignOccupation() {
    if (this.occupation || this.age < 18) return;

    const occupations = [
      'Farmer', 'Farmer', 'Farmer', 'Farmer', 'Farmer',
      'Trader', 'Trader', 'Trader', 'Trader',
      'Worker', 'Worker', 'Worker', 'Worker',
      'Worker', 'Worker', 'Worker', 'Worker',
      'Doctor', 'Doctor', 'Doctor'
    ];

    const citizenNumber = Number(this.id.split('_')[1]);

    this.occupation =
      occupations[(citizenNumber - 1) % occupations.length];

    this.engine.recordEvent(
      `OCCUPATION: ${this.name} became a ${this.occupation} at age ${this.age}.`
    );
  }

  getAgeGroup() {
    if (this.age <= 12) return 'Child';
    if (this.age <= 17) return 'Teenager';
    if (this.age <= 59) return 'Adult';
    return 'Elderly';
  }

  updateAge() {
    this.ageProgress++;

    const ageInterval = this.engine.ageInterval || 60;

    if (this.ageProgress >= ageInterval) {
      this.ageProgress = 0;
      this.age++;

      const currentAgeGroup = this.getAgeGroup();

      if (this.age % 10 === 0) {
        this.engine.recordEvent(
          `AGEING: ${this.name} is now ${this.age} years old.`
        );
      }

      if (currentAgeGroup !== this.lastAgeGroup) {
        this.engine.recordEvent(
          `LIFE STAGE: ${this.name} transitioned from ${this.lastAgeGroup} to ${currentAgeGroup} at age ${this.age}.`
        );

        this.lastAgeGroup = currentAgeGroup;
      }

      // A citizen receives an occupation only on reaching 18.
      if (this.age === 18 && !this.occupation) {
        this.assignOccupation();
      }
    }

    if (this.age >= 80) {
      this.die('old age');
      return false;
    }

    return true;
  }

  step() {
    if (!this.alive) return;

    this.stepCount++;

    if (!this.updateAge()) return;

    const currentKey = `${this.x},${this.y}`;
    const currentResource =
      this.engine.resources.get(currentKey) || 0;

    if (currentResource <= 0 && this.energy < 60) {
      this.moveTowardsResource();
    } else if (currentResource <= 0) {
      this.randomMove();
    }

    // Reduced energy consumption to improve survival.
    this.energy = Math.max(0, this.energy - 1);

    const key = `${this.x},${this.y}`;
    const available = this.engine.resources.get(key) || 0;

    // Only adults with occupations can perform work.
    if (this.age >= 18 && this.occupation && available > 0) {
      const collectionLimit =
        this.occupation === 'Worker' ? 15 : 10;

      const collected = Math.min(available, collectionLimit);

      if (collected > 0) {
        this.engine.resources.set(key, available - collected);

        this.wealth += collected;
        this.engine.totalResourcesGathered += collected;

        this.energy = Math.min(
          100,
          this.energy + collected * 2
        );

        if (this.occupation === 'Worker') {
          this.engine.recordEvent(
            `WORKER: ${this.name} collected ${collected} resources. Total wealth: ${this.wealth}.`
          );
        }
      }
    }

    if (
      this.occupation === 'Trader' &&
      this.stepCount - this.lastTradeStep >= 5
    ) {
      this.trade();
    }

    if (
      this.occupation === 'Doctor' &&
      this.stepCount - this.lastDoctorVisitStep >= 5
    ) {
      this.checkNearbyCitizens();
    }

    // Health naturally deteriorates once per simulated year.
    if (this.stepCount % 60 === 0) {
      const previousHealth = this.health;
      this.health = Math.max(0, this.health - 1);

      this.engine.recordEvent(
        `HEALTH: ${this.name} (${this.occupation || 'No occupation'}) health decreased from ${previousHealth} to ${this.health}.`
      );
    }

    this.checkSurvival();
  }

  die(cause) {
    if (!this.alive) return;

    this.alive = false;
    this.deathCause = cause;

    if (cause === 'old age') {
      this.engine.recordEvent(
        `NATURAL DEATH: ${this.name} passed away at age ${this.age}.`
      );
    } else {
      this.engine.recordEvent(
        `DEATH: ${this.name} (${this.occupation || 'No occupation'}) died due to ${cause}.`
      );
    }
  }

  receiveFood() {
    this.fed = true;
    this.consecutiveHungryCycles = 0;
  }

  experienceFoodShortage() {
    if (!this.alive) return;

    this.fed = false;
    this.consecutiveHungryCycles++;

    const previousEnergy = this.energy;
    const previousHealth = this.health;

    // Food shortage still has consequences, but is less severe.
    this.energy = Math.max(0, this.energy - 5);
    this.health = Math.max(0, this.health - 2);

    this.engine.recordEvent(
      `STARVATION: ${this.name} missed a meal for ${this.consecutiveHungryCycles} consecutive cycle(s). Energy: ${previousEnergy} -> ${this.energy}. Health: ${previousHealth} -> ${this.health}.`
    );

    this.checkSurvival();
  }

  checkSurvival() {
    if (!this.alive) return;

    if (this.energy <= 0 || this.health <= 0) {
      this.energy = Math.max(0, this.energy);
      this.health = Math.max(0, this.health);

      let cause;

      if (!this.fed) {
        cause = 'starvation';
      } else if (this.health <= 0) {
        cause = 'health depletion';
      } else {
        cause = 'energy depletion';
      }

      this.die(cause);
    }
  }

  randomMove() {
    const directions = [
      [0, 1], [0, -1],
      [1, 0], [-1, 0],
      [1, 1], [-1, 1],
      [1, -1], [-1, -1]
    ];

    const [dx, dy] =
      directions[Math.floor(Math.random() * directions.length)];

    this.engine.grid.moveAgent(
      this,
      this.x + dx,
      this.y + dy
    );
  }

  moveTowardsResource() {
    let nearestResource = null;
    let minDistance = Infinity;

    for (const [key, amount] of this.engine.resources.entries()) {
      if (amount <= 0) continue;

      const [resourceX, resourceY] = key.split(',').map(Number);

      const distance = Math.max(
        Math.abs(resourceX - this.x),
        Math.abs(resourceY - this.y)
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestResource = {
          x: resourceX,
          y: resourceY
        };
      }
    }

    if (!nearestResource) {
      this.randomMove();
      return;
    }

    const moveX = Math.sign(nearestResource.x - this.x);
    const moveY = Math.sign(nearestResource.y - this.y);

    this.engine.grid.moveAgent(
      this,
      this.x + moveX,
      this.y + moveY
    );
  }

  trade() {
    if (
      this.occupation !== 'Trader' ||
      !this.alive ||
      this.age < 18
    ) {
      return false;
    }

    const partners = this.engine.grid
      .getAgentsAt(this.x, this.y)
      .filter(agent =>
        agent.id !== this.id &&
        agent.alive &&
        agent.age >= 18 &&
        agent.occupation !== 'Trader' &&
        agent.energy < 80 &&
        agent.wealth >= 3
      );

    if (partners.length === 0) return false;

    partners.sort((a, b) => a.energy - b.energy);

    const buyer = partners[0];
    const previousEnergy = buyer.energy;

    buyer.wealth -= 3;
    this.wealth += 3;
    buyer.energy = Math.min(100, buyer.energy + 10);

    this.lastTradeStep = this.stepCount;

    this.engine.totalTrades =
      (this.engine.totalTrades || 0) + 1;

    this.engine.recordEvent(
      `TRADE: ${this.name} sold energy support to ${buyer.name}. Payment: 3 wealth. Buyer's energy: ${previousEnergy} -> ${buyer.energy}.`
    );

    return true;
  }

  checkNearbyCitizens() {
    this.lastDoctorVisitStep = this.stepCount;

    if (
      this.occupation !== 'Doctor' ||
      !this.alive ||
      this.age < 18
    ) {
      return false;
    }

    const patients = Array.from(
      this.engine.agents.values()
    ).filter(agent => {
      if (
        agent.id === this.id ||
        !agent.alive ||
        (agent.fed && agent.health >= 100)
      ) {
        return false;
      }

      const distance = Math.max(
        Math.abs(agent.x - this.x),
        Math.abs(agent.y - this.y)
      );

      return distance <= 1;
    });

    if (patients.length === 0) return false;

    patients.sort((a, b) => {
      if (a.fed !== b.fed) {
        return Number(a.fed) - Number(b.fed);
      }

      return a.health - b.health;
    });

    const patient = patients[0];

    this.engine.totalCheckups++;

    this.engine.recordEvent(
      `CHECKUP: Doctor ${this.name} examined ${patient.name}. Health: ${patient.health}. Fed: ${patient.fed ? 'Yes' : 'No'}. Consecutive hungry cycles: ${patient.consecutiveHungryCycles}.`
    );

    if (patient.health >= 100) {
      this.engine.recordEvent(
        `MEDICAL UPDATE: ${patient.name} is hungry. Food is required to stop starvation.`
      );

      return true;
    }

    if (this.wealth < 2) {
      this.engine.recordEvent(
        `MEDICAL UPDATE: Doctor ${this.name} cannot treat ${patient.name} because the doctor does not have enough wealth.`
      );

      return true;
    }

    const previousHealth = patient.health;

    this.wealth -= 2;

    patient.health = Math.min(
      100,
      patient.health + 15
    );

    this.engine.totalTreatments++;

    this.engine.recordEvent(
      `TREATMENT: Doctor ${this.name} treated ${patient.name}. Health: ${previousHealth} -> ${patient.health}. Treatment cost: 2 wealth.`
    );

    return true;
  }

  getState() {
    return {
      id: this.id,
      name: this.name,
      occupation: this.occupation || 'None',

      x: this.x,
      y: this.y,

      energy: this.energy,
      health: this.health,
      wealth: this.wealth,

      alive: this.alive,
      deathCause: this.deathCause,

      age: this.age,
      ageProgress: this.ageProgress,
      ageGroup: this.getAgeGroup(),

      sex: this.sex,
      parentIds: this.parentIds,

      stepCount: this.stepCount,

      fed: this.fed,
      consecutiveHungryCycles: this.consecutiveHungryCycles
    };
  }
}
