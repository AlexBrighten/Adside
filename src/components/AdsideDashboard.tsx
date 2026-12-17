'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CompanyAuditReport,
  EnrichedProspect,
  PipelineView,
  PlanMode,
  PresetId,
  ProspectRow,
  SortMode,
  TabId,
  ThemeMode,
  TouchType,
} from '@/types/adside';
import {
  STORAGE_KEYS,
  buildAuditLookup,
  buildShortlistCsv,
  enrichRow,
  filterAndSortRows,
  normalizeDomainKey,
  parseCSV,
} from '@/lib/shortlist';
import { useLocalStorageJson, useLocalStorageString } from '@/lib/use-local-storage';
import { HeaderBar } from './HeaderBar';
import { OverviewTab } from './OverviewTab';
import { PipelineTab } from './PipelineTab';
import { DraftsTab } from './DraftsTab';
import { PricingSignalsTab } from './PricingSignalsTab';
import { AuditsTab } from './AuditsTab';
import { ProspectDrawer } from './ProspectDrawer';

interface AdsideDashboardProps {
  initialShortlist: ProspectRow[];
  initialAudits: CompanyAuditReport[];
}

const EMPTY_RECORD: Record<string, string> = {};
const EMPTY_BOOL_RECORD: Record<string, boolean> = {};

