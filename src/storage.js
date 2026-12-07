const Minio = require('minio');
const config = require('./config');

const client = new Minio.Client({
  endPoint: config.minio.endPoint,
  port: config.minio.port,
  useSSL: config.minio.useSSL,
  accessKey: config.minio.accessKey,
  secretKey: config.minio.secretKey,
});

const bucket = config.minio.bucket;
let ready = false;

async function init() {
  try {
    const exists = await client.bucketExists(bucket);
    if (!exists) {
      await client.makeBucket(bucket);
      console.log(`[MinIO] bucket "${bucket}" créé`);
    } else {
      console.log(`[MinIO] bucket "${bucket}" prêt`);
    }
    ready = true;
  } catch (error) {

    try {
      if (await client.bucketExists(bucket)) {
        ready = true;
        console.log(`[MinIO] bucket "${bucket}" prêt`);
        return;
      }
    } catch {

    }

    ready = false;
    console.warn(
      '[MinIO] indisponible : le chat fonctionnera, mais pas les fichiers/vocaux.\n' +
        '        Vérifie que MinIO est démarré (docker compose up -d) puis relance le serveur.\n' +
        `        Détail : ${error.message}`
    );
  }
}

function ensureReady() {
  if (!ready) {
    const error = new Error(
      "Le stockage MinIO n'est pas disponible. Démarre-le puis relance le serveur."
    );
    error.code = 'STORAGE_UNAVAILABLE';
    throw error;
  }
}

function sanitizeName(name) {
  return String(name || 'fichier')
    .replace(/[^\w.\- ]+/g, '_')
    .slice(-120);
}

async function putObject(key, buffer, mime) {
  ensureReady();
  await client.putObject(bucket, key, buffer, {
    'Content-Type': mime || 'application/octet-stream',
  });
}

async function getObject(key) {
  ensureReady();
  return client.getObject(bucket, key);
}

async function removeObject(key) {
  try {
    await client.removeObject(bucket, key);
  } catch {

  }
}

function safeDownloadName(name) {
  return sanitizeName(name).replace(/["\r\n]/g, '');
}

module.exports = {
  init,
  putObject,
  getObject,
  removeObject,
  safeDownloadName,
  isReady: () => ready,
};
