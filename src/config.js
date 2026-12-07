const path = require('node:path');
require('dotenv').config({ quiet: true });

function splitList(value) {
  return String(value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const config = {
  port: Number(process.env.PORT || 3000),
  useHttps: process.env.HTTPS !== 'false',

  databaseUrl:
    process.env.DATABASE_URL || 'postgres://loba:loba@localhost:5432/loba',

  sessionCookieName: process.env.SESSION_COOKIE || 'loba_session',
  sessionDurationDays: 30,

  minio: {
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: Number(process.env.MINIO_PORT || 9000),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    bucket: process.env.MINIO_BUCKET || 'loba',
  },

  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 25) * 1024 * 1024,

  ice: {
    stunUrls: splitList(process.env.STUN_URLS).length
      ? splitList(process.env.STUN_URLS)
      : ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'],

    turnUrls: splitList(process.env.TURN_URLS),
    turnUsername: process.env.TURN_USERNAME || '',
    turnCredential: process.env.TURN_CREDENTIAL || '',

    turnSecret: process.env.TURN_SECRET || '',
    turnTtlSeconds: Number(process.env.TURN_TTL_SECONDS || 3600),

    cloudflare: {
      keyId: process.env.CF_TURN_KEY_ID || '',
      apiToken: process.env.CF_TURN_API_TOKEN || '',
    },
  },

  certDir: path.join(__dirname, '..', 'certs'),
};

module.exports = config;