export function AdsideDashboard({
  initialShortlist,
  initialAudits,
}: AdsideDashboardProps) {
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
  const [storedTheme, setStoredTheme] = useLocalStorageString(STORAGE_KEYS.theme, 'light');

  const theme: ThemeMode = storedTheme === 'dark' ? 'dark' : 'light';
  const rawRows = customRows && customRows.length > 0 ? customRows : initialShortlist;
  const isCustomData = Boolean(customRows && customRows.length > 0);
  const audits = customAudits && customAudits.length > 0 ? customAudits : initialAudits;
  const isCustomAudits = Boolean(customAudits && customAudits.length > 0);

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [activePreset, setActivePreset] = useState<PresetId>('shortlist');
  const [overviewGroup, setOverviewGroup] = useState<'p1' | 'lean'>('p1');
  const [pipelineView, setPipelineView] = useState<PipelineView>('board');

  const [search, setSearch] = useState('');
  const [tier, setTier] = useState('all');
  const [paidRole, setPaidRole] = useState('all');
  const [postedSal, setPostedSal] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [techFilter, setTechFilter] = useState('all');
  const [maxTeam, setMaxTeam] = useState(199);
  const [sort, setSort] = useState<SortMode>('priority-asc');

  const [planMode, setPlanMode] = useState<PlanMode>('managed');
  const [monthlySpendK, setMonthlySpendK] = useState(35);
  const [offsetPct, setOffsetPct] = useState(50);

  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);
  const [workbenchOrder, setWorkbenchOrder] = useState<number>(1);
  const [workbenchTouch, setWorkbenchTouch] = useState<TouchType>('email1');
  const [drawerTouch, setDrawerTouch] = useState<TouchType>('email1');
  const [mobileWorkbenchDetail, setMobileWorkbenchDetail] = useState(false);
  const [selectedAuditDomain, setSelectedAuditDomain] = useState(
    initialAudits[0]?.domain || 'mastra.ai'
  );

  const [isRunningAudit, setIsRunningAudit] = useState(false);
  const [auditBatchProgress, setAuditBatchProgress] = useState<{
    done: number;
    total: number;
    current: string;
    failed: number;
  } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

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
          tech: techFilter,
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
      techFilter,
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

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setStoredTheme(next);
  };

  const applyPreset = (id: Exclude<PresetId, ''>) => {
    setActivePreset(id);
    setSearch('');
    setStatusFilter('all');
    setTechFilter('all');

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
      if (activeTab === 'overview') setActiveTab('pipeline');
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
    setLinkCheckedMap({ ...linkCheckedMap, [key]: !linkCheckedMap[key] });
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(label);
    }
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

  const handleResetCsv = () => {
    setCustomRows(null);
    setWorkbenchOrder(1);
    showToast('Restored default dataset');
  };

  const handleExportCsv = () => {
    if (!filteredRows.length) {
      showToast('No rows to export');
      return;
    }
    const csv = buildShortlistCsv(filteredRows, statusMap, linkCheckedMap, notesMap);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'adside_prioritized_shortlist_export.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredRows.length} rows`);
  };

  const handleImportAuditJson = (text: string) => {
    try {
      const parsed = JSON.parse(text);
      const incoming: CompanyAuditReport[] = Array.isArray(parsed)
        ? parsed
        : parsed && parsed.domain && parsed.diagnosis
          ? [parsed]
          : [];
      if (!incoming.length) {
        showToast('No audit records found in JSON');
        return;
      }
      const byDomain = new Map<string, CompanyAuditReport>(
        (audits.length ? audits : initialAudits).map((a) => [normalizeDomainKey(a.domain), a])
      );
      for (const item of incoming) {
        if (item?.domain) byDomain.set(normalizeDomainKey(item.domain), item);
      }
      const merged = Array.from(byDomain.values());
      setCustomAudits(merged);
      setSelectedAuditDomain(incoming[0].domain);
      showToast(`Imported ${incoming.length} audit(s)`);
    } catch {
      showToast('Invalid JSON file');
    }
  };

  const handleResetAudits = () => {
    setCustomAudits(null);
    setSelectedAuditDomain(initialAudits[0]?.domain || 'mastra.ai');
    showToast('Restored default portfolio audits');
  };

  const handleExportAuditsJson = () => {
    if (!audits.length) {
      showToast('No audits to export');
      return;
    }
    const blob = new Blob([JSON.stringify(audits, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio_audit_results.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${audits.length} audits`);
  };

  const handleRunShortlistBatch = async () => {
    if (isRunningAudit) return;

    const seen = new Set<string>();
    const targets: EnrichedProspect[] = [];
    for (const r of enrichedRows) {
      const dom = normalizeDomainKey(r.domain);
      if (!dom || seen.has(dom)) continue;
      seen.add(dom);
      targets.push(r);
    }
    if (!targets.length) return;

    setIsRunningAudit(true);
    let done = 0;
    let failed = 0;
    setAuditBatchProgress({
      done: 0,
      total: targets.length,
      current: targets[0].company_name,
      failed: 0,
    });

    const byDomain = new Map<string, CompanyAuditReport>(
      audits.map((a) => [normalizeDomainKey(a.domain), a])
    );

    let cursor = 0;
    const workerCount = Math.min(2, targets.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (cursor < targets.length) {
        const idx = cursor;
        cursor += 1;
        const row = targets[idx];
        const dom = normalizeDomainKey(row.domain);
        setAuditBatchProgress({
          done,
          total: targets.length,
          current: row.company_name,
          failed,
        });
        try {
          const res = await fetch('/api/audits/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: `https://${dom}`,
              company: row.company_name,
            }),
          });
          const data = (await res.json()) as {
            reports?: CompanyAuditReport[];
          };
          if (res.ok && data.reports?.[0]) {
            const rep = data.reports[0];
            byDomain.set(normalizeDomainKey(rep.domain), rep);
            setCustomAudits(Array.from(byDomain.values()));
          } else {
            failed += 1;
          }
        } catch {
          failed += 1;
        } finally {
          done += 1;
          setAuditBatchProgress({
            done,
            total: targets.length,
            current: row.company_name,
            failed,
          });
        }
      }
    });

    await Promise.all(workers);
    setAuditBatchProgress(null);
    setIsRunningAudit(false);
    const succeeded = targets.length - failed;
    showToast(
      failed > 0
        ? `Merged ${succeeded}/${targets.length} shortlist audits (${failed} failed)`
        : `Audited & merged all ${succeeded} shortlist companies`
    );
  };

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
        theme={theme}
        filteredCount={filteredRows.length}
        totalCount={enrichedRows.length}
        activeCount={counts.activeCount}
        p1Count={counts.p1Count}
        leanCount={counts.leanCount}
        largeCount={counts.largeCount}
        isCustomData={isCustomData}
        onSelectTab={setActiveTab}
        onSelectPreset={applyPreset}
        onToggleTheme={handleToggleTheme}
        onImportCsv={handleCsvFile}
        onExportCsv={handleExportCsv}
        onResetCsv={handleResetCsv}
      />

      {activeTab === 'overview' ? (
        <OverviewTab
          enrichedRows={enrichedRows}
          filteredRows={filteredRows}
          overviewGroup={overviewGroup}
          planMode={planMode}
          monthlySpendK={monthlySpendK}
          offsetPct={offsetPct}
          statusMap={statusMap}
          linkCheckedMap={linkCheckedMap}
          auditByDomain={auditByDomain}
          onChangeOverviewGroup={setOverviewGroup}
          onChangePlanMode={setPlanMode}
          onChangeMonthlySpendK={setMonthlySpendK}
          onChangeOffsetPct={setOffsetPct}
          onOpenDrawer={(order) => setSelectedOrder(order)}
          onGoToPipeline={() => setActiveTab('pipeline')}
          onGoToAnalytics={() => setActiveTab('analytics')}
          onGoToDrafts={() => setActiveTab('drafts')}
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
          techFilter={techFilter}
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
          onChangeTechFilter={(val) => {
            setTechFilter(val);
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
          onFilterByTech={(techName) => {
            setTechFilter(techName);
            setActivePreset('');
            setActiveTab('pipeline');
          }}
        />
      ) : null}

      {activeTab === 'audits' ? (
        <AuditsTab
          audits={audits}
          selectedAuditDomain={selectedAuditDomain}
          isCustomAudits={isCustomAudits}
          shortlistCount={prospectByDomain.size}
          prospectByDomain={prospectByDomain}
          isRunningAudit={isRunningAudit}
          batchProgress={auditBatchProgress}
          onSelectDomain={setSelectedAuditDomain}
          onImportAuditJson={handleImportAuditJson}
          onExportAuditsJson={handleExportAuditsJson}
          onResetAudits={handleResetAudits}
          onOpenDrawer={(order) => setSelectedOrder(order)}
          onRunAudit={handleRunAudit}
          onRunShortlistBatch={handleRunShortlistBatch}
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
          setActiveTab('drafts');
        }}
        onOpenAudit={(domain) => {
          setSelectedAuditDomain(normalizeDomainKey(domain));
          setSelectedOrder(null);
          setActiveTab('audits');
        }}
        onRunAuditForProspect={async (url, company) => {
          await handleRunAudit({ url, company });
        }}
      />

      {isDragOver ? (
        <div className="drag-overlay">Drop CSV file to load into Adside Dashboard</div>
      ) : null}

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}
