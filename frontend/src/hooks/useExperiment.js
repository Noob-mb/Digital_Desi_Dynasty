import { useCallback, useEffect, useState } from 'react';
import socket from '../socket';

/**
 * Owns the Aid vs No-Aid experiment listeners at the App level so the
 * experiment keeps streaming while other tabs are open.
 */
export default function useExperiment() {
  const [experiment, setExperiment] = useState(null);

  useEffect(() => {
    const handleExperimentState = data => {
      if (data) setExperiment(data);
    };

    socket.on('experimentState', handleExperimentState);
    socket.on('experiment-state', handleExperimentState);

    return () => {
      socket.off('experimentState', handleExperimentState);
      socket.off('experiment-state', handleExperimentState);
    };
  }, []);

  const startExperiment = useCallback(() => socket.emit('start-experiment'), []);
  const stopExperiment = useCallback(() => socket.emit('stop-experiment'), []);
  const resetExperiment = useCallback(() => socket.emit('reset-experiment'), []);

  const provideAid = useCallback(({ type, amount, agentId }) => {
    if (!socket.connected) return;
    socket.emit('provide-experiment-aid', {
      type,
      amount: Number(amount),
      agentId: agentId || null
    });
  }, []);

  return {
    experiment,
    startExperiment,
    stopExperiment,
    resetExperiment,
    provideAid
  };
}
