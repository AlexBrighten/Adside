'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  CompanyAuditReport,
  EnrichedProspect,
  PipelineView,
  PlanMode,
  PresetId,
  ProspectRow,
  SortMode,
  TabId,
  TouchType,
} from '@/types/adside';
import { copyToClipboard } from '@/lib/clipboard';
import {
  STORAGE_KEYS,
  buildAuditLookup,
  enrichRow,
  filterAndSortRows,
  isRowLinkChecked,
  normalizeDomainKey,
  parseCSV,
} from '@/lib/shortlist';
import { useLocalStorageJson } from '@/lib/use-local-storage';
import { HeaderBar } from './HeaderBar';
import { OverviewTab } from './OverviewTab';
import { PipelineTab } from './PipelineTab';
import { DraftsTab } from './DraftsTab';
import { PricingSignalsTab } from './PricingSignalsTab';
import { AuditsTab } from './AuditsTab';
import { ProspectDrawer } from './ProspectDrawer';
import { AdsideBrandFooter } from './AdsideMark';

interface AdsideDashboardProps {
  initialShortlist: ProspectRow[];
  initialAudits: CompanyAuditReport[];
  initialTab?: TabId;
  initialOrder?: number;
  initialTouch?: TouchType;
  initialAuditDomain?: string;
}

const EMPTY_RECORD: Record<string, string> = {};
const EMPTY_BOOL_RECORD: Record<string, boolean> = {};

