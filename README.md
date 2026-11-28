# Mantra4Change PBL Program Intelligence & Grant Reporting Platform
**Lead Full-Stack Product Developer Internship Assessment Solution**

---

## 🎯 Executive Overview
This application transforms raw, multi-month school Project-Based Learning (PBL) survey data into decision-support intelligence for leadership monthly reviews, and produces verifiable, citation-grounded reports for donors and grant stakeholders.

Built strictly according to the evaluation brief:
- **Tier 1 (Core Program Review & Analytics)**:
  - Multi-dimensional filters (Reporting Month, District, Block, Grade/Class, Subject)
  - Monthly Review Dashboard (Total & Participating Schools, Evidence %, Total Enrollment, Attendance %, MoM Movement)
  - Geographic Rankings (High-performing & Low-performing Districts and Blocks)
  - Deterministic Risk & Gap Engine (`On Track >= 75%`, `Behind 60-75%`, `At Risk 35-60%`, `Critical < 35%`)
  - Grant Reporting Assistant (Finance Utilization, Outcomes, Milestones, Media Records, Grounded Narrative)
- **Tier 2 (Decision Support & Export Readiness)**:
  - Leadership Review Agenda & Discussion Prompts generated from deterministic facts
  - One-click copy/export ready formatting for review meetings and donor memos
- **Tier 3 (Trackable Leadership Interventions)**:
  - Interactive Action Items tracker linked to underperforming districts, blocks, and metrics with ownership and due dates.

---

## 🏗️ Architecture & Data Flow

```mermaid
flowchart TD
    A[Primary PBL CSVs<br/>July, Aug, Sept 2025<br/>6,900 Total Records] --> C[Data Ingestion & Seeding Engine]
    B[Grant Reporting CSVs & Images<br/>Finance, Performance, Media] --> C
    C --> D[(PostgreSQL / SQLite Storage Layer)]
    D --> E[Deterministic Program Intelligence Engine]
    E --> F[REST API Layer - Express.js]
    F --> G[Interactive Decision Dashboard - React + Vite + Recharts]
    F --> H[Grounded Grant Assistant & Media Viewer]
    F --> I[Trackable Action Items Manager]
```

### Flow Separation: Zero-Hallucination Design
$$\text{Raw Response Data} \longrightarrow \text{Deterministic SQL Calculations} \longrightarrow \text{Risk Classifications} \longrightarrow \text{Grounded Synthesis}$$
- Dashboard metrics and risk statuses run **100% on deterministic code logic** (no AI dependencies).
- The Grant Assistant separates **Fact Assembly** from **Narrative Generation**, ensuring every number, district name, and media citation corresponds to a verified database row.

---

## 🗄️ Database Design (PostgreSQL / SQLite Dual Mode)

The system includes a production-ready PostgreSQL DDL ([schema.sql](file:///c:/Users/gouse/Desktop/Assignment/pbl-program-intelligence/schema.sql)) with automatic fallback to an embedded SQLite instance (`better-sqlite3`) for instant zero-configuration demo evaluation.

### Key Tables:
1. `pbl_school_responses`:
   - `reporting_month` (`2025-07`, `2025-08`, `2025-09`)
   - `school_code`, `school_name`, `district_name`, `block_details`
   - `pbl_conducted`, `evidence_submitted`
   - `conducted_classes`, `subjects`
   - `enrolled_c6`, `enrolled_c7`, `enrolled_c8`
   - `attendance_c6_sci`, `attendance_c6_math`, etc.
   - `derived_total_enrollment`, `derived_total_attendance`, `derived_attendance_rate`, `derived_risk_status`
2. `grant_profiles`:
   - `grant_id`, `donor`, `grant_name`, `period_start`, `period_end`, `covered_districts`
   - `budget_line`, `approved_budget_units`, `monthly_utilized_units`, `cumulative_utilized_units`, `cumulative_utilization_rate`
3. `grant_performance_reports`:
   - `grant_id`, `reporting_month`, `pbl_completion_rate`, `evidence_submission_rate`, `total_enrollment`, `total_attendance`, `attendance_rate`, `risk_status`, `milestone_summary`
4. `evidence_media_records`:
   - `record_id`, `record_type`, `grant_id`, `district`, `title`, `summary_or_caption`, `file_name`, `relative_path`
5. `program_action_items`:
   - `id`, `title`, `description`, `target_type`, `target_name`, `owner`, `priority`, `status`, `due_date`, `linked_metric`

---

## 🚀 Quickstart & Setup Guide

### 1. Prerequisites
- **Node.js** (v18+)
- (Optional) **PostgreSQL** (v13+)

### 2. Run the Application
The frontend bundle has been compiled and is served directly by the backend Express server on port `5050`!

```bash
cd c:\Users\gouse\Desktop\Assignment\pbl-program-intelligence

# Install dependencies (already installed)
npm install

# Run database seeder (already loaded 6,900 school rows & grant data)
node seed.js

# Start server
node server.js
```

### 3. Open in Browser
Visit **[http://localhost:5050](http://localhost:5050)** to experience the full interactive application!

---

## ⚙️ Connecting to PostgreSQL (Optional Production Setup)

To point the application to your existing or cloud PostgreSQL instance (e.g. Supabase, Neon, AWS RDS, or local Postgres):

Create a `.env` file inside `pbl-program-intelligence/.env`:
```env
PORT=5050
DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/mantra_pbl
```
Or use discrete environment variables:
```env
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=yourpassword
PGDATABASE=mantra_pbl
```
Then run:
```bash
node seed.js
```
The seeder will automatically execute `schema.sql` on your PostgreSQL database and ingest all July, August, and September records.

---

## 🧪 Live Review Demonstration Guide

During your interview walkthrough:
1. **Interactive Filters**: Change the Month from `2025-07` to `2025-09` and observe the positive Month-over-Month trendline (+18.8% in participation and +28.7% in evidence submission).
2. **Deterministic Risk Logic**: Filter by a low-performing district (e.g., `District B`) to see the system automatically flag the evidence gap and present tailored discussion prompts.
3. **Grant Reporting Assistant**: Navigate to the Grant Assistant tab. Select `GRANT_AA_2025` and cycle `2025-08`. Review the linked student activity photos and copy the citations-grounded donor narrative.
4. **Action Items Tracker**: Navigate to the Action Items tab. Show how team leads can log, assign, and update intervention tickets linked to specific geographic bottlenecks.
5. **AI Disabled Proof**: Switch off the "Grounded Synthesis" toggle to prove the application operates entirely on deterministic rule sets without any external AI requirement.
