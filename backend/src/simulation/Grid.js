
export default class Grid {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.cells = new Map();
  }

  getKey(x, y) {
    return `${x},${y}`;
  }

  addAgent(agent, x = agent.x, y = agent.y) {
    agent.x = x;
    agent.y = y;

    const key = this.getKey(x, y);

    if (!this.cells.has(key)) {
      this.cells.set(key, new Set());
    }

    this.cells.get(key).add(agent);
  }

  removeAgent(agent) {
    const key = this.getKey(agent.x, agent.y);
    const cell = this.cells.get(key);

    if (cell) {
      cell.delete(agent);

      if (cell.size === 0) {
        this.cells.delete(key);
      }
    }
  }

  moveAgent(agent, newX, newY) {
    newX = Math.max(0, Math.min(this.width - 1, newX));
    newY = Math.max(0, Math.min(this.height - 1, newY));

    if (agent.x === newX && agent.y === newY) return;

    this.removeAgent(agent);
    this.addAgent(agent, newX, newY);
  }

  getAgentsAt(x, y) {
    return Array.from(this.cells.get(this.getKey(x, y)) || []);
  }

  clear() {
    this.cells.clear();
  }
}
