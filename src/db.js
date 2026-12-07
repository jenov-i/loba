const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (error) => {
  console.error('[PostgreSQL] erreur inattendue sur une connexion inactive :', error.message);
});

async function query(text, params = []) {
  return pool.query(text, params);
}

async function one(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows[0] || null;
}

async function many(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

async function init() {
  const schema = fs.readFileSync(
    path.join(__dirname, '..', 'sql', 'schema.sql'),
    'utf8'
  );
  await pool.query(schema);
  console.log('[PostgreSQL] schéma vérifié');
}

module.exports = { pool, query, one, many, init };
