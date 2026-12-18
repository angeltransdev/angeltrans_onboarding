// Run once: node server/models/fix_section30_collision.js
//
// Problem: migrate_contractor.js (Independent Contractor Agreement) and
// add_harassment_policy_section.js both used section_number 30 with
// ON CONFLICT DO UPDATE. The harassment policy overwrote the ICA text but kept
// the ICA's 1099-only filter, so:
//   - W-2 employees are NOT assigned the harassment policy, and
//   - 1099 contractors get the harassment policy instead of their ICA.
//
// Fix: make section 30 (harassment policy) apply to everyone again, and
// re-create the ICA as section 31 for 1099 contractors only.
// Safe to re-run.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const db = require('./db');

(async () => {
  const s30 = await db.query(`SELECT title FROM sections WHERE section_number = 30`);
  if (!/harassment/i.test(s30.rows[0]?.title || '')) {
    throw new Error(`Section 30 is "${s30.rows[0]?.title}", not the harassment policy. Stopping without changes.`);
  }

  // Pull the original ICA text out of migrate_contractor.js so it is not duplicated here.
  const src = require('fs').readFileSync(path.join(__dirname, 'migrate_contractor.js'), 'utf8');
  const m = src.match(/const ICA_CONTENT = `([\s\S]*?)`;/);
  if (!m) throw new Error('Could not find ICA_CONTENT in migrate_contractor.js. Stopping without changes.');
  const icaContent = m[1];

  await db.query('BEGIN');
  await db.query(
    `UPDATE sections SET employment_classification_filter = NULL, job_title_filter = NULL
     WHERE section_number = 30`
  );
  await db.query(`
    INSERT INTO sections (section_number, title, content, has_initials, job_title_filter,
                          employment_classification_filter, display_order, is_active)
    VALUES (31, 'Independent Contractor Agreement', $1, FALSE, NULL, '1099', 3, TRUE)
    ON CONFLICT (section_number) DO NOTHING
  `, [icaContent]);
  await db.query('COMMIT');

  console.log('Section 30 now applies to everyone; ICA restored as section 31 (1099 only).');
  process.exit(0);
})().catch(async e => {
  try { await db.query('ROLLBACK'); } catch {}
  console.error(e.message);
  process.exit(1);
});
