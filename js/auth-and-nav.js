
/* ============================================================
 *  PUBLIC DASHBOARD LOGIC
 *  ============================================================ */
function showPublicDashboard() {
    document.getElementById('publicDashboard').classList.add('active');
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('appContainer').style.display = 'none';
    loadPublicDashboard();
}

function showLoginModal() {
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('publicDashboard').classList.remove('active');
    // Focus username
    setTimeout(() => {
        const el = document.getElementById('loginUsername');
        if (el) el.focus();
    }, 100);
}

function hideLoginModal() {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('publicDashboard').classList.add('active');
    // เคลียร์ error
    const errEl = document.getElementById('loginError');
    if (errEl) errEl.textContent = '';
}

async function loadPublicDashboard(forceRefresh = false) {
    const loadingEl = document.getElementById('publicLoading');
    const dataEl = document.getElementById('publicData');

    const CACHE_KEY = 'vcc_pub_dash_cache_v5';
    const CACHE_TTL = 5 * 60 * 1000;
    if (!forceRefresh) {
        try {
            const cached = sessionStorage.getItem(CACHE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed && parsed.data && (Date.now() - parsed.ts < CACHE_TTL)) {
                    const res = parsed.data;
                    loadingEl.style.display = 'none';
                    dataEl.style.display = 'block';
                    renderPublicDtpFacilitySummary(res.dtpFacilitySummary);
                    renderPublicStats(res.summary, res.ageGroups);
                    renderPublicFacilitiesTable(res.facilities || []);
                    renderPublicSubdistrictsTable(res.subdistricts || []);
                    renderPublicVillagesGrouped(res);
                    renderPublicAgeSummaryCards(res.ageGroups);
                    const updEl = document.getElementById('publicUpdatedAt');
                    if (updEl && res && res.meta && res.meta.updatedAt) updEl.textContent = res.meta.updatedAt;
                    return;
                }
            }
        } catch (cErr) {}
    }

    loadingEl.style.display = 'block';
    dataEl.style.display = 'none';

    try {
        const res = await callGAS('getPublicDashboard', [], {
            maxRetries: 3,
            timeout: 30000
        });

        if (!res || !res.success) {
            loadingEl.innerHTML = `
                <i class="fas fa-exclamation-triangle" style="font-size:44px; color:#f59e0b;"></i>
                <div style="margin-top:16px; color:#64748b; font-size:14px;">
                    ${esc(res && res.message || "\u0E44\u0E21\u0E48\u0E2A\u0E32\u0E21\u0E32\u0E23\u0E16\u0E42\u0E2B\u0E25\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E14\u0E49")}
                </div>
                <button onclick="loadPublicDashboard(true)" 
                        style="margin-top:20px; padding:10px 24px; background:#0284c7; color:#fff; 
                               border:none; border-radius:10px; cursor:pointer; font-family:Kanit; font-size:14px;">
                    <i class="fas fa-redo"></i> \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48
                </button>`;
            return;
        }

        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ data: res, ts: Date.now() }));
        } catch (sErr) {}

        loadingEl.style.display = 'none';
        dataEl.style.display = 'block';

        renderPublicDtpFacilitySummary(res.dtpFacilitySummary);
        renderPublicStats(res.summary, res.ageGroups);
        renderPublicFacilitiesTable(res.facilities || []);
        
        // \u0E40\u0E1E\u0E34\u0E48\u0E21\u0E43\u0E2B\u0E21\u0E48
        renderPublicSubdistrictsTable(res.subdistricts || []);
        renderPublicVillagesGrouped(res);
        renderPublicAgeSummaryCards(res.ageGroups);

        const updEl = document.getElementById('publicUpdatedAt');
        if (updEl && res && res.meta && res.meta.updatedAt) updEl.textContent = res.meta.updatedAt;

    } catch (err) {
        loadingEl.innerHTML = `
            <i class="fas fa-wifi" style="font-size:44px; color:#ef4444;"></i>
            <div style="margin-top:16px; color:#64748b; font-size:14px;">
                ${esc(err.message || "\u0E01\u0E32\u0E23\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D\u0E25\u0E49\u0E21\u0E40\u0E2B\u0E25\u0E27")}
            </div>
            <button onclick="loadPublicDashboard(true)" 
                    style="margin-top:20px; padding:10px 24px; background:#0284c7; color:#fff; 
                           border:none; border-radius:10px; cursor:pointer; font-family:Kanit; font-size:14px;">
                    <i class="fas fa-redo"></i> \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48
            </button>`;
    }
}

function renderPublicDtpFacilitySummary(summaryData) {
    const wrap = document.getElementById('publicDtpSummaryWrap');
    const zeroBadge = document.getElementById('publicDtpZeroBadge');
    if (!wrap) return;
    const rawRows = (summaryData && summaryData.rows) ? summaryData.rows : [];
    const rows = rawRows.filter(r => String(r.code || '').trim() !== '11390');
    const grand = summaryData ? summaryData.total : null;
    if (zeroBadge && grand) {
        zeroBadge.textContent = `Zero Dose รวม: ${Number(grand.zeroDose || 0).toLocaleString()} คน`;
    }
    const topBox = document.getElementById('publicDtpOverviewTop');
    if (topBox && grand) {
        const gd = grand.doses || {};
        const dMeta = [
            { k: 'dtp1', no: 'เข็มที่ 1 (DTP1)', name: 'DTP-HB-Hib 1', age: '2 เดือน', accent: '#ef4444', txt: '#dc2626', dash: '#fee2e2' },
            { k: 'dtp2', no: 'เข็มที่ 2 (DTP2)', name: 'DTP-HB-Hib 2', age: '4 เดือน', accent: '#f97316', txt: '#ea580c', dash: '#ffedd5' },
            { k: 'dtp3', no: 'เข็มที่ 3 (DTP3)', name: 'DTP-HB-Hib 3', age: '6 เดือน', accent: '#eab308', txt: '#ca8a04', dash: '#fef9c3' },
            { k: 'dtp4', no: 'เข็มที่ 4 (DTP4 Booster 1)', name: 'DTP 4', age: '1 ปี 6 เดือน', accent: '#8b5cf6', txt: '#7c3aed', dash: '#ede9fe' },
            { k: 'dtp5', no: 'เข็มที่ 5 (DTP5 Booster 2)', name: 'DTP 5', age: '4 ปี', accent: '#0284c7', txt: '#0284c7', dash: '#e0f2fe' }
        ];
        const doseCardsHtml = dMeta.map(m => {
            const obj = gd[m.k] || { t: 0, a: 0 };
            const pct = obj.t > 0 ? ((obj.a / obj.t) * 100).toFixed(1) : '0.0';
            const pNum = Number(pct);
            const pClr = pNum >= 90 ? '#15803d' : (pNum >= 80 ? '#b45309' : '#b91c1c');
            const pBg  = pNum >= 90 ? '#dcfce7' : (pNum >= 80 ? '#fef3c7' : '#fee2e2');
            return `
                <div style="background:white; border-radius:10px; padding:10px 14px; border:1px solid #fee2e2; border-left:4px solid ${m.accent};">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div style="font-size:11px; font-weight:700; color:${m.txt};">${m.no}</div>
                        <span style="font-size:11.5px; font-weight:700; padding:1px 7px; border-radius:999px; background:${obj.t>0?pBg:'#f1f5f9'}; color:${obj.t>0?pClr:'#64748b'};">${obj.t>0?pct+'%':'-'}</span>
                    </div>
                    <div style="font-size:13px; font-weight:700; color:#1e293b;">${m.name}</div>
                    <div style="font-size:11.5px; color:#64748b; margin-top:2px;">อายุครบ <strong>${m.age}</strong></div>
                    <div style="margin-top:6px; padding-top:6px; border-top:1px dashed ${m.dash}; font-size:11.5px; color:#334155;">
                        ผลงาน/เป้า: <strong style="color:#0f172a;">${Number(obj.a||0).toLocaleString()} / ${Number(obj.t||0).toLocaleString()}</strong> คน
                        <div style="height:4px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin-top:4px;">
                            <div style="height:100%; width:${Math.min(100, pNum)}%; background:${pClr}; border-radius:999px;"></div>
                        </div>
                    </div>
                </div>`;
        }).join('');

        const covAll = grand.targetEval > 0 ? Math.round((grand.complete / grand.targetEval) * 100) : 0;
        const m1 = Math.max(0, (gd.dtp1?.t || 0) - (gd.dtp1?.a || 0));
        const m2 = Math.max(0, (gd.dtp2?.t || 0) - (gd.dtp2?.a || 0));
        const m3 = Math.max(0, (gd.dtp3?.t || 0) - (gd.dtp3?.a || 0));
        const m4 = Math.max(0, (gd.dtp4?.t || 0) - (gd.dtp4?.a || 0));
        const m5 = Math.max(0, (gd.dtp5?.t || 0) - (gd.dtp5?.a || 0));

        topBox.innerHTML = `
            <div style="background:linear-gradient(135deg, #fef2f2 0%, #fff7ed 100%); border:1px solid #fecaca; border-radius:14px; padding:18px 20px; margin-bottom:16px; box-shadow:0 2px 6px rgba(220,38,38,0.06);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div style="width:42px; height:42px; border-radius:10px; background:#dc2626; color:white; display:flex; align-items:center; justify-content:center; font-size:22px; box-shadow:0 2px 5px rgba(220,38,38,0.3);">
                            <i class="fas fa-biohazard"></i>
                        </div>
                        <div>
                            <h4 style="margin:0; font-size:16px; font-weight:700; color:#991b1b;">แผนเร่งรัดและเฝ้าระวังวัคซีนคอตีบไอกรนในพื้นที่ระบาด (DTP Outbreak Response 2569)</h4>
                            <span style="font-size:12.5px; color:#7f1d1d;">เกณฑ์อายุที่ต้องได้รับวัคซีนคอตีบตามตารางสร้างเสริมภูมิคุ้มกันโรค (EPI MOPH 2569)</span>
                        </div>
                    </div>
                    <span style="font-size:12px; background:#fee2e2; color:#b91c1c; padding:4px 12px; border-radius:20px; font-weight:700; border:1px solid #f87171;">
                        <i class="fas fa-exclamation-triangle"></i> ต้องติดตามฉีดให้ครบทุกราย
                    </span>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; margin-top:12px;">
                    ${doseCardsHtml}
                </div>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; margin-bottom:16px;">
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #0284c7;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#e0f2fe; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:18px;"><i class="fas fa-users"></i></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:600;">เป้าหมายทั้งหมด</div><div style="font-size:22px; font-weight:700; color:#1e293b;">${Number(grand.total||0).toLocaleString()} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div></div>
                </div>
                <div style="background:#fff5f5; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(220,38,38,0.1); display:flex; align-items:center; gap:12px; border:1px solid #fecaca; border-left:4px solid #dc2626;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#fee2e2; color:#dc2626; display:flex; align-items:center; justify-content:center; font-size:18px;"><i class="fas fa-exclamation-circle"></i></div>
                    <div><div style="font-size:11px; color:#b91c1c; font-weight:700;">✕ ขาดวัคซีนคอตีบ (เร่งรัด)</div><div style="font-size:22px; font-weight:700; color:#dc2626;">${Number(grand.missed||0).toLocaleString()} <span style="font-size:12px; font-weight:400; color:#991b1b;">คน</span></div></div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #10b981;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#dcfce7; color:#10b981; display:flex; align-items:center; justify-content:center; font-size:18px;"><i class="fas fa-check-circle"></i></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:600;">✔ ครบตามเกณฑ์อายุ</div><div style="font-size:22px; font-weight:700; color:#047857;">${Number(grand.complete||0).toLocaleString()} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div></div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #f59e0b;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#fef3c7; color:#d97706; display:flex; align-items:center; justify-content:center; font-size:18px;"><i class="fas fa-hand-paper"></i></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:600;">⚠ ปฏิเสธวัคซีน</div><div style="font-size:22px; font-weight:700; color:#b45309;">${Number(grand.refused||0).toLocaleString()} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div></div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #94a3b8;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#f1f5f9; color:#64748b; display:flex; align-items:center; justify-content:center; font-size:18px;"><i class="fas fa-hourglass-half"></i></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:600;">ยังไม่ถึงเกณฑ์ (&lt; 2 ด.)</div><div style="font-size:22px; font-weight:700; color:#475569;">${Number(grand.notDue||0).toLocaleString()} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div></div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #6366f1;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#e0e7ff; color:#4338ca; display:flex; align-items:center; justify-content:center; font-size:18px;"><i class="fas fa-percent"></i></div>
                    <div><div style="font-size:11px; color:#64748b; font-weight:600;">ความครอบคลุมคอตีบไอกรน</div><div style="font-size:22px; font-weight:700; color:#4338ca;">${covAll}%</div></div>
                </div>
            </div>

            <div style="background:white; border-radius:12px; padding:14px 18px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
                <div style="font-size:13px; font-weight:700; color:#334155; display:flex; align-items:center; gap:6px;">
                    <i class="fas fa-syringe" style="color:#dc2626;"></i> จำแนกเด็กขาดวัคซีนคอตีบไอกรนแยกรายเข็ม (คน):
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:8px;">
                    <span style="background:#991b1b; color:#ffffff; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600;">Zero Dose (ไม่เคยได้สักเข็ม): <strong>${Number(grand.zeroDose||0).toLocaleString()}</strong></span>
                    <span style="background:#fee2e2; color:#b91c1c; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600;">DTP1: <strong>${m1.toLocaleString()}</strong></span>
                    <span style="background:#ffedd5; color:#c2410c; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600;">DTP2: <strong>${m2.toLocaleString()}</strong></span>
                    <span style="background:#fef9c3; color:#a16207; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600;">DTP3: <strong>${m3.toLocaleString()}</strong></span>
                    <span style="background:#ede9fe; color:#6d28d9; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600;">DTP4: <strong>${m4.toLocaleString()}</strong></span>
                    <span style="background:#e0f2fe; color:#0369a1; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600;">DTP5: <strong>${m5.toLocaleString()}</strong></span>
                </div>
            </div>
        `;
    }

    if (!rows.length) {
        wrap.innerHTML = '<div style="padding:24px; text-align:center; color:#64748b;">ไม่พบข้อมูลคอตีบไอกรน</div>';
        return;
    }

    const fmtPct = (a, t) => t > 0 ? ((a / t) * 100).toFixed(1) : '0.0';
    const badgeColor = (pct) => {
        const p = Number(pct);
        if (p >= 90) return 'background:#dcfce7; color:#15803d;';
        if (p >= 80) return 'background:#fef3c7; color:#b45309;';
        return 'background:#fee2e2; color:#b91c1c;';
    };
    const doseCols = [
        { k: 'dtp1', label: 'DTP1 (2ด.)', bg: '#fef2f2', fg: '#b91c1c' },
        { k: 'dtp2', label: 'DTP2 (4ด.)', bg: '#fff7ed', fg: '#c2410c' },
        { k: 'dtp3', label: 'DTP3 (6ด.)', bg: '#fefce8', fg: '#a16207' },
        { k: 'dtp4', label: 'DTP4 (18ด.)', bg: '#faf5ff', fg: '#6d28d9' },
        { k: 'dtp5', label: 'DTP5 (4ปี)', bg: '#f0f9ff', fg: '#0369a1' }
    ];

    const renderRow = (r, isTotal) => {
        const covPct = fmtPct(r.complete, r.targetEval);
        const bg = isTotal ? '#f1f5f9' : '#ffffff';
        const fw = isTotal ? 'font-weight:700;' : 'font-weight:500;';
        const stickyBg = isTotal ? '#e2e8f0' : '#ffffff';
        return `
            <tr style="background:${bg}; ${fw} border-top:1px solid #e2e8f0; color:#0f172a;">
                <td style="position:sticky; left:0; z-index:2; background:${stickyBg}; padding:8px 12px; border-right:1px solid #e2e8f0; white-space:nowrap;">
                    ${isTotal ? 'รวมทั้งหมด' : `${esc(r.code)} : ${esc(r.name)}`}
                </td>
                <td style="padding:8px 10px; text-align:right;">${Number(r.total || 0).toLocaleString()}</td>
                <td style="padding:8px 10px; text-align:right; color:${r.zeroDose > 0 ? '#991b1b' : '#64748b'}; font-weight:700;">${Number(r.zeroDose || 0).toLocaleString()}</td>
                ${doseCols.map(dc => {
                    const d = r.doses[dc.k] || { t: 0, a: 0 };
                    const p = fmtPct(d.a, d.t);
                    return `
                        <td style="padding:8px 7px; text-align:right; color:#64748b; border-left:1px solid #f1f5f9;">${d.t.toLocaleString()}</td>
                        <td style="padding:8px 7px; text-align:right; font-weight:600;">${d.a.toLocaleString()}</td>
                        <td style="padding:8px 7px; text-align:right;">
                            ${d.t > 0 ? `<span style="padding:2px 6px; border-radius:6px; font-size:11.5px; font-weight:700; ${badgeColor(p)}">${p}%</span>` : '<span style="color:#cbd5e1;">-</span>'}
                        </td>
                    `;
                }).join('')}
                <td style="padding:8px 10px; text-align:right; border-left:1px solid #e2e8f0;">${Number(r.complete || 0).toLocaleString()}/${Number(r.targetEval || 0).toLocaleString()}</td>
                <td style="padding:8px 10px; text-align:center;">
                    <span style="padding:3px 8px; border-radius:8px; font-size:12px; font-weight:700; ${badgeColor(covPct)}">${covPct}%</span>
                </td>
            </tr>`;
    };

    wrap.innerHTML = `
        <table style="width:100%; border-collapse:collapse; font-size:12.5px; font-family:'Kanit',sans-serif; white-space:nowrap;">
            <thead>
                <tr style="background:#0F4C81; color:#fff; text-align:center;">
                    <th rowspan="2" style="position:sticky; left:0; z-index:3; background:#0F4C81; padding:10px 12px; text-align:left; border-right:1px solid rgba(255,255,255,0.2); min-width:210px;">สถานพยาบาล</th>
                    <th rowspan="2" style="padding:8px 10px;">เป้าหมาย<br>ทั้งหมด</th>
                    <th rowspan="2" style="padding:8px 10px; background:#991b1b;">Zero<br>Dose</th>
                    ${doseCols.map(dc => `<th colspan="3" style="padding:7px 8px; background:${dc.bg}; color:${dc.fg}; border-left:1px solid #cbd5e1;">${dc.label}</th>`).join('')}
                    <th rowspan="2" style="padding:8px 10px; border-left:1px solid rgba(255,255,255,0.2);">ครบเกณฑ์<br>(ผลงาน/เป้า)</th>
                    <th rowspan="2" style="padding:8px 10px;">ความครอบคลุม<br>รวม (%)</th>
                </tr>
                <tr style="background:#1e3a5f; color:#e2e8f0; text-align:center; font-size:11.5px;">
                    ${doseCols.map(() => `
                        <th style="padding:5px 7px; border-left:1px solid rgba(255,255,255,0.15);">เป้า</th>
                        <th style="padding:5px 7px;">ได้</th>
                        <th style="padding:5px 7px;">%</th>
                    `).join('')}
                </tr>
            </thead>
            <tbody>
                ${rows.map(r => renderRow(r, false)).join('')}
                ${grand ? renderRow(grand, true) : ''}
            </tbody>
        </table>
    `;
}

