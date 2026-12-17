export interface ProspectRow {
  priority_order: string;
  original_rank: string;
  rank?: string;
  priority_tier?: string;
  priority_reason?: string;
  has_paid_ads_role?: string;
  has_posted_salary?: string;
  segment: string;
  company_name: string;
  domain: string;
  stage_or_batch: string;
  team_size: string;
  trigger_type: string;
  hiring_role_or_adside_use_case: string;
  posted_salary: string;
  adside_offer_fit: string;
  adside_pricing_note?: string;
  pricing_scope_caveat?: string;
  decision_maker_name: string;
  decision_maker_role: string;
  decision_maker_profile_url: string;
  dm_profile_audit?: string;
  detected_tech_stack: string;
  source_evidence_url: string;
  evidence_link_audit?: string;
  draft_status?: string;
  draft_subject_1?: string;
  subject_1?: string;
  draft_email_1?: string;
  email_touch_1?: string;
  draft_email_2?: string;
  email_touch_2?: string;
  draft_email_3?: string;
  email_touch_3?: string;
  draft_linkedin_or_x_dm?: string;
  linkedin_or_x_dm?: string;
  _tierOrder?: number;
  _subOrder?: number;
  _startFirst?: boolean;
}

export interface EnrichedProspect extends ProspectRow {
  _order: number;
  _origRank: number;
  _team: number;
  _paidRole: boolean;
  _postedSal: boolean;
  _tier: string;
  _tierOrder: number;
  _tierReason: string;
  _startFirst: boolean;
  _salaryMin: number | null;
  _salaryMax: number | null;
  _salaryMid: number | null;
  _salaryDisclosed: boolean;
  _triggerGroup: string;
  _techList: string[];
  _initials: string;
  _cleanSubject: string;
  _cleanE1: string;
  _cleanE2: string;
  _cleanE3: string;
  _cleanDm: string;
  _searchBlob: string;
}

export type TabId = 'overview' | 'pipeline' | 'drafts' | 'analytics' | 'audits';
export type PresetId = 'shortlist' | 'check_first' | 'lean_salary' | 'dropped_large' | 'all_30' | '';
export type PlanMode = 'managed' | 'agency_monthly' | 'agency_annual';
export type TouchType = 'email1' | 'email2' | 'email3' | 'dm';
export type PipelineView = 'board' | 'table';
export type SortMode = 'priority-asc' | 'team-asc' | 'salary-desc' | 'net-desc' | 'name-asc';
export type ThemeMode = 'light' | 'dark';

export interface SiteIntel {
  url: string;
  final_url: string;
  domain: string;
  status_code: number | null;
  title: string;
  h1: string;
  meta_description: string;
  ctas: string[];
  gtm_ids: string[];
  ga4_ids: string[];
  google_ads_aw_ids: string[];
  pixels_detected: string[];
  analytics_stack: string[];
  linkedin_url: string;
  linkedin_slug: string;
  x_handle: string;
  github_url: string;
  error: string;
}

export interface AdCreativeSample {
  ad_id: string;
  advertiser: string;
  ad_format: string;
  headline: string;
  body_excerpt: string;
  cta: string;
  detail_url: string;
}

export interface ChannelEvidence {
  channel: string;
  status: string;
  verified_count: number | null;
  recency_note: string;
  formats: Record<string, number>;
  advertiser_entities: string[];
  samples: AdCreativeSample[];
  filtered_namesakes: string[];
  verification_url: string;
  source_mode: string;
}

export interface RecommendedTest {
  channel: string;
  hook: string;
  angle: string;
}

export interface AuditDiagnosis {
  archetype: string;
  summary_verdict: string;
  weakest_creative_or_format: string;
  missing_high_intent_channel: string;
  evidence_bullets: string[];
  recommended_tests: RecommendedTest[];
  adside_plan: string;
  adside_rationale: string;
  generated_by: string;
}

export interface CompanyAuditReport {
  company_name: string;
  domain: string;
  portfolio_track: string;
  category: string;
  generated_at: string;
  site: SiteIntel;
  linkedin: ChannelEvidence;
  meta: ChannelEvidence;
  google: ChannelEvidence;
  diagnosis: AuditDiagnosis;
  hiring_signal: string;
}

export interface VerifiedLinkedinSnapshot {
  page_id?: string | null;
  search_terms?: string[];
  keywords?: string[];
  verified_total_ads?: number;
  exact_domain_ads?: number;
  verified_live_30d_ads?: number;
  verified_12m_ads?: number;
}

export interface VerifiedGoogleSnapshot {
  status?: string;
  count?: number;
  advertisers?: Record<string, number>;
  formats?: Record<string, number>;
  first_shown?: string;
  last_shown?: string;
  note?: string;
  transparency_url?: string;
}

export interface VerifiedMetaSnapshot {
  status?: string;
  count?: number;
  page_name?: string | null;
  page_id?: string | null;
  note?: string;
}

export interface VerifiedDomainMeta {
  company_name?: string;
  portfolio_track?: string;
  category?: string;
  hiring_signal?: string;
  linkedin?: VerifiedLinkedinSnapshot;
  google?: VerifiedGoogleSnapshot;
  meta?: VerifiedMetaSnapshot;
}

export interface PortfolioVerifiedSnapshot {
  snapshot_date: string;
  source: string;
  domains: Record<string, VerifiedDomainMeta>;
}

export interface CompanyDossier {
  companyName: string;
  domain: string;
  slug: string;
  prospect: EnrichedProspect | null;
  audit: CompanyAuditReport | null;
  verified: VerifiedDomainMeta | null;
  snapshotMeta: {
    snapshot_date: string;
    source: string;
  } | null;
}
