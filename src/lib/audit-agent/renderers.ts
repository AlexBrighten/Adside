import type { CompanyAuditReport } from '@/types/adside';
import { escapeHtml, safeSlug } from './utils';

export function statusBadgeStyle(status: string): { cls: string; label: string } {
  const mapping: Record<string, { cls: string; label: string }> = {
    active: { cls: 'badge-ok', label: 'Active' },
    paused_recent: { cls: 'badge-warn', label: 'Paused Recently' },
    historical_only: { cls: 'badge-warn', label: 'Historical Only' },
    none: { cls: 'badge-muted', label: '0 Ads Found' },
    none_active: { cls: 'badge-muted', label: '0 Active' },
    unverified_gate: { cls: 'badge-muted', label: 'Needs API / Check' },
  };
  return mapping[status] || { cls: 'badge-muted', label: status };
}

export function renderMarkdownAudit(report: CompanyAuditReport): string {
  const s = report.site;
  const d = report.diagnosis;
  const lines = [
    `# Adside 1-Page Growth Audit — ${report.company_name} (\`${report.domain}\`)`,
    '',
    `- **Portfolio / Context:** ${report.portfolio_track} · ${report.category}`,
    `- **Audit Timestamp:** ${report.generated_at}`,
    `- **Live Headline:** ${s.h1 || s.title || 'N/A'}`,
    `- **Detected Stack & Pixels:** Analytics: \`${s.analytics_stack.join(', ') || 'None'}\` | Ad Pixels: \`${s.pixels_detected.join(', ') || 'None'}\``,
  ];
  if (report.hiring_signal) {
    lines.push(`- **Hiring Signal:** ${report.hiring_signal}`);
  }
  lines.push(
    '',
    '---',
    '',
    `## 1. Executive Diagnosis: ${d.archetype}`,
    '',
    d.summary_verdict,
    '',
    `- **Weakest Creative / Format Gap:** ${d.weakest_creative_or_format}`,
    `- **Missing High-Intent Channel:** ${d.missing_high_intent_channel}`,
    '',
    '## 2. Multi-Channel Ad Library Scorecard',
    '',
    '| Channel | Status | Verified Signal | Verification Link |',
    '| :--- | :--- | :--- | :--- |',
    `| **LinkedIn Ads** | \`${report.linkedin.status}\` | ${report.linkedin.recency_note} | [Inspect LinkedIn](${report.linkedin.verification_url}) |`,
    `| **Google Ads** | \`${report.google.status}\` | ${report.google.recency_note} | [Inspect Google](${report.google.verification_url}) |`,
    `| **Meta Ads** | \`${report.meta.status}\` | ${report.meta.recency_note} | [Inspect Meta](${report.meta.verification_url}) |`,
    ''
  );

  if (report.linkedin.samples.length > 0) {
    lines.push('### Sampled Live LinkedIn Creatives', '');
    for (const sample of report.linkedin.samples.slice(0, 4)) {
      const ctaTag = sample.cta ? ` · CTA: \`${sample.cta}\`` : '';
      lines.push(
        `- **${sample.advertiser}** (\`${sample.ad_format}\`${ctaTag}): ` +
          `*${sample.headline || 'Sponsored Update'}* — "${sample.body_excerpt}" ([ad detail](${sample.detail_url}))`
      );
    }
    lines.push('');
  }

  lines.push('## 3. Recommended 14-Day Adside Experiments', '');
  d.recommended_tests.forEach((t, idx) => {
    lines.push(`${idx + 1}. **${t.channel} — ${t.hook}**: ${t.angle}`);
  });

  lines.push(
    '',
    '## 4. Suggested Adside Setup',
    '',
    `- **Recommended Tier:** ${d.adside_plan}`,
    `- **Why it fits:** ${d.adside_rationale}`
  );

  return `${lines.join('\n')}\n`;
}

