import type {
  CompanyAuditReport,
  EnrichedProspect,
  PlanMode,
  ProspectRow,
  SortMode,
} from '@/types/adside';

export const SHORTLIST_SNAPSHOT_DATE = '2026-12-16';

export const STORAGE_KEYS = {
  status: 'adside_review_status_v4',
  notes: 'adside_review_notes_v4',
  links: 'adside_link_checked_v4',
  customData: 'adside_custom_rows_v4',
  customAudits: 'adside_custom_audits_v1',
  theme: 'adside_bento_theme_v1',
  planMode: 'adside_plan_mode_v1',
  monthlySpendK: 'adside_monthly_spend_k_v1',
  offsetPct: 'adside_offset_pct_v1',
} as const;

export const REVIEW_STATUS_OPTIONS = [
  'Draft (Cleaned)',
  'Link Verified',
  'Approved by Adside',
  'Needs Proof / Edit',
  'Exclude',
] as const;

export const START_FIRST = new Set(['Harper', 'PointOne', 'Composio']);

export function normalizeDomainKey(d: string | undefined | null): string {
  return String(d || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];
}

export function parseCSV(text: string): ProspectRow[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (c === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (c === '\n' || c === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  return rows
    .slice(1)
    .filter((r) => r.length >= headers.length && r.some((cell) => cell.trim() !== ''))
    .map((r) => {
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (h === 'icp_score' || h === 'qa_score') return;
        obj[h] = r[idx] ?? '';
      });
      return obj as unknown as ProspectRow;
    });
}

export function classifyTriggerGroup(trigger: string): string {
  const s = trigger || '';
  if (/Ad Library/i.test(s)) return 'Ad Library';
  if (/YC Jobs/i.test(s) && /Ashby|LinkedIn/i.test(s)) return 'YC + Board';
  if (/YC Jobs/i.test(s)) return 'YC Jobs';
  if (/Ashby/i.test(s)) return 'Ashby';
  if (/LinkedIn/i.test(s)) return 'LinkedIn';
  if (/Greenhouse/i.test(s)) return 'Greenhouse';
  return 'Lever / Workable';
}

export function parseSalaryRange(str: string): {
  min: number | null;
  max: number | null;
  disclosed: boolean;
} {
  const s = str || '';
  const rangeMatch = s.match(/\$(\d+)K\s*-\s*\$(\d+)K/i);
  if (rangeMatch) {
    return { min: Number(rangeMatch[1]), max: Number(rangeMatch[2]), disclosed: true };
  }
  const singleMatch = s.match(/^\$(\d+)K\/yr/i);
  if (singleMatch) {
    const v = Number(singleMatch[1]);
    return { min: v, max: v, disclosed: true };
  }
  return { min: null, max: null, disclosed: false };
}

export function derivePriority(r: ProspectRow): {
  team: number;
  paidRole: boolean;
  postedSal: boolean;
  tier: string;
  tierOrder: number;
  reason: string;
} {
  const team = Number(r.team_size) || 0;
  const paidRole = r.has_paid_ads_role
    ? r.has_paid_ads_role === 'Yes'
    : !/active advertiser/i.test(r.segment || '') &&
      /\b(paid|performance marketing|acquisition)\b/i.test(r.hiring_role_or_adside_use_case || '');
  const postedSal = r.has_posted_salary
    ? r.has_posted_salary === 'Yes'
    : /^\$/.test((r.posted_salary || '').trim());

  let tier = r.priority_tier || '';
  let tierOrder = r._tierOrder || 0;
  let reason = r.priority_reason || '';

  if (!tier || !tierOrder) {
    if (team >= 200) {
      tier = 'Excluded (200+ ppl)';
      tierOrder = 4;
      reason = `Excluded: large team (${team} staff)`;
    } else if (team <= 60 && paidRole && postedSal) {
      tier = 'Priority 1: Small + Paid Ads + Salary';
      tierOrder = 1;
      reason = `≤60 staff (${team}), paid ads role, ${r.posted_salary}`;
    } else if (team <= 60 && postedSal) {
      tier = 'Priority 2: Lean <=60 + Salary (Growth/Creative)';
      tierOrder = 2;
      reason = `≤60 staff (${team}), posted salary, growth/creative role`;
    } else {
      tier = 'Priority 3: Mid-Size (65-160) or No Salary';
      tierOrder = 3;
      reason = !postedSal ? `${team} staff · non-salary signal` : `${team} staff · posted salary`;
    }
  }

  return { team, paidRole, postedSal, tier, tierOrder, reason };
}

