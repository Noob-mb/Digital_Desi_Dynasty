import Grid from './Grid.js';
import CivilAgent from '../agents/CivilAgent.js';

export default class SimulationEngine {
  constructor(width=20, height=20) {
    this.grid = new Grid(width, height);
    this.agents = [];
    this.resources = new Map(); // key: "x,y", value: amount
    this.stepCount = 0;
  }


  initialize(numAgents=20) {
    // Create agents
    for (let i=0; i<numAgents; i++) {
      const agent = new CivilAgent(i, this);
      this.agents.push(agent);
      this.grid.addAgent(agent);
    }
    // Place random resources
    for (let x=0; x<this.grid.width; x++) {
      for (let y=0; y<this.grid.height; y++) {
        if (Math.random() < 0.3) {
          this.resources.set(`x,{x},x,{y}`, 50 + Math.floor(Math.random() * 100));
      }
    }
  }
}

  async step() {
  const shuffled = [...this.agents].sort(() => Math.random() - 0.5);
  await Promise.all(shuffled.map(agent => agent.step()));
  this.stepCount++;
  return this.getState();
}
getState() {
    return {
      stepCount: this.stepCount,
      agents: this.agents.map(a => ({
        id: a.id,
        x: a.x,
        y: a.y,
        energy: a.energy,
        wealth: a.wealth,
        alive: a.alive,
      })),
      resources: Object.fromEntries(this.resources),
    };
  }
}