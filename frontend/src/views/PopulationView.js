import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend
} from 'recharts';
import { Users, Baby, HeartPulse, TrendingUp, Radio } from 'lucide-react';
import { Panel, Stat, Row, EmptyState, chartTheme } from '../components/ui';
import { aliveAgents, signed, statusMeta } from '../lib/sim';

const AGE_COLORS = ['#34d399', '#22d3ee', '#a78bfa', '#f59e0b'];

function ChartFrame({ children, height = 240 }) {
  return (
    <div className="chart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function PopulationView({ state, timeline }) {
  const history = useMemo(() => state?.populationHistory || [], [state]);

  const netChange = useMemo(
    () =>
      history.map((snapshot, index) => {
        const previous = history[index - 1];
        return {
          step: snapshot.step,
          births: previous ? snapshot.births - previous.births : 0,
          deaths: previous ? -(snapshot.deaths - previous.deaths) : 0
        };
      }),
    [history]
  );

  if (!state) {
    return (
      <div className="view">
        <EmptyState icon={Radio} title="Awaiting population data" />
      </div>
    );
  }

  const population = aliveAgents(state).length;
  const ageData = [
    { group: 'Child', value: state.ageGroups?.children ?? 0 },
    { group: 'Teenager', value: state.ageGroups?.teenagers ?? 0 },
    { group: 'Adult', value: state.ageGroups?.adults ?? 0 },
    { group: 'Elderly', value: state.ageGroups?.elderly ?? 0 }
  ];
  const meta = statusMeta(state.civilizationStatus);
  const repro = state.reproductionStats || {};

  return (
    <div className="view view-scroll">
      <div className="stat-strip">
        <Stat icon={Users} label="Population" value={population} tone="var(--cyan)" size="lg" />
        <Stat icon={Baby} label="Births" value={state.totalBirths ?? 0} tone="var(--good)" size="lg" />
        <Stat icon={Users} label="Deaths" value={state.totalDeaths ?? 0} tone="var(--danger)" size="lg" />
        <Stat
          icon={TrendingUp}
          label="Growth rate"
          value={`${signed(state.populationGrowthRate)}%`}
          hint={state.populationTrend}
          tone={meta.color}
          size="lg"
        />
      </div>

      <Panel title="Population history" icon={Users}>
        {history.length < 2 ? (
          <p className="muted">History builds as the simulation runs.</p>
        ) : (
          <ChartFrame height={280}>
            <AreaChart data={history} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="popFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={chartTheme.grid} vertical={false} />
              <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
              <YAxis allowDecimals={false} tick={chartTheme.tick} stroke={chartTheme.axis} />
              <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
              {state.criticalPopulationThreshold != null && (
                <ReferenceLine
                  y={state.criticalPopulationThreshold}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  label={{ value: 'Critical', fill: '#f43f5e', fontSize: 11, position: 'insideTopRight' }}
                />
              )}
              <Area type="monotone" dataKey="population" name="Population" stroke="#22d3ee" strokeWidth={2} fill="url(#popFill)" isAnimationActive={false} />
            </AreaChart>
          </ChartFrame>
        )}
      </Panel>

      <div className="grid-2">
        <Panel title="Births vs deaths (cumulative)" icon={Baby}>
          {history.length < 2 ? (
            <p className="muted">Waiting for more cycles.</p>
          ) : (
            <ChartFrame>
              <LineChart data={history} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis allowDecimals={false} tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="births" name="Births" stroke="#34d399" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="deaths" name="Deaths" stroke="#f43f5e" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ChartFrame>
          )}
        </Panel>

        <Panel title="Growth & decline per cycle" icon={TrendingUp}>
          {netChange.length < 2 ? (
            <p className="muted">Waiting for more cycles.</p>
          ) : (
            <ChartFrame>
              <BarChart data={netChange.slice(-60)} stackOffset="sign" margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis allowDecimals={false} tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} cursor={{ fill: 'rgba(34,211,238,0.06)' }} labelFormatter={v => `Cycle ${v}`} />
                <ReferenceLine y={0} stroke={chartTheme.axis} />
                <Bar dataKey="births" name="Births" stackId="a" fill="#34d399" isAnimationActive={false} />
                <Bar dataKey="deaths" name="Deaths" stackId="a" fill="#f43f5e" isAnimationActive={false} />
              </BarChart>
            </ChartFrame>
          )}
        </Panel>

        <Panel title="Age distribution" icon={Users}>
          <ChartFrame>
            <BarChart data={ageData} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={chartTheme.grid} horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={chartTheme.tick} stroke={chartTheme.axis} />
              <YAxis type="category" dataKey="group" width={70} tick={chartTheme.tick} stroke={chartTheme.axis} />
              <Tooltip {...chartTheme.tooltip} cursor={{ fill: 'rgba(34,211,238,0.06)' }} />
              <Bar dataKey="value" name="Citizens" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                {ageData.map((entry, index) => (
                  <Cell key={entry.group} fill={AGE_COLORS[index]} />
                ))}
              </Bar>
            </BarChart>
          </ChartFrame>
        </Panel>

        <Panel title="Population health" icon={HeartPulse} accent="var(--rose)">
          {timeline.length < 2 ? (
            <p className="muted">Health trend builds while this session observes the simulation.</p>
          ) : (
            <ChartFrame>
              <LineChart data={timeline} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis domain={[0, 100]} tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="avgHealth" name="Avg health" stroke="#fb7185" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="avgEnergy" name="Avg energy" stroke="#22d3ee" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ChartFrame>
          )}
        </Panel>
      </div>

      <div className="grid-2">
        <Panel title="Recovery indicators" icon={TrendingUp} accent={meta.color}>
          <Row label="Civilization status" value={state.civilizationStatus || 'N/A'} tone={meta.color} />
          <Row label="Population trend" value={state.populationTrend || 'N/A'} />
          <Row label="Entered critical phase" value={state.hasEnteredCritical ? 'Yes' : 'No'} />
          <Row label="Critical threshold" value={state.criticalPopulationThreshold ?? 'N/A'} />
          <Row label="Natural change" value={signed(state.naturalPopulationChange)} />
          <Row label="Replenishments" value={state.replenishmentCount ?? 0} />
        </Panel>

        <Panel title="Reproduction" icon={Baby} accent="var(--violet)">
          {Object.keys(repro).length === 0 ? (
            <p className="muted">No reproduction statistics reported.</p>
          ) : (
            Object.entries(repro).map(([key, value]) => (
              <Row
                key={key}
                label={key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase())}
                value={typeof value === 'object' ? JSON.stringify(value) : value}
              />
            ))
          )}
        </Panel>
      </div>
    </div>
  );
}

export default PopulationView;
