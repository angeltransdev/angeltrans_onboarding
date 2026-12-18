const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;
const useSsl = typeof connectionString === 'string' &&
  !connectionString.includes('localhost') &&
  !connectionString.includes('127.0.0.1') &&
  !connectionString.includes('sslmode=disable');

// The database sleeps when idle and needs a moment to wake. Without these limits a
// stalled connection would leave the request hanging until the browser gives up.
// Worst case (two connection attempts) stays under the client's 30 second timeout.
const pool = new Pool({
  connectionString,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  connectionTimeoutMillis: 8000,
  query_timeout: 20000,
  keepAlive: true,
});

// Without a listener, a dropped idle connection would crash the server.
pool.on('error', (err) => console.error('Idle database connection dropped:', err.message));

// Only the connection step is retried, so a write can never run twice.
async function connect() {
  try {
    return await pool.connect();
  } catch (err) {
    console.error('Database connection failed, retrying once:', err.message);
    return pool.connect();
  }
}

async function query(text, params) {
  const client = await connect();
  let failure;
  // A connection that drops mid-query also emits 'error' on the client itself.
  const onError = (err) => { failure = err; };
  client.on('error', onError);
  try {
    return await client.query(text, params);
  } catch (err) {
    // Postgres errors carry a severity and leave the connection usable; anything else does not.
    if (!err.severity || err.severity === 'FATAL') failure = err;
    throw err;
  } finally {
    client.removeListener('error', onError);
    client.release(failure);
  }
}

module.exports = { query, pool };
