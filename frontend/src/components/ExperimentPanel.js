import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  Play,
  Pause,
  RotateCcw,
  Wheat,
  Pill,
  Zap,
  PackagePlus,
  Shield,
  FlaskConical,
  Radio
} from 'lucide-react';
import WorldCanvas from './WorldCanvas';
import { Meter, StatusBadge, EmptyState, chartTheme } from './ui';
import { aliveAgents, average, formatNumber, signed } from '../lib/sim';

const AID_TYPES = [
  { id: 'food', label: 'Food', icon: Wheat, hint: 'Adds food units to Civilization A’s shared supply.' },
  { id: 'medicine', label: 'Medicine', icon: Pill, hint: 'Restores health to one citizen, or to those in need.' },
  { id: 'energy', label: 'Energy', icon: Zap, hint: 'Restores energy to one citizen, or to every citizen.' }
];

const METRICS = [
  ['Population', s => aliveAgents(s).length],
  ['Births', s => s.totalBirths ?? 0],
  ['Deaths', s => s.totalDeaths ?? 0],
  ['Food supply', s => s.foodSupply ?? 0],
  ['Healthy', s => s.healthyCitizens ?? 0],
  ['Starvation deaths', s => s.totalStarvationDeaths ?? 0],
  ['Food shortages', s => s.totalFoodShortages ?? 0]
];

function CivilizationColumn({ code, title, subtitle, tone, state, selectedId, onSelect }) {
  const alive = aliveAgents(state);
  const avgHealth = average(alive.map(a => a.health ?? 0));
  const avgEnergy = average(alive.map(a => a.energy ?? 0));

  return (
    <section className="civ-column" style={{ '--tone': tone }} aria-label={title}>
      <header className="civ-head">
        <span className="civ-code">{code}</span>
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <StatusBadge status={state?.civilizationStatus} />
      </header>

      <div className="civ-canvas">
        <WorldCanvas
          state={state}
          cellSize={22}
          selectedId={selectedId}
          onSelect={onSelect}
          label={`${title} grid with ${alive.length} citizens`}
        />
        {alive.length === 0 && (
          <div className="world-overlay small">
            <strong>Collapsed</strong>
          </div>
        )}
      </div>

      <dl className="civ-stats">
        <div><dt>Population</dt><dd>{alive.length}</dd></div>
        <div><dt>Births</dt><dd>{state?.totalBirths ?? 0}</dd></div>
        <div><dt>Deaths</dt><dd>{state?.totalDeaths ?? 0}</dd></div>
        <div><dt>Food</dt><dd>{formatNumber(state?.foodSupply ?? 0)}</dd></div>
        <div><dt>Starved</dt><dd>{state?.totalStarvationDeaths ?? 0}</dd></div>
        <div><dt>Cycle</dt><dd>{state?.stepCount ?? 0}</dd></div>
      </dl>

      <div className="civ-meters">
        <Meter label="Avg health" value={avgHealth} tone="var(--rose)" />
        <Meter label="Avg energy" value={avgEnergy} tone="var(--cyan)" />
      </div>
    </section>
  );
}

