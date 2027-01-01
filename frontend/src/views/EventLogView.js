import React, { useMemo, useState } from 'react';
import {
  Baby,
  Skull,
  TriangleAlert,
  Utensils,
  Wheat,
  Pickaxe,
  ArrowLeftRight,
  Stethoscope,
  Syringe,
  HeartPulse,
  HeartHandshake,
  Hourglass,
  Briefcase,
  PackagePlus,
  Landmark,
  Radio,
  Search,
  ScrollText
} from 'lucide-react';
import { EmptyState } from '../components/ui';
import { EVENT_TYPES, splitEventMessage } from '../lib/sim';

const EVENT_ICONS = {
  birth: Baby,
  death: Skull,
  starvation: TriangleAlert,
  food: Utensils,
  farming: Wheat,
  gathering: Pickaxe,
  trade: ArrowLeftRight,
  checkup: Stethoscope,
  treatment: Syringe,
  health: HeartPulse,
  reproduction: HeartHandshake,
  ageing: Hourglass,
  occupation: Briefcase,
  aid: PackagePlus,
  civilization: Landmark,
  system: Radio
};

const VISIBLE_LIMIT = 300;

function EventLogView({ events }) {
  const [activeTypes, setActiveTypes] = useState(() => new Set());
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const result = {};
    events.forEach(event => {
      result[event.type] = (result[event.type] || 0) + 1;
    });
    return result;
  }, [events]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return events
      .filter(event => activeTypes.size === 0 || activeTypes.has(event.type))
      .filter(event => !needle || String(event.message).toLowerCase().includes(needle))
      .slice(-VISIBLE_LIMIT)
      .reverse();
  }, [events, activeTypes, query]);

  const toggleType = type => {
    setActiveTypes(prev => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const presentTypes = Object.keys(EVENT_TYPES).filter(type => counts[type]);

  return (
    <div className="view view-log">
      <div className="directory-toolbar">
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Search events</span>
          <input
            type="search"
            placeholder="Search the chronicle"
            value={query}
            onChange={event => setQuery(event.target.value)}
          />
        </label>
        <span className="muted small">
          {filtered.length} of {events.length} events · newest first
        </span>
      </div>

      <div className="chip-row" role="group" aria-label="Filter by event type">
        <button
          type="button"
          className={`chip ${activeTypes.size === 0 ? 'is-active' : ''}`}
          style={{ '--tone': 'var(--cyan)' }}
          aria-pressed={activeTypes.size === 0}
          onClick={() => setActiveTypes(new Set())}
        >
          All <em>{events.length}</em>
        </button>
        {presentTypes.map(type => {
          const meta = EVENT_TYPES[type];
          const Icon = EVENT_ICONS[type] || Radio;
          const active = activeTypes.has(type);
          return (
            <button
              key={type}
              type="button"
              className={`chip ${active ? 'is-active' : ''}`}
              style={{ '--tone': meta.color }}
              aria-pressed={active}
              onClick={() => toggleType(type)}
            >
              <Icon size={13} aria-hidden="true" />
              {meta.label}
              <em>{counts[type]}</em>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={ScrollText} title="The chronicle is quiet">
          {events.length === 0
            ? 'Start the simulation to record civilization events.'
            : 'No events match the current filters.'}
        </EmptyState>
      ) : (
        <ol className="chronicle" aria-live="off">
          {filtered.map(event => {
            const meta = EVENT_TYPES[event.type] || EVENT_TYPES.system;
            const Icon = EVENT_ICONS[event.type] || Radio;
            const { body } = splitEventMessage(event.message);
            return (
              <li key={event.id} className="chronicle-item" style={{ '--tone': meta.color }}>
                <span className="chronicle-icon" aria-hidden="true">
                  <Icon size={14} />
                </span>
                <div className="chronicle-body">
                  <div className="chronicle-meta">
                    <span className="chronicle-tag">{meta.label}</span>
                    <span>{event.step != null ? `Cycle ${event.step}` : 'Client'}</span>
                    {event.timestamp && (
                      <time dateTime={event.timestamp}>
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </time>
                    )}
                  </div>
                  <p>{body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export default EventLogView;