function renderPublicStats(summary, ageGroups) {
    const el = document.getElementById('publicStatsGrid');
    if (!el) return;
    summary = summary || {};

    const totalChild = (summary.totalChildren !== undefined && summary.totalChildren !== null) ? summary.totalChildren : (summary.total || 0);
    const goodChild  = (summary.onTimeCount !== undefined && summary.onTimeCount !== null) ? summary.onTimeCount : ((summary.complete !== undefined ? summary.complete : summary.onTime) || 0);
    const apptCount  = (summary.apptThisMonth !== undefined && summary.apptThisMonth !== null) ? summary.apptThisMonth : (summary.appointmentsThisMonth || 0);
    const missCount  = (summary.missedCount !== undefined && summary.missedCount !== null) ? summary.missedCount : (summary.missed || 0);

    const cards = [
        {
            icon: 'fa-child',
            accent: '#0284c7',
            accentSoft: '#f0f0f0',
            label: 'เด็ก 0-5 ปีทั้งหมด',
            value: totalChild,
            unit: 'คน'
        },
        {
            icon: 'fa-check-circle',
            accent: '#10b981',
            accentSoft: '#d1fae5',
            label: 'มาตามนัดปกติ/ครบเกณฑ์',
            value: goodChild,
            unit: 'คน'
        },
        {
            icon: 'fa-calendar-alt',
            accent: '#f59e0b',
            accentSoft: '#fef3c7',
            label: summary.apptMonthLabel || 'นัดหมายเดือนนี้',
            value: apptCount,
            unit: 'นัด'
        },
        {
            icon: 'fa-exclamation-triangle',
            accent: '#ef4444',
            accentSoft: '#fee2e2',
            label: 'ขาดนัดปัจจุบัน',
            value: missCount,
            unit: 'คน'
        }
    ];

    el.innerHTML = cards.map(c => `
        <div class="public-stat-card" style="--accent: ${c.accent}; --accent-soft: ${c.accentSoft};">
            <div class="public-stat-icon">
                <i class="fas ${c.icon}"></i>
            </div>
            <div class="public-stat-label">${c.label}</div>
            <div class="public-stat-value">
                ${c.value.toLocaleString()}
                <span class="unit">${c.unit}</span>
            </div>
        </div>
    `).join('');

    // อัปเดตการ์ดสรุปแดชบอร์ดหน้าแรกบนมือถือ (Compact 2x2 KPI Grid)
    const mobGrid = document.getElementById('publicMobileKpiGrid');
    const mobBadge = document.getElementById('publicMobileKpiBadge');
    const covPct = totalChild > 0 ? ((goodChild / totalChild) * 100).toFixed(1) : '0.0';
    if (mobBadge) mobBadge.textContent = `ครอบคลุม ${covPct}%`;
    if (mobGrid) {
        mobGrid.innerHTML = `
            <div class="mobile-kpi-card teal" onclick="document.getElementById('publicFacilitiesChartWrap')?.scrollIntoView({behavior:'smooth'})">
                <div class="mobile-kpi-icon"><i class="fas fa-child"></i></div>
                <div class="mobile-kpi-info">
                    <div class="mobile-kpi-label">เด็ก 0-5 ปีทั้งหมด</div>
                    <div class="mobile-kpi-val">${totalChild.toLocaleString()} <span style="font-size:11px; font-weight:500; color:#64748b;">คน</span></div>
                </div>
            </div>
            <div class="mobile-kpi-card green" onclick="document.getElementById('publicFacilitiesChartWrap')?.scrollIntoView({behavior:'smooth'})">
                <div class="mobile-kpi-icon"><i class="fas fa-check-circle"></i></div>
                <div class="mobile-kpi-info">
                    <div class="mobile-kpi-label">ครบตามเกณฑ์</div>
                    <div class="mobile-kpi-val">${goodChild.toLocaleString()} <span class="mobile-kpi-sub">(${covPct}%)</span></div>
                </div>
            </div>
            <div class="mobile-kpi-card amber" onclick="mobilePublicQuickAction('appointments')">
                <div class="mobile-kpi-icon"><i class="fas fa-calendar-alt"></i></div>
                <div class="mobile-kpi-info">
                    <div class="mobile-kpi-label">${esc(summary.apptMonthLabel || 'นัดหมายเดือนนี้')}</div>
                    <div class="mobile-kpi-val">${apptCount.toLocaleString()} <span style="font-size:11px; font-weight:500; color:#64748b;">นัด</span></div>
                </div>
            </div>
            <div class="mobile-kpi-card rose" onclick="document.getElementById('publicDtpSummaryWrap')?.scrollIntoView({behavior:'smooth'})">
                <div class="mobile-kpi-icon"><i class="fas fa-exclamation-triangle"></i></div>
                <div class="mobile-kpi-info">
                    <div class="mobile-kpi-label">ขาดนัดปัจจุบัน</div>
                    <div class="mobile-kpi-val" style="color:#dc2626;">${missCount.toLocaleString()} <span style="font-size:11px; font-weight:500; color:#64748b;">คน</span></div>
                </div>
            </div>
        `;
    }
}
function renderPublicTrendChart(trend) {
    const ctx = document.getElementById('publicTrendChart');
    if (!ctx || !trend.length) return;


    // ลบกราฟเก่า
    if (window._publicTrendChart) {
        try { window._publicTrendChart.destroy(); } catch(e) {}
    }

    window._publicTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: trend.map(t => 'ปี ' + t.year),
            datasets: [{
                label: 'ความครอบคลุม (%)',
                data: trend.map(t => t.rate),
                borderColor: '#0284c7',
                backgroundColor: 'rgba(0, 0, 0, 0.05)',
                borderWidth: 3,
                tension: 0.35,
                pointRadius: 7,
                pointHoverRadius: 10,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#0284c7',
                pointBorderWidth: 3,
                fill: true
            }, {
                label: 'เกณฑ์ 90%',
                data: trend.map(() => 90),
                borderColor: '#ef4444',
                borderWidth: 2,
                borderDash: [6, 4],
                pointRadius: 0,
                fill: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        boxWidth: 12, boxHeight: 12, padding: 14,
                        font: { size: 12, family: 'Kanit' },
                        usePointStyle: true, pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleFont: { size: 13, family: 'Kanit', weight: 'bold' },
                    bodyFont: { size: 12, family: 'Kanit' },
                    padding: 12,
                    cornerRadius: 10,
                    callbacks: {
                        afterLabel: (ctx) => {
                            const t = trend[ctx.dataIndex];
                            if (!t) return '';
                            return `ครบ: ${t.complete}/${t.total} คน`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true, max: 100,
                    ticks: { callback: v => v + '%', font: { family: 'Kanit' }, color: '#94a3b8' },
                    grid: { color: '#f1f5f9' }
                },
                x: {
                    grid: { display: false },
                    ticks: { font: { family: 'Kanit', size: 12 }, color: '#475569' }
                }
            }
        }
    });
}

function renderPublicAgeChart(dist) {
    const ctx = document.getElementById('publicAgeChart');
    if (!ctx) return;

    if (window._publicAgeChart) {
        try { window._publicAgeChart.destroy(); } catch(e) {}
    }

    const labels = Object.keys(dist);
    const values = Object.values(dist);
    const colors = ['#0284c7', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    window._publicAgeChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'จำนวนเด็ก',
                data: values,
                backgroundColor: colors.slice(0, labels.length),
                borderRadius: 8,
                barPercentage: 0.7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleFont: { size: 13, family: 'Kanit' },
                    bodyFont: { size: 12, family: 'Kanit' },
                    padding: 12,
                    cornerRadius: 10,
                    callbacks: {
                        label: (ctx) => ` ${ctx.raw} คน`
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0, font: { family: 'Kanit' }, color: '#94a3b8' },
                    grid: { color: '#f1f5f9' }
                },
                x: {
                    grid: { display: false },
                    ticks: { font: { family: 'Kanit', size: 12 }, color: '#475569' }
                }
            }
        }
    });
}

