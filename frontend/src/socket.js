import { io } from 'socket.io-client';

// In development the CRA dev server proxies /socket.io to the backend (see setupProxy.js),
// so connecting to the page's own origin works locally and in remote previews.
const devOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4000';

export const SERVER_URL =
  process.env.REACT_APP_SOCKET_URL ||
  (process.env.NODE_ENV === 'development' ? devOrigin : 'http://localhost:4000');

// A single shared connection for the whole app. Views never open their own.
// The server pushes the initial state right on connection, so we only connect
// after the hooks have registered their listeners (see useSimulation).
const socket = io(SERVER_URL, { autoConnect: false });

export default socket;
