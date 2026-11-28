/**
 * Deterministic Program Intelligence and Risk Engine
 * Implements exact logic required by Mantra4Change Prework Assignment Brief
 * 
 * Suggested & Implemented Thresholds:
 * - On Track:  >= 75%
 * - Behind:    60% to < 75%
 * - At Risk:   35% to < 60%
 * - Critical:  < 35%
 */

function classifyRisk(rate) {
  if (rate === null || rate === undefined || isNaN(rate)) return 'Unknown';
  if (rate >= 0.75) return 'On Track';
  if (rate >= 0.60) return 'Behind';
  if (rate >= 0.35) return 'At Risk';
  return 'Critical';
}

function getRiskColor(status) {
  switch (status) {
    case 'On Track': return '#10b981'; // Green
    case 'Behind':   return '#f59e0b'; // Amber / Yellow
    case 'At Risk':  return '#f97316'; // Orange
    case 'Critical': return '#ef4444'; // Red
    default:         return '#6b7280'; // Gray
  }
}

/**
 * Explains deterministic why a geography or indicator is in its current state
 */
function explainRisk(metricName, currentRate, targetRate = 0.75, momChange = null) {
  const status = classifyRisk(currentRate);
  const currentPct = (currentRate * 100).toFixed(1);
  let rationale = '';

  if (status === 'On Track') {
    rationale = `${metricName} is performing strongly at ${currentPct}%, surpassing the programmatic target (>= 75%).`;
  } else if (status === 'Behind') {
    rationale = `${metricName} stands at ${currentPct}%, lagging behind target (75%) but maintaining baseline engagement (60%-75%).`;
  } else if (status === 'At Risk') {
    rationale = `${metricName} has dropped to ${currentPct}%, indicating serious implementation friction or reporting latency (35%-60%). Requires targeted district support.`;
  } else {
    rationale = `CRITICAL ALERT: ${metricName} is at ${currentPct}%, well below acceptable operational thresholds (< 35%). Requires immediate escalation and block officer intervention.`;
  }

  if (momChange !== null) {
    const changePct = (momChange * 100).toFixed(1);
    if (momChange > 0) {
      rationale += ` Month-over-month trajectory shows positive momentum (+${changePct}%).`;
    } else if (momChange < 0) {
      rationale += ` Month-over-month trajectory has deteriorated (${changePct}%).`;
    } else {
      rationale += ` Metric remained unchanged month-over-month.`;
    }
  }

  return {
    status,
    currentRate,
    currentPct: `${currentPct}%`,
    color: getRiskColor(status),
    explanation: rationale
  };
}

/**
 * Synthesizes deterministic leadership review meeting discussion points
 */
function generateDeterministicDiscussionPoints(kpis, districtRanks, blockRanks) {
  const points = [];

  // 1. Overall participation overview
  points.push({
    category: 'Progress & Momentum',
    title: 'PBL Project Rollout Adoption',
    detail: `Overall school participation reached ${kpis.participationRatePct} (${kpis.participatingSchools} of ${kpis.totalSchools} schools reporting active PBL projects). MoM change: ${kpis.momParticipation >= 0 ? '+' : ''}${(kpis.momParticipation * 100).toFixed(1)}%.`
  });

  // 2. Evidence compliance gap
  points.push({
    category: 'Implementation Quality & Verification',
    title: 'Evidence Submission Discrepancy',
    detail: `Evidence submission stands at ${kpis.evidenceRatePct} (${kpis.schoolsWithEvidence} schools). The gap between conducting projects and submitting verified portfolios is ${(kpis.participationRate - kpis.evidenceRate > 0 ? ((kpis.participationRate - kpis.evidenceRate) * 100).toFixed(1) : '0')}% of schools, highlighting a bottleneck in documentation upload rather than pedagogy.`
  });

  // 3. Low performing district callout
  if (districtRanks.lowPerformers && districtRanks.lowPerformers.length > 0) {
    const worst = districtRanks.lowPerformers[0];
    points.push({
      category: 'Geographic Intervention',
      title: `Priority Follow-up: ${worst.district_name}`,
      detail: `${worst.district_name} is ranked lowest with a participation rate of ${(worst.participation_rate * 100).toFixed(1)}% and evidence rate of ${(worst.evidence_rate * 100).toFixed(1)}% (${worst.risk_status}). Focus team facilitation on this cluster.`
    });
  }

  // 4. Critical block callout
  if (blockRanks.lowPerformers && blockRanks.lowPerformers.length > 0) {
    const worstBlock = blockRanks.lowPerformers[0];
    points.push({
      category: 'Block-Level Accountability',
      title: `Block Intervention: ${worstBlock.block_details}`,
      detail: `Block ${worstBlock.block_details} exhibits critical compliance risk with only ${(worstBlock.evidence_rate * 100).toFixed(1)}% evidence submitted. Block Education Officer (BEO) coordination recommended before next monthly sprint.`
    });
  }

  // 5. Next Steps
  points.push({
    category: 'Review Action Prompts',
    title: 'Leadership Action Prompt',
    detail: 'Mandate bi-weekly evidence clinics for schools classified as "Critical" and "At Risk", while showcasing top districts as peer mentoring hubs.'
  });

  return points;
}

module.exports = {
  classifyRisk,
  getRiskColor,
  explainRisk,
  generateDeterministicDiscussionPoints
};