function ExperimentPanel({ experiment, connected, onStart, onStop, onReset, onProvideAid }) {
  const [aidType, setAidType] = useState('food');
  const [amount, setAmount] = useState(25);
  const [targetId, setTargetId] = useState('');

  const withAid = experiment?.withAid;
  const withoutAid = experiment?.withoutAid;
  const running = Boolean(experiment?.experimentRunning);

  const aidCitizens = useMemo(() => aliveAgents(withAid), [withAid]);
  const targetStillAlive = aidCitizens.some(a => a.id === targetId);
  const effectiveTarget = targetStillAlive ? targetId : '';

  const comparisonHistory = useMemo(() => {
    const byStep = new Map();
    (withAid?.populationHistory || []).forEach(s =>
      byStep.set(s.step, { step: s.step, aid: s.population })
    );
    (withoutAid?.populationHistory || []).forEach(s =>
      byStep.set(s.step, { ...(byStep.get(s.step) || { step: s.step }), noAid: s.population })
    );
    return Array.from(byStep.values()).sort((a, b) => a.step - b.step);
  }, [withAid, withoutAid]);

  if (!experiment || !withAid || !withoutAid) {
    return (
      <div className="view">
        <EmptyState icon={Radio} title="Awaiting experiment data">
          The server broadcasts experiment state on connection.
        </EmptyState>
      </div>
    );
  }

  const canAid = connected && aidCitizens.length > 0;
  const targeted = aidType !== 'food' && effectiveTarget;
  const targetName = aidCitizens.find(a => a.id === effectiveTarget)?.name;

  const handleAid = () => {
    onProvideAid({
      type: aidType,
      amount,
      agentId: aidType === 'food' ? null : effectiveTarget || null
    });
  };

  const handleSelectTarget = id => {
    setTargetId(id || '');
    if (id && aidType === 'food') setAidType('energy');
  };

  const comparison = experiment.comparison || {};

  return (
    <div className="view view-scroll">
      <section className="experiment-bar">
        <div className="experiment-bar-title">
          <FlaskConical size={18} aria-hidden="true" />
          <div>
            <h2>Aid vs No-Aid trial</h2>
            <p>Two independent engines, identical seed {experiment.seed}. Only Civilization A can receive aid.</p>
          </div>
        </div>
        <div className="control-cluster">
          <span className={`run-indicator ${running ? 'is-running' : ''}`} role="status">
            <span className="run-dot" aria-hidden="true" />
            {running ? 'Trial running' : 'Trial paused'}
          </span>
          <button type="button" className="btn btn-primary" onClick={onStart} disabled={!connected || running}>
            <Play size={16} aria-hidden="true" /> Start
          </button>
          <button type="button" className="btn btn-warn" onClick={onStop} disabled={!connected || !running}>
            <Pause size={16} aria-hidden="true" /> Stop
          </button>
          <button type="button" className="btn btn-ghost" onClick={onReset} disabled={!connected}>
            <RotateCcw size={16} aria-hidden="true" /> Reset
          </button>
        </div>
      </section>

      <div className="experiment-arena">
        <CivilizationColumn
          code="A"
          title="Civilization A"
          subtitle="Receives external aid"
          tone="#2dd4bf"
          state={withAid}
          selectedId={effectiveTarget || null}
          onSelect={handleSelectTarget}
        />

        <section className="versus" aria-label="Live comparison">
          <h3 className="eyebrow">Live comparison</h3>
          <ul className="versus-list">
            {METRICS.map(([label, pick]) => {
              const a = pick(withAid);
              const b = pick(withoutAid);
              const max = Math.max(1, a, b);
              return (
                <li key={label}>
                  <div className="versus-head">
                    <strong className="va">{formatNumber(a)}</strong>
                    <span>{label}</span>
                    <strong className="vb">{formatNumber(b)}</strong>
                  </div>
                  <div className="versus-bars" aria-hidden="true">
                    <span className="bar-a" style={{ width: `${(a / max) * 100}%` }} />
                    <span className="bar-b" style={{ width: `${(b / max) * 100}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="versus-diffs">
            <span>Population Δ <strong>{signed(comparison.populationDifference)}</strong></span>
            <span>Births Δ <strong>{signed(comparison.birthsDifference)}</strong></span>
            <span>Deaths Δ <strong>{signed(comparison.deathsDifference)}</strong></span>
            <span>Food Δ <strong>{signed(comparison.foodSupplyDifference)}</strong></span>
            <span>Healthy Δ <strong>{signed(comparison.healthyCitizensDifference)}</strong></span>
            <span>Starved Δ <strong>{signed(comparison.starvationDeathsDifference)}</strong></span>
          </div>
        </section>

        <CivilizationColumn
          code="B"
          title="Civilization B"
          subtitle="Control group — no aid"
          tone="#a78bfa"
          state={withoutAid}
        />
      </div>

      <div className="grid-2 experiment-lower">
        <section className="panel aid-console" style={{ '--panel-accent': 'var(--teal)' }}>
          <header className="panel-header">
            <h3 className="panel-title">
              <PackagePlus size={16} aria-hidden="true" /> Aid console — Civilization A
            </h3>
          </header>
          <div className="panel-body">
            <div className="aid-types" role="radiogroup" aria-label="Aid type">
              {AID_TYPES.map(type => {
                const Icon = type.icon;
                const active = aidType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`aid-type ${active ? 'is-active' : ''}`}
                    onClick={() => setAidType(type.id)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {type.label}
                  </button>
                );
              })}
            </div>
            <p className="muted small">{AID_TYPES.find(t => t.id === aidType)?.hint}</p>

            <label className="range-field">
              <span>
                Amount <strong>{amount}</strong>
              </span>
              <input
                type="range"
                min="1"
                max="100"
                value={amount}
                onChange={event => setAmount(Number(event.target.value))}
              />
            </label>

            {aidType !== 'food' && (
              <label className="select select-block">
                <span>Target citizen (or click one on Civilization A’s map)</span>
                <select value={effectiveTarget} onChange={event => setTargetId(event.target.value)}>
                  <option value="">All citizens</option>
                  {aidCitizens.map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {agent.name} · {agent.occupation} · HP {agent.health} · EN {agent.energy}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button type="button" className="btn btn-primary btn-block" onClick={handleAid} disabled={!canAid}>
              <PackagePlus size={16} aria-hidden="true" />
              Send {amount} {aidType}
              {targeted ? ` to ${targetName}` : aidType === 'food' ? ' to supply' : ' to all'}
            </button>
            {!canAid && (
              <p className="muted small">
                {connected ? 'Civilization A has no living citizens to aid.' : 'Server offline.'}
              </p>
            )}
          </div>
        </section>

        <section className="panel">
          <header className="panel-header">
            <h3 className="panel-title">
              <Shield size={16} aria-hidden="true" /> Survival curves
            </h3>
          </header>
          <div className="panel-body">
            {comparisonHistory.length < 2 ? (
              <p className="muted">Start the trial to chart survival over time.</p>
            ) : (
              <div className="chart" style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonHistory} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                    <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                    <YAxis allowDecimals={false} tick={chartTheme.tick} stroke={chartTheme.axis} />
                    <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Line type="monotone" dataKey="aid" name="A · With aid" stroke="#2dd4bf" strokeWidth={2} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="noAid" name="B · No aid" stroke="#a78bfa" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ExperimentPanel;