export function enrichRow(r: ProspectRow, idx: number): EnrichedProspect {
  const p = derivePriority(r);
  const origRank = Number(r.original_rank || r.rank) || idx + 1;
  const orderNum = Number(r.priority_order) || idx + 1;
  const salary = parseSalaryRange(r.posted_salary);
  const techList = (r.detected_tech_stack || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    ...r,
    _order: orderNum,
    _origRank: origRank,
    _team: p.team,
    _paidRole: p.paidRole,
    _postedSal: p.postedSal,
    _tier: p.tier,
    _tierOrder: p.tierOrder,
    _tierReason: p.reason,
    _startFirst: Boolean(r._startFirst || START_FIRST.has(r.company_name)),
    _salaryMin: salary.min,
    _salaryMax: salary.max,
    _salaryMid: salary.disclosed && salary.min !== null && salary.max !== null ? (salary.min + salary.max) / 2 : null,
    _salaryDisclosed: salary.disclosed,
    _triggerGroup: classifyTriggerGroup(r.trigger_type),
    _techList: techList,
    _initials: (r.company_name || '?').slice(0, 2).toUpperCase(),
    _cleanSubject: r.draft_subject_1 || r.subject_1 || '',
    _cleanE1: r.draft_email_1 || r.email_touch_1 || '',
    _cleanE2: r.draft_email_2 || r.email_touch_2 || '',
    _cleanE3: r.draft_email_3 || r.email_touch_3 || '',
    _cleanDm: r.draft_linkedin_or_x_dm || r.linkedin_or_x_dm || '',
    _searchBlob: [
      r.company_name,
      r.domain,
      r.segment,
      r.stage_or_batch,
      p.tier,
      r.trigger_type,
      r.hiring_role_or_adside_use_case,
      r.posted_salary,
      r.decision_maker_name,
      r.decision_maker_role,
      r.detected_tech_stack,
    ]
      .join(' ')
      .toLowerCase(),
  };
}

export function getModeledPricing(planMode: PlanMode, monthlySpendK: number): {
  monthlyFee: number;
  annualFeeK: number;
  planLabel: string;
} {
  let monthlyFee = 0;
  let planLabel = '';
  if (planMode === 'agency_monthly') {
    monthlyFee = 990;
    planLabel = 'AI Agency ($990/mo)';
  } else if (planMode === 'agency_annual') {
    monthlyFee = 490;
    planLabel = 'AI Agency ($490/mo annual)';
  } else {
    monthlyFee = Math.max(2500, monthlySpendK * 100);
    planLabel = 'Managed (10% spend, $2.5K min)';
  }
  return { monthlyFee, annualFeeK: (monthlyFee * 12) / 1000, planLabel };
}

export function getModeledDeltaK(
  row: EnrichedProspect,
  planMode: PlanMode,
  monthlySpendK: number,
  offsetPct: number
): number | null {
  if (!row._salaryDisclosed || row._salaryMid === null) return null;
  const { annualFeeK } = getModeledPricing(planMode, monthlySpendK);
  return row._salaryMid * (offsetPct / 100) - annualFeeK;
}

export function formatPostingSource(row: EnrichedProspect): {
  sourceLabel: string;
  dateLabel: string;
  verified: boolean;
} {
  const audit = (row.evidence_link_audit || '').trim();
  const dateMatch = audit.match(/posted\s+(\d{4}-\d{2}-\d{2})/i);
  const verified = /^verified\b/i.test(audit);
  const sourceLabel = row._triggerGroup || row.trigger_type || 'Job Board';
  const dateLabel = dateMatch
    ? `posted ${dateMatch[1]}`
    : verified
      ? `verified ${SHORTLIST_SNAPSHOT_DATE}`
      : 'unverified link';
  return { sourceLabel, dateLabel, verified };
}

export function isRowLinkChecked(
  row: EnrichedProspect,
  linkCheckedMap: Record<string, boolean>
): boolean {
  const key = String(row._origRank);
  if (Object.prototype.hasOwnProperty.call(linkCheckedMap, key)) {
    return Boolean(linkCheckedMap[key]);
  }
  return /^verified\b/i.test((row.evidence_link_audit || '').trim());
}

export function getRowStatus(
  row: EnrichedProspect,
  statusMap: Record<string, string>
): string {
  const override = statusMap[String(row._origRank)];
  if (override) {
    return override === 'Link Spot-Checked' ? 'Link Verified' : override;
  }
  if (row._team >= 200) return 'Exclude';
  if (/^verified\b/i.test((row.evidence_link_audit || '').trim())) {
    return 'Link Verified';
  }
  return 'Draft (Cleaned)';
}

export function getTierColor(tierOrder: number): string {
  if (tierOrder === 1) return 'var(--c-p1)';
  if (tierOrder === 2) return 'var(--c-p2)';
  if (tierOrder === 3) return 'var(--c-p3)';
  return 'var(--c-ex)';
}

export function getStatusClass(status: string): string {
  if (status === 'Approved by Adside') return 'st-approved';
  if (status === 'Link Verified' || status === 'Link Spot-Checked') return 'st-checked';
  if (status === 'Needs Proof / Edit') return 'st-needs';
  if (status === 'Exclude') return 'st-exclude';
  return '';
}

export function formatMoneyK(k: number): string {
  const sign = k < 0 ? '-' : '';
  const abs = Math.abs(k);
  if (abs >= 1000) {
    return `${sign}$${(abs / 1000).toFixed(2).replace(/\.00$/, '')}M`;
  }
  return `${sign}$${Math.round(abs)}K`;
}

