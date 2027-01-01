const { createProxyMiddleware } = require('http-proxy-middleware');

// Lets the dev server forward Socket.IO traffic to the backend so the app works
// from any host (including remote previews) without exposing port 4000 directly.
module.exports = function setupProxy(app) {
  app.use(
    createProxyMiddleware('/socket.io', {
      target: process.env.SOCKET_PROXY_TARGET || 'http://localhost:4000',
      ws: true,
      changeOrigin: true,
      logLevel: 'warn'
    })
  );
};
