import React, { useMemo } from 'react';
import { Users, Wheat, Baby, Skull, Hourglass, Crosshair, Radio } from 'lucide-react';
import WorldCanvas from '../components/WorldCanvas';
import CitizenProfile from '../components/CitizenProfile';
import { EmptyState } from '../components/ui';
import { EVENT_TYPES, OCCUPATIONS, aliveAgents, formatNumber, splitEventMessage } from '../lib/sim';

function HudItem({ icon: Icon, label, value, tone }) {
  return (
    <div className="hud-item" style={tone ? { '--tone': tone } : undefined}>
      <Icon size={14} aria-hidden="true" />
      <span className="hud-label">{label}</span>
      <strong className="hud-value">{value}</strong>
    </div>
  );
}

function WorldView({ state, selectedAgent, selectedId, onSelect, events }) {
  const alive = useMemo(() => aliveAgents(state), [state]);
  const recentEvents = useMemo(() => events.slice(-7).reverse(), [events]);
  const running = Boolean(state?.isRunning);

  if (!state) {
    return (
      <div className="view view-world">
        <EmptyState icon={Radio} title="Awaiting world data">
          Waiting for the simulation server to broadcast the civilization state.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="view view-world">
      <div className="world-stage">
        <div className="hud" role="group" aria-label="Civilization HUD">
          <HudItem icon={Users} label="Population" value={formatNumber(alive.length)} tone="var(--cyan)" />
          <HudItem icon={Wheat} label="Food" value={formatNumber(state.foodSupply)} tone="var(--amber)" />
          <HudItem icon={Baby} label="Births" value={formatNumber(state.totalBirths)} tone="var(--good)" />
          <HudItem icon={Skull} label="Deaths" value={formatNumber(state.totalDeaths)} tone="var(--danger)" />
          <HudItem icon={Hourglass} label="Cycle" value={formatNumber(state.stepCount)} tone="var(--violet)" />
          <div className={`hud-item hud-run ${running ? 'is-running' : ''}`}>
            <span className="run-dot" aria-hidden="true" />
            <strong className="hud-value">{running ? 'LIVE' : 'PAUSED'}</strong>
          </div>
        </div>

        <div className="world-frame">
          <span className="frame-corner tl" aria-hidden="true" />
          <span className="frame-corner tr" aria-hidden="true" />
          <span className="frame-corner bl" aria-hidden="true" />
          <span className="frame-corner br" aria-hidden="true" />
          <WorldCanvas
            state={state}
            cellSize={32}
            selectedId={selectedId}
            onSelect={onSelect}
            label={`World grid with ${alive.length} living citizens. Click a citizen to inspect them.`}
          />
          {alive.length === 0 && (
            <div className="world-overlay">
              <Skull size={28} aria-hidden="true" />
              <strong>Civilization collapsed</strong>
              <span>Reset the simulation to found a new dynasty.</span>
            </div>
          )}
        </div>

        <ul className="legend" aria-label="Map legend">
          {['Farmer', 'Trader', 'Worker', 'Doctor'].map(occupation => {
            const style = OCCUPATIONS[occupation];
            return (
              <li key={occupation} style={{ '--occ': style.color }}>
                <span className={`occ-glyph occ-${style.shape}`} aria-hidden="true" />
                {style.label}
                <em>{state.occupationCounts?.[occupation] ?? 0}</em>
              </li>
            );
          })}
          <li style={{ '--occ': '#10b981' }}>
            <span className="legend-resource" aria-hidden="true" />
            Resource field
          </li>
          <li style={{ '--occ': '#fb923c' }}>
            <span className="legend-hungry" aria-hidden="true" />
            Hungry
          </li>
        </ul>
      </div>

      <aside className="world-inspector" aria-label="Citizen inspector">
        <section className="inspector-block">
          <h2 className="eyebrow">Citizen inspector</h2>
          {selectedAgent ? (
            <CitizenProfile agent={selectedAgent} onClose={() => onSelect(null)} />
          ) : (
            <EmptyState icon={Crosshair} title="No citizen selected">
              Click any citizen on the map to inspect their vitals.
            </EmptyState>
          )}
        </section>

        <section className="inspector-block inspector-feed">
          <h2 className="eyebrow">Live chronicle</h2>
          {recentEvents.length === 0 ? (
            <p className="muted">No events yet. Start the simulation.</p>
          ) : (
            <ol className="mini-feed">
              {recentEvents.map(event => {
                const meta = EVENT_TYPES[event.type] || EVENT_TYPES.system;
                const { body } = splitEventMessage(event.message);
                return (
                  <li key={event.id} style={{ '--tone': meta.color }}>
                    <span className="mini-feed-tag">{meta.label}</span>
                    <span className="mini-feed-body">{body}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </aside>
    </div>
  );
}

export default WorldView;
