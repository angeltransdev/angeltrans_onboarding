// Run once: node server/models/migrate_wage_notice_settings.js
// Adds the Labor Code 2810.5 wage notice fields to company settings. Safe to re-run.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const db = require('./db');

(async () => {
  for (const col of [
    'dba TEXT',
    'mailing_address TEXT',
    'payday TEXT',
    'workers_comp_carrier TEXT',
    'workers_comp_address TEXT',
    'workers_comp_phone VARCHAR(50)',
    'workers_comp_policy VARCHAR(100)',
  ]) {
    await db.query(`ALTER TABLE company_settings ADD COLUMN IF NOT EXISTS ${col}`);
  }
  console.log('Wage notice settings columns are in place.');
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
