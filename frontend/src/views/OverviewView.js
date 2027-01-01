import React, { useMemo } from 'react';
import {
  Activity,
  Users,
  Wheat,
  HeartPulse,
  Skull,
  TrendingUp,
  TrendingDown,
  Minus,
  Radio
} from 'lucide-react';
import { Panel, Stat, Meter, Row, EmptyState } from '../components/ui';
import { aliveAgents, average, formatNumber, signed, statusMeta } from '../lib/sim';

function TrendIcon({ value }) {
  if (value > 0) return <TrendingUp size={16} aria-hidden="true" />;
  if (value < 0) return <TrendingDown size={16} aria-hidden="true" />;
  return <Minus size={16} aria-hidden="true" />;
}

function OverviewView({ state }) {
  const alive = useMemo(() => aliveAgents(state), [state]);

  if (!state) {
    return (
      <div className="view">
        <EmptyState icon={Radio} title="Awaiting civilization data" />
      </div>
    );
  }

  const meta = statusMeta(state.civilizationStatus);
  const population = alive.length;
  const avgHealth = average(alive.map(a => a.health ?? 0));
  const avgEnergy = average(alive.map(a => a.energy ?? 0));
  const threshold = state.criticalPopulationThreshold ?? 0;
  const peakReference = Math.max(state.initialPopulation || 1, population, 1);

  return (
    <div className="view view-scroll">
      <section className="status-banner" style={{ '--tone': meta.color }}>
        <div className="status-banner-main">
          <span className="eyebrow">Civilization status</span>
          <strong className="status-banner-title">{state.civilizationStatus || 'Unknown'}</strong>
          <p>{meta.description}</p>
        </div>
        <div className="status-banner-side">
          <div className="trend-chip">
            <TrendIcon value={state.recentPopulationChange ?? 0} />
            <span>{state.populationTrend || 'No trend yet'}</span>
          </div>
          <Row label="Population status" value={state.populationStatus || 'N/A'} />
          <Row label="Entered critical" value={state.hasEnteredCritical ? 'Yes' : 'No'} tone={state.hasEnteredCritical ? 'var(--warn)' : undefined} />
          <Row label="Collapse cycle" value={state.collapseStep ?? 'N/A'} />
        </div>
      </section>

      <div className="stat-strip">
        <Stat icon={Users} label="Current population" value={population} tone="var(--cyan)" size="lg" />
        <Stat icon={Users} label="Initial population" value={state.initialPopulation ?? 0} size="lg" />
        <Stat icon={Activity} label="Growth rate" value={`${signed(state.populationGrowthRate)}%`} tone="var(--teal)" size="lg" />
        <Stat icon={Wheat} label="Food supply" value={state.foodSupply ?? 0} tone="var(--amber)" size="lg" />
      </div>

      <div className="grid-3">
        <Panel title="Vital records" icon={Users}>
          <Row label="Total births" value={state.totalBirths ?? 0} tone="var(--good)" />
          <Row label="Total deaths" value={state.totalDeaths ?? 0} tone="var(--danger)" />
          <Row label="Natural change" value={signed(state.naturalPopulationChange)} />
          <Row label="Actual change" value={signed(state.actualPopulationChange)} />
          <Row label="Recent change" value={signed(state.recentPopulationChange)} />
          <Row label="Replenishments" value={state.replenishmentCount ?? 0} />
          <Meter
            label={`Population vs critical threshold (${threshold})`}
            value={population}
            max={peakReference}
            tone={population <= threshold ? 'var(--danger)' : 'var(--cyan)'}
          />
        </Panel>

        <Panel title="Food & starvation" icon={Wheat} accent="var(--amber)">
          <Row label="Food supply" value={state.foodSupply ?? 0} tone="var(--amber)" />
          <Row label="Food produced" value={state.totalFoodProduced ?? 0} />
          <Row label="Food consumed" value={state.totalFoodConsumed ?? 0} />
          <Row label="Food shortages" value={state.totalFoodShortages ?? 0} tone="var(--warn)" />
          <Row label="Starvation deaths" value={state.totalStarvationDeaths ?? 0} tone="var(--danger)" />
          <Meter
            label="Citizens fed"
            value={state.fedCitizens ?? 0}
            max={Math.max(1, population)}
            tone="var(--amber)"
          />
        </Panel>

        <Panel title="Health & mortality" icon={HeartPulse} accent="var(--rose)">
          <Row label="Healthy citizens" value={state.healthyCitizens ?? 0} tone="var(--good)" />
          <Row label="Unhealthy citizens" value={state.unhealthyCitizens ?? 0} tone="var(--warn)" />
          <Row label="Checkups" value={state.totalCheckups ?? 0} />
          <Row label="Treatments" value={state.totalTreatments ?? 0} />
          <Meter label="Average health" value={avgHealth} tone="var(--rose)" />
          <Meter label="Average energy" value={avgEnergy} tone="var(--cyan)" />
        </Panel>
      </div>

      <Panel title="Causes of death" icon={Skull} accent="var(--danger)">
        <div className="death-causes">
          {[
            ['Natural (old age)', state.totalNaturalDeaths, 'var(--muted-strong)'],
            ['Starvation', state.totalStarvationDeaths, 'var(--warn)'],
            ['Energy depletion', state.totalEnergyDeaths, 'var(--cyan)'],
            ['Health depletion', state.totalHealthDeaths, 'var(--danger)']
          ].map(([label, value, tone]) => (
            <Meter
              key={label}
              label={`${label} — ${formatNumber(value ?? 0)}`}
              value={value ?? 0}
              max={Math.max(1, state.totalDeaths ?? 0)}
              tone={tone}
              showValue={false}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default OverviewView;
