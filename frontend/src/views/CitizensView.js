import React, { useMemo, useState } from 'react';
import { Search, IdCard, Radio } from 'lucide-react';
import CitizenProfile from '../components/CitizenProfile';
import { EmptyState } from '../components/ui';
import {
  OCCUPATIONS,
  calculateAgeGroup,
  citizenStatus,
  formatNumber,
  occupationStyle
} from '../lib/sim';

const OCCUPATION_FILTERS = ['All', 'Farmer', 'Trader', 'Worker', 'Doctor'];
const SORTS = {
  name: { label: 'Name', fn: (a, b) => String(a.name).localeCompare(String(b.name)) },
  age: { label: 'Age', fn: (a, b) => (b.age ?? 0) - (a.age ?? 0) },
  health: { label: 'Health', fn: (a, b) => (a.health ?? 0) - (b.health ?? 0) },
  energy: { label: 'Energy', fn: (a, b) => (a.energy ?? 0) - (b.energy ?? 0) },
  wealth: { label: 'Wealth', fn: (a, b) => (b.wealth ?? 0) - (a.wealth ?? 0) }
};

function VitalBar({ value }) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  const tone = pct > 60 ? 'var(--good)' : pct > 30 ? 'var(--warn)' : 'var(--danger)';
  return (
    <span className="vital">
      <span className="vital-track" aria-hidden="true">
        <span className="vital-fill" style={{ width: `${pct}%`, background: tone }} />
      </span>
      <span className="vital-num">{formatNumber(pct)}</span>
    </span>
  );
}

function CitizensView({ state, fallen, selectedId, onSelect, onLocate }) {
  const [query, setQuery] = useState('');
  const [occupation, setOccupation] = useState('All');
  const [scope, setScope] = useState('alive');
  const [sortKey, setSortKey] = useState('name');

  const living = useMemo(
    () => (state?.agents || []).filter(agent => agent.alive),
    [state]
  );

  const pool = useMemo(
    () => (scope === 'alive' ? living : scope === 'fallen' ? fallen : [...living, ...fallen]),
    [scope, living, fallen]
  );

  const citizens = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return pool
      .filter(agent => occupation === 'All' || agent.occupation === occupation)
      .filter(
        agent =>
          !needle ||
          String(agent.name).toLowerCase().includes(needle) ||
          String(agent.id).toLowerCase().includes(needle)
      )
      .sort(SORTS[sortKey].fn);
  }, [pool, occupation, query, sortKey]);

  const selected =
    living.find(agent => agent.id === selectedId) ||
    fallen.find(agent => agent.id === selectedId) ||
    null;

  if (!state) {
    return (
      <div className="view">
        <EmptyState icon={Radio} title="Awaiting citizen records" />
      </div>
    );
  }

  return (
    <div className="view view-split">
      <section className="directory" aria-label="Citizen directory">
        <div className="directory-toolbar">
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Search citizens by name or ID</span>
            <input
              type="search"
              placeholder="Search name or ID"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
          </label>

          <div className="segmented" role="group" aria-label="Citizen scope">
            {[
              ['alive', `Living ${living.length}`],
              ['fallen', `Fallen ${fallen.length}`],
              ['all', 'All']
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={scope === key ? 'is-active' : ''}
                aria-pressed={scope === key}
                onClick={() => setScope(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="select">
            <span>Sort</span>
            <select value={sortKey} onChange={event => setSortKey(event.target.value)}>
              {Object.entries(SORTS).map(([key, sort]) => (
                <option key={key} value={key}>
                  {sort.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="chip-row" role="group" aria-label="Filter by occupation">
          {OCCUPATION_FILTERS.map(filter => {
            const color = filter === 'All' ? 'var(--cyan)' : OCCUPATIONS[filter].color;
            const count =
              filter === 'All' ? pool.length : pool.filter(a => a.occupation === filter).length;
            return (
              <button
                key={filter}
                type="button"
                className={`chip ${occupation === filter ? 'is-active' : ''}`}
                style={{ '--tone': color }}
                aria-pressed={occupation === filter}
                onClick={() => setOccupation(filter)}
              >
                {filter}
                <em>{count}</em>
              </button>
            );
          })}
        </div>

        {scope !== 'alive' && (
          <p className="muted small">
            Fallen citizens are recorded while this session is open; the server removes the dead from its state.
          </p>
        )}

        <div className="table-wrap">
          <table className="citizen-table">
            <thead>
              <tr>
                <th scope="col">Citizen</th>
                <th scope="col">Occupation</th>
                <th scope="col">Age</th>
                <th scope="col">Health</th>
                <th scope="col">Energy</th>
                <th scope="col">Wealth</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {citizens.map(agent => {
                const style = occupationStyle(agent.occupation);
                const isSelected = agent.id === selectedId;
                const alive = agent.alive !== false;
                return (
                  <tr
                    key={`${agent.id}-${alive ? 'a' : 'd'}`}
                    className={`${isSelected ? 'is-selected' : ''} ${alive ? '' : 'is-dead'}`}
                    style={{ '--occ': style.color }}
                    onClick={() => onSelect(agent.id)}
                  >
                    <td>
                      <button
                        type="button"
                        className="row-select"
                        onClick={event => {
                          event.stopPropagation();
                          onSelect(agent.id);
                        }}
                        aria-pressed={isSelected}
                      >
                        <strong>{agent.name}</strong>
                        <span>{agent.id}</span>
                      </button>
                    </td>
                    <td>
                      <span className="occ-tag">
                        <span className={`occ-glyph occ-${style.shape}`} aria-hidden="true" />
                        {style.label}
                      </span>
                    </td>
                    <td>
                      {agent.age}
                      <span className="cell-sub">{agent.ageGroup || calculateAgeGroup(agent.age)}</span>
                    </td>
                    <td>
                      <VitalBar value={agent.health} />
                    </td>
                    <td>
                      <VitalBar value={agent.energy} />
                    </td>
                    <td className="num">{formatNumber(agent.wealth ?? 0)}</td>
                    <td>
                      <span className={`pill ${alive ? 'pill-alive' : 'pill-dead'}`}>
                        {alive ? citizenStatus(agent) : 'Deceased'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {citizens.length === 0 && (
            <EmptyState icon={IdCard} title="No citizens match">
              Adjust the search or filters.
            </EmptyState>
          )}
        </div>
      </section>

      <aside className="directory-profile" aria-label="Citizen profile">
        <h2 className="eyebrow">Profile</h2>
        {selected ? (
          <CitizenProfile agent={selected} onClose={() => onSelect(null)} onLocate={onLocate} />
        ) : (
          <EmptyState icon={IdCard} title="Select a citizen">
            Choose someone from the directory to read their full record.
          </EmptyState>
        )}
      </aside>
    </div>
  );
}

export default CitizensView;
