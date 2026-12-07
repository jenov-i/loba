#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const config = require('../src/config');
const { ensureCertificates } = require('../src/certificates');

for (const file of ['key.pem', 'cert.pem']) {
  const full = path.join(config.certDir, file);
  if (fs.existsSync(full)) fs.unlinkSync(full);
}

const { certPath } = ensureCertificates(config.certDir);
console.log(`Certificat prêt : ${certPath}`);
