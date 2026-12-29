
export default class CivilAgent {
  constructor(id, engine) {
    this.id = id;
    this.engine = engine;

    // 1. Citizen Identity
    this.name = `Citizen-${id.split('_')[1]}`;

    // 2. Citizen Occupation
    const occupations = [
      'Farmer', 'Farmer', 'Farmer', 'Farmer', 'Farmer',
      'Trader', 'Trader', 'Trader', 'Trader',
      'Worker', 'Worker', 'Worker', 'Worker',
      'Worker', 'Worker', 'Worker', 'Worker',
      'Doctor', 'Doctor', 'Doctor'
    ];

    const citizenNumber = Number(id.split('_')[1]);

    this.occupation =
      occupations[(citizenNumber - 1) % occupations.length];

    // 3. Citizen Attributes
    this.energy = 100;
    this.wealth = 0;
    this.health = 100;
    this.alive = true;

    this.age = 0;
    this.stepCount = 0;

    // 4. Initial Position
    this.x = Math.floor(Math.random() * engine.grid.width);
    this.y = Math.floor(Math.random() * engine.grid.height);
  }

  // 5. Main Autonomous Behaviour
  step() {
    if (!this.alive) return;

    this.age++;
    this.stepCount++;

    // Movement decision
    const currentKey = `${this.x},${this.y}`;
    const currentResource =
      this.engine.resources.get(currentKey) || 0;

    if (currentResource > 0) {
      // Stay and collect resources
    } else if (this.energy < 60) {
      this.moveTowardsResource();
    } else {
      this.randomMove();
    }

    // Energy consumption
    this.energy = Math.max(0, this.energy - 5);

    // Resource collection
    const key = `${this.x},${this.y}`;
    const available = this.engine.resources.get(key) || 0;

    if (available > 0) {
      const needed = Math.ceil((100 - this.energy) / 2);
      const collected = Math.min(available, needed, 10);

      if (collected > 0) {
        this.engine.resources.set(key, available - collected);

        this.wealth += collected;
        this.engine.totalResourcesGathered += collected;

        this.energy = Math.min(
          100,
          this.energy + collected * 2
        );
      }
    }

    // Survival check
    if (this.energy <= 0) {
      this.energy = 0;
      this.alive = false;
    }
  }

  // 6. Random Movement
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

  // 7. Intelligent Resource Seeking
  moveTowardsResource() {
    let nearestResource = null;
    let minDistance = Infinity;

    for (const [key, amount] of this.engine.resources.entries()) {
      if (amount <= 0) continue;

      const [resourceX, resourceY] = key.split(',').map(Number);

      const dx = resourceX - this.x;
      const dy = resourceY - this.y;

      const distance = Math.max(
        Math.abs(dx),
        Math.abs(dy)
      );

      if (distance < minDistance) {
        minDistance = distance;

        nearestResource = {
          x: resourceX,
          y: resourceY
        };
      }
    }

    // If resources are unavailable, move randomly
    if (!nearestResource) {
      this.randomMove();
      return;
    }

    // Move towards nearest resource
    const moveX = Math.sign(nearestResource.x - this.x);
    const moveY = Math.sign(nearestResource.y - this.y);

    this.engine.grid.moveAgent(
      this,
      this.x + moveX,
      this.y + moveY
    );
  }

  // 8. Trading Behaviour (to be activated in next task)
  trade() {
    const partners = this.engine.grid
      .getAgentsAt(this.x, this.y)
      .filter(agent =>
        agent.id !== this.id &&
        agent.alive
      );

    const partner = partners.find(
      agent => agent.wealth >= 5
    );

    if (partner && this.wealth > 0) {
      partner.wealth -= 5;
      this.wealth += 5;
    }
  }

  // 9. Citizen State
  getState() {
    return {
      id: this.id,
      name: this.name,
      occupation: this.occupation,

      x: this.x,
      y: this.y,

      energy: this.energy,
      health: this.health,
      wealth: this.wealth,

      alive: this.alive,
      age: this.age,
      stepCount: this.stepCount
    };
  }
}