export function renderHtmlAudit(
  report: CompanyAuditReport,
  backHref: string | null = 'index.html'
): string {
  const s = report.site;
  const d = report.diagnosis;
  const channels = [report.linkedin, report.google, report.meta];

  const channelCards = channels
    .map((ch) => {
      const { cls, label } = statusBadgeStyle(ch.status);
      const cntStr = ch.verified_count !== null && ch.verified_count !== undefined ? String(ch.verified_count) : '—';
      const fmtEntries = Object.entries(ch.formats || {});
      const fmtStr = fmtEntries.length
        ? fmtEntries.map(([k, v]) => `${k}: ${v}`).join(', ')
        : 'No breakdown';
      return `
            <div class="card-sub">
              <div class="row-between">
                <strong>${escapeHtml(ch.channel)}</strong>
                <span class="badge ${cls}">${escapeHtml(label)}</span>
              </div>
              <div class="metric tabular">${escapeHtml(cntStr)}</div>
              <div class="muted">${escapeHtml(ch.recency_note)}</div>
              <div class="meta-line"><span>Formats: ${escapeHtml(fmtStr)}</span> · <a href="${escapeHtml(ch.verification_url)}" target="_blank" rel="noopener">Verify ↗</a></div>
            </div>
            `;
    })
    .join('');

  let sampleRows = '';
  if (report.linkedin.samples.length > 0) {
    const items = report.linkedin.samples
      .slice(0, 4)
      .map((sp) => {
        const ctaBadge = sp.cta ? `<span class="badge badge-muted">${escapeHtml(sp.cta)}</span>` : '';
        return `
                <div class="creative-item">
                  <div class="row-between">
                    <span><strong>${escapeHtml(sp.advertiser)}</strong> · <span class="muted">${escapeHtml(sp.ad_format)}</span></span>
                    ${ctaBadge}
                  </div>
                  <div style="font-weight:600;margin-top:4px;">${escapeHtml(sp.headline || 'Sponsored Update')}</div>
                  <div class="muted" style="margin-top:2px;">"${escapeHtml(sp.body_excerpt)}" · <a href="${escapeHtml(sp.detail_url)}" target="_blank" rel="noopener">Ad Detail ↗</a></div>
                </div>
                `;
      })
      .join('');

    sampleRows = `
        <section class="card">
          <h2>Sampled LinkedIn Ad Library Creatives</h2>
          <div class="creative-grid">${items}</div>
        </section>
        `;
  }

  const testCards = d.recommended_tests
    .map(
      (t, idx) => `
        <div class="card-sub">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span class="pill">${String(idx + 1).padStart(2, '0')}</span>
            <strong style="font-size:12px;">${escapeHtml(t.channel)}</strong>
          </div>
          <div style="font-weight:600;margin-top:8px;">${escapeHtml(t.hook)}</div>
          <div class="muted" style="margin-top:4px;">${escapeHtml(t.angle)}</div>
        </div>
        `
    )
    .join('');

  const backLink = backHref ? `<a href="${escapeHtml(backHref)}" class="pill-btn">← All Portfolio Audits</a>` : '';
  const pixelsHtml = escapeHtml(s.pixels_detected.join(', ') || 'None detected in HTML / GTM');
  const stackHtml = escapeHtml(s.analytics_stack.join(', ') || 'None detected');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Adside 1-Page Audit — ${escapeHtml(report.company_name)}</title>
  <style>
    :root {
      --bg: #f6f7f9; --surface: #ffffff; --surface-2: #fafafa; --border: #e6e7eb;
      --text: #0c0c0c; --muted: #65676b; --primary: #0144f5; --sky: #a8e1f8;
      --ok: #14b562; --warn: #d97706;
    }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px 16px 40px; background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif; font-size: 14px; line-height: 1.5; }
    a { color: var(--primary); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1020px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
    .header { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 22px 24px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
    h1 { margin: 4px 0 0; font-size: 24px; letter-spacing: -0.02em; }
    h2 { margin: 0 0 12px; font-size: 15px; font-weight: 600; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 20px 22px; }
    .card-sub { background: var(--surface-2); border: 1px solid var(--border); border-radius: 14px; padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .creative-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .creative-item { background: var(--surface-2); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
    .row-between { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }
    .metric { font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }
    .tabular { font-variant-numeric: tabular-nums; }
    .muted { color: var(--muted); font-size: 12px; }
    .meta-line { font-size: 12px; color: var(--muted); margin-top: auto; padding-top: 6px; border-top: 1px solid var(--border); }
    .badge { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; border: 1px solid var(--border); }
    .badge-ok { color: var(--ok); border-color: var(--ok); background: rgba(5,150,105,0.06); }
    .badge-warn { color: var(--warn); border-color: var(--warn); background: rgba(217,119,6,0.06); }
    .badge-muted { color: var(--muted); background: var(--surface); }
    .pill { display: inline-flex; width: fit-content; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.04em; background: var(--sky); color: var(--primary); border: 1px solid rgba(1,68,245,0.2); }
    .pill-btn { display: inline-flex; align-items: center; padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 500; background: var(--surface-2); border: 1px solid var(--border); color: var(--text); }
    .dark-cta { background: #390507; color: #ffd5f3; border: 1px solid #59161d; border-radius: 20px; padding: 20px 24px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; }
    @media (max-width: 760px) { .grid-3, .grid-2, .creative-grid { grid-template-columns: 1fr; } }
    @media print { body { background: #fff; padding: 0; } .pill-btn { display: none; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      ${backLink}
      <span class="muted tabular">Generated by adside-audit · ${escapeHtml(report.generated_at)}</span>
    </div>

    <header class="header">
      <div style="min-width:0;flex:1;">
        <div class="pill">${escapeHtml(report.portfolio_track)} · ${escapeHtml(report.category)}</div>
        <h1>${escapeHtml(report.company_name)} — Paid Acquisition Audit</h1>
        <div class="muted" style="margin-top:4px;">
          <a href="${escapeHtml(s.final_url)}" target="_blank" rel="noopener">${escapeHtml(s.domain)} ↗</a> · "${escapeHtml(s.h1 || s.title)}"
        </div>
      </div>
      <div class="card-sub" style="min-width:240px;">
        <div class="muted">Live Site &amp; GTM Forensics (HTTP ${s.status_code ?? '—'})</div>
        <div style="font-size:12px;"><strong>Ad Pixels:</strong> ${pixelsHtml}</div>
        <div style="font-size:12px;"><strong>Stack:</strong> ${stackHtml}</div>
      </div>
    </header>

    <section class="card">
      <div class="row-between" style="margin-bottom:10px;">
        <h2 style="margin:0;">Diagnosis: ${escapeHtml(d.archetype)}</h2>
        <span class="badge badge-muted">${escapeHtml(d.generated_by)}</span>
      </div>
      <p style="margin:0 0 12px;">${escapeHtml(d.summary_verdict)}</p>
      <div class="grid-2">
        <div class="card-sub">
          <strong style="font-size:12px;color:var(--warn);">Weakest Creative / Format</strong>
          <div style="font-size:13px;">${escapeHtml(d.weakest_creative_or_format)}</div>
        </div>
        <div class="card-sub">
          <strong style="font-size:12px;color:var(--primary);">Missing High-Intent Channel</strong>
          <div style="font-size:13px;">${escapeHtml(d.missing_high_intent_channel)}</div>
        </div>
      </div>
    </section>

    <section class="grid-3">${channelCards}</section>

    ${sampleRows}

    <section class="card">
      <h2>Recommended 14-Day Adside Experiments</h2>
      <div class="grid-3">${testCards}</div>
    </section>

    <section class="dark-cta">
      <div style="flex:1;min-width:220px;">
        <div style="font-size:12px;color:#ffd5f3;font-weight:600;">Suggested Adside Workflow · Self-Driving Ads</div>
        <div style="font-size:17px;font-weight:700;color:#ffffff;margin-top:3px;">${escapeHtml(d.adside_plan)}</div>
        <div style="font-size:13px;color:rgba(255,213,243,0.88);margin-top:4px;">${escapeHtml(d.adside_rationale)}</div>
      </div>
      <div style="font-size:12px;color:rgba(255,213,243,0.82);">AI Agency: $990/mo ($490 annual) · Managed: 10% spend ($2.5K/mo min)</div>
    </section>
  </div>
</body>
</html>
`;
}

export function renderPortfolioShowcase(reports: CompanyAuditReport[]): string {
  const rowsHtml = reports
    .map((r) => {
      const slug = safeSlug(r.company_name);
      const liCnt = r.linkedin.verified_count === null ? '—' : String(r.linkedin.verified_count);
      const gCnt = r.google.verified_count === null ? '—' : String(r.google.verified_count);
      const mCnt = r.meta.verified_count === null ? '—' : String(r.meta.verified_count);
      return `
            <article class="card">
              <div class="row-between">
                <div>
                  <span class="pill">${escapeHtml(r.portfolio_track)}</span>
                  <h2 style="margin:8px 0 2px;font-size:18px;">${escapeHtml(r.company_name)} <span class="muted" style="font-weight:400;">(${escapeHtml(r.domain)})</span></h2>
                  <div class="muted">${escapeHtml(r.diagnosis.archetype)}</div>
                </div>
                <a href="${slug}_audit.html" class="btn">Open 1-Page Audit →</a>
              </div>
              <div class="stats-row">
                <div class="stat"><span class="muted">LinkedIn Ads</span><strong class="tabular">${escapeHtml(liCnt)}</strong></div>
                <div class="stat"><span class="muted">Google Ads</span><strong class="tabular">${escapeHtml(gCnt)}</strong></div>
                <div class="stat"><span class="muted">Meta Ads</span><strong class="tabular">${escapeHtml(mCnt)}</strong></div>
                <div class="stat"><span class="muted">Detected Ad Pixels</span><strong>${escapeHtml(r.site.pixels_detected.join(', ') || 'None')}</strong></div>
              </div>
              <div style="font-size:13px;"><strong>Missing / Weakest Gap:</strong> ${escapeHtml(r.diagnosis.missing_high_intent_channel)}</div>
            </article>
            `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Robin Choy / Batch Ventures — Live Portfolio Ad Audits</title>
  <style>
    :root { --bg: #f6f7f9; --surface: #ffffff; --surface-2: #fafafa; --border: #e6e7eb; --text: #0c0c0c; --muted: #65676b; --primary: #0144f5; --sky: #a8e1f8; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px 16px 48px; background: var(--bg); color: var(--text); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif; font-size: 14px; line-height: 1.5; }
    .wrap { max-width: 1020px; margin: 0 auto; display: flex; flex-direction: column; gap: 16px; }
    .hero { background: #0c0c0c; color: #fff; border-radius: 22px; padding: 24px 26px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: 20px; padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; }
    .row-between { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px; }
    .stats-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
    .stat { background: var(--surface-2); border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; }
    .muted { color: var(--muted); font-size: 12px; }
    .tabular { font-variant-numeric: tabular-nums; font-size: 18px; }
    .pill { display: inline-flex; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: var(--sky); color: var(--primary); border: 1px solid rgba(1,68,245,0.2); }
    .btn { display: inline-flex; padding: 8px 14px; border-radius: 999px; background: var(--primary); color: #fff; font-size: 12px; font-weight: 600; text-decoration: none; white-space: nowrap; }
    @media (max-width: 720px) { .stats-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="hero">
      <div style="font-size:12px;opacity:0.75;">Adside Dogfooding Agent · Batch Ventures Portfolio Showcase</div>
      <h1 style="margin:6px 0 4px;font-size:24px;">${reports.length} Live YC Portfolio Audits</h1>
      <div style="font-size:13px;opacity:0.82;">Live website &amp; GTM container pixel forensics + LinkedIn Ad Library disambiguation + Google Ads Transparency &amp; Meta Ad Library audit.</div>
    </header>
    ${rowsHtml}
  </div>
</body>
</html>
`;
}
