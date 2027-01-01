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
  Legend
} from 'recharts';
import { Wheat, Pickaxe, ArrowLeftRight, Wallet, Sprout, Radio } from 'lucide-react';
import { Panel, Stat, Row, Meter, EmptyState, chartTheme } from '../components/ui';
import { OCCUPATIONS, aliveAgents, formatNumber } from '../lib/sim';

function ChartFrame({ children, height = 240 }) {
  return (
    <div className="chart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

function EconomyView({ state, timeline }) {
  const alive = useMemo(() => aliveAgents(state), [state]);

  const resources = useMemo(() => {
    const values = Object.values(state?.resources || {});
    return {
      cells: values.filter(v => v > 0).length,
      total: values.reduce((sum, v) => sum + Math.max(0, v), 0),
      depleted: values.filter(v => v <= 0).length
    };
  }, [state]);

  const wealthByOccupation = useMemo(() => {
    const totals = {};
    alive.forEach(agent => {
      const key = agent.occupation || 'None';
      totals[key] = (totals[key] || 0) + (agent.wealth ?? 0);
    });
    return Object.entries(totals).map(([occupation, wealth]) => ({
      occupation,
      wealth,
      color: (OCCUPATIONS[occupation] || OCCUPATIONS.None).color
    }));
  }, [alive]);

  const richest = useMemo(
    () => [...alive].sort((a, b) => (b.wealth ?? 0) - (a.wealth ?? 0)).slice(0, 5),
    [alive]
  );

  if (!state) {
    return (
      <div className="view">
        <EmptyState icon={Radio} title="Awaiting economy data" />
      </div>
    );
  }

  const totalWealth = alive.reduce((sum, a) => sum + (a.wealth ?? 0), 0);
  const produced = state.totalFoodProduced ?? 0;
  const consumed = state.totalFoodConsumed ?? 0;

  return (
    <div className="view view-scroll">
      <div className="stat-strip">
        <Stat icon={Wheat} label="Food supply" value={state.foodSupply ?? 0} tone="var(--amber)" size="lg" />
        <Stat icon={Pickaxe} label="Resources gathered" value={state.totalResourcesGathered ?? 0} tone="var(--cyan)" size="lg" />
        <Stat icon={ArrowLeftRight} label="Trades" value={state.totalTrades ?? 0} tone="var(--violet)" size="lg" />
        <Stat icon={Wallet} label="Citizen wealth" value={totalWealth} tone="var(--teal)" size="lg" />
      </div>

      <div className="grid-2">
        <Panel title="Food flow" icon={Wheat} accent="var(--amber)">
          {timeline.length < 2 ? (
            <p className="muted">Food flow builds while this session observes the simulation.</p>
          ) : (
            <ChartFrame>
              <LineChart data={timeline} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="foodProduced" name="Produced" stroke="#34d399" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="foodConsumed" name="Consumed" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="stepAfter" dataKey="foodShortages" name="Shortages" stroke="#f43f5e" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ChartFrame>
          )}
        </Panel>

        <Panel title="Food stockpile" icon={Sprout} accent="var(--amber)">
          {timeline.length < 2 ? (
            <p className="muted">Waiting for more cycles.</p>
          ) : (
            <ChartFrame>
              <AreaChart data={timeline} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="foodFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
                <Area type="monotone" dataKey="foodSupply" name="Food supply" stroke="#fbbf24" strokeWidth={2} fill="url(#foodFill)" isAnimationActive={false} />
              </AreaChart>
            </ChartFrame>
          )}
        </Panel>

        <Panel title="Gathering & trade activity" icon={Pickaxe}>
          {timeline.length < 2 ? (
            <p className="muted">Waiting for more cycles.</p>
          ) : (
            <ChartFrame>
              <LineChart data={timeline} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="step" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} labelFormatter={v => `Cycle ${v}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="gathered" name="Gathered" stroke="#22d3ee" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="trades" name="Trades" stroke="#a78bfa" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="totalWealth" name="Wealth" stroke="#2dd4bf" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ChartFrame>
          )}
        </Panel>

        <Panel title="Wealth by occupation" icon={Wallet}>
          {wealthByOccupation.length === 0 ? (
            <p className="muted">No living citizens.</p>
          ) : (
            <ChartFrame>
              <BarChart data={wealthByOccupation} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={chartTheme.grid} vertical={false} />
                <XAxis dataKey="occupation" tick={chartTheme.tick} stroke={chartTheme.axis} />
                <YAxis tick={chartTheme.tick} stroke={chartTheme.axis} />
                <Tooltip {...chartTheme.tooltip} cursor={{ fill: 'rgba(34,211,238,0.06)' }} />
                <Bar dataKey="wealth" name="Wealth" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {wealthByOccupation.map(entry => (
                    <Cell key={entry.occupation} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ChartFrame>
          )}
        </Panel>
      </div>

      <div className="grid-3">
        <Panel title="Food ledger" icon={Wheat} accent="var(--amber)">
          <Row label="Produced" value={produced} tone="var(--good)" />
          <Row label="Consumed" value={consumed} tone="var(--amber)" />
          <Row label="Net balance" value={formatNumber(produced - consumed)} />
          <Row label="Fed citizens" value={state.fedCitizens ?? 0} />
          <Row label="Hungry citizens" value={state.hungryCitizens ?? 0} tone="var(--warn)" />
          <Row label="Shortages" value={state.totalFoodShortages ?? 0} tone="var(--danger)" />
        </Panel>

        <Panel title="Resource fields" icon={Sprout} accent="var(--good)">
          <Row label="Active fields" value={resources.cells} tone="var(--good)" />
          <Row label="Depleted fields" value={resources.depleted} />
          <Row label="Stock remaining" value={resources.total} />
          <Row label="Total gathered" value={state.totalResourcesGathered ?? 0} />
          <Meter
            label="Field availability"
            value={resources.cells}
            max={Math.max(1, resources.cells + resources.depleted)}
            tone="var(--good)"
          />
        </Panel>

        <Panel title="Wealthiest citizens" icon={Wallet}>
          {richest.length === 0 ? (
            <p className="muted">No living citizens.</p>
          ) : (
            <ol className="leaderboard">
              {richest.map((agent, index) => (
                <li key={agent.id} style={{ '--occ': (OCCUPATIONS[agent.occupation] || OCCUPATIONS.None).color }}>
                  <span className="leaderboard-rank">{index + 1}</span>
                  <span className="leaderboard-name">
                    {agent.name}
                    <em>{agent.occupation}</em>
                  </span>
                  <strong>{formatNumber(agent.wealth ?? 0)}</strong>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}

export default EconomyView;
