// Run once: node server/models/update_content_2026_12.js
// December 2026 content cleanup, approved by the owner:
//  - No background checks are run, and the offer letters no longer require a drug test.
//  - Vans are not FMCSA/DOT regulated, so the DOT drug and alcohol policy (section 22) is retired.
//  - No health insurance is offered, so health insurance and COBRA wording is removed.
// Each edit must match exactly once; if anything does not match, nothing is changed.
// Pass --backup <file> to write the original text to a JSON file first.
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const db = require('./db');

const SECTION_EDITS = {
  1: [
    ['• Satisfactory completion of a background check.\n', ''],
    ['• Satisfactory completion of a five-panel drug test.\n', ''],
    ['• Drug and Alcohol Policy for Employees subject to Department of Transportation regulations\n', ''],
  ],
  29: [
    ['• Satisfactory completion of a background check.\n', ''],
    ['• Satisfactory completion of a five-panel drug test.\n', ''],
    ['• Drug and Alcohol Policy for Contractors subject to Department of Transportation regulations\n', ''],
  ],
  2: [
    ['• Compelling Benefits: paid time off and health insurance for employees.', '• Compelling Benefits: paid time off for employees.'],
  ],
  3: [
    ['• Compelling Benefits: paid time off and health insurance for employees.', '• Compelling Benefits: paid time off for employees.'],
    ['• Medical, Dental, and Vision insurance. NOTE: Employees who work on average less than 30 hours per week are not eligible for medical, dental and vision insurance.\n', ''],
  ],
  28: [
    ['• Section 22: DOT Drug and Alcohol Policy (FMCSA)\n', ''],
  ],
};

const TERMINATION_EDITS = {
  'Termination Notice': [
    ['Your health insurance coverage, if applicable, will continue through the end of the month in which your employment terminates. You will receive information regarding your right to continue coverage under COBRA separately.\n\n', ''],
    ['If you have questions about your final paycheck, benefits continuation, or return of Company property,', 'If you have questions about your final paycheck or return of Company property,'],
  ],
  'Final Wage Acknowledgement': [
    ['6. COBRA RIGHTS: I understand I will receive information separately regarding my right to continue health insurance coverage under COBRA, if applicable.\n\n', ''],
  ],
};

function applyEdits(label, content, edits) {
  let out = content;
  for (const [from, to] of edits) {
    const count = out.split(from).length - 1;
    if (count !== 1) throw new Error(`${label}: expected 1 match, found ${count}: ${from.slice(0, 80)}`);
    out = out.replace(from, () => to);
  }
  return out;
}

(async () => {
  const backupIdx = process.argv.indexOf('--backup');
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const backup = { sections: {}, termination_sections: {} };

    for (const [num, edits] of Object.entries(SECTION_EDITS)) {
      const { rows } = await client.query('SELECT id, content FROM sections WHERE section_number=$1 FOR UPDATE', [num]);
      if (rows.length !== 1) throw new Error(`Section ${num} not found`);
      backup.sections[num] = rows[0].content;
      const updated = applyEdits(`Section ${num}`, rows[0].content, edits);
      await client.query('UPDATE sections SET content=$1 WHERE id=$2', [updated, rows[0].id]);
      console.log(`Section ${num}: ${edits.length} edit(s)`);
    }

    for (const [title, edits] of Object.entries(TERMINATION_EDITS)) {
      const { rows } = await client.query('SELECT id, content FROM termination_sections WHERE title=$1 FOR UPDATE', [title]);
      if (rows.length !== 1) throw new Error(`Termination section "${title}" not found`);
      backup.termination_sections[title] = rows[0].content;
      const updated = applyEdits(title, rows[0].content, edits);
      await client.query('UPDATE termination_sections SET content=$1 WHERE id=$2', [updated, rows[0].id]);
      console.log(`${title}: ${edits.length} edit(s)`);
    }

    // Retire the DOT policy. Signed copies stay in employee_sections for the record.
    const dot = await client.query(
      `UPDATE sections SET is_active=FALSE WHERE section_number=22 AND title ILIKE '%DOT%' RETURNING id`);
    if (dot.rowCount !== 1) throw new Error('Section 22 (DOT policy) not found');
    console.log('Section 22 (DOT policy) retired');

    if (backupIdx > -1) {
      fs.writeFileSync(process.argv[backupIdx + 1], JSON.stringify(backup, null, 2));
      console.log('Backup written');
    }
    await client.query('COMMIT');
    console.log('Done.');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
  process.exit(0);
})().catch(e => { console.error('No changes made:', e.message); process.exit(1); });