export function AdsideDashboard({
  initialShortlist,
  initialAudits,
  initialTab = 'overview',
  initialOrder,
  initialTouch,
  initialAuditDomain,
}: AdsideDashboardProps) {
  const router = useRouter();
  const [customRows, setCustomRows] = useLocalStorageJson<ProspectRow[] | null>(
    STORAGE_KEYS.customData,
    null
  );
  const [customAudits, setCustomAudits] = useLocalStorageJson<CompanyAuditReport[] | null>(
    STORAGE_KEYS.customAudits,
    null
  );
  const [statusMap, setStatusMap] = useLocalStorageJson<Record<string, string>>(
    STORAGE_KEYS.status,
    EMPTY_RECORD
  );
  const [notesMap, setNotesMap] = useLocalStorageJson<Record<string, string>>(
    STORAGE_KEYS.notes,
    EMPTY_RECORD
  );
  const [linkCheckedMap, setLinkCheckedMap] = useLocalStorageJson<Record<string, boolean>>(
    STORAGE_KEYS.links,
    EMPTY_BOOL_RECORD
  );
  const [planMode, setPlanMode] = useLocalStorageJson<PlanMode>(
    STORAGE_KEYS.planMode,
    'managed'
  );
  const [monthlySpendK, setMonthlySpendK] = useLocalStorageJson<number>(
    STORAGE_KEYS.monthlySpendK,
    35
  );
  const [offsetPct, setOffsetPct] = useLocalStorageJson<number>(
    STORAGE_KEYS.offsetPct,
    50
  );
  const rawRows = customRows && customRows.length > 0 ? customRows : initialShortlist;
  const audits = customAudits && customAudits.length > 0 ? customAudits : initialAudits;

  const activeTab = initialTab;
  const [activePreset, setActivePreset] = useState<PresetId>('shortlist');
  const [pipelineView, setPipelineView] = useState<PipelineView>('board');

  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('all');
  const [paidRole, setPaidRole] = useState('all');
  const [postedSal, setPostedSal] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [maxTeam, setMaxTeam] = useState(199);
  const [sort, setSort] = useState<SortMode>('priority-asc');

  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);
  const [workbenchOrder, setWorkbenchOrder] = useState<number>(initialOrder || 1);
  const [workbenchTouch, setWorkbenchTouch] = useState<TouchType>(initialTouch || 'email1');
  const [drawerTouch, setDrawerTouch] = useState<TouchType>('email1');
  const [mobileWorkbenchDetail, setMobileWorkbenchDetail] = useState(Boolean(initialOrder));
  const [selectedAuditDomain, setSelectedAuditDomain] = useState(
    initialAuditDomain ? normalizeDomainKey(initialAuditDomain) : initialAudits[0]?.domain || 'harperinsure.com'
  );

  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const enrichedRows = useMemo(
    () => rawRows.map((row, idx) => enrichRow(row, idx)),
    [rawRows]
  );

  const filteredRows = useMemo(
    () =>
      filterAndSortRows(
        enrichedRows,
        {
          search,
          tier,
          paidRole,
          postedSal,
          status: statusFilter,
          maxTeam,
          sort,
          planMode,
          monthlySpendK,
          offsetPct,
        },
        statusMap
      ),
    [
      enrichedRows,
      search,
      tier,
      paidRole,
      postedSal,
      statusFilter,
      maxTeam,
      sort,
      planMode,
      monthlySpendK,
      offsetPct,
      statusMap,
    ]
  );

  const auditByDomain = useMemo(() => buildAuditLookup(audits), [audits]);

  const prospectByDomain = useMemo(() => {
    const map = new Map<string, EnrichedProspect>();
    for (const r of enrichedRows) {
      map.set(normalizeDomainKey(r.domain), r);
    }
    return map;
  }, [enrichedRows]);

  const counts = useMemo(
    () => ({
      activeCount: enrichedRows.filter((r) => r._team < 200).length,
      p1Count: enrichedRows.filter((r) => r._team <= 60 && r._paidRole && r._postedSal).length,
      leanCount: enrichedRows.filter((r) => r._team <= 60 && r._postedSal).length,
      largeCount: enrichedRows.filter((r) => r._team >= 200).length,
    }),
    [enrichedRows]
  );

  const applyPreset = (id: Exclude<PresetId, ''>) => {
    setActivePreset(id);
    setSearch('');
    setStatusFilter('all');

    if (id === 'check_first') {
      setTier('Priority 1: Small + Paid Ads + Salary');
      setPaidRole('yes');
      setPostedSal('yes');
      setMaxTeam(60);
    } else if (id === 'lean_salary') {
      setTier('all');
      setPaidRole('all');
      setPostedSal('yes');
      setMaxTeam(60);
    } else if (id === 'dropped_large') {
      setTier('Excluded (200+ ppl)');
      setPaidRole('all');
      setPostedSal('all');
      setMaxTeam(500);
      if (activeTab === 'overview') router.push('/pipeline');
    } else if (id === 'all_30') {
      setTier('all');
      setPaidRole('all');
      setPostedSal('all');
      setMaxTeam(500);
    } else {
      setTier('all');
      setPaidRole('all');
      setPostedSal('all');
      setMaxTeam(199);
    }
  };

  const handleSetStatus = (origRank: number, val: string) => {
    setStatusMap({ ...statusMap, [String(origRank)]: val });
    showToast('Updated status');
  };

  const handleSetNotes = (origRank: number, text: string) => {
    setNotesMap({ ...notesMap, [String(origRank)]: text });
  };

  const handleToggleLinkChecked = (origRank: number) => {
    const key = String(origRank);
    const row = enrichedRows.find((r) => r._origRank === origRank);
    const current = row ? isRowLinkChecked(row, linkCheckedMap) : Boolean(linkCheckedMap[key]);
    setLinkCheckedMap({ ...linkCheckedMap, [key]: !current });
  };

  const handleCopyText = async (text: string, label: string) => {
    await copyToClipboard(text);
    showToast(label);
  };

  const handleCsvFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseCSV(String(reader.result || ''));
        if (!parsed.length) {
          showToast('Could not parse CSV');
          return;
        }
        setCustomRows(parsed);
        if (parsed[0]) {
          setWorkbenchOrder(Number(parsed[0].priority_order) || 1);
        }
        showToast(`Loaded ${parsed.length} rows`);
      };
      reader.readAsText(file);
    },
    [setCustomRows, showToast]
  );

  const handleRunAudit = async (params: {
    url?: string;
    company?: string;
    linkedinId?: string;
    portfolioBatch?: boolean;
  }) => {
    setIsRunningAudit(true);
    try {
      const res = await fetch('/api/audits/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = (await res.json()) as {
        reports?: CompanyAuditReport[];
        catalog?: CompanyAuditReport[];
        error?: string;
      };
      if (!res.ok || !data.reports?.length) {
        showToast(data.error || 'Audit failed');
        return;
      }

      const byDomain = new Map<string, CompanyAuditReport>(
        audits.map((a) => [normalizeDomainKey(a.domain), a])
      );
      for (const rep of data.reports) {
        byDomain.set(normalizeDomainKey(rep.domain), rep);
      }
      const merged = Array.from(byDomain.values());
      setCustomAudits(merged);
      setSelectedAuditDomain(data.reports[0].domain);
      showToast(
        params.portfolioBatch
          ? `Re-ran ${data.reports.length} portfolio audits`
          : `Audited ${data.reports[0].company_name}`
      );
    } catch {
      showToast('Network error running audit');
    } finally {
      setIsRunningAudit(false);
    }
  };

  useEffect(() => {
    if (selectedOrder === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedOrder(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedOrder]);

  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      setIsDragOver(true);
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setIsDragOver(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) handleCsvFile(file);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleCsvFile]);

  const drawerRow =
    selectedOrder !== null ? enrichedRows.find((r) => r._order === selectedOrder) || null : null;
  const drawerIdx = drawerRow ? filteredRows.findIndex((r) => r._order === drawerRow._order) : -1;
  const prevDrawerRow = drawerIdx > 0 ? filteredRows[drawerIdx - 1] : null;
  const nextDrawerRow =
    drawerIdx >= 0 && drawerIdx + 1 < filteredRows.length ? filteredRows[drawerIdx + 1] : null;
  const drawerAudit = drawerRow ? auditByDomain.get(normalizeDomainKey(drawerRow.domain)) || null : null;

  return (
    <div className="adside-container">
      <HeaderBar
        activeTab={activeTab}
        activePreset={activePreset}
        totalCount={enrichedRows.length}
        activeCount={counts.activeCount}
        p1Count={counts.p1Count}
        leanCount={counts.leanCount}
        largeCount={counts.largeCount}
        onSelectPreset={applyPreset}
      />

      {activeTab === 'overview' ? (
        <OverviewTab
          enrichedRows={enrichedRows}
          filteredRows={filteredRows}
          planMode={planMode}
          monthlySpendK={monthlySpendK}
          offsetPct={offsetPct}
          statusMap={statusMap}
          linkCheckedMap={linkCheckedMap}
          auditByDomain={auditByDomain}
          onChangePlanMode={setPlanMode}
          onChangeMonthlySpendK={setMonthlySpendK}
          onChangeOffsetPct={setOffsetPct}
          onOpenDrawer={(order) => setSelectedOrder(order)}
          onCopyText={handleCopyText}
        />
      ) : null}

      {activeTab === 'pipeline' ? (
        <PipelineTab
          enrichedRows={enrichedRows}
          filteredRows={filteredRows}
          pipelineView={pipelineView}
          search={search}
          tier={tier}
          paidRole={paidRole}
          postedSal={postedSal}
          statusFilter={statusFilter}
          maxTeam={maxTeam}
          sort={sort}
          statusMap={statusMap}
          linkCheckedMap={linkCheckedMap}
          auditByDomain={auditByDomain}
          onChangeView={setPipelineView}
          onChangeSearch={(q) => {
            setSearch(q);
            setActivePreset('');
          }}
          onChangeTier={(t) => {
            setTier(t);
            setActivePreset('');
          }}
          onChangePaidRole={(val) => {
            setPaidRole(val);
            setActivePreset('');
          }}
          onChangePostedSal={(val) => {
            setPostedSal(val);
            setActivePreset('');
          }}
          onChangeStatusFilter={(val) => {
            setStatusFilter(val);
            setActivePreset('');
          }}
          onChangeMaxTeam={(val) => {
            setMaxTeam(val);
            setActivePreset('');
          }}
          onChangeSort={setSort}
          onResetShortlist={() => applyPreset('shortlist')}
          onOpenDrawer={(order) => setSelectedOrder(order)}
          onToggleLinkChecked={handleToggleLinkChecked}
          onSetStatus={handleSetStatus}
        />
      ) : null}

      {activeTab === 'drafts' ? (
        <DraftsTab
          enrichedRows={enrichedRows}
          filteredRows={filteredRows}
          workbenchOrder={workbenchOrder}
          workbenchTouch={workbenchTouch}
          mobileWorkbenchDetail={mobileWorkbenchDetail}
          statusMap={statusMap}
          linkCheckedMap={linkCheckedMap}
          notesMap={notesMap}
          onSelectOrder={(order) => {
            setWorkbenchOrder(order);
            setMobileWorkbenchDetail(true);
          }}
          onSelectTouch={setWorkbenchTouch}
          onBackMobile={() => setMobileWorkbenchDetail(false)}
          onToggleLinkChecked={handleToggleLinkChecked}
          onSetStatus={handleSetStatus}
          onSetNotes={handleSetNotes}
          onCopyText={handleCopyText}
        />
      ) : null}

      {activeTab === 'analytics' ? (
        <PricingSignalsTab
          filteredRows={filteredRows}
          planMode={planMode}
          monthlySpendK={monthlySpendK}
          offsetPct={offsetPct}
          onChangePlanMode={setPlanMode}
          onChangeMonthlySpendK={setMonthlySpendK}
          onChangeOffsetPct={setOffsetPct}
          onOpenDrawer={(order) => setSelectedOrder(order)}
        />
      ) : null}

      {activeTab === 'audits' ? (
        <AuditsTab
          audits={audits}
          selectedAuditDomain={selectedAuditDomain}
          prospectByDomain={prospectByDomain}
          onSelectDomain={setSelectedAuditDomain}
          onOpenDrawer={(order) => setSelectedOrder(order)}
        />
      ) : null}

      <ProspectDrawer
        row={drawerRow}
        prevRow={prevDrawerRow}
        nextRow={nextDrawerRow}
        drawerTouch={drawerTouch}
        planMode={planMode}
        monthlySpendK={monthlySpendK}
        offsetPct={offsetPct}
        statusMap={statusMap}
        linkCheckedMap={linkCheckedMap}
        notesMap={notesMap}
        audit={drawerAudit}
        isRunningAudit={isRunningAudit}
        onClose={() => setSelectedOrder(null)}
        onSelectOrder={(order) => setSelectedOrder(order)}
        onSelectTouch={setDrawerTouch}
        onToggleLinkChecked={handleToggleLinkChecked}
        onSetStatus={handleSetStatus}
        onSetNotes={handleSetNotes}
        onCopyText={handleCopyText}
        onOpenInDrafts={(order, touch) => {
          setWorkbenchOrder(order);
          setWorkbenchTouch(touch);
          setMobileWorkbenchDetail(true);
          setSelectedOrder(null);
          if (activeTab !== 'drafts') {
            router.push(`/drafts?order=${order}&touch=${touch}`);
          }
        }}
        onOpenAudit={(domain) => {
          const domKey = normalizeDomainKey(domain);
          setSelectedAuditDomain(domKey);
          setSelectedOrder(null);
          if (activeTab !== 'audits') {
            router.push(`/ai-audits?domain=${encodeURIComponent(domKey)}`);
          }
        }}
        onRunAuditForProspect={async (url, company) => {
          await handleRunAudit({ url, company });
        }}
      />

      {isDragOver ? (
        <div className="drag-overlay">Drop CSV file to load into Adside Dashboard</div>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}

      <AdsideBrandFooter />
    </div>
  );
}
