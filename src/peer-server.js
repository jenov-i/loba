const { ExpressPeerServer } = require('peer');
const { WebSocketServer } = require('ws');

function createPeerServer(app, server) {

  const peerServer = ExpressPeerServer(server, {
    path: '/',
    proxied: true,
    allow_discovery: false,
    createWebSocketServer: () => {
      const wss = new WebSocketServer({ noServer: true });
      server.on('upgrade', (request, socket, head) => {
        const pathname = new URL(request.url, 'https://localhost').pathname;
        if (pathname !== '/peer/peerjs') return;
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      });
      return wss;
    },
  });

  app.use('/peer', peerServer);

  peerServer.on('connection', (client) => {
    console.log(`[PeerJS] client connecté : ${client.getId()}`);
  });

  peerServer.on('disconnect', (client) => {
    console.log(`[PeerJS] client déconnecté : ${client.getId()}`);
  });

  return peerServer;
}

module.exports = { createPeerServer };
