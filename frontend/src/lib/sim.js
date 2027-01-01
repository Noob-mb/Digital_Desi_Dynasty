export const OCCUPATIONS = {
  Farmer: { color: '#fbbf24', label: 'Farmer', shape: 'circle' },
  Trader: { color: '#a78bfa', label: 'Trader', shape: 'diamond' },
  Worker: { color: '#22d3ee', label: 'Worker', shape: 'square' },
  Doctor: { color: '#fb7185', label: 'Doctor', shape: 'cross' },
  None: { color: '#94a3b8', label: 'Unassigned', shape: 'circle' }
};

export function occupationStyle(occupation) {
  return OCCUPATIONS[occupation] || OCCUPATIONS.None;
}

export const STATUS_META = {
  Growing: {
    color: '#34d399',
    description: 'Population is increasing. The civilization is expanding.'
  },
  Stable: {
    color: '#22d3ee',
    description: 'Population is relatively stable.'
  },
  Declining: {
    color: '#f59e0b',
    description: 'Population is decreasing. Survival conditions need attention.'
  },
  Critical: {
    color: '#f43f5e',
    description: 'Population has reached a critical level. Collapse is a risk.'
  },
  Recovering: {
    color: '#a78bfa',
    description: 'Population is increasing after entering a critical phase.'
  },
  Collapsed: {
    color: '#be123c',
    description: 'No surviving citizens remain. The civilization has collapsed.'
  }
};

export function statusMeta(status) {
  return (
    STATUS_META[status] || {
      color: '#64748b',
      description: 'Waiting for civilization data...'
    }
  );
}

export function calculateAgeGroup(age) {
  const numericAge = Number(age);

  if (!Number.isFinite(numericAge)) return 'Unknown';
  if (numericAge <= 12) return 'Child';
  if (numericAge <= 17) return 'Teenager';
  if (numericAge <= 59) return 'Adult';

  return 'Elderly';
}

export function aliveAgents(state) {
  return (state?.agents || []).filter(agent => agent.alive);
}

export function average(values) {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function formatNumber(value, digits = 0) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return numeric.toLocaleString(undefined, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0
  });
}

export function signed(value) {
  const numeric = Number(value) || 0;
  return `${numeric > 0 ? '+' : ''}${formatNumber(numeric, 2)}`;
}

// Categories are derived from the message prefixes the backend already emits.
export const EVENT_TYPES = {
  birth: { label: 'Birth', color: '#34d399' },
  death: { label: 'Death', color: '#f43f5e' },
  starvation: { label: 'Starvation', color: '#fb923c' },
  food: { label: 'Food', color: '#fbbf24' },
  farming: { label: 'Farming', color: '#facc15' },
  gathering: { label: 'Gathering', color: '#22d3ee' },
  trade: { label: 'Trade', color: '#a78bfa' },
  checkup: { label: 'Checkup', color: '#f9a8d4' },
  treatment: { label: 'Treatment', color: '#fb7185' },
  health: { label: 'Health', color: '#f472b6' },
  reproduction: { label: 'Reproduction', color: '#c084fc' },
  ageing: { label: 'Ageing', color: '#94a3b8' },
  occupation: { label: 'Occupation', color: '#67e8f9' },
  aid: { label: 'External Aid', color: '#2dd4bf' },
  civilization: { label: 'Civilization', color: '#e2e8f0' },
  system: { label: 'System', color: '#64748b' }
};

const EVENT_PREFIXES = [
  ['FOOD SHORTAGE', 'starvation'],
  ['STARVATION', 'starvation'],
  ['FOOD', 'food'],
  ['FARMING', 'farming'],
  ['WORKER', 'gathering'],
  ['TRADE', 'trade'],
  ['CHECKUP', 'checkup'],
  ['TREATMENT', 'treatment'],
  ['MEDICAL UPDATE', 'treatment'],
  ['EXTERNAL', 'aid'],
  ['AID', 'aid'],
  ['HEALTH', 'health'],
  ['REPRODUCTION', 'reproduction'],
  ['BIRTH', 'birth'],
  ['AGEING', 'ageing'],
  ['LIFE STAGE', 'ageing'],
  ['NATURAL DEATH', 'death'],
  ['DEATH', 'death'],
  ['CIVILIZATION', 'civilization'],
  ['NO-AID EXPERIMENT', 'civilization'],
  ['OCCUPATION', 'occupation']
];

export function classifyEvent(message = '') {
  const text = String(message).toUpperCase();
  const match = EVENT_PREFIXES.find(([prefix]) => text.startsWith(prefix));
  return match ? match[1] : 'system';
}

export function splitEventMessage(message = '') {
  const text = String(message);
  const index = text.indexOf(':');
  if (index > 0 && index < 30 && text.slice(0, index) === text.slice(0, index).toUpperCase()) {
    return { tag: text.slice(0, index), body: text.slice(index + 1).trim() };
  }
  return { tag: null, body: text };
}

export function citizenStatus(agent) {
  if (!agent) return 'Unknown';
  if (agent.alive === false) return 'Deceased';
  if ((agent.health ?? 100) < 40) return 'Critical health';
  if (!agent.fed) return 'Hungry';
  if ((agent.energy ?? 100) < 25) return 'Exhausted';
  if ((agent.health ?? 100) < 90) return 'Unwell';
  return 'Thriving';
}
