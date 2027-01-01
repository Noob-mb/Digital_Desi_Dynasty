import React from 'react';
import { X, Crosshair, Skull } from 'lucide-react';
import { Meter } from './ui';
import {
  calculateAgeGroup,
  citizenStatus,
  formatNumber,
  occupationStyle
} from '../lib/sim';

function toneFor(value) {
  if (value > 60) return 'var(--good)';
  if (value > 30) return 'var(--warn)';
  return 'var(--danger)';
}

function CitizenProfile({ agent, onClose, onLocate }) {
  if (!agent) return null;

  const style = occupationStyle(agent.occupation);
  const status = citizenStatus(agent);
  const ageGroup = agent.ageGroup || calculateAgeGroup(agent.age);
  const alive = agent.alive !== false;

  return (
    <article className="citizen-profile" style={{ '--occ': style.color }}>
      <header className="citizen-profile-head">
        <span className={`occ-glyph occ-${style.shape}`} aria-hidden="true" />
        <div className="citizen-profile-name">
          <h3>{agent.name || agent.id}</h3>
          <span>
            {agent.id} · {style.label}
            {agent.sex ? ` · ${agent.sex}` : ''}
          </span>
        </div>
        {onClose && (
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close citizen profile">
            <X size={16} />
          </button>
        )}
      </header>

      <div className={`citizen-status ${alive ? '' : 'is-dead'}`}>
        {!alive && <Skull size={14} aria-hidden="true" />}
        <span>{status}</span>
        {!alive && agent.diedAtStep != null && <em>Cycle {agent.diedAtStep}</em>}
      </div>

      <dl className="citizen-facts">
        <div>
          <dt>Age</dt>
          <dd>{Number.isFinite(Number(agent.age)) ? agent.age : 'N/A'}</dd>
        </div>
        <div>
          <dt>Age group</dt>
          <dd>{ageGroup}</dd>
        </div>
        <div>
          <dt>Wealth</dt>
          <dd>{formatNumber(agent.wealth ?? 0)}</dd>
        </div>
        <div>
          <dt>Fed</dt>
          <dd>{agent.fed === false ? 'Hungry' : 'Yes'}</dd>
        </div>
        <div>
          <dt>Position</dt>
          <dd>
            {agent.x}, {agent.y}
          </dd>
        </div>
        <div>
          <dt>Hungry cycles</dt>
          <dd>{agent.consecutiveHungryCycles ?? 0}</dd>
        </div>
      </dl>

      <div className="citizen-meters">
        <Meter label="Health" value={agent.health ?? 0} tone={toneFor(agent.health ?? 0)} />
        <Meter label="Energy" value={agent.energy ?? 0} tone={toneFor(agent.energy ?? 0)} />
        <Meter
          label="Progress to next birthday"
          value={agent.ageProgress ?? 0}
          max={60}
          tone="var(--violet)"
          showValue={false}
        />
      </div>

      {!alive && agent.deathNote && <p className="citizen-note">{agent.deathNote}</p>}

      {onLocate && alive && (
        <button type="button" className="btn btn-ghost btn-block" onClick={() => onLocate(agent.id)}>
          <Crosshair size={16} aria-hidden="true" />
          Locate in world
        </button>
      )}
    </article>
  );
}

export default CitizenProfile;
