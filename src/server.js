const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const express = require('express');
const { Server } = require('socket.io');

const config = require('./config');
const db = require('./db');
const storage = require('./storage');
const { ensureCertificates, localIPv4Addresses } = require('./certificates');
const createRoutes = require('./routes');
const initSockets = require('./sockets');
const { createPeerServer } = require('./peer-server');
const ice = require('./ice');

async function main() {

  await db.init();
  await storage.init();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir, { extensions: ['html'] }));

  app.get('/vendor/peerjs.min.js', (req, res) => {
    res.sendFile(
      path.join(__dirname, '..', 'node_modules', 'peerjs', 'dist', 'peerjs.min.js')
    );
  });

  let server;
  if (config.useHttps) {
    const { keyPath, certPath } = ensureCertificates(config.certDir);
    server = https.createServer(
      {
        key: fs.readFileSync(keyPath),
        cert: fs.readFileSync(certPath),
      },
      app
    );
  } else {
    server = http.createServer(app);
    console.warn(
      '[HTTPS] Mode HTTP activé. Les appels WebRTC ne fonctionneront que sur localhost.'
    );
  }

  const io = new Server(server, {
    maxHttpBufferSize: 1e6,
    cors: { origin: true, credentials: true },
  });
  initSockets(io);
  createPeerServer(app, server);

  app.use('/api', createRoutes(io));

  app.get('/', (req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  await new Promise((resolve) => server.listen(config.port, '0.0.0.0', resolve));

  const scheme = config.useHttps ? 'https' : 'http';
  console.log('');
  console.log('  LOBA est démarré !');
  console.log(`  Local   : ${scheme}://localhost:${config.port}`);
  for (const ip of localIPv4Addresses()) {
    console.log(`  Réseau  : ${scheme}://${ip}:${config.port}`);
  }
  if (ice.hasTurn()) {
    const endpoints = [
      ...config.ice.turnUrls,
      config.ice.cloudflare.keyId && config.ice.cloudflare.apiToken
        ? 'Cloudflare Realtime'
        : '',
    ]
      .filter(Boolean)
      .join(', ');
    console.log(`  Appels  : serveur TURN configuré (${endpoints})`);
    const warning = ice.turnWarning();
    if (warning) {
      console.warn(
        `            ATTENTION : ${warning}.\n` +
          '            Les appels depuis un autre réseau (4G, tunnel) échoueront\n' +
          '            tant que TURN_URLS ne pointe pas vers une adresse publique.'
      );
    }
  } else {
    console.warn(
      '  Appels  : AUCUN serveur TURN configuré. Les appels entre deux réseaux\n' +
        '            différents (4G, NAT strict, tunnel Cloudflare) échoueront.\n' +
        '            Voir docs/06-aller-plus-loin.md section 2.'
    );
  }
  console.log('');

  const shutdown = async () => {
    console.log('\nArrêt du serveur...');
    io.close();
    server.close();
    await db.pool.end().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error('\nImpossible de démarrer LOBA :');
  console.error(error.message);
  console.error(
    '\nVérifie que PostgreSQL et MinIO sont démarrés (docker compose up -d)'
  );
  process.exit(1);
});
