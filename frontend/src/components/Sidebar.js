import React from 'react';
import {
  Globe,
  LayoutDashboard,
  Users,
  Coins,
  IdCard,
  FlaskConical,
  ScrollText,
  Crown,
  Wifi,
  WifiOff
} from 'lucide-react';
import { SERVER_URL } from '../socket';

export const TABS = [
  { id: 'world', label: 'World', icon: Globe },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'population', label: 'Population', icon: Users },
  { id: 'economy', label: 'Economy', icon: Coins },
  { id: 'citizens', label: 'Citizens', icon: IdCard },
  { id: 'experiments', label: 'Experiments', icon: FlaskConical },
  { id: 'events', label: 'Event Log', icon: ScrollText }
];

function Sidebar({ activeTab, onChange, connected, step, experimentRunning, eventCount }) {
  return (
    <aside className="sidebar" aria-label="Primary">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <Crown size={18} />
        </span>
        <span className="brand-text">
          <strong>Digital Desi</strong>
          <span>Dynasty</span>
        </span>
      </div>

      <nav className="nav">
        <ul>
          {TABS.map((tab, index) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <li key={tab.id}>
                <button
                  type="button"
                  className={`nav-item ${active ? 'is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onChange(tab.id)}
                  title={`${tab.label} (${index + 1})`}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="nav-label">{tab.label}</span>
                  {tab.id === 'experiments' && experimentRunning && (
                    <span className="nav-live" aria-label="Experiment running" />
                  )}
                  {tab.id === 'events' && eventCount > 0 && (
                    <span className="nav-count">{eventCount > 999 ? '999+' : eventCount}</span>
                  )}
                  <kbd className="nav-key" aria-hidden="true">{index + 1}</kbd>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="sidebar-foot">
        <div className={`link-status ${connected ? 'is-online' : 'is-offline'}`}>
          {connected ? <Wifi size={14} aria-hidden="true" /> : <WifiOff size={14} aria-hidden="true" />}
          <span>{connected ? 'Server linked' : 'Server offline'}</span>
        </div>
        <div className="sidebar-meta">
          <span>{SERVER_URL.replace(/^https?:\/\//, '')}</span>
          <span>Cycle {step}</span>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
