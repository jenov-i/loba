const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function localIPv4Addresses() {
  const addresses = [];
  for (const interfaces of Object.values(os.networkInterfaces())) {
    for (const iface of interfaces || []) {
      if (iface.family === 'IPv4' && !iface.internal) addresses.push(iface.address);
    }
  }
  return addresses;
}

function ensureCertificates(certDir) {
  const keyPath = path.join(certDir, 'key.pem');
  const certPath = path.join(certDir, 'cert.pem');

  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    return { keyPath, certPath };
  }

  fs.mkdirSync(certDir, { recursive: true });

  const altNames = [
    'DNS:localhost',
    'IP:127.0.0.1',
    ...localIPv4Addresses().map((ip) => `IP:${ip}`),
  ].join(',');

  console.log('[HTTPS] Génération du certificat auto-signé...');
  execFileSync(
    'openssl',
    [
      'req', '-x509',
      '-newkey', 'rsa:2048',
      '-nodes',
      '-keyout', keyPath,
      '-out', certPath,
      '-days', '365',
      '-subj', '/C=CF/ST=Bangui/O=LOBA/CN=localhost',
      '-addext', `subjectAltName=${altNames}`,
    ],
    { stdio: 'ignore' }
  );
  console.log('[HTTPS] Certificat créé dans certs/');

  return { keyPath, certPath };
}

module.exports = { ensureCertificates, localIPv4Addresses };