export function formatDeltaK(k: number | null | undefined): string {
  if (k === null || k === undefined) return '—';
  return `${k >= 0 ? '+' : '-'}$${Math.round(Math.abs(k))}K/yr`;
}

export function getAuditStatusInfo(status: string): { label: string; cls: string } {
  if (status === 'active') return { label: 'Active', cls: 'st-approved' };
  if (status === 'paused_recent' || status === 'historical_only') {
    return { label: 'Paused / Historical', cls: 'st-needs' };
  }
  if (status === 'none' || status === 'none_active') return { label: '0 Ads', cls: '' };
  return { label: 'Needs Check', cls: '' };
}

export interface FilterCriteria {
  search: string;
  tier: string;
  paidRole: string;
  postedSal: string;
  status: string;
  maxTeam: number;
  sort: SortMode;
  planMode: PlanMode;
  monthlySpendK: number;
  offsetPct: number;
}

export function filterAndSortRows(
  rows: EnrichedProspect[],
  criteria: FilterCriteria,
  statusMap: Record<string, string>
): EnrichedProspect[] {
  const q = criteria.search.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (q && !r._searchBlob.includes(q)) return false;
    if (r._team > criteria.maxTeam) return false;
    if (criteria.tier !== 'all' && r._tier !== criteria.tier) return false;
    if (criteria.paidRole === 'yes' && !r._paidRole) return false;
    if (criteria.paidRole === 'no' && r._paidRole) return false;
    if (criteria.postedSal === 'yes' && !r._postedSal) return false;
    if (criteria.postedSal === 'no' && r._postedSal) return false;
    if (criteria.status !== 'all' && getRowStatus(r, statusMap) !== criteria.status) return false;
    return true;
  });

  filtered.sort((a, b) => {
    switch (criteria.sort) {
      case 'team-asc':
        return a._team - b._team || a._order - b._order;
      case 'salary-desc':
        return (b._salaryMax ?? -1) - (a._salaryMax ?? -1) || a._order - b._order;
      case 'net-desc': {
        const da = getModeledDeltaK(a, criteria.planMode, criteria.monthlySpendK, criteria.offsetPct) ?? -9999;
        const db = getModeledDeltaK(b, criteria.planMode, criteria.monthlySpendK, criteria.offsetPct) ?? -9999;
        return db - da || a._order - b._order;
      }
      case 'name-asc':
        return a.company_name.localeCompare(b.company_name);
      default:
        return a._order - b._order;
    }
  });

  return filtered;
}

export function buildShortlistCsv(
  rows: EnrichedProspect[],
  statusMap: Record<string, string>,
  linkCheckedMap: Record<string, boolean>,
  notesMap: Record<string, string>
): string {
  const exportKeys = [
    'priority_order',
    'original_rank',
    'priority_tier',
    'priority_reason',
    'has_paid_ads_role',
    'has_posted_salary',
    'segment',
    'company_name',
    'domain',
    'stage_or_batch',
    'team_size',
    'trigger_type',
    'hiring_role_or_adside_use_case',
    'posted_salary',
    'adside_offer_fit',
    'adside_pricing_note',
    'pricing_scope_caveat',
    'decision_maker_name',
    'decision_maker_role',
    'decision_maker_profile_url',
    'detected_tech_stack',
    'source_evidence_url',
    'evidence_link_checked',
    'review_status',
    'draft_subject_1',
    'draft_email_1',
    'draft_email_2',
    'draft_email_3',
    'draft_linkedin_or_x_dm',
    'review_notes',
  ];

  const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [exportKeys.map(csvCell).join(',')];

  for (const r of rows) {
    const vals = [
      r._order,
      r._origRank,
      r._tier,
      r._tierReason,
      r._paidRole ? 'Yes' : 'No',
      r._postedSal ? 'Yes' : 'No',
      r.segment,
      r.company_name,
      r.domain,
      r.stage_or_batch,
      r.team_size,
      r.trigger_type,
      r.hiring_role_or_adside_use_case,
      r.posted_salary,
      r.adside_offer_fit,
      r.adside_pricing_note || '',
      r.pricing_scope_caveat || '',
      r.decision_maker_name,
      r.decision_maker_role,
      r.decision_maker_profile_url,
      r.detected_tech_stack,
      r.source_evidence_url,
      isRowLinkChecked(r, linkCheckedMap) ? 'Verified' : 'Unverified',
      getRowStatus(r, statusMap),
      r._cleanSubject,
      r._cleanE1,
      r._cleanE2,
      r._cleanE3,
      r._cleanDm,
      notesMap[String(r._origRank)] || '',
    ];
    lines.push(vals.map(csvCell).join(','));
  }

  return lines.join('\r\n');
}

export function buildAuditLookup(audits: CompanyAuditReport[]): Map<string, CompanyAuditReport> {
  const map = new Map<string, CompanyAuditReport>();
  for (const a of audits) {
    if (a?.domain) {
      map.set(normalizeDomainKey(a.domain), a);
    }
  }
  return map;
}
