// Simple 2D grid using a Map for sparse storage
export default class Grid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = new Map(); // key: "x,y", value: array of agents (or resources)
  }

  addAgent(agent) {
    const key = `agent.x,{agent.x},agent.x,{agent.y}`;
    if (!this.cells.has(key)) this.cells.set(key, []);
    this.cells.get(key).push(agent);
  }

  getAgentsAt(x, y) {
    return this.cells.get(`x,{x},x,{y}`) || [];
  }

  moveAgent(agent, newX, newY) {
    // Remove old position
    const oldKey = `agent.x,{agent.x},agent.x,{agent.y}`;
    const oldList = this.cells.get(oldKey);
    if (oldList) {
      const idx = oldList.indexOf(agent);
      if (idx !== -1) oldList.splice(idx, 1);
    }
    // Add new position
    agent.x = newX;
    agent.y = newY;
    const newKey = `newX,{newX},newX,{newY}`;
    if (!this.cells.has(newKey)) this.cells.set(newKey, []);
    this.cells.get(newKey).push(agent);
  }
}
