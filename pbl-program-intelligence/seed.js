const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { query, sqliteDb, getDbType } = require('./db');

async function initSchema() {
  console.log('[Seed] Initializing database schema...');
  const schemaFile = path.join(__dirname, 'schema.sql');
  let ddl = fs.readFileSync(schemaFile, 'utf8');

  if (getDbType() === 'sqlite') {
    ddl = ddl
      .replace(/SERIAL PRIMARY KEY/g, 'INTEGER PRIMARY KEY AUTOINCREMENT')
      .replace(/TIMESTAMP DEFAULT CURRENT_TIMESTAMP/g, 'DATETIME DEFAULT CURRENT_TIMESTAMP')
      .replace(/NUMERIC\(\d+,\s*\d+\)/g, 'REAL')
      .replace(/BOOLEAN/g, 'INTEGER');
    sqliteDb.exec(ddl);
  } else {
    // Postgres / Neon
    const statements = ddl.split(';').map(s => s.trim()).filter(Boolean);
    for (const stmt of statements) {
      await query(stmt);
    }
  }
  console.log('[Seed] Schema created successfully.');
}

function parseCsvFile(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
}

async function seedData() {
  await initSchema();

  const packageRoot = path.join(__dirname, '..', 'candidate_package');

  // Check count
  const existingCount = await query('SELECT count(*) as count FROM pbl_school_responses');
  const count = parseInt(existingCount.rows[0].count || existingCount.rows[0]['count(*)'] || 0);

  if (count > 0) {
    console.log(`[Seed] Database already has ${count} records. Clearing for fresh load...`);
    await query('DELETE FROM pbl_school_responses');
    await query('DELETE FROM grant_profiles');
    await query('DELETE FROM grant_performance_reports');
    await query('DELETE FROM evidence_media_records');
    await query('DELETE FROM program_action_items');
  }

  // 1. Primary PBL Files
  console.log('[Seed] Ingesting Primary PBL Data (High-Performance Chunked Inserts)...');
  const pblMonths = [
    { month: 'July', file: 'PBL_School_Response_Data_July_2025.csv' },
    { month: 'August', file: 'PBL_School_Response_Data_August_2025.csv' },
    { month: 'September', file: 'PBL_School_Response_Data_September_2025.csv' }
  ];

  for (const item of pblMonths) {
    const filePath = path.join(packageRoot, '02_Primary_PBL_Data', 'csv_exports', item.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`File not found: ${filePath}`);
      continue;
    }
    const rows = await parseCsvFile(filePath);
    console.log(`[Seed] Ingesting ${rows.length} rows for ${item.month} 2025...`);

    if (getDbType() === 'sqlite') {
      const insertStmt = sqliteDb.prepare(`
        INSERT INTO pbl_school_responses (
          reporting_month, response_timestamp, school_name, school_code, district_name,
          block_details, pbl_conducted, evidence_submitted, conducted_classes, subjects,
          enrolled_c6, attendance_c6_sci, attendance_c6_math,
          enrolled_c7, attendance_c7_sci, attendance_c7_math,
          enrolled_c8, attendance_c8_sci, attendance_c8_math,
          derived_total_enrollment, derived_total_attendance, derived_attendance_rate, derived_risk_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertMany = sqliteDb.transaction((records) => {
        for (const r of records) {
          const isConducted = (r['Was the PBL project conducted in your school this month?'] || '').trim().toLowerCase() === 'yes' ? 1 : 0;
          const isEvidence = (r['Was evidence submitted for the completed PBL project?'] || '').trim().toLowerCase() === 'yes' ? 1 : 0;
          insertStmt.run(
            r['Reporting Month'] || '', r['Timestamp'] || null, r['What is the name of your school?'] || '',
            r["What is your school's synthetic school code?"] || '', r['What is the name of your district?'] || '',
            r['Block Details'] || '', isConducted, isEvidence,
            r['In which class/classes did you conduct the PBL project?'] || '', r['Which subject do you teach?'] || '',
            parseInt(r['Total number of students enrolled in Class 6, including all sections'] || 0),
            parseInt(r['Average student attendance during the Class 6 PBL Science session. If you did not teach Science in Class 6, enter 0.'] || 0),
            parseInt(r['Average student attendance during the Class 6 PBL Math session. If you did not teach Math in Class 6, enter 0.'] || 0),
            parseInt(r['Total number of students enrolled in Class 7, including all sections'] || 0),
            parseInt(r['Average student attendance during the Class 7 PBL Science session. If you did not teach Science in Class 7, enter 0.'] || 0),
            parseInt(r['Average student attendance during the Class 7 PBL Math session. If you did not teach Math in Class 7, enter 0.'] || 0),
            parseInt(r['Total number of students enrolled in Class 8, including all sections'] || 0),
            parseInt(r['Average student attendance during the Class 8 PBL Science session. If you did not teach Science in Class 8, enter 0.'] || 0),
            parseInt(r['Average student attendance during the Class 8 PBL Math session. If you did not teach Math in Class 8, enter 0.'] || 0),
            parseInt(r['Derived: Total enrollment across Classes 6-8'] || 0),
            parseInt(r['Derived: Total attendance across PBL Science and Math sessions'] || 0),
            parseFloat(r['Derived: Overall PBL attendance rate'] || 0),
            r['Derived: Risk status'] || 'Pending'
          );
        }
      });
      insertMany(rows);
    } else {
      // Postgres / Neon Batching: 100 rows per query
      const chunkSize = 100;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        const valuePlaceholders = [];
        const params = [];
        let pIndex = 1;

        for (const r of chunk) {
          const isConducted = (r['Was the PBL project conducted in your school this month?'] || '').trim().toLowerCase() === 'yes';
          const isEvidence = (r['Was evidence submitted for the completed PBL project?'] || '').trim().toLowerCase() === 'yes';

          const placeholders = [];
          for (let col = 0; col < 23; col++) {
            placeholders.push(`$${pIndex++}`);
          }
          valuePlaceholders.push(`(${placeholders.join(', ')})`);

          params.push(
            r['Reporting Month'] || '',
            r['Timestamp'] || null,
            r['What is the name of your school?'] || '',
            r["What is your school's synthetic school code?"] || '',
            r['What is the name of your district?'] || '',
            r['Block Details'] || '',
            isConducted,
            isEvidence,
            r['In which class/classes did you conduct the PBL project?'] || '',
            r['Which subject do you teach?'] || '',
            parseInt(r['Total number of students enrolled in Class 6, including all sections'] || 0),
            parseInt(r['Average student attendance during the Class 6 PBL Science session. If you did not teach Science in Class 6, enter 0.'] || 0),
            parseInt(r['Average student attendance during the Class 6 PBL Math session. If you did not teach Math in Class 6, enter 0.'] || 0),
            parseInt(r['Total number of students enrolled in Class 7, including all sections'] || 0),
            parseInt(r['Average student attendance during the Class 7 PBL Science session. If you did not teach Science in Class 7, enter 0.'] || 0),
            parseInt(r['Average student attendance during the Class 7 PBL Math session. If you did not teach Math in Class 7, enter 0.'] || 0),
            parseInt(r['Total number of students enrolled in Class 8, including all sections'] || 0),
            parseInt(r['Average student attendance during the Class 8 PBL Science session. If you did not teach Science in Class 8, enter 0.'] || 0),
            parseInt(r['Average student attendance during the Class 8 PBL Math session. If you did not teach Math in Class 8, enter 0.'] || 0),
            parseInt(r['Derived: Total enrollment across Classes 6-8'] || 0),
            parseInt(r['Derived: Total attendance across PBL Science and Math sessions'] || 0),
            parseFloat(r['Derived: Overall PBL attendance rate'] || 0),
            r['Derived: Risk status'] || 'Pending'
          );
        }

        const sql = `
          INSERT INTO pbl_school_responses (
            reporting_month, response_timestamp, school_name, school_code, district_name,
            block_details, pbl_conducted, evidence_submitted, conducted_classes, subjects,
            enrolled_c6, attendance_c6_sci, attendance_c6_math,
            enrolled_c7, attendance_c7_sci, attendance_c7_math,
            enrolled_c8, attendance_c8_sci, attendance_c8_math,
            derived_total_enrollment, derived_total_attendance, derived_attendance_rate, derived_risk_status
          ) VALUES ${valuePlaceholders.join(', ')}
        `;
        await query(sql, params);
      }
    }
  }

  // 2. Grant Profiles and Finance
  console.log('[Seed] Ingesting Grant Profile and Finance...');
  const grantProfilePath = path.join(packageRoot, '03_Grant_Reporting_Evidence', 'csv', '01_Grant_Profile_and_Finance.csv');
  if (fs.existsSync(grantProfilePath)) {
    const gpRows = await parseCsvFile(grantProfilePath);
    for (const r of gpRows) {
      await query(`
        INSERT INTO grant_profiles (
          grant_id, donor, grant_name, period_start, period_end, covered_districts,
          reporting_month, budget_line, approved_budget_units, monthly_utilized_units,
          cumulative_utilized_units, cumulative_utilization_rate, finance_note
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      `, [
        r.grant_id, r.donor, r.grant_name, r.period_start, r.period_end, r.covered_districts,
        r.reporting_month, r.budget_line, parseFloat(r.approved_budget_units || 0),
        parseFloat(r.monthly_utilized_units || 0), parseFloat(r.cumulative_utilized_units || 0),
        parseFloat(r.cumulative_utilization_rate || 0), r.finance_note
      ]);
    }
  }

  // 3. Grant Performance and Reports
  console.log('[Seed] Ingesting Grant Performance and Reports...');
  const grantPerfPath = path.join(packageRoot, '03_Grant_Reporting_Evidence', 'csv', '02_Grant_Performance_and_Report_Material.csv');
  if (fs.existsSync(grantPerfPath)) {
    const gpRows = await parseCsvFile(grantPerfPath);
    for (const r of gpRows) {
      await query(`
        INSERT INTO grant_performance_reports (
          grant_id, donor, grant_name, reporting_month, period_end_date, report_due_date,
          report_status, covered_districts, sampled_school_records, schools_completed_pbl,
          pbl_completion_rate, schools_with_evidence, evidence_submission_rate,
          total_enrollment, total_attendance, attendance_rate, risk_status,
          milestone_summary, draft_report_text
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      `, [
        r.grant_id, r.donor, r.grant_name, r.reporting_month, r.period_end_date, r.report_due_date,
        r.report_status, r.covered_districts, parseInt(r.sampled_school_records || 0),
        parseInt(r.schools_completed_pbl || 0), parseFloat(r.pbl_completion_rate || 0),
        parseInt(r.schools_with_evidence || 0), parseFloat(r.evidence_submission_rate || 0),
        parseInt(r.total_enrollment || 0), parseInt(r.total_attendance || 0),
        parseFloat(r.attendance_rate || 0), r.risk_status, r.milestone_summary, r.draft_report_text
      ]);
    }
  }

  // 4. Evidence and Media Index
  console.log('[Seed] Ingesting Evidence and Media Index...');
  const mediaPath = path.join(packageRoot, '03_Grant_Reporting_Evidence', 'csv', '03_Evidence_and_Media_Index.csv');
  if (fs.existsSync(mediaPath)) {
    const mRows = await parseCsvFile(mediaPath);
    for (const r of mRows) {
      await query(`
        INSERT INTO evidence_media_records (
          record_id, record_type, grant_id, donor, reporting_month,
          district, title, summary_or_caption, file_name, relative_path, usage_note
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        r.record_id, r.record_type, r.grant_id, r.donor, r.reporting_month,
        r.district, r.title, r.summary_or_caption, r.file_name, r.relative_path, r.usage_note
      ]);
    }
  }

  // 5. Seed Initial Program Action Items
  console.log('[Seed] Seeding Trackable Program Action Items...');
  const sampleActions = [
    {
      title: 'Direct Block Officer follow-up in District A - Block 001',
      description: 'Address sub-60% evidence submission gap observed in August cycle through on-site field facilitation.',
      target_type: 'Block',
      target_name: 'District A - Block 001',
      owner: 'PBL Program Field Lead',
      priority: 'Critical',
      status: 'Open',
      due_date: '2025-10-15',
      linked_metric: 'Evidence Submission (52.4%)'
    },
    {
      title: 'Class 8 Math session attendance intervention',
      description: 'Analyze lower student turnout in Grade 8 mathematics PBL modules compared to science sessions.',
      target_type: 'Subject',
      target_name: 'Mathematics Grade 8',
      owner: 'Curriculum & Pedagogy Specialist',
      priority: 'High',
      status: 'In Progress',
      due_date: '2025-10-20',
      linked_metric: 'Attendance Discrepancy'
    },
    {
      title: 'Grant AA Q1 Final Financial Utilization Reconciliation',
      description: 'Ensure community showcase expenses are reconciled before submitting the Donor AA comprehensive report.',
      target_type: 'Grant',
      target_name: 'GRANT_AA_2025',
      owner: 'Grant Finance Manager',
      priority: 'High',
      status: 'Open',
      due_date: '2025-10-10',
      linked_metric: 'Financial Utilization (78.3%)'
    },
    {
      title: 'Distribute exemplar evidence portfolios to low-compliance schools',
      description: 'Provide step-by-step photographic evidence submission guides to schools falling in the Behind tier.',
      target_type: 'District',
      target_name: 'District B',
      owner: 'School Enablement Team',
      priority: 'Medium',
      status: 'Open',
      due_date: '2025-10-25',
      linked_metric: 'Evidence Submission (<65%)'
    }
  ];

  for (const a of sampleActions) {
    await query(`
      INSERT INTO program_action_items (
        title, description, target_type, target_name, owner, priority, status, due_date, linked_metric
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [a.title, a.description, a.target_type, a.target_name, a.owner, a.priority, a.status, a.due_date, a.linked_metric]);
  }

  console.log('[Seed] Completed successfully! All tables loaded on Neon Cloud PostgreSQL.');
}

if (require.main === module) {
  seedData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed Error]:', err);
      process.exit(1);
    });
}

module.exports = { seedData };