// Helper: วาดกราฟแท่งแนวตั้งความครอบคลุมวัคซีน (พร้อมเส้นเกณฑ์ 90% และตัวเลขบนยอดแท่ง)
function renderPublicCoverageBarChart(canvasId, wrapId, chartKey, items, emptyText) {
    const canvas = document.getElementById(canvasId);
    const wrap = document.getElementById(wrapId);
    if (!canvas) return;

    if (window[chartKey]) {
        try { window[chartKey].destroy(); } catch (e) {}
        window[chartKey] = null;
    }

    if (!items || items.length === 0) {
        if (wrap) {
            wrap.style.height = '120px';
            wrap.innerHTML = `<div style="text-align:center; padding:40px; color:#94a3b8;">${esc(emptyText || 'ยังไม่มีข้อมูล')}</div>`;
        }
        return;
    }

    if (wrap) {
        wrap.style.height = (items.length > 8 ? '390px' : '350px');
    }

    const labels = items.map(x => String(x.name || '').replace(/^รพ\.สต\./, 'รพ.สต.'));
    const rates = items.map(x => Number(x.rate) || 0);
    const bgColors = rates.map(r => r >= 90 ? '#10b981' : (r >= 80 ? '#f59e0b' : '#ef4444'));
    const hoverColors = rates.map(r => r >= 90 ? '#059669' : (r >= 80 ? '#d97706' : '#dc2626'));

    const refLineAndLabelsPlugin = {
        id: 'pubBarExtras_' + canvasId,
        afterDatasetsDraw(chart) {
            const { ctx, chartArea, scales: { y } } = chart;
            if (!chartArea || !y) return;

            // 1. เส้นประแนวนอน เกณฑ์มาตรฐาน 90%
            const y90 = y.getPixelForValue(90);
            if (y90 >= chartArea.top && y90 <= chartArea.bottom) {
                ctx.save();
                ctx.strokeStyle = '#0F4C81';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([5, 4]);
                ctx.beginPath();
                ctx.moveTo(chartArea.left, y90);
                ctx.lineTo(chartArea.right, y90);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = '#0F4C81';
                ctx.font = '600 10.5px Kanit, sans-serif';
                ctx.textAlign = 'right';
                ctx.textBaseline = 'bottom';
                ctx.fillText('เกณฑ์ 90%', chartArea.right - 4, y90 - 3);
                ctx.restore();
            }

            // 2. ตัวเลขร้อยละ และ (ครบ/เป้าหมาย) บนยอดแท่งกราฟ
            const meta = chart.getDatasetMeta(0);
            if (!meta || !meta.data) return;
            const showCounts = items.length <= 10 || chart.width >= 720;
            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';
            meta.data.forEach((bar, idx) => {
                const item = items[idx];
                const done = item.onTime !== undefined ? item.onTime : (item.complete || 0);
                ctx.fillStyle = item.rate >= 90 ? '#047857' : (item.rate >= 80 ? '#b45309' : '#b91c1c');
                ctx.font = '700 11.5px Kanit, sans-serif';
                ctx.fillText(`${item.rate}%`, bar.x, showCounts ? bar.y - 13 : bar.y - 4);
                if (showCounts) {
                    ctx.fillStyle = '#64748b';
                    ctx.font = '500 9.5px Kanit, sans-serif';
                    ctx.fillText(`(${done}/${item.total || 0})`, bar.x, bar.y - 2);
                }
            });
            ctx.restore();
        }
    };

    window[chartKey] = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'ความครอบคลุม (%)',
                data: rates,
                backgroundColor: bgColors,
                hoverBackgroundColor: hoverColors,
                borderRadius: { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 },
                maxBarThickness: 42
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: { top: 28, right: 10, left: 4, bottom: 4 }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleFont: { family: 'Kanit', size: 13, weight: '600' },
                    bodyFont: { family: 'Kanit', size: 12 },
                    padding: 10,
                    callbacks: {
                        label: (ctx) => {
                            const item = items[ctx.dataIndex];
                            const done = item.onTime !== undefined ? item.onTime : (item.complete || 0);
                            const st = item.rate >= 90 ? 'ผ่านเกณฑ์' : (item.rate >= 80 ? 'ต่ำกว่าเล็กน้อย' : 'ต้องเร่งรัด');
                            return [
                                ` ความครอบคลุม: ${item.rate}% (${st})`,
                                ` ครบเกณฑ์: ${done.toLocaleString()} / เป้าหมาย: ${(item.total || 0).toLocaleString()} คน`
                            ];
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        font: { family: 'Kanit', size: 11.5, weight: '500' },
                        color: '#1e293b',
                        autoSkip: false,
                        maxRotation: 40,
                        minRotation: 0
                    },
                    grid: { display: false }
                },
                y: {
                    min: 0,
                    max: 100,
                    ticks: {
                        stepSize: 20,
                        callback: (v) => v + '%',
                        font: { family: 'Kanit', size: 11 },
                        color: '#64748b'
                    },
                    grid: { color: '#f1f5f9' }
                }
            }
        },
        plugins: [refLineAndLabelsPlugin]
    });
}

function renderPublicFacilitiesTable(facilities) {
    const countEl = document.getElementById('publicFacilityCount');

    // Health facility tracking
    const officialFacilities = {
        '09491': 'รพ.สต.ตูหยง',
        '09492': 'รพ.สต.ตาแปด',
        '09493': 'รพ.สต.เกาะสะบ้า',
        '09494': 'รพ.สต.ลำไพล',
        '09495': 'รพ.สต.ท่าไทร',
        '09496': 'รพ.สต.ท่าม่วง',
        '09497': 'รพ.สต.พรุชิง',
        '09498': 'รพ.สต.วังใหญ่',
        '09499': 'รพ.สต.สะกอม',
        '09500': 'รพ.สต.ท่าแมงลัก',
        '11915': 'รพ.สต.ทุ่งโดน',
        '15107': 'PCU2',
        '15109': 'PCU1'
    };

    const targetMap = {};
    Object.keys(officialFacilities).forEach(code => {
        targetMap[code] = {
            code: code,
            name: (window.HEALTH_FACILITIES && window.HEALTH_FACILITIES[code]) || officialFacilities[code],
            total: 0,
            complete: 0,
            onTime: 0,
            missed: 0,
            rate: 0
        };
    });

    (facilities || []).forEach(f => {
        if (!f) return;
        const rawCode = String(f.code || '').trim();
        const rawName = String(f.name || '').trim();
        const codeNoZero = rawCode.replace(/^0+/, '');

        // Exclude SSO Thepha and รพ.เทพา (11390)
        if (codeNoZero === '860' || codeNoZero === '11390' || rawName.includes('สสอ') || rawName.includes('สาธารณสุข') || rawName.includes('รพ.เทพา') || rawName.includes('โรงพยาบาลเทพา')) {
            return;
        }

        let normCode = rawCode;
        if (/^\d+$/.test(normCode) && normCode.length < 5) {
            normCode = normCode.padStart(5, '0');
        }

        if (targetMap[normCode]) {
            targetMap[normCode].total += (Number(f.total) || 0);
            targetMap[normCode].complete += (Number(f.complete) || 0);
            targetMap[normCode].onTime += (Number(f.onTime !== undefined ? f.onTime : f.complete) || 0);
            targetMap[normCode].missed += (Number(f.missed) || 0);
            if (rawName && !targetMap[normCode].name) targetMap[normCode].name = rawName;
        }
    });

    const cleanFacilities = Object.values(targetMap).map(f => {
        f.rate = f.total > 0 ? Math.round((f.complete / f.total) * 100) : 0;
        return f;
    });

    cleanFacilities.sort((a, b) => b.rate - a.rate || b.total - a.total);

    if (countEl) countEl.textContent = cleanFacilities.length + ' แห่ง';

    renderPublicCoverageBarChart(
        'publicFacilitiesChart',
        'publicFacilitiesChartWrap',
        '_publicFacilitiesChart',
        cleanFacilities,
        'ยังไม่มีข้อมูลสถานพยาบาล'
    );
}



/* ============================================================
 *  ✅ เรียกตอนเปิดหน้าเว็บ (init)
 *  ============================================================ */
document.addEventListener('DOMContentLoaded', function() {
    // ✅ แสดง Public Dashboard ก่อน
    showPublicDashboard();
    // 🔐 ตรวจสอบ Session เดิมของ Supabase Auth
    checkSupabaseSessionOnLoad();
});

async function checkSupabaseSessionOnLoad() {
    if (!supabaseClient || !supabaseClient.auth) return;
    try {
        const { data: sessionData, error } = await supabaseClient.auth.getSession();
        const session = sessionData ? sessionData.session : null;
        if (session && session.user) {
            const authUser = session.user;
            let profile = null;
            try {
                const { data: pData } = await supabaseClient
                    .from('profiles')
                    .select('*')
                    .eq('id', authUser.id)
                    .maybeSingle();
                if (pData) profile = pData;
            } catch (e) {}

            if (!profile && authUser.user_metadata && authUser.user_metadata.username) {
                try {
                    const { data: uData } = await supabaseClient
                        .from('users')
                        .select('*')
                        .ilike('Username', authUser.user_metadata.username)
                        .maybeSingle();
                    if (uData) profile = uData;
                } catch (e) {}
            }

            if (profile && (profile.status || '').toLowerCase() !== 'inactive') {
                APP.currentUser = {
                    success: true,
                    hcode: String(profile.hcode || (authUser.user_metadata && authUser.user_metadata.hcode) || '-'),
                    username: String(profile.username || (authUser.user_metadata && authUser.user_metadata.username) || 'user'),
                    fullname: String(profile.fullname || (authUser.user_metadata && authUser.user_metadata.fullname) || 'ผู้ใช้งาน'),
                    role: String(profile.role || (authUser.user_metadata && authUser.user_metadata.role) || 'เจ้าหน้าที่'),
                    village: String(profile.village || '-'),
                    subdistrict: String(profile.subdistrict || '-'),
                    authId: authUser.id,
                    token: session.access_token,
                    source: 'supabase_auth_session'
                };
                console.log('⚡ [Supabase Auth] คืนค่า Session เดิมสำเร็จ:', APP.currentUser.username);
            }
        }
    } catch (e) {
        console.warn('Session restore check error:', e);
    }
}

/* ============================================================
 *  ✅ Render กราฟแท่งความครอบคลุมรายตำบล
 *  ============================================================ */
function renderPublicSubdistrictsTable(subdistricts) {
    const countEl = document.getElementById('publicSubdistrictCount');
    const list = (subdistricts || []).slice().sort((a, b) => (Number(b.rate) || 0) - (Number(a.rate) || 0) || (Number(b.total) || 0) - (Number(a.total) || 0));

    if (countEl) countEl.textContent = list.length + ' ตำบล';

    renderPublicCoverageBarChart(
        'publicSubdistrictsChart',
        'publicSubdistrictsChartWrap',
        '_publicSubdistrictsChart',
        list,
        'ยังไม่มีข้อมูลตำบล'
    );
}


/* ============================================================
 *  ✅ NEW: Render หมู่บ้าน (จัดกลุ่มตามตำบล)
 *  ============================================================ */
