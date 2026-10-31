class CivilAgent {
  constructor(id, engine) {
    this.id = id;
    this.engine = engine;       // reference to simulation engine
    this.energy = 100;
    this.wealth = 0;
    this.x = Math.floor(Math.random() * engine.grid.width);
    this.y = Math.floor(Math.random() * engine.grid.height);
    this.alive = true;
    this.age = 0;
  }

  // Main step: agent ka ek "tick"
  step() {
    if (!this.alive) return;
    this.age++;
    this.energy--;   // har step mein energy ghatti hai
    if (this.energy <= 0) {
      this.alive = false;
      return;
    }

    // 1. Resource collection
    const resourcesHere = this.engine.resources.get(`this.x,{this.x},this.x,{this.y}`) || 0;
    if (resourcesHere > 0) {
      const collected = Math.min(resourcesHere, 10);
      this.engine.resources.set(`this.x,{this.x},this.x,{this.y}`, resourcesHere - collected);
      this.wealth += collected;
      this.energy += collected * 5; // eating se energy badhti hai
    }

    // 2. Decision-making (simple rules for now)
    if (this.energy < 30) {
      this.moveTowardsResource();
    } else if (this.wealth > 50) {
      this.trade();
    } else {
      this.randomMove();
    }
  }

  randomMove() {
    const dirs = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]];
    const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
    const newX = Math.max(0, Math.min(this.engine.grid.width-1, this.x+dx));
    const newY = Math.max(0, Math.min(this.engine.grid.height-1, this.y+dy));
    this.engine.grid.moveAgent(this, newX, newY);
  }

  trade() {
    // Find neighbor agents
    const neighbors = this.engine.grid.getAgentsAt(this.x, this.y)
      .filter(a => a.id !== this.id && a.alive);
    if (neighbors.length > 0) {
      const partner = neighbors[0];
      // Simple trade: give 5 wealth, get 10 energy
      if (partner.wealth >= 5) {
        partner.wealth -= 5;
        this.wealth += 5;
        this.energy += 10;
      }
    }
  }

  moveTowardsResource() {
    // Simple: move randomly but bias towards nearby resource (omitted for brevity)
    this.randomMove();
  }
}

export default CivilAgent;
