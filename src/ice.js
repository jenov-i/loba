const crypto = require('node:crypto');
const config = require('./config');

let cloudflareCache = null;

function hasTurn() {
  const { turnUrls, cloudflare } = config.ice;
  return (
    turnUrls.length > 0 ||
    Boolean(cloudflare.keyId && cloudflare.apiToken)
  );
}

function turnWarning() {
  const { turnUrls, cloudflare } = config.ice;

  if (cloudflare.keyId && cloudflare.apiToken) return null;
  if (turnUrls.length === 0) return null;
  const isPrivate = (url) =>
    /^(?:turns?):(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|localhost)/.test(
      url
    );
  return turnUrls.every(isPrivate)
    ? 'adresse privée : ces serveurs TURN ne sont joignables que sur le réseau local'
    : null;
}

function ephemeralTurnCredentials(userId) {
  const { turnSecret, turnTtlSeconds } = config.ice;
  const username = `${Math.floor(Date.now() / 1000) + turnTtlSeconds}:${userId}`;
  const credential = crypto
    .createHmac('sha1', turnSecret)
    .update(username)
    .digest('base64');
  return { username, credential };
}

function staticIceServers(userId) {
  const { stunUrls, turnUrls, turnUsername, turnCredential, turnSecret } = config.ice;

  const iceServers = stunUrls.map((urls) => ({ urls }));

  if (turnUrls.length > 0) {
    if (turnSecret) {
      iceServers.push({ urls: turnUrls, ...ephemeralTurnCredentials(userId) });
    } else if (turnUsername) {
      iceServers.push({
        urls: turnUrls,
        username: turnUsername,
        credential: turnCredential,
      });
    }
  }

  return iceServers;
}

async function cloudflareIceServers() {
  const { keyId, apiToken } = config.ice.cloudflare;
  if (!keyId || !apiToken) return [];

  if (cloudflareCache && cloudflareCache.expiresAt > Date.now()) {
    return cloudflareCache.iceServers;
  }

  try {
    const response = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(keyId)}/credentials/generate-ice-servers`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ttl: config.ice.turnTtlSeconds }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!response.ok) {
      console.warn(
        `[ICE] Cloudflare TURN a répondu ${response.status} : ${(await response.text()).slice(0, 200)}`
      );
      return [];
    }

    const data = await response.json();
    const generated = Array.isArray(data.iceServers)
      ? data.iceServers
      : data.iceServers
        ? [data.iceServers]
        : [];

    const iceServers = generated
      .filter((server) => server && server.urls)
      .map((server) => {

        const urls = (Array.isArray(server.urls) ? server.urls : [server.urls])
          .filter((url) => !/:53(?:\?|$)/.test(url));
        return {
          urls: urls.length === 1 ? urls[0] : urls,
          username: server.username,
          credential: server.credential,
        };
      })
      .filter((server) => server.urls && server.urls.length > 0);

    if (iceServers.length > 0) {

      const ttlMs = Math.max(300, config.ice.turnTtlSeconds - 300) * 1000;
      cloudflareCache = { expiresAt: Date.now() + ttlMs, iceServers };
    }
    return iceServers;
  } catch (error) {
    console.warn('[ICE] Cloudflare TURN injoignable :', error.message);
    return [];
  }
}

async function iceServersFor(userId) {
  const iceServers = staticIceServers(userId);

  const cloudflare = await cloudflareIceServers();
  iceServers.push(...cloudflare);

  return iceServers;
}

module.exports = { iceServersFor, hasTurn, turnWarning };