function renderPublicVillagesGrouped(data) {
    const container = document.getElementById('publicVillagesContainer');
    if (!container) return;

    const grouped = data.villagesBySubdistrict || {};
    const subs = Object.keys(grouped).sort();

    if (subs.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:40px; color:#94a3b8;">ยังไม่มีข้อมูลหมู่บ้าน</div>';
        return;
    }

    container.innerHTML = subs.map((subName, idx) => {
        const villages = grouped[subName] || [];
        
        // คำนวณยอดรวมของตำบล
        let totalAll = 0, completeAll = 0;
        villages.forEach(v => {
            totalAll += v.total;
            completeAll += v.complete;
        });
        const subRate = totalAll > 0 ? Math.round((completeAll / totalAll) * 1000) / 10 : 0;
        const subCls = subRate >= 90 ? 'excellent' : (subRate >= 80 ? 'warning' : 'danger');

        return `
            <div class="village-subdistrict-group" data-subdistrict="${esc(subName)}">
                <div class="village-subdistrict-header" onclick="toggleVillageGroup(this)">
                    <div class="village-subdistrict-title">
                        <i class="fas fa-map-marked-alt"></i>
                        <span>${esc(subName)}</span>
                        <span class="village-subdistrict-count">
                            <i class="fas fa-home"></i> ${villages.length} หมู่บ้าน
                        </span>
                    </div>
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div class="village-subdistrict-rate">
                            <span>${completeAll}/${totalAll}</span>
                            <strong style="color: ${subRate >= 90 ? '#047857' : (subRate >= 80 ? '#b45309' : '#b91c1c')};">${subRate}%</strong>
                        </div>
                        <div class="village-subdistrict-toggle">
                            <i class="fas fa-chevron-down"></i>
                        </div>
                    </div>
                </div>
                <div class="village-subdistrict-body">
                    <div class="village-list">
                        ${villages.map(v => {
                            const vCls = v.rate >= 90 ? 'excellent' : (v.rate >= 80 ? 'warning' : 'danger');
                            return `
                                <div class="village-item">
                                    <div class="village-item-left">
                                        <div class="village-item-no">${esc(v.villageNo)}</div>
                                        <div class="village-item-info">
                                            <div class="village-item-name">${esc(v.villageName)}</div>
                                            <div class="village-item-facility">
                                                <i class="fas fa-hospital" style="font-size:10px;"></i>
                                                ${esc(getFacilityDisplayName(v.hcode, v.hname))}
                                            </div>
                                        </div>
                                    </div>
                                    <div class="village-item-right">
                                        <div class="village-item-numbers">
                                            <strong>${v.complete}</strong>/${v.total} คน
                                        </div>
                                        <span class="public-rate-badge ${vCls}" style="min-width:56px;">${v.rate}%</span>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function toggleVillageGroup(headerEl) {
    const group = headerEl.closest('.village-subdistrict-group');
    if (!group) return;
    group.classList.toggle('expanded');
    
    const icon = group.querySelector('.village-subdistrict-toggle i');
    if (icon) {
        if (group.classList.contains('expanded')) {
            icon.classList.remove('fa-chevron-down');
            icon.classList.add('fa-chevron-up');
        } else {
            icon.classList.remove('fa-chevron-up');
            icon.classList.add('fa-chevron-down');
        }
    }
}

function expandAllVillages() {
    document.querySelectorAll('.village-subdistrict-group').forEach(el => {
        el.classList.add('expanded');
        const icon = el.querySelector('.village-subdistrict-toggle i');
        if (icon) {
            icon.classList.remove('fa-chevron-down');
            icon.classList.add('fa-chevron-up');
        }
    });
}

function collapseAllVillages() {
    document.querySelectorAll('.village-subdistrict-group').forEach(el => {
        el.classList.remove('expanded');
        const icon = el.querySelector('.village-subdistrict-toggle i');
        if (icon) {
            icon.classList.remove('fa-chevron-up');
            icon.classList.add('fa-chevron-down');
        }
    });
}

    // ============================================================
    // UTILITY FUNCTIONS
    // ============================================================

    function showLoading(msg) {
        const el = document.getElementById('loadingOverlay');
        if (el) {
            el.style.display = 'flex';
            const t = el.querySelector('.loading-text');
            if (t) t.textContent = msg || 'กำลังโหลด...';
        }
    }

    function hideLoading() {
        const el = document.getElementById('loadingOverlay');
        if (el) el.style.display = 'none';
    }

    function formatDate(val) {
        if (!val || val === '-' || val === '0') return '-';
        let d = null;
        if (val instanceof Date) {
            d = val;
        } else if (typeof parseBirthDateSafe === 'function') {
            d = parseBirthDateSafe(val);
        } else {
            d = new Date(val);
        }
        if (!d || isNaN(d.getTime())) {
            let parts = String(val).split(/[-/T ]/);
            if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
                let y = parseInt(parts[0]);
                let m = parseInt(parts[1]) - 1;
                let day = parseInt(parts[2]);
                if (y > 1000) d = new Date(y, m, day);
            }
        }
        if (!d || isNaN(d.getTime())) return String(val);
        return formatThaiDateShort(d);
    }

    function formatThaiDateShort(dateVal) {
        if (!dateVal || dateVal === '-' || dateVal === '0') return '-';
        let d = null;
        if (dateVal instanceof Date) {
            d = dateVal;
        } else if (typeof parseBirthDateSafe === 'function') {
            d = parseBirthDateSafe(dateVal);
        } else {
            d = new Date(dateVal);
        }
        if (!d || isNaN(d.getTime())) return dateVal.toString();
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        // เติม 0 ด้านหน้า
        const day = String(d.getDate()).padStart(2, '0');
        let y = d.getFullYear();
        if (y < 2400) y += 543;
        return day + ' ' + thaiMonths[d.getMonth()] + ' ' + y;
    }

    function parseLogTimestamp(val) {
        if (!val) return 0;
        if (val instanceof Date) return val.getTime();
        if (typeof val === 'number') return val;
        const s = String(val).trim();
        if (!s || s === '-' || s === '0') return 0;

        // 1. ISO format (e.g. 2026-11-17T14:14:52.000Z)
        const dIso = new Date(s);
        if (!isNaN(dIso.getTime()) && s.includes('T')) return dIso.getTime();

        // 2. Thai formatted with month name e.g. '31 ต.ค. 2569 13:46 น.'
        const thaiMonths = { 'ม.ค.':0, 'ก.พ.':1, 'มี.ค.':2, 'เม.ย.':3, 'พ.ค.':4, 'มิ.ย.':5, 'ก.ค.':6, 'ส.ค.':7, 'ก.ย.':8, 'ต.ค.':9, 'พ.ย.':10, 'ธ.ค.':11 };
        const thMatch = s.match(/(\d{1,2})\s+([^\s]+)\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
        if (thMatch) {
            const d = parseInt(thMatch[1], 10);
            const mStr = thMatch[2];
            let y = parseInt(thMatch[3], 10);
            if (y > 2400) y -= 543;
            const h = thMatch[4] ? parseInt(thMatch[4], 10) : 0;
            const min = thMatch[5] ? parseInt(thMatch[5], 10) : 0;
            const sec = thMatch[6] ? parseInt(thMatch[6], 10) : 0;
            const m = thaiMonths[mStr] !== undefined ? thaiMonths[mStr] : -1;
            if (m !== -1) {
                return new Date(y, m, d, h, min, sec).getTime();
            }
        }

        // 3. DD/MM/YYYY or DD-MM-YYYY HH:mm:ss
        const slashMatch = s.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
        if (slashMatch) {
            const d = parseInt(slashMatch[1], 10);
            const m = parseInt(slashMatch[2], 10) - 1;
            let y = parseInt(slashMatch[3], 10);
            if (y > 2400) y -= 543;
            const h = slashMatch[4] ? parseInt(slashMatch[4], 10) : 0;
            const min = slashMatch[5] ? parseInt(slashMatch[5], 10) : 0;
            const sec = slashMatch[6] ? parseInt(slashMatch[6], 10) : 0;
            return new Date(y, m, d, h, min, sec).getTime();
        }

        if (!isNaN(dIso.getTime())) return dIso.getTime();
        return 0;
    }

    function formatDateTime(val) {
        if (!val || val === '-' || val === '0') return '-';
        if (typeof val === 'string' && val.includes('น.') && (val.includes('256') || val.includes('202'))) return val;
        const ts = (typeof parseLogTimestamp === 'function') ? parseLogTimestamp(val) : 0;
        if (ts > 0) {
            const d = new Date(ts);
            return d.toLocaleString('th-TH', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' น.';
        }
        let d = (val instanceof Date) ? val : new Date(val);
        if (d && !isNaN(d.getTime())) {
            return d.toLocaleString('th-TH', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' น.';
        }
        return val.toString();
    }

    function parseAgeToMonths(ageStr) {
        if (!ageStr) return 0;
        const s = String(ageStr).trim();
        if (s.includes('ไม่ถึง 1 เดือน') || s.includes('แรกเกิด') || s.includes('วัน')) {
            // ถ้ามีระบุเดือนด้วย เช่น "1 เดือน 15 วัน" ให้ไปคำนวณเดือนด้านล่าง
            if (!s.includes('เดือน') && !s.includes('ปี')) return 0.5;
        }
        let m = 0;
        let hasVal = false;
        const yMatch = s.match(/(\d+)\s*ปี/);
        const mMatch = s.match(/(\d+)\s*เดือน/) || s.match(/(\d+)\s*ด\./);
        if (yMatch) { m += parseInt(yMatch[1], 10) * 12; hasVal = true; }
        if (mMatch) { m += parseInt(mMatch[1], 10); hasVal = true; }
        return hasVal ? m : (parseFloat(s) || 0);
    }

    // ============================================================
    // ✅ HELPER: แปลงวันเกิดและคำนวณอายุเด็ก (Safe Birthdate & Child Age Calculation)
    // รองรับครบทุกรูปแบบ: Date, ISO (YYYY-MM-DD), Thai text (DD/MM/YYYY, '1 ต.ค. 2568')
    // รองรับทั้ง พ.ศ. (>2400) และ ค.ศ., ป้องกันข้อผิดพลาดคำนวณอายุเด็ก 0-5 ปี
    // ============================================================
    function parseBirthDateSafe(val) {
        if (!val && val !== 0) return null;
        if (val === '-' || val === '0' || val === 'undefined' || val === 'null') return null;
        if (val instanceof Date) {
            if (isNaN(val.getTime())) return null;
            let y = val.getFullYear();
            if (y > 2400) y -= 543;
            return new Date(y, val.getMonth(), val.getDate());
        }

        // 0. Excel serial number (เช่น 46034)
        if (typeof val === 'number' || (typeof val === 'string' && /^\d{5}$/.test(val.trim()))) {
            const num = Number(val);
            if (num >= 25569 && num <= 80000) {
                const epoch = new Date(Date.UTC(1899, 11, 30));
                const d = new Date(epoch.getTime() + Math.round(num) * 86400000);
                return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
            }
        }

        const s = String(val).trim();
        if (!s || s === '-' || s === '0' || s === 'undefined' || s === 'null') return null;

        // 1. ISO: YYYY-MM-DD or YYYY/MM/DD
        const isoM = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
        if (isoM) {
            let y = parseInt(isoM[1], 10);
            let m = parseInt(isoM[2], 10);
            let d = parseInt(isoM[3], 10);
            if (y > 2400) y -= 543;
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                return new Date(y, m - 1, d);
            }
        }

        // 1.1 YYYYMMDD (8 หลัก)
        const ymd8 = s.match(/^(\d{4})(\d{2})(\d{2})$/);
        if (ymd8) {
            let y = parseInt(ymd8[1], 10);
            let m = parseInt(ymd8[2], 10);
            let d = parseInt(ymd8[3], 10);
            if (y > 2400) y -= 543;
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                return new Date(y, m - 1, d);
            }
        }

        // 2. DD/MM/YYYY or DD-MM-YYYY
        const ddmmyyyy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
        if (ddmmyyyy) {
            let p1 = parseInt(ddmmyyyy[1], 10);
            let p2 = parseInt(ddmmyyyy[2], 10);
            let y = parseInt(ddmmyyyy[3], 10);
            if (y < 100) y += (y > 40 ? 2500 - 543 : 2000);
            if (y > 2400) y -= 543;
            let d = p1;
            let m = p2;
            if (p2 > 12 && p1 <= 12) { m = p1; d = p2; }
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                return new Date(y, m - 1, d);
            }
        }

        // 3. Thai month text, e.g. "1 ต.ค. 2568"
        const thaiMonths = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.',
                            'มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
        const parts = s.split(/[\s/-]+/);
        if (parts.length >= 3) {
            let d = parseInt(parts[0], 10);
            let mStr = parts[1];
            let y = parseInt(parts[2], 10);
            let mIdx = thaiMonths.findIndex(tm => tm === mStr);
            if (mIdx !== -1) {
                let m = (mIdx % 12) + 1;
                if (y < 100) y += (y > 40 ? 2500 - 543 : 2000);
                if (y > 2400) y -= 543;
                if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                    return new Date(y, m - 1, d);
                }
            }
        }

        // 4. Fallback Date parse
        const parsed = new Date(s);
        if (!isNaN(parsed.getTime())) {
            let y = parsed.getFullYear();
            if (y > 2400) y -= 543;
            return new Date(y, parsed.getMonth(), parsed.getDate());
        }
        return null;
    }
    window.parseBirthDateSafe = parseBirthDateSafe;

    function calculateChildAgeDetail(birthDateVal, asOfDate) {
        const dob = parseBirthDateSafe(birthDateVal);
        if (!dob) return null;

        const refDate = (asOfDate && asOfDate instanceof Date && !isNaN(asOfDate.getTime())) ? asOfDate : new Date();

        let years = refDate.getFullYear() - dob.getFullYear();
        let months = refDate.getMonth() - dob.getMonth();
        let days = refDate.getDate() - dob.getDate();

        if (days < 0) {
            months--;
            const prevMonthDays = new Date(refDate.getFullYear(), refDate.getMonth(), 0).getDate();
            days += prevMonthDays;
        }
        if (months < 0) {
            years--;
            months += 12;
        }

        if (years < 0) {
            years = 0; months = 0; days = 0;
        }

        const totalMonths = years * 12 + months;
        const decimalMonths = totalMonths + (days / 30);

        let text = '';
        if (years > 0) {
            text = years + ' ปี';
            if (months > 0) text += ' ' + months + ' เดือน';
        } else if (months > 0) {
            text = months + ' เดือน';
            if (days > 0) text += ' ' + days + ' วัน';
        } else {
            text = days > 0 ? (days + ' วัน') : 'แรกเกิด';
        }

        return {
            years: years,
            months: months,
            days: days,
            totalMonths: totalMonths,
            decimalMonths: decimalMonths,
            text: text,
            dob: dob
        };
    }

    // ✅ คำนวณอายุเป็นข้อความ "X ปี Y เดือน Z วัน" จากวันเกิดอย่างแม่นยำ
    function calculateAgeString(birthDateVal, asOfDate) {
        const detail = calculateChildAgeDetail(birthDateVal, asOfDate);
        return detail ? detail.text : '-';
    }

    // Expose helpers globally for other components & modals
    window.parseBirthDateSafe = parseBirthDateSafe;
    window.calculateChildAgeDetail = calculateChildAgeDetail;
    window.calculateAgeString = calculateAgeString;

    // ✅ ค้นหาคอลัมน์แบบรองรับชื่อพ้องทั้งภาษาไทยและอังกฤษ (Synonym-Aware)
    function findColumnIndex(headers, possibleNames, defaultIdx = -1) {
        if (!headers || !headers.length) return defaultIdx;

        const SYNONYM_GROUPS = [
            ['appointdate', 'appoint_date', 'date', 'วันนัด', 'วันที่นัด', 'วันที่', 'วันนัดหมาย', 'นัดครั้งต่อไป'],
            ['fullname', 'name', 'childname', 'ชื่อ-สกุล', 'ชื่อ', 'ชื่อเด็ก', 'ชื่อ สกุล'],
            ['moo', 'village_no', 'village', 'villageno', 'หมู่ที่', 'หมู่', 'ม.'],
            ['house', 'house_no', 'housenumber', 'บ้านเลขที่', 'บ้าน', 'ที่อยู่'],
            ['villname', 'village_name', 'villagename', 'ชื่อหมู่บ้าน', 'หมู่บ้าน'],
            ['subdistname', 'subdistrict', 'ตำบล', 'ชื่อตำบล'],
            ['hcode', 'hospital', 'hname', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'รหัสหน่วยบริการ', 'หน่วยบริการ'],
            ['cid', 'id', 'เลขบัตร', 'เลขประจำตัวประชาชน', 'รหัสเด็ก'],
            ['hn', 'รหัส', 'hn_no'],
            ['dob', 'birthdate', 'birth_date', 'ว/ด/ปเกิด', 'ว/ด/ป เกิด', 'วันเกิด'],
            ['age', 'อายุ'],
            ['phone', 'tel', 'telephone', 'โทรศัพท์', 'เบอร์โทร', 'มือถือ'],
            ['vaccinecode', 'vaccine_code', 'รหัสวัคซีน'],
            ['vaccinename', 'vaccine_name', 'vaccine', 'ชื่อวัคซีน', 'วัคซีน'],
            ['gps', 'lat,long', 'lat_lng', 'latlng', 'พิกัด'],
            ['vhv', 'asm', 'อสม.', 'อสม'],
            ['type', 'typearea', 'ประเภท']
        ];

        // 1. ตรวจสอบตรงตัวก่อน (Exact Match Case-Insensitive)
        for (let name of possibleNames) {
            const nameLower = String(name || '').trim().toLowerCase();
            const idx = headers.findIndex(h => h && String(h).trim().toLowerCase() === nameLower);
            if (idx >= 0) return idx;
        }

        // 2. ขยายกลุ่มชื่อพ้อง (Synonyms Expansion)
        const expandedNames = new Set();
        for (let name of possibleNames) {
            const nameLower = String(name || '').trim().toLowerCase();
            expandedNames.add(nameLower);
            for (let group of SYNONYM_GROUPS) {
                if (group.some(g => g.toLowerCase() === nameLower)) {
                    group.forEach(g => expandedNames.add(g.toLowerCase()));
                }
            }
        }

        for (let syn of expandedNames) {
            const idx = headers.findIndex(h => h && String(h).trim().toLowerCase() === syn);
            if (idx >= 0) return idx;
        }

        // 3. ตรวจสอบแบบ Partial/Contains Match
        for (let name of possibleNames) {
            const nameClean = String(name || '').toLowerCase().replace(/[-\s_]/g, '');
            if (nameClean.length >= 3) {
                const idx = headers.findIndex(h => {
                    if (!h) return false;
                    const hClean = String(h).toLowerCase().replace(/[-\s_]/g, '');
                    return hClean.includes(nameClean) || nameClean.includes(hClean);
                });
                if (idx >= 0) return idx;
            }
        }

        return defaultIdx;
    }

    function getStatusClass(status) {
        if (status === 'ตามนัดปกติ') return 'status-ontime';
        if (status === 'ขาดนัด') return 'status-missed';
        if (status === 'ปฏิเสธวัคซีน') return 'status-refused';
        if (status === 'ย้ายที่อยู่' || (status && status.includes('ย้าย'))) return 'status-moved';
        if (status === 'ครบตามเกณฑ์') return 'status-complete';
        return 'status-pending';
    }

    function getRoleClass(role) {
        const r = String(role || '').toLowerCase().trim();
        if (r === 'admin' || r === 'admin_ampur' || r === 'admin_hos') return 'role-admin';
        if (r === 'เจ้าหน้าที่') return 'role-officer';
        return 'role-vhv';
    }

    function isAdminAmpurUser() {
        if (!APP.currentUser || !APP.currentUser.role) return false;
        const r = String(APP.currentUser.role).toLowerCase().trim();
        return r === 'admin_ampur' || r === 'admin';
    }

    function isAdminHOSUser() {
        if (!APP.currentUser || !APP.currentUser.role) return false;
        const r = String(APP.currentUser.role).toLowerCase().trim();
        return r === 'admin_hos';
    }

    function isSpecialOfficerUser() {
        if (!APP.currentUser) return false;
        const r = String(APP.currentUser.role || '').toLowerCase().trim();
        const h = String(APP.currentUser.hcode || '').trim();
        return r === 'เจ้าหน้าที่' && (h === '00860' || h === '11390');
    }

    function statCard(color, icon, label, num, unit) {
        return '<div class="stat-card ' + color + '">' +
            '<div class="stat-info"><h3>' + label + '</h3><div class="number">' + num + '</div><div class="sub">' +
            unit + '</div></div>' +
            '<div class="stat-icon ' + color + '"><i class="' + icon + '"></i></div>' +
            '</div>';
    }

    // ============================================================
    // FILE HELPERS
    // ============================================================

    function readFileAsArrayBuffer(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
            reader.readAsArrayBuffer(file);
        });
    }

    async function readExcelData(arrayBuffer) {
        try {
            // ✅ cellDates: false ป้องกัน SheetJS สลับวันกับเดือน (US date format: MM/DD/YYYY issue)
            // raw: true เพื่อรักษาความบริสุทธิ์ของตัวเลข (CID, HN, รหัสต่างๆ ไม่ถูกแปลงเพี้ยน)
            const workbook = XLSX.read(arrayBuffer, { type: 'array', cellDates: false, raw: true });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: true, defval: '' });
            
            // ✅ ดึง cell.w (formatted text เช่น วันที่ใน Excel "2026-01-12" หรือ "12/01/2026") มารักษาความถูกต้อง
            if (worksheet && worksheet['!ref']) {
                const range = XLSX.utils.decode_range(worksheet['!ref']);
                for (let R = range.s.r; R <= range.e.r; ++R) {
                    if (!rawRows[R]) rawRows[R] = [];
                    for (let C = range.s.c; C <= range.e.c; ++C) {
                        const cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
                        const cell = worksheet[cellAddress];
                        if (cell) {
                            if (cell.w && typeof cell.w === 'string' && /[\/\-\.\s]/.test(cell.w.trim())) {
                                rawRows[R][C] = cell.w.trim();
                            } else if (rawRows[R][C] === undefined || rawRows[R][C] === null) {
                                rawRows[R][C] = cell.v !== undefined ? cell.v : '';
                            }
                        }
                    }
                }
            }
            return rawRows;
        } catch (error) {
            throw new Error('ไม่สามารถอ่านข้อมูลจากไฟล์ได้: ' + error.message);
        }
    }

    /* ============================================================
     *  ✅ Audit Log Helper — บันทึกกิจกรรมผู้ใช้
     *  ============================================================ */
