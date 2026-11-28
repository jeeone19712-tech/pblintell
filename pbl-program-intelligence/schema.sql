-- Schema
-- Table 1: Primary PBL School Monthly Responses
CREATE TABLE IF NOT EXISTS pbl_school_responses (
    id SERIAL PRIMARY KEY,
    reporting_month VARCHAR(7) NOT NULL,
    response_timestamp TIMESTAMP,
    school_name VARCHAR(255) NOT NULL,
    school_code VARCHAR(100) NOT NULL,
    district_name VARCHAR(100) NOT NULL,
    block_details VARCHAR(150) NOT NULL,
    pbl_conducted BOOLEAN NOT NULL DEFAULT FALSE,
    evidence_submitted BOOLEAN NOT NULL DEFAULT FALSE,
    conducted_classes VARCHAR(100),
    subjects VARCHAR(100),
    enrolled_c6 INTEGER DEFAULT 0,
    attendance_c6_sci INTEGER DEFAULT 0,
    attendance_c6_math INTEGER DEFAULT 0,
    enrolled_c7 INTEGER DEFAULT 0,
    attendance_c7_sci INTEGER DEFAULT 0,
    attendance_c7_math INTEGER DEFAULT 0,
    enrolled_c8 INTEGER DEFAULT 0,
    attendance_c8_sci INTEGER DEFAULT 0,
    attendance_c8_math INTEGER DEFAULT 0,
    derived_total_enrollment INTEGER DEFAULT 0,
    derived_total_attendance INTEGER DEFAULT 0,
    derived_attendance_rate NUMERIC(6, 2) DEFAULT 0.0,
    derived_risk_status VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pbl_month ON pbl_school_responses(reporting_month);
CREATE INDEX IF NOT EXISTS idx_pbl_district ON pbl_school_responses(district_name);
CREATE INDEX IF NOT EXISTS idx_pbl_block ON pbl_school_responses(block_details);
CREATE INDEX IF NOT EXISTS idx_pbl_school ON pbl_school_responses(school_code);

-- table 2: Grant Profile and Finace
CREATE TABLE IF NOT EXISTS grant_profiles (
    id SERIAL PRIMARY KEY,
    grant_id VARCHAR(50) NOT NULL,
    donor VARCHAR(150) NOT NULL,
    grant_name VARCHAR(255) NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    covered_districts TEXT,
    reporting_month VARCHAR(7) NOT NULL,
    budget_line VARCHAR(150),
    approved_budget_units NUMERIC(12, 2) DEFAULT 0.0,
    monthly_utilized_units NUMERIC(12, 2) DEFAULT 0.0,
    cumulative_utilized_units NUMERIC(12, 2) DEFAULT 0.0,
    cumulative_utilization_rate NUMERIC(6, 4) DEFAULT 0.0,
    finance_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_grant_profile_month ON grant_profiles(grant_id, reporting_month);

-- table 3: Grant Performance and Report Material
CREATE TABLE IF NOT EXISTS grant_performance_reports (
    id SERIAL PRIMARY KEY,
    grant_id VARCHAR(50) NOT NULL,
    donor VARCHAR(150) NOT NULL,
    grant_name VARCHAR(255) NOT NULL,
    reporting_month VARCHAR(7) NOT NULL,
    period_end_date DATE,
    report_due_date DATE,
    report_status VARCHAR(50),
    covered_districts TEXT,
    sampled_school_records INTEGER DEFAULT 0,
    schools_completed_pbl INTEGER DEFAULT 0,
    pbl_completion_rate NUMERIC(6, 4) DEFAULT 0.0,
    schools_with_evidence INTEGER DEFAULT 0,
    evidence_submission_rate NUMERIC(6, 4) DEFAULT 0.0,
    total_enrollment INTEGER DEFAULT 0,
    total_attendance INTEGER DEFAULT 0,
    attendance_rate NUMERIC(6, 4) DEFAULT 0.0,
    risk_status VARCHAR(50),
    milestone_summary TEXT,
    draft_report_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_grant_perf_month ON grant_performance_reports(grant_id, reporting_month);

-- table 4: Evidence and Media Index
CREATE TABLE IF NOT EXISTS evidence_media_records (
    id SERIAL PRIMARY KEY,
    record_id VARCHAR(50) NOT NULL,
    record_type VARCHAR(50),
    grant_id VARCHAR(50) NOT NULL,
    donor VARCHAR(150) NOT NULL,
    reporting_month VARCHAR(7) NOT NULL,
    district VARCHAR(100),
    title VARCHAR(255),
    summary_or_caption TEXT,
    file_name VARCHAR(255),
    relative_path VARCHAR(255),
    usage_note TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_evidence_grant_month ON evidence_media_records(grant_id, reporting_month);

-- table 5: Recommended Leadership Actions (Tier 3 Trackable Items)
CREATE TABLE IF NOT EXISTS program_action_items (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    target_type VARCHAR(50), 
    target_name VARCHAR(150),
    owner VARCHAR(100) NOT NULL,
    priority VARCHAR(20) NOT NULL, 
    status VARCHAR(50) NOT NULL DEFAULT 'Open', 
    due_date DATE,
    linked_metric VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
