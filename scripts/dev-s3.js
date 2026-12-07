#!/usr/bin/env node

const path = require('node:path');
const fs = require('node:fs');
const S3rver = require('s3rver');
const config = require('../src/config');

const directory = path.join(__dirname, '..', '.data', 's3');
fs.mkdirSync(directory, { recursive: true });

const server = new S3rver({
  port: config.minio.port,
  address: '0.0.0.0',
  silent: false,
  directory,
  configureBuckets: [],
});

server
  .run()
  .then(() => {
    console.log('');
    console.log(`  Stockage S3 de développement démarré sur le port ${config.minio.port}`);
    console.log('  Identifiants à mettre dans .env :');
    console.log('    MINIO_ACCESS_KEY=S3RVER');
    console.log('    MINIO_SECRET_KEY=S3RVER');
    console.log(`  Dossier des fichiers : ${directory}`);
    console.log('');
  })
  .catch((error) => {
    console.error('Impossible de démarrer le stockage S3 :', error.message);
    process.exit(1);
  });