async function insertActivityLogToSupabase(entry) {
    if (!supabaseClient || !entry) return;
    try {
        if (!window._activityLogCols) {
            const { data: sample } = await supabaseClient.from('Activity_Log').select('*').limit(1);
            if (sample && sample.length > 0) {
                window._activityLogCols = Object.keys(sample[0]);
            }
        }
        const cols = window._activityLogCols || [];
        const findCol = (candidates, fallback) => {
            for (const c of candidates) {
                const found = cols.find(k => k.toLowerCase() === c.toLowerCase());
                if (found) return found;
            }
            return fallback;
        };
        const hcodeNum = entry.hcode ? (Number(String(entry.hcode).replace(/\D/g, '')) || 0) : 0;
        const payload = {};
        payload[findCol(['Username', 'username'], 'Username')] = entry.username || '-';
        payload[findCol(['Fullname', 'fullname', 'Name', 'name'], 'Fullname')] = entry.fullname || entry.username || '-';
        payload[findCol(['Role', 'role'], 'Role')] = entry.role || '-';
        const hCol = findCol(['Hcode', 'hcode'], 'Hcode');
        payload[hCol] = (hCol === 'hcode') ? (entry.hcode || '-') : hcodeNum;
        payload[findCol(['Action', 'action'], 'Action')] = entry.action || 'GENERAL';
        payload[findCol(['Category', 'category'], 'Category')] = entry.category || 'general';
        payload[findCol(['Details', 'details', 'Detail', 'detail', 'Description', 'description'], 'Details')] = entry.details || '-';
        payload[findCol(['UserAgent', 'user_agent', 'userAgent'], 'UserAgent')] = (entry.userAgent || navigator.userAgent).slice(0, 200);
        const tsCol = findCol(['Timestamp', 'timestamp', 'created_at'], 'Timestamp');
        payload[tsCol] = (tsCol === 'created_at') ? new Date().toISOString() : new Date().toLocaleString('th-TH');

        await supabaseClient.from('Activity_Log').insert([payload]);
    } catch (e) {
        console.warn('Supabase insertActivityLogToSupabase warn:', e);
    }
}

function logActivity(action, category, details) {
    // ✅ ข้ามถ้ายังไม่ Login
    if (!APP || !APP.currentUser) {
        console.warn('⚠️ logActivity: ยังไม่ได้ Login');
        return;
    }

    // รองรับการเรียกแบบ 2 พารามิเตอร์ logActivity(action, details)
    let resolvedCategory = category || 'general';
    let resolvedDetails = details;
    if (resolvedDetails === undefined && category && (String(category).length > 18 || /[\u0E00-\u0E7F\s]/.test(String(category)))) {
        resolvedDetails = category;
        const actUp = String(action || '').toUpperCase();
        if (actUp.includes('DELETE')) resolvedCategory = 'delete';
        else if (actUp.includes('EDIT') || actUp.includes('UPDATE') || actUp.includes('SAVE') || actUp.includes('CREATE')) resolvedCategory = 'edit';
        else if (actUp.includes('PRINT')) resolvedCategory = 'print';
        else if (actUp.includes('EXPORT')) resolvedCategory = 'export';
        else if (actUp.includes('IMPORT') || actUp.includes('UPLOAD')) resolvedCategory = 'import';
        else if (actUp.includes('LOGIN') || actUp.includes('LOGOUT') || actUp.includes('AUTH')) resolvedCategory = 'auth';
        else if (actUp.includes('TELEGRAM') || actUp.includes('PUSH') || actUp.includes('NOTIFY')) resolvedCategory = 'notify';
        else resolvedCategory = 'general';
    }
    resolvedDetails = resolvedDetails || '-';

    console.log('📝 logActivity →', action, '|', resolvedCategory, '|', resolvedDetails);

    // ⚡ บันทึกตรงเข้า Supabase Activity_Log (Real-time) เพียงครั้งเดียว
    if (supabaseClient) {
        insertActivityLogToSupabase({
            username: APP.currentUser.username,
            fullname: APP.currentUser.fullname,
            role: APP.currentUser.role,
            hcode: APP.currentUser.hcode,
            action: action,
            category: resolvedCategory,
            details: resolvedDetails,
            userAgent: navigator.userAgent.slice(0, 200)
        });
    }
}

    // ============================================================
    // DATA TABLE HELPERS
    // ============================================================

    function destroyDT(id) {
        if ($.fn.DataTable && $.fn.DataTable.isDataTable('#' + id)) {
            $('#' + id).DataTable().destroy();
        }
    }

    function initDT(id, opts) {
        destroyDT(id);
        const defaults = {
            language: {
                search: '\u0E04\u0E49\u0E19\u0E2B\u0E32:',
                lengthMenu: '\u0E41\u0E2A\u0E14\u0E07 _MENU_ \u0E41\u0E16\u0E27',
                info: '\u0E41\u0E2A\u0E14\u0E07 _START_ \u0E16\u0E36\u0E07 _END_ \u0E08\u0E32\u0E01 _TOTAL_ \u0E41\u0E16\u0E27',
                paginate: { first: '\u00AB', last: '\u00BB', next: '\u203A', previous: '\u2039' },
                zeroRecords: '<div style="padding:20px 0; color:#aaa;"><i class="fas fa-inbox fa-2x" style="margin-bottom:8px;"></i><br>\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25</div>',
                emptyTable: '<div style="padding:20px 0; color:#aaa;"><i class="fas fa-inbox fa-2x" style="margin-bottom:8px;"></i><br>\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E19\u0E15\u0E32\u0E23\u0E32\u0E07</div>'
            },
            pageLength: 10,
            lengthMenu: [
                [10, 25, 50, 100, -1],
                [10, 25, 50, 100, "\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14"]
            ],
            deferRender: true,
            processing: true
        };
        return $('#' + id).DataTable(Object.assign(defaults, opts || {}));
    }

    // ============================================================
    // LOGIN
    // ============================================================

    document.getElementById('loginBtn').addEventListener('click', doLogin);
    document.getElementById('loginPassword').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') doLogin();
    });
    document.getElementById('registerBtn').addEventListener('click', function() {
        ensureUserModal(); 
        openAddUserModal(); 
    });
    
    async function doLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    errorEl.textContent = '';

    if (!username || !password) {
        errorEl.textContent = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน';
        return;
    }

    showLoading('กำลังเข้าสู่ระบบ...');


    // ⚡ 1. ลอง Login ผ่าน Supabase โดยตรง (ความเร็ว 50-100ms)
    try {
        const sbUser = await trySupabaseLogin(username, password);
        if (sbUser) {
            hideLoading();
            if (sbUser.success) {
                APP.currentUser = sbUser;
                console.log('⚡ [Supabase] เข้าสู่ระบบสำเร็จ:', sbUser.username, `(${sbUser.role})`);
                showMainApp();
                return;
            } else {
                errorEl.textContent = sbUser.message || 'เข้าสู่ระบบไม่สำเร็จ';
                return;
            }
        }
    } catch (sbErr) {
        console.warn('⚠️ Supabase login bypass, fallback to GAS:', sbErr);
    }

    // 🔄 2. หาก Supabase ยังไม่พร้อมหรือไม่พบผู้ใช้ ให้ Fallback ไปยัง Google Apps Script (GAS)
    let lastError = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            console.log(`🔐 Login attempt ${attempt}/${maxAttempts}`);
            
            const result = await callGAS('login', [username, password], {
                maxRetries: 1,        // ลดลงเหลือ 1 (เพราะเราจัดการ retry เอง)
                timeout: 20000        // 20 วินาที
            });

            hideLoading();

            if (result.success) {
                APP.currentUser = result;
                showMainApp();
                return;
            } else {
                errorEl.textContent = result.message || 'เข้าสู่ระบบไม่สำเร็จ';
                return;
            }

        } catch (err) {
            lastError = err;
            console.warn(`⚠️ Login attempt ${attempt} failed:`, err.message);


            // ถ้าเป็น Error ที่ Retry ไม่ช่วย (401, รหัสผิด) → หยุด
            if (/401|403|HTTP 4/.test(err.message) && !/404|429/.test(err.message)) {
                break;
            }

            // ยังไม่ครบ → รอแล้วลองใหม่
            if (attempt < maxAttempts) {
                showLoading(`กำลังเชื่อมต่อใหม่... (ครั้งที่ ${attempt + 1}/${maxAttempts})`);
                // รอ 2 วินาที, 4 วินาที (exponential backoff)
                await new Promise(r => setTimeout(r, 2000 * attempt));
            }
        }
    }

    // ล้มเหลวทั้งหมด
    hideLoading();
    errorEl.textContent = lastError ? lastError.message : 'ไม่สามารถเข้าสู่ระบบได้';

    // ✅ แนะนำให้ผู้ใช้ Refresh
    if (/404|429|timeout|Failed to fetch/.test(lastError?.message || '')) {
        Swal.fire({
            icon: 'warning',
            title: 'การเชื่อมต่อล้มเหลว',
            html: `
                <div style="font-family:Kanit; font-size:14px;">
                    <p>Google Apps Script อาจหยุดชั่วคราว</p>
                    <p style="color:#64748b; font-size:13px; margin-top:8px;">
                        กรุณากด "ลองใหม่" อีกครั้ง
                    </p>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-redo"></i> \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48',
            cancelButtonText: 'ปิด',
            confirmButtonColor: '#0284c7'
        }).then(r => {
            if (r.isConfirmed) doLogin();
        });
    }
}

/* ============================================================
 *  ✅ Warm-up Apps Script — ปลุก Backend ล่วงหน้า
 *  ⚠️ ใช้ callGAS() เพื่อหลีกเลี่ยง CORS
 *  ⚠️ ต้องเรียกหลัง login เท่านั้น (มี user context แล้ว)
 *  ============================================================ */
async function warmUpBackend() {
    console.log('🔥 Warming up Apps Script...');
    const t0 = Date.now();
    
    try {
        // ✅ ใช้ callGAS — จัดการ CORS + retry + timeout เรียบร้อยแล้ว
        await callGAS('ping', [], { 
            maxRetries: 1, 
            timeout: 8000  // 8 วินาที
        });
        const elapsed = Date.now() - t0;
        console.log(`✅ Backend warmed up (${elapsed}ms)`);
    } catch (e) {
        // ⚠️ ไม่ critical — แค่ log ไว้
        console.warn('⚠️ Warm-up failed (ไม่กระทบการใช้งาน):', e.message);
    }
}

    // ============================================================
    // APP INITIALIZATION
    // ============================================================

    function showMainApp() {
        const pubDash = document.getElementById('publicDashboard');
        if (pubDash) pubDash.classList.remove('active');
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('appContainer').style.display = 'block';

        document.getElementById('userName').textContent = APP.currentUser.fullname || APP.currentUser.username;
        document.getElementById('userRoleDisplay').textContent = APP.currentUser.role || '';
        document.getElementById('userAvatar').textContent = (APP.currentUser.fullname || APP.currentUser.username || 'U')[0].toUpperCase();
        document.getElementById('sidebarSubtitle').textContent = APP.currentUser.fullname || '';

        initSidebar();
        renderSidebarMenu();
        navigateTo('dashboard');
        loadVaccineCatalog();
        loadVillageColors();
        // ✅ แทรกบรรทัดนี้ — หลัง loadVillageColors() ก่อน } ปิด
    warmUpBackend();
        if (typeof logActivity === 'function') {
            logActivity('LOGIN', 'auth', `เข้าสู่ระบบสำเร็จ (${APP.currentUser.role || '-'})`);
        }
        if (typeof checkPendingUsersForAdmin === 'function') {
            setTimeout(() => checkPendingUsersForAdmin(true), 1200);
        }
        if (typeof setupAdminNewUserRealtime === 'function') {
            setupAdminNewUserRealtime();
        }
    }

    // ตรวจสอบผู้สมัครใหม่ที่รออนุมัติสำหรับ Admin + แจ้งเตือนและติด Badge
    window.checkPendingUsersForAdmin = async function(showPopup = false) {
        if (!APP.currentUser || !supabaseClient) return;
        const isAmpur = (typeof isAdminAmpurUser === 'function' && isAdminAmpurUser());
        const isHos = (typeof isAdminHOSUser === 'function' && isAdminHOSUser());
        if (!isAmpur && !isHos) return;

        try {
            const { data: allUsers, error } = await supabaseClient.from('users').select('*');
            if (error || !allUsers) return;

            const myHcode = String(APP.currentUser.hcode || '').trim().replace(/^0+/, '');
            const pending = allUsers.filter(u => {
                const st = String(u.status || u.Status || '').toLowerCase().trim();
                if (st !== 'register') return false;
                if (isAmpur) return true;
                const uHcode = String(u.hcode || '').trim().replace(/^0+/, '');
                return myHcode && uHcode === myHcode;
            });

            // อัปเดต Badge ในเมนูจัดการผู้ใช้งาน
            const usersMenu = document.querySelector('.menu-item[data-page="users"]');
            if (usersMenu) {
                let badge = document.getElementById('pendingUsersNavBadge');
                if (pending.length > 0) {
                    if (!badge) {
                        badge = document.createElement('span');
                        badge.id = 'pendingUsersNavBadge';
                        badge.style.cssText = 'margin-left:auto;background:#ef4444;color:#fff;font-size:11px;font-weight:700;padding:1px 7px;border-radius:10px;';
                        usersMenu.appendChild(badge);
                    }
                    badge.textContent = pending.length;
                } else if (badge) {
                    badge.remove();
                }
            }

            if (showPopup && pending.length > 0) {
                const namesPreview = pending.slice(0, 3).map(u => u.fullname || u.Fullname || u.username || u.Username || '-').join(', ');
                const moreTxt = pending.length > 3 ? ` และอีก ${pending.length - 3} คน` : '';

                // แจ้งเตือนผ่าน PWA Local Notification (ถ้าเปิดรับแจ้งเตือนไว้)
                if ('serviceWorker' in navigator && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                    navigator.serviceWorker.ready.then(reg => {
                        reg.showNotification(`👤 มีผู้สมัครใหม่รออนุมัติ ${pending.length} คน`, {
                            body: `${namesPreview}${moreTxt} — กดเพื่อไปหน้าอนุมัติผู้ใช้งาน`,
                            icon: './icons/icon-192.png',
                            badge: './icons/icon-192.png',
                            tag: 'vcc-pending-users',
                            data: { url: './index.html#users' }
                        });
                    }).catch(() => {});
                }

                // แสดง Toast แจ้งเตือนบนหน้าจอแอดมิน
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'info',
                        title: `มีผู้สมัครใหม่รออนุมัติ ${pending.length} คน`,
                        html: `<div style="font-size:12.5px;color:#334155;">${esc(namesPreview)}${moreTxt}<br><a href="javascript:void(0)" onclick="Swal.close();navigateTo('users');" style="color:#0F4C81;font-weight:700;text-decoration:underline;">คลิกเพื่อไปหน้าอนุมัติผู้ใช้งาน →</a></div>`,
                        showConfirmButton: false,
                        timer: 8000,
                        timerProgressBar: true
                    });
                }
            }
        } catch (e) {
            console.warn('checkPendingUsersForAdmin error:', e);
        }
    };

    window.setupAdminNewUserRealtime = function() {
        if (!APP.currentUser || !supabaseClient || window._adminUserRealtimeSub) return;
        const isAmpur = (typeof isAdminAmpurUser === 'function' && isAdminAmpurUser());
        const isHos = (typeof isAdminHOSUser === 'function' && isAdminHOSUser());
        if (!isAmpur && !isHos) return;

        try {
            window._adminUserRealtimeSub = supabaseClient
                .channel('admin-new-user-watch')
                .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'users' }, payload => {
                    const row = payload.new || {};
                    const st = String(row.status || row.Status || '').toLowerCase().trim();
                    if (st === 'register') {
                        checkPendingUsersForAdmin(true);
                    }
                })
                .subscribe();
        } catch (e) {
            console.warn('setupAdminNewUserRealtime error:', e);
        }
    };

    async function loadVillageColors() {
        // ⚡ 1. ลองโหลดจาก Supabase ก่อน (รวดเร็วทันใจ)
        if (supabaseClient) {
            try {
                const { data, error } = await supabaseClient.from('villages').select('*');
                if (!error && data && data.length > 0) {
                    data.forEach(function(v) {
                        const vName = v.village_name || v.name;
                        if (vName) APP.villageColors[vName] = v.color || '#0284c7';
                    });
                    console.log(`⚡ [Supabase] โหลดสีหมู่บ้านสำเร็จ (${data.length} รายการ)`);
                    return;
                }
            } catch (sbErr) {
                console.warn('⚠️ Supabase loadVillageColors error, fallback to GAS:', sbErr);
            }
        }

        // 🔄 2. Fallback ไปยัง Google Apps Script
        try {
            const result = await callGAS('getVillages', []);
            if (result.success) {
                result.villages.forEach(function(v) {
                    APP.villageColors[v.name] = v.color;
                });
            }
        } catch (e) { console.error(e); }
    }

    function logout() {
    // ✅ Audit Log ก่อน clear currentUser (พร้อม userAgent)
    if (APP.currentUser) {
        const logData = {
            username: APP.currentUser.username,
            fullname: APP.currentUser.fullname,
            role: APP.currentUser.role,
            hcode: APP.currentUser.hcode,
            action: 'LOGOUT',
            category: 'auth',
            details: 'ออกจากระบบ',
            userAgent: navigator.userAgent.slice(0, 200)
        };
        
        
        // ⚡ บันทึก Log ออกจากระบบตรงเข้า Supabase
        if (supabaseClient) {
            try {
                supabaseClient.from('Activity_Log').insert([{
                    username: logData.username,
                    fullname: logData.fullname,
                    role: logData.role,
                    hcode: logData.hcode,
                    action: 'LOGOUT',
                    category: 'auth',
                    details: 'ออกจากระบบ',
                    user_agent: logData.userAgent,
                    created_at: new Date().toISOString()
                }]).then();
            } catch (e) {}
        }

        // ✅ ยิง log แบบไม่รอ response ไปยัง GAS ด้วย
        try {
            fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify({ action: 'logActivity', args: [logData] }),
                redirect: 'follow',
                keepalive: true  // ⭐ สำคัญ! ให้ request ส่งต่อไปได้แม้ปิดหน้า
            }).catch(function(e) { console.warn('Logout log failed:', e); });
        } catch (e) { console.warn('Logout log error:', e); }
        
        console.log('📝 logActivity → LOGOUT | ออกจากระบบ');
    }

    // 🔐 ออกจากระบบ Supabase Auth
    if (supabaseClient && supabaseClient.auth && typeof supabaseClient.auth.signOut === 'function') {
        supabaseClient.auth.signOut().catch(() => {});
    }
    
    APP.currentUser = null;
    APP.selectedFiles = [];
    APP.charts = {};
    APP.selectedDashboardFacility = 'ทั้งหมด';
    document.getElementById('appContainer').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginError').textContent = '';
}

    const DEFAULT_VACCINE_CATALOG = [
        { code: 'BCG', name: 'วัณโรค', age_months: 0, description: '0' },
        { code: 'HBV1', name: 'ตับอักเสบบี 1', age_months: 0, description: '0' },
        { code: 'HBV2', name: 'ตับอักเสบบี 2', age_months: 1, description: '1 เดือน' },
        { code: 'HBV3', name: 'ตับอักเสบบี 3', age_months: 2, description: '6 เดือน' },
        { code: 'DTP+HB1', name: 'ดีทีพีตับอักเสบบี 1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP+HB+Hib1', name: 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP1', name: 'คอตีบไอกรนบาดทะยัก 1', age_months: 2, description: '2 เดือน' },
        { code: 'OPV1', name: 'โอพีวี 1', age_months: 2, description: '2 เดือน' },
        { code: 'Rotarix1', name: 'โรต้า 2-1', age_months: 2, description: '2 เดือน' },
        { code: 'Rotateq1', name: 'โรต้า 3-1', age_months: 2, description: '2 เดือน' },
        { code: 'IPV1', name: 'โปลิโอ แบบฉีด 1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP+Hib1', name: 'DTP+Hib1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP+IPV1', name: 'DTP+IPV1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP+IPV+Hib1', name: 'DTP+IPV+Hib1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP+IPV+HB+Hib1', name: 'DTP+IPV+HB+Hib1', age_months: 2, description: '2 เดือน' },
        { code: 'DTP+Hib2', name: 'DTP+Hib2', age_months: 4, description: '4 เดือน' },
        { code: 'DTP+IPV2', name: 'DTP+IPV2', age_months: 4, description: '4 เดือน' },
        { code: 'DTP+IPV+Hib2', name: 'DTP+IPV+Hib2', age_months: 4, description: '4 เดือน' },
        { code: 'DTP+IPV+HB+Hib2', name: 'DTP+IPV+HB+Hib2', age_months: 4, description: '4 เดือน' },
        { code: 'Rotarix2', name: 'โรต้า 2-2', age_months: 4, description: '4 เดือน' },
        { code: 'Rotateq2', name: 'โรต้า 3-2', age_months: 4, description: '4 เดือน' },
        { code: 'IPV2', name: 'โปลิโอ แบบฉีด 2', age_months: 4, description: '4 เดือน' },
        { code: 'DTP+HB+Hib2', name: 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 2', age_months: 4, description: '4 เดือน' },
        { code: 'OPV2', name: 'โปลิโอ 2', age_months: 4, description: '4 เดือน' },
        { code: 'IPV-P', name: 'โปลิโอ แบบฉีด-พี', age_months: 4, description: '4 เดือน' },
        { code: 'DTP2', name: 'คอตีบไอกรนบาดทะยัก 2', age_months: 4, description: '4 เดือน' },
        { code: 'DTP+HB2', name: 'ดีทีพีตับอักเสบบี 2', age_months: 4, description: '4 เดือน' },
        { code: 'DTP+HB3', name: 'ดีทีพีตับอักเสบบี 3', age_months: 6, description: '6 เดือน' },
        { code: 'DTP3', name: 'คอตีบไอกรนบาดทะยัก 3', age_months: 6, description: '6 เดือน' },
        { code: 'DTP+HB+Hib3', name: 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 3', age_months: 6, description: '6 เดือน' },
        { code: 'OPV3', name: 'โปลิโอ 3', age_months: 6, description: '6 เดือน' },
        { code: 'DTP+Hib3', name: 'DTP+Hib3', age_months: 6, description: '6 เดือน' },
        { code: 'DTP+IPV3', name: 'DTP+IPV3', age_months: 6, description: '6 เดือน' },
        { code: 'DTP+IPV+Hib3', name: 'DTP+IPV+Hib3', age_months: 6, description: '6 เดือน' },
        { code: 'DTP+IPV+HB+Hib3', name: 'DTP+IPV+HB+Hib3', age_months: 6, description: '6 เดือน' },
        { code: 'Rotateq3', name: 'โรต้า 3-3', age_months: 6, description: '6 เดือน' },
        { code: 'MMR1', name: 'หัด คางทูม หัดเยอรมัน เข็ม 1', age_months: 9, description: '9 เดือน' },
        { code: 'LJE1', name: 'ไข้สมองอักเสบเจอีเชื้อเป็น 1', age_months: 12, description: '1 ปี' },
        { code: 'MMR2', name: 'หัด คางทูม หัดเยอรมัน เข็ม 2', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'DTP4', name: 'คอตีบไอกรนบาดทะยัก กระตุ้น 1', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'OPV4', name: 'โปลิโอ กระตุ้น 1', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'DTP+HB+Hib4', name: 'DTP+HB+Hib4', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'DTP+Hib4', name: 'DTP+Hib4', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'DTP+IPV4', name: 'DTP+IPV4', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'DTP+IPV+Hib4', name: 'DTP+IPV+Hib4', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'DTP+IPV+HB+Hib4', name: 'DTP+IPV+HB+Hib4', age_months: 18, description: '1 ปี 6 เดือน' },
        { code: 'LJE2', name: 'ไข้สมองอักเสบเจอีเชื้อเป็น 2', age_months: 30, description: '2 ปี 6 เดือน' },
        { code: 'DTP5', name: 'คอตีบไอกรนบาดทะยัก กระตุ้น 2', age_months: 48, description: '4 ปี' },
        { code: 'DTP+IPV5', name: 'DTP+IPV5', age_months: 48, description: '4 ปี' },
        { code: 'DTP+IPV+Hib5', name: 'DTP+IPV+Hib5', age_months: 48, description: '4 ปี' },
        { code: 'DTP+IPV+HB+Hib5', name: 'DTP+IPV+HB+Hib5', age_months: 48, description: '4 ปี' },
        { code: 'OPV5', name: 'โปลิโอ กระตุ้น 2', age_months: 48, description: '4 ปี' }
    ];

    async function loadVaccineCatalog() {
        // กำหนดค่าเริ่มต้นตามตาราง vaccine_catalog 52 รายการ (CSV)
        if (!APP.vaccineCatalog || APP.vaccineCatalog.length === 0) {
            APP.vaccineCatalog = DEFAULT_VACCINE_CATALOG.slice();
        }

        // ⚡ 1. ลองโหลดจาก Supabase ก่อน (ตาราง vaccine_catalog)
        if (supabaseClient) {
            try {
                const { data, error } = await supabaseClient.from('vaccine_catalog').select('*');
                if (!error && data && data.length > 0) {
                    APP.vaccineCatalog = data;
                    console.log(`⚡ [Supabase] โหลดรายการวัคซีนสำเร็จ (${data.length} รายการ)`);
                    return;
                }
            } catch (sbErr) {
                console.warn('⚠️ Supabase loadVaccineCatalog error, fallback to default catalog:', sbErr);
            }
        }

        // 🔄 2. Fallback ไปยัง Google Apps Script (ถ้ามีรายการเพิ่มเติม)
        try {
            const result = await callGAS('getVaccineCatalog', []);
            if (result && result.success && Array.isArray(result.catalog) && result.catalog.length > 0) {
                result.catalog.forEach(gc => {
                    const idx = APP.vaccineCatalog.findIndex(x => x.code && x.code.toUpperCase() === gc.code.toUpperCase());
                    if (idx === -1) {
                        APP.vaccineCatalog.push(gc);
                    }
                });
            }
        } catch (e) { /* silent */ }
    }

    // ============================================================
    // SIDEBAR
    // ============================================================

    function initSidebar() {
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('mainContent');

        // คืนค่าสถานะการซ่อนเมนูบน Desktop จาก localStorage
        try {
            if (window.innerWidth > 768 && localStorage.getItem('vcc_sidebar_collapsed') === '1') {
                sidebar.classList.add('collapsed');
                if (mainContent) mainContent.classList.add('expanded');
            }
        } catch (e) {}

        menuToggle.title = 'ซ่อน/แสดงเมนูด้านข้าง';
        menuToggle.addEventListener('click', function() {
            if (window.innerWidth <= 768) {
                sidebar.classList.toggle('show');
            } else {
                const isCollapsed = sidebar.classList.toggle('collapsed');
                if (mainContent) mainContent.classList.toggle('expanded', isCollapsed);
                try { localStorage.setItem('vcc_sidebar_collapsed', isCollapsed ? '1' : '0'); } catch (e) {}
                setTimeout(() => { window.dispatchEvent(new Event('resize')); }, 320);
            }
        });

        document.addEventListener('click', function(e) {
            if (window.innerWidth <= 768 && sidebar.classList.contains('show')) {
                if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                    sidebar.classList.remove('show');
                }
            }
        });

        document.getElementById('logoutBtn').addEventListener('click', logout);
    }

    function renderSidebarMenu() {
        if (!APP.currentUser) return;
        const role = APP.currentUser.role;
        const isAdminAmpur = isAdminAmpurUser();
        const isAdminHOS = isAdminHOSUser();
        let items = [];

        if (isAdminAmpur || isAdminHOS) {
            items = [
                { sep: 'ภาพรวม' },
                { id: 'dashboard', icon: 'fas fa-chart-line', label: 'Dashboard' },
                { sep: 'จัดการระบบ' },
                { id: 'users', icon: 'fas fa-users-cog', label: 'จัดการผู้ใช้งาน' },
                { id: 'manageData', icon: 'fas fa-database', label: 'จัดการข้อมูล (นำเข้า/ลบ)' },
                { id: 'accessLog', icon: 'fas fa-history', label: 'ประวัติการใช้งานระบบ' },
                { sep: 'ข้อมูล' },
                { id: 'children', icon: 'fas fa-child', label: 'รายชื่อเด็กทั้งหมด' },
                { id: 'missing', icon: 'fas fa-user-times', label: 'เด็กขาดนัด' },
                { id: 'appointments', icon: 'fas fa-calendar-alt', label: 'รายชื่อนัดวัคซีน' },
                { id: 'dtpReport', icon: 'fas fa-shield-virus', label: 'วัคซีนคอตีบไอกรน (DTP)', badge: 'ระบาด' },
                { id: 'studentVaccine', icon: 'fas fa-graduation-cap', label: 'ข้อมูลวัคซีนนักเรียน' },
                { id: 'pcvTarget', icon: 'fas fa-syringe', label: 'กลุ่มเป้าหมายวัคซีน PCV' },
                { id: 'vaccineStock', icon: 'fas fa-boxes', label: 'คลังวัคชีน' },
                { id: 'outOfAreaChildren', icon: 'fas fa-users-slash', label: 'เด็กนอกกลุ่มเป้าหมาย' },
                { id: 'districtChildSearch', icon: 'fas fa-search-location', label: 'ค้นหาเด็กในอำเภอ', badge: 'ค้นข้ามเขต' },
                { sep: 'ติดตาม' },
                { id: 'calendar', icon: 'fas fa-calendar-check', label: 'ปฏิทินนัดวัคซีน' },
                { id: 'officerTracking', icon: 'fas fa-clipboard-list', label: 'ติดตามวัคซีน' },
                { id: 'foundChildReport', icon: 'fas fa-search-plus', label: 'ค้นหา/เพิ่มเด็กที่พบ', badge: 'พบในพื้นที่' },
                { id: 'oss', icon: 'fas fa-concierge-bell', label: 'OSS บริการครบวงจร' },
                { id: 'report', icon: 'fas fa-file-medical-alt', label: 'รายงานการติดตาม' },
                { id: 'coverage', icon: 'fas fa-shield-virus', label: 'ความครอบคลุมวัคซีน' },
                { id: 'duplicateReport', icon: 'fas fa-clone', label: 'เด็กซ้ำหลายสถานพยาบาล' },
                { sep: 'Field Operations' },
                { id: 'vhvFastTrack', icon: 'fas fa-mobile-alt', label: 'อสม. บันทึกผลติดตาม', badge: 'มือถือ' }
            ];
        } else if (role === 'เจ้าหน้าที่') {
            items = [
                { id: 'dashboard', icon: 'fas fa-chart-line', label: 'Dashboard' },
                { id: 'children', icon: 'fas fa-child', label: 'รายชื่อเด็ก' },
                { id: 'missing', icon: 'fas fa-user-times', label: 'เด็กขาดนัด' },
                { id: 'appointments', icon: 'fas fa-calendar-alt', label: 'รายชื่อนัดวัคซีน' },
                { id: 'dtpReport', icon: 'fas fa-shield-virus', label: 'วัคซีนคอตีบไอกรน (DTP)', badge: 'ระบาด' },
                { id: 'studentVaccine', icon: 'fas fa-graduation-cap', label: 'ข้อมูลวัคซีนนักเรียน' },
                { id: 'pcvTarget', icon: 'fas fa-syringe', label: 'กลุ่มเป้าหมายวัคซีน PCV' },
                { id: 'vaccineStock', icon: 'fas fa-boxes', label: 'คลังวัคชีน' },
                { id: 'outOfAreaChildren', icon: 'fas fa-users-slash', label: 'เด็กนอกกลุ่มเป้าหมาย' },
                { id: 'districtChildSearch', icon: 'fas fa-search-location', label: 'ค้นหาเด็กในอำเภอ', badge: 'ค้นข้ามเขต' },
                { id: 'calendar', icon: 'fas fa-calendar-check', label: 'ปฏิทินนัดวัคซีน' },
                { id: 'officerTracking', icon: 'fas fa-clipboard-list', label: 'ติดตามวัคซีน' },
                { id: 'foundChildReport', icon: 'fas fa-search-plus', label: 'ค้นหา/เพิ่มเด็กที่พบ', badge: 'พบในพื้นที่' },
                { id: 'oss', icon: 'fas fa-concierge-bell', label: 'OSS บริการครบวงจร' },
                { id: 'report', icon: 'fas fa-file-medical-alt', label: 'รายงานการติดตาม' },
                { id: 'coverage', icon: 'fas fa-shield-virus', label: 'ความครอบคลุมวัคซีน' },
                { id: 'duplicateReport', icon: 'fas fa-clone', label: 'เด็กซ้ำหลายสถานพยาบาล' },
                { sep: 'Field Operations' },
                { id: 'vhvFastTrack', icon: 'fas fa-mobile-alt', label: 'อสม. บันทึกผลติดตาม', badge: 'มือถือ' }
            ];
        } else {
            items = [
                { id: 'dashboard', icon: 'fas fa-home', label: 'หน้าแรก' },
                { id: 'missing', icon: 'fas fa-user-times', label: 'เด็กขาดนัด' },
                { id: 'dtpReport', icon: 'fas fa-shield-virus', label: 'วัคซีนคอตีบไอกรน (DTP)', badge: 'ระบาด' },
                { id: 'studentVaccine', icon: 'fas fa-graduation-cap', label: 'ข้อมูลวัคซีนนักเรียน' },
                { id: 'pcvTarget', icon: 'fas fa-syringe', label: 'กลุ่มเป้าหมายวัคซีน PCV' },
                { id: 'vaccineStock', icon: 'fas fa-boxes', label: 'คลังวัคชีน' },
                { id: 'districtChildSearch', icon: 'fas fa-search-location', label: 'ค้นหาเด็กในอำเภอ', badge: 'ค้นข้ามเขต' },
                { id: 'foundChildReport', icon: 'fas fa-search-plus', label: 'ค้นหา/เพิ่มเด็กที่พบ', badge: 'พบในพื้นที่' },
                { id: 'oss', icon: 'fas fa-concierge-bell', label: 'OSS บริการครบวงจร' },
                { id: 'trackingForm', icon: 'fas fa-plus-circle', label: 'รายงานการติดตาม' },
                { id: 'calendar', icon: 'fas fa-calendar-check', label: 'ปฏิทินนัดวัคซีน' },
                { id: 'vhvFastTrack', icon: 'fas fa-mobile-alt', label: 'บันทึกผลติดตาม (Fast)', badge: 'มือถือ' }
            ];
        }

        document.getElementById('sidebarMenu').innerHTML = items.map(function(item) {
            if (item.sep) return '<div class="menu-section">' + item.sep + '</div>';
            var badgeColor = item.badge === 'ค้นข้ามเขต' ? '#0284c7' : item.badge === 'มือถือ' ? '#16a34a' : item.badge === 'พบในพื้นที่' ? '#0284c7' : item.badge === 'ครบจุด' ? '#8b5cf6' : '#dc2626';
            var badgeHtml = item.badge ? '<span class="badge" style="margin-left:auto;background:' + badgeColor + ';color:#fff;padding:2px 7px;border-radius:10px;font-size:10px;font-weight:700;letter-spacing:0.3px;box-shadow:0 1px 3px rgba(2,132,199,0.3);">' + item.badge + '</span>' : '';
            return '<div class="menu-item ' + (APP.currentPage === item.id ? 'active' : '') + '" data-page="' +
                item.id + '"><i class="' + item.icon + '"></i><span>' + item.label + '</span>' + badgeHtml + '</div>';
        }).join('');

        document.querySelectorAll('.menu-item[data-page]').forEach(function(el) {
            el.addEventListener('click', function() {
                const pg = this.getAttribute('data-page');
                if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('show');
                navigateTo(pg);
            });
        });
        renderBottomNav(items);
    }

function mobilePublicQuickAction(targetPage) {
    if (targetPage === 'report') {
        const el = document.getElementById('publicFacilitiesChartWrap') || document.getElementById('publicStatsGrid');
        if (el) { el.scrollIntoView({ behavior: 'smooth' }); return; }
    }
    if (APP.currentUser && typeof navigateTo === 'function') {
        document.getElementById('publicDashboard').classList.remove('active');
        document.getElementById('appContainer').style.display = 'flex';
        navigateTo(targetPage);
    } else {
        window._pendingMobilePage = targetPage;
        showLoginModal();
    }
}
window.mobilePublicQuickAction = mobilePublicQuickAction;

function renderBottomNav(sidebarItems) {
    const mobileItems = sidebarItems.filter(item => !item.sep);
    const hasPage = (id) => mobileItems.some(i => i.id === id);

    // 4-Tab Medical Teal Bottom Navigation ตามแบบตัวอย่าง: หน้าหลัก | ข้อมูล | แจ้งเตือน | ตั้งค่า
    const dataTarget = hasPage('children') ? 'children' : (hasPage('studentVaccine') ? 'studentVaccine' : 'missing');
    const alertTarget = hasPage('dtpReport') ? 'dtpReport' : 'missing';

    const tabs = [
        { id: 'dashboard', icon: 'fas fa-home', label: 'หน้าหลัก', activePages: ['dashboard'] },
        { id: dataTarget, icon: 'fas fa-file-alt', label: 'ข้อมูล', activePages: ['children', 'studentVaccine', 'vaccineStock', 'pcvTarget', 'appointments', 'outOfAreaChildren'] },
        { id: alertTarget, icon: 'fas fa-bell', label: 'แจ้งเตือน', activePages: ['dtpReport', 'missing', 'calendar'] }
    ];

    const usedOnTabs = new Set(['dashboard', dataTarget, alertTarget]);
    const moreItems = mobileItems;

    let navHtml = tabs.map(function(t) {
        const isActive = t.activePages.includes(APP.currentPage);
        return '<div class="bottom-nav-item ' + (isActive ? 'active' : '') + '" data-page="' + t.id + '">' +
               '<i class="' + t.icon + '"></i>' +
               '<span>' + t.label + '</span>' +
               '</div>';
    }).join('');

    const isMoreActive = !tabs.some(t => t.activePages.includes(APP.currentPage));
    navHtml += '<div class="bottom-nav-item more-btn ' + (isMoreActive ? 'active' : '') + '" id="bottomNavMoreBtn" data-more="true">' +
               '<i class="fas fa-cog"></i>' +
               '<span>ตั้งค่า</span>' +
               '</div>';

    document.getElementById('bottomNav').innerHTML = navHtml;

    document.querySelectorAll('.bottom-nav-item[data-page]').forEach(function(el) {
        el.addEventListener('click', function() {
            const pg = this.getAttribute('data-page');
            if (pg && pg !== 'more') navigateTo(pg);
        });
    });

    const moreBtn = document.getElementById('bottomNavMoreBtn');
    if (moreBtn) {
        moreBtn.addEventListener('click', function() {
            openBottomSheet(moreItems);
        });
    }
}


/* ============================================================
 *  ✅ BOTTOM SHEET — แสดงเมนูที่เหลือ
 *  ============================================================ */
function openBottomSheet(items) {
    // ลบ sheet เก่าถ้ามี
    const oldSheet = document.getElementById('bottomSheet');
    if (oldSheet) oldSheet.remove();
    const oldOverlay = document.getElementById('bottomSheetOverlay');
    if (oldOverlay) oldOverlay.remove();

    const html = `
        <div class="bottom-sheet-overlay" id="bottomSheetOverlay" onclick="closeBottomSheet()"></div>
        <div class="bottom-sheet" id="bottomSheet">
            <div class="bottom-sheet-handle"></div>
            <div class="bottom-sheet-header">
                <h4><i class="fas fa-th-large"></i> เมนูเพิ่มเติม</h4>
                <button class="bottom-sheet-close" onclick="closeBottomSheet()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="bottom-sheet-grid">
                ${items.map(item => `
                    <div class="bottom-sheet-item ${APP.currentPage === item.id ? 'active' : ''}" 
                         data-page="${item.id}">
                        <i class="${item.icon}"></i>
                        <span>${item.label}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', html);

    // Trigger animation
    setTimeout(() => {
        const overlay = document.getElementById('bottomSheetOverlay');
        const sheet = document.getElementById('bottomSheet');
        if (overlay) overlay.classList.add('active');
        if (sheet) sheet.classList.add('active');
    }, 10);


    // ผูก event ให้แต่ละเมนู
    document.querySelectorAll('.bottom-sheet-item[data-page]').forEach(el => {
        el.addEventListener('click', function() {
            const pg = this.getAttribute('data-page');
            closeBottomSheet();
            setTimeout(() => navigateTo(pg), 300);
        });
    });
}

function closeBottomSheet() {
    const sheet = document.getElementById('bottomSheet');
    const overlay = document.getElementById('bottomSheetOverlay');
    if (sheet) sheet.classList.remove('active');
    if (overlay) overlay.classList.remove('active');
    
    setTimeout(() => {
        if (sheet) sheet.remove();
        if (overlay) overlay.remove();
    }, 350);
}
const PAGE_TITLES = {
    dashboard: 'Dashboard',
    users: 'จัดการผู้ใช้งาน',
    categories: 'จัดการหมู่บ้าน',
    manageData: 'จัดการข้อมูลและประวัติการนำเข้า',
    accessLog: 'ประวัติการเข้าใช้งานระบบ',
    children: 'รายชื่อเด็ก 0-5 ปี',
    missing: 'รายชื่อเด็กขาดนัด',
    appointments: 'รายชื่อนัดวัคซีน',
    calendar: 'ปฏิทินนัดวัคซีน',
    trackingForm: 'รายงานการติดตาม',
    officerTracking: 'ติดตามวัคซีนเด็ก',
    foundChildReport: 'รายงานค้นหาและเพิ่มรายชื่อเด็กที่พบ (ติดตามเด็กนอกเขต/ในพื้นที่)',
    oss: 'OSS บริการครบวงจร (ค้นหาและจัดการเด็กทุกอย่างจากจุดเดียว)',
    report: 'รายงานสรุปการติดตามวัคซีน',
    coverage: 'ความครอบคลุมวัคซีน',
    duplicateReport: 'ตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล (เลขบัตรประชาชนซ้ำ)',
    outOfAreaChildren: 'ค้นหารายชื่อเด็กนอกกลุ่มเป้าหมาย (Type 2, 4)',
    districtChildSearch: 'ค้นหาชื่อเด็กในอำเภอ เพื่อตรวจสอบประวัติวัคซีน (ค้นหาข้ามเขต)',
    dtpReport: 'รายงานตรวจสอบและติดตามวัคซีนคอตีบไอกรน (DTP Outbreak Response)',
    studentVaccine: 'ข้อมูลและประวัติวัคซีนนักเรียนในสถานศึกษา (โรงเรียน/ศพด.)',
    pcvTarget: 'รายงานกลุ่มเป้าหมายวัคซีน PCV (เด็กเกิดตั้งแต่ 1 ต.ค. 2568)',
    vaccineStock: 'คลังวัคชีนและเวชภัณฑ์ (Stock)',
    vhvFastTrack: 'อสม. บันทึกผลติดตามวัคซีน (Mobile Fast-Track)',
    jhcisFeedback: 'ส่งออกรายชื่อย้ายที่อยู่/ปฏิเสธ เพื่อปรับปรุงใน JHCIS',
};
function navigateTo(page) {
    // ✅ ปิด Bottom Sheet ถ้าเปิดอยู่
    if (typeof closeBottomSheet === 'function') {
        closeBottomSheet();
    }
    
    APP.currentPage = page;
    renderSidebarMenu();
    
    document.querySelectorAll('.page').forEach(function(p) { 
        p.classList.remove('active'); 
    });
    
    document.getElementById('topBarTitle').textContent = PAGE_TITLES[page] || page;
    
    // Health facility tracking
    // Health facility tracking
    // Health facility tracking
    updateBottomNavActive(page);

    switch (page) {
        case 'dashboard': loadDashboard(); break;
        case 'users': loadUsersPage(); break;
        case 'categories': loadCategoriesPage(); break;
        case 'manageData': loadManageDataPage(); break;
        case 'accessLog': loadAccessLogPage(); break;
        case 'children': loadChildrenPage(); break;
        case 'missing': loadMissingPage(); break;
        case 'appointments': loadAppointmentsPage(); break;
        case 'calendar': loadCalendarPage(); break;
        case 'trackingForm': loadTrackingFormPage(); break;
        case 'officerTracking': loadOfficerTrackingPage(); break;
        case 'foundChildReport': loadFoundChildReportPage(); break;
        case 'oss': loadOssPage(); break;
        case 'report': loadReportPage(); break;
        case 'coverage': 
            document.getElementById('coveragePage').classList.add('active');
            loadCoveragePage(); 
            break;
        case 'duplicateReport':
            document.getElementById('duplicateReportPage').classList.add('active');
            loadDuplicateReportPage();
            break;
        case 'vaccineStock':
            document.getElementById('vaccineStockPage').classList.add('active');
            loadVaccineStockPage();
            break;
        case 'dtpReport':
            document.getElementById('dtpReportPage').classList.add('active');
            loadDtpReportPage();
            break;
        case 'studentVaccine':
            document.getElementById('studentVaccinePage').classList.add('active');
            loadStudentVaccinePage();
            break;
        case 'pcvTarget':
            document.getElementById('pcvTargetPage').classList.add('active');
            loadPcvTargetPage();
            break;
        case 'outOfAreaChildren':
            document.getElementById('outOfAreaChildrenPage').classList.add('active');
            loadOutOfAreaChildrenPage();
            break;
        case 'districtChildSearch':
            document.getElementById('districtChildSearchPage').classList.add('active');
            loadDistrictChildSearchPage();
            break;
        case 'vhvFastTrack':
            document.getElementById('vhvFastTrackPage').classList.add('active');
            loadVhvFastTrackPage();
            break;
        case 'jhcisFeedback':
            document.getElementById('jhcisFeedbackPage').classList.add('active');
            loadJhcisFeedbackPage();
            break;
        default: loadDashboard(); break;
    }
}


/* ============================================================
 *  ✅ Helper: อัปเดต Active State ของ Bottom Nav
 *  ============================================================ */
function updateBottomNavActive(page) {
    // ✅ อัปเดตเมนูปกติ
    document.querySelectorAll('.bottom-nav-item[data-page]').forEach(function(item) {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === page) {
            item.classList.add('active');
        }
    });


    // ✅ ผูก event ให้ปุ่ม "เพิ่มเติม"
    const moreBtn = document.getElementById('bottomNavMoreBtn');
    if (moreBtn) {
        // ตรวจสอบว่า page นี้อยู่ในเมนู "เพิ่มเติม" หรือไม่
        // โดยดูจาก sidebar menu items ทั้งหมด
        const sidebarItems = document.querySelectorAll('.menu-item[data-page]');
        const allPages = Array.from(sidebarItems).map(el => el.getAttribute('data-page'));
        const normalPages = Array.from(document.querySelectorAll('.bottom-nav-item[data-page]'))
            .map(el => el.getAttribute('data-page'));
        
        
        // ถ้า page นี้ไม่อยู่ใน normal items → ถือว่าอยู่ใน "เพิ่มเติม"
        if (page && !normalPages.includes(page) && allPages.includes(page)) {
            moreBtn.classList.add('active');
        } else {
            moreBtn.classList.remove('active');
        }
    }
}
