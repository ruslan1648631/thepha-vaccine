    async function loadCoveragePage() {
  const el = document.getElementById('coveragePage');
  const nowBE = new Date().getFullYear() + 543 + (new Date().getMonth() >= 9 ? 1 : 0);
  const years = [];
  for (let y = nowBE + 1; y >= nowBE - 5; y--) years.push(y);

  // ✅ โหลดรายชื่อสถานพยาบาล
  showLoading('กำลังโหลดข้อมูล...');
  try {
    const fRes = await callGAS('getFacilityMap', []);
    APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});
  } catch (e) {
    APP.facilityMap = updateFacilityMap({});
  }
  hideLoading();


  // ✅ ตรวจสอบสิทธิ์การเลือกสถานพยาบาล
  const currentUser = APP.currentUser || {};
  const userRole = currentUser.role || '';
  const userHcode = currentUser.hcode || '';
  const isSpecialOfficer = isSpecialOfficerUser();
  const canSelectFacility = (isAdminAmpurUser() || isSpecialOfficer);

  let facilityFilterHtml = '';
  if (canSelectFacility) {
    const facilityOptions = buildFacilityDropdownOptions('', '-- ทั้งหมด --');
    facilityFilterHtml = `
      <div class="cv-filter-group">
        <label><i class="fas fa-hospital"></i> สถานพยาบาล</label>
        <select id="cvFacility">${facilityOptions}</select>
      </div>`;
  } else {
    const myFacilityName = getFacilityDisplayName(userHcode, (APP.facilityMap && APP.facilityMap[userHcode]));
    facilityFilterHtml = `
      <div class="cv-filter-group">
        <label><i class="fas fa-hospital"></i> สถานพยาบาล</label>
        <input type="text" id="cvFacilityDisplay" readonly
               value="${esc(myFacilityName)} (${esc(userHcode || '-')})">
        <input type="hidden" id="cvFacility" value="${esc(userHcode || '')}">
      </div>`;
  }

  el.innerHTML = `
    <!-- 🌟 HEADER CARD -->
    <div class="cv-header-card">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
        <div class="cv-header-title">
          <div class="cv-header-icon">
            <i class="fas fa-shield-virus"></i>
          </div>
          <div>
            <h4>รายงานความครอบคลุมวัคซีน</h4>
            <small>ประเมินตามเกณฑ์มาตรฐานเด็กอายุครบ 1, 2, 3 และ 5 ปี รายไตรมาส</small>
          </div>
        </div>
        <div class="cv-action-btns">
          <span id="cvLastProcessedBadge" style="font-size:12px; color:#475569; background:#f1f5f9; padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; display:inline-flex; align-items:center; gap:6px;">
            <i class="fas fa-clock"></i> ยังไม่ได้ประมวลผล — กรุณากดปุ่ม "ประมวลผลข้อมูล"
          </span>
          <button class="cv-btn cv-btn-info" onclick="doLoadCoverage(true)" style="background:linear-gradient(135deg, #2563eb, #1d4ed8); color:white; font-weight:600; box-shadow:0 2px 6px rgba(37,99,235,0.3);">
            <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
          </button>
          <button class="cv-btn cv-btn-outline" onclick="toggleTrendView()">
            <i class="fas fa-chart-line"></i> เทียบย้อนหลัง
          </button>
          <button class="cv-btn cv-btn-info" onclick="sendCoverageTG()">
            <i class="fab fa-telegram"></i> Telegram
          </button>
          <button class="cv-btn cv-btn-success" onclick="exportCoverageExcel()">
            <i class="fas fa-file-excel"></i> Excel
          </button>
          <button class="cv-btn cv-btn-success" onclick="exportCoverageByAgeGroupExcel()" style="background:#1a7a4a;">
            <i class="fas fa-file-excel"></i> รายไตรมาส
          </button>
          <button class="cv-btn cv-btn-outline" onclick="window.print()">
            <i class="fas fa-print"></i> พิมพ์
          </button>
        </div>
      </div>

      <div class="cv-filter-bar">
        <div class="cv-filter-group">
          <label><i class="fas fa-calendar-alt"></i> ปีงบประมาณ / พ.ศ.</label>
          <select id="cvYear">
            ${years.map(y => `<option value="${y}" ${y===nowBE?'selected':''}>${y}</option>`).join('')}
          </select>
        </div>
        <div class="cv-filter-group">
          <label><i class="fas fa-clock"></i> รูปแบบการนับเวลา</label>
          <select id="cvYearType" onchange="onCvYearTypeChange()">
            <option value="fiscal">ปีงบประมาณ (ต.ค. - ก.ย.)</option>
            <option value="calendar">ปีปฏิทิน (ม.ค. - ธ.ค.)</option>
          </select>
        </div>
        <div class="cv-filter-group">
          <label><i class="fas fa-layer-group"></i> ไตรมาส</label>
          <select id="cvQuarter" onchange="onCvQuarterChange()">
            <option value="">ทั้งหมด (ทุกไตรมาส)</option>
            <option value="1">ไตรมาส 1 (ต.ค. - ธ.ค.)</option>
            <option value="2">ไตรมาส 2 (ม.ค. - มี.ค.)</option>
            <option value="3">ไตรมาส 3 (เม.ย. - มิ.ย.)</option>
            <option value="4">ไตรมาส 4 (ก.ค. - ก.ย.)</option>
          </select>
        </div>
        ${facilityFilterHtml}
        <div class="cv-filter-group">
          <label><i class="fas fa-map-marker-alt"></i> หมู่ที่ (เฉพาะเจาะจง)</label>
          <input id="cvVillage" placeholder="เว้นว่าง = ทั้งหมด">
        </div>
      </div>
    </div>

    <!-- 📊 STAT CARDS -->
    <div id="cvSummary" class="cv-stat-grid"></div>

    <!-- 🏛️ ADMIN_AMPUR DISTRICT DASHBOARD (กราฟ + ตารางรายหน่วยบริการตาม Template) -->
    <div id="cvAmpurDashboard" style="display:none;"></div>

    <!-- 🗂️ VIEW TABS -->
    <div id="cvViewTabs" style="display:none; gap:8px; flex-wrap:wrap; margin:16px 0 12px 0;"></div>

    <!-- 📈 CHART -->
    <div id="cvOverviewChartCard" class="cv-chart-card">
      <div class="cv-chart-header">
        <div class="cv-chart-title">
          <i class="fas fa-chart-bar"></i>
          <span>เปรียบเทียบความครอบคลุมรายไตรมาส</span>
        </div>
        <span id="cvChartYearLabel" class="cv-table-meta"></span>
      </div>
      <div class="cv-chart-container">
        <canvas id="cvChart"></canvas>
      </div>
    </div>

    <!-- 📋 TABLES -->
    <div id="cvTables"></div>
    <div id="cvTrend" style="display:none"></div>
  `;

  if (APP.coverageData) {
    const selectedQ = document.getElementById('cvQuarter')?.value || '';
    renderCoverage(APP.coverageData, selectedQ);
    const badgeEl = document.getElementById('cvLastProcessedBadge');
    if (badgeEl && APP.coverageData.processedTime) {
      badgeEl.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${APP.coverageData.processedTime} (ตรงจากฐานข้อมูล)`;
    }
  } else {
    document.getElementById('cvSummary').innerHTML = '';
    document.getElementById('cvTables').innerHTML = `
      <div style="text-align:center; padding:45px 20px; background:#fff; border-radius:14px; border:2px dashed #cbd5e1; margin-top:16px;">
        <i class="fas fa-calculator" style="font-size:44px; color:#2563eb; margin-bottom:12px; display:inline-block;"></i>
        <h4 style="color:#0f172a; margin:0 0 6px 0; font-size:18px; font-weight:700;">พร้อมประมวลผลรายงานความครอบคลุมวัคซีน</h4>
        <p style="color:#64748b; font-size:13.5px; max-width:520px; margin:0 auto 16px auto;">
          กรุณากดปุ่ม <b>"ประมวลผลข้อมูล"</b> เพื่อดึงข้อมูลล่าสุดตรงจากฐานข้อมูลและคำนวณความครอบคลุมวัคซีน
        </p>
        <button class="cv-btn cv-btn-info" onclick="doLoadCoverage(true)" style="background:linear-gradient(135deg, #2563eb, #1d4ed8); color:white; padding:10px 24px; font-size:14px; border-radius:8px; font-weight:600; box-shadow:0 2px 6px rgba(37,99,235,0.3);">
          <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
        </button>
      </div>
    `;
  }
}

function onCvYearTypeChange() {
  const type = document.getElementById('cvYearType')?.value || 'fiscal';
  const qEl = document.getElementById('cvQuarter');
  if (!qEl) return;
  const curVal = qEl.value;
  if (type === 'fiscal') {
    qEl.innerHTML = `
      <option value="">ทั้งหมด (ทุกไตรมาส)</option>
      <option value="1">ไตรมาส 1 (ต.ค. - ธ.ค.)</option>
      <option value="2">ไตรมาส 2 (ม.ค. - มี.ค.)</option>
      <option value="3">ไตรมาส 3 (เม.ย. - มิ.ย.)</option>
      <option value="4">ไตรมาส 4 (ก.ค. - ก.ย.)</option>
    `;
  } else {
    qEl.innerHTML = `
      <option value="">ทั้งหมด (ทุกไตรมาส)</option>
      <option value="1">ไตรมาส 1 (ม.ค. - มี.ค.)</option>
      <option value="2">ไตรมาส 2 (เม.ย. - มิ.ย.)</option>
      <option value="3">ไตรมาส 3 (ก.ค. - ก.ย.)</option>
      <option value="4">ไตรมาส 4 (ต.ค. - ธ.ค.)</option>
    `;
  }
  qEl.value = curVal;
}

function onCvQuarterChange() {
  if (APP.coverageData) {
    const q = document.getElementById('cvQuarter')?.value || '';
    renderCoverage(APP.coverageData, q);
  }
}

async function doLoadCoverage(forceRefresh = false) {
  if (forceRefresh && typeof APP !== 'undefined') {
    APP.coverageData = null;
  }
  const u = APP.currentUser || {};
  
  
  // ✅ ตรวจสอบสิทธิ์การเลือกสถานพยาบาล
  const isSpecialOfficer = isSpecialOfficerUser();
  const canSelectFacility = (isAdminAmpurUser() || isSpecialOfficer);


  // ✅ ดึงค่า hcode จาก Dropdown (ถ้าเลือกได้) หรือจาก user (ถ้าล็อกไว้)
  let selectedHcode = '';
  const facilityEl = document.getElementById('cvFacility');
  if (facilityEl) {
    selectedHcode = facilityEl.value || '';
  }
  
  
  // ถ้าผู้ใช้ไม่มีสิทธิ์เลือก ให้ใช้ hcode ของตัวเองเสมอ
  if (!canSelectFacility) {
    selectedHcode = u.hcode || '';
  }

  const filters = {
    year: +document.getElementById('cvYear').value,
    yearType: document.getElementById('cvYearType').value,
    village: document.getElementById('cvVillage').value.trim(),
    hcode: selectedHcode,                    // ✅ ส่ง hcode ไปให้ Backend
    role: u.role,
    userHcode: u.hcode,
    userVillage: u.village,
    userSubdistrict: u.subdistrict,
    includeDetails: true
  };

  document.getElementById('cvTables').innerHTML =
    '<div class="text-center p-4"><i class="fas fa-spinner fa-spin"></i> กำลังประมวลผล...</div>';

  try {
    const res = await callGAS('getVaccineCoverageReport', [filters]);

    if (!res || !res.success) {
      document.getElementById('cvTables').innerHTML =
        `<div class="alert alert-danger">${(res && res.message) || 'โหลดข้อมูลไม่สำเร็จ'}</div>`;
      return;
    }
    const nowStr = new Date().toLocaleDateString('th-TH') + ' ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' น.';
    res.processedTime = nowStr;
    APP.coverageData = res;
    const selectedQ = document.getElementById('cvQuarter')?.value || '';
    renderCoverage(res, selectedQ);
    const badgeEl = document.getElementById('cvLastProcessedBadge');
    if (badgeEl) {
      badgeEl.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${nowStr} (ตรงจากฐานข้อมูล)`;
    }
  } catch (err) {
    document.getElementById('cvTables').innerHTML =
      `<div class="alert alert-danger">เกิดข้อผิดพลาด: ${esc(err.message)}</div>`;
  }
}

/* ============================================================
 *  แสดงผลรายงานความครอบคลุมวัคซีน (เวอร์ชันรวมเกณฑ์กระทรวง + รายหมู่บ้าน + รองรับเลือกไตรมาส)
 * ============================================================ */
function renderCoverage(res, selectedQuarter) {
  if (selectedQuarter === undefined) {
    const qEl = document.getElementById('cvQuarter');
    selectedQuarter = qEl ? qEl.value : '';
  }
  const qNum = selectedQuarter ? parseInt(selectedQuarter, 10) : 0;

  const color = (p, tgt) => {
    tgt = tgt || 90;
    return p >= tgt ? '#10b981' : (p >= tgt - 10 ? '#f59e0b' : '#ef4444');
  };
  const badgeClass = (p, tgt) => {
    tgt = tgt || 90;
    if (p >= tgt) return 'excellent';
    if (p >= tgt - 10) return 'warning';
    return 'danger';
  };

  /* ============================================================
   *  ส่วนที่ 1 : STAT CARDS (สรุปภาพรวม หรือ แยกไตรมาส + แถบความคืบหน้า)
   * ============================================================ */
  document.getElementById('cvSummary').innerHTML = res.groups.map((g, i) => {
    const stat = (qNum >= 1 && qNum <= 4 && g.quarters && g.quarters[qNum - 1]) 
                 ? g.quarters[qNum - 1] 
                 : g.total;
    const c = color(stat.pct, g.targetPct);
    const icons = ['fa-baby', 'fa-child', 'fa-child-reaching', 'fa-user-graduate'];
    const isPass = stat.pass;
    const isEmpty = !stat.target || stat.target === 0;
    const qBadge = qNum 
      ? `<span class="cv-stat-badge" style="background:#f5f5f5; color:#2563eb; border:1px solid #bfdbfe; margin-right:4px;"><i class="fas fa-layer-group"></i> Q${qNum}</span>` 
      : '';

    return `
      <div class="cv-stat-card" style="--card-accent: ${c};">
        <div class="cv-stat-header">
          <div class="cv-stat-title">
            <i class="fas ${icons[i] || 'fa-syringe'}"></i>
            <span>${g.label}</span>
          </div>
          <div style="display:flex; align-items:center;">
            ${qBadge}
            <span class="cv-stat-badge">เกณฑ์ ${g.targetPct}%</span>
          </div>
        </div>
        <div class="cv-stat-value">
          <span class="cv-stat-number">${stat.pct}%</span>
          <span class="cv-stat-sub">(${stat.complete}/${stat.target} คน)</span>
        </div>
        <div style="height:6px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin:10px 0 8px 0;">
          <div style="height:100%; width:${Math.min(100, Number(stat.pct) || 0)}%; background:${c}; border-radius:999px; transition:width 0.4s ease;"></div>
        </div>
        <div class="cv-stat-footer ${isEmpty ? 'empty' : (isPass ? 'pass' : 'fail')}">
          ${isEmpty
            ? '<i class="fas fa-minus-circle"></i> ไม่มีกลุ่มเป้าหมาย'
            : (isPass
                ? '<i class="fas fa-check-circle"></i> ผ่านเกณฑ์มาตรฐาน'
                : `<i class="fas fa-exclamation-circle"></i> ขาดอีก ${stat.gap} คน`)}
        </div>
      </div>`;
  }).join('');

  /* ============================================================
   *  ส่วนที่ 1.5 : ADMIN_AMPUR DASHBOARD (กราฟแท่งเปรียบเทียบ + ตารางรายหน่วยบริการ)
   * ============================================================ */
  const ampurBox = document.getElementById('cvAmpurDashboard');
  if (ampurBox) {
    if (typeof isAdminAmpurUser === 'function' && isAdminAmpurUser()) {
      ampurBox.style.display = 'block';
      renderAdminAmpurCoverageDashboard(res, qNum);
    } else {
      ampurBox.style.display = 'none';
      ampurBox.innerHTML = '';
    }
  }

  /* ============================================================
   *  ส่วนที่ 2 : CHART
   * ============================================================ */
  if (APP.charts && APP.charts.cvChart) APP.charts.cvChart.destroy();
  if (!APP.charts) APP.charts = {};

  const yearLblEl = document.getElementById('cvChartYearLabel');
  if (yearLblEl) {
    const qSuffix = qNum ? ` • เน้นไตรมาส ${qNum}` : ' • ครบทุกไตรมาส';
    yearLblEl.textContent = res.meta.yearLabel + qSuffix;
  }

  const barColors = ['#0284c7', '#0ea5e9', '#10b981', '#8b5cf6'];

  APP.charts.cvChart = new Chart(document.getElementById('cvChart'), {
    data: {
      labels: res.meta.quarters.map(q => 'Q' + q.q),
      datasets: [
        ...res.groups.map((g, i) => {
          const baseColor = barColors[i % barColors.length];
          const bgColors = res.meta.quarters.map((q, idx) => {
            if (!qNum) return baseColor;
            return (idx === qNum - 1) ? baseColor : baseColor + '40';
          });
          return {
            type: 'bar',
            label: g.label,
            data: g.quarters.map(s => s.pct),
            backgroundColor: bgColors,
            borderRadius: 8,
            barPercentage: 0.7,
            categoryPercentage: 0.8
          };
        }),
        {
          type: 'line', label: 'เกณฑ์ 90%',
          data: res.meta.quarters.map(() => 90),
          borderColor: '#ef4444', borderWidth: 2, borderDash: [6, 4],
          pointRadius: 0, fill: false
        },
        {
          type: 'line', label: 'เกณฑ์ 95%',
          data: res.meta.quarters.map(() => 95),
          borderColor: '#8b5cf6', borderWidth: 2, borderDash: [2, 3],
          pointRadius: 0, fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            boxWidth: 14,
            boxHeight: 14,
            padding: 16,
            font: { size: 12, family: 'Kanit' },
            usePointStyle: true,
            pointStyle: 'rectRounded'
          }
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleFont: { size: 13, weight: 'bold', family: 'Kanit' },
          bodyFont: { size: 12, family: 'Kanit' },
          padding: 12,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            afterLabel: (ctx) => {
              const g = res.groups[ctx.datasetIndex];
              if (!g) return '';
              const s = g.quarters[ctx.dataIndex];
              if (!s || !s.target) return ' ไม่มีกลุ่มเป้าหมาย';
              return ` รับแล้ว: ${s.complete}/${s.target} คน` + (s.pass ? ' ✓ ผ่าน' : ` (ขาด ${s.gap})`);
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true, max: 100,
          ticks: { callback: v => v + '%', font: { family: 'Kanit' }, color: '#94a3b8' },
          grid: { color: '#f1f5f9', drawBorder: false }
        },
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Kanit', size: 13, weight: '600' }, color: '#475569' }
        }
      }
    }
  });

  /* ============================================================
   *  ส่วนที่ 3 : ตารางสรุปหลัก
   * ============================================================ */
  let html = `
  <div class="cv-table-card">
    <div class="cv-table-header">
      <div class="cv-table-title">
        <i class="fas fa-table"></i>
        <span>สรุปความครอบคลุม ${res.meta.yearLabel}${qNum ? ` (เน้นไตรมาส ${qNum})` : ''}</span>
      </div>
      <span class="cv-table-meta"><i class="far fa-clock"></i> อัปเดต: ${res.meta.generatedAt}</span>
    </div>
    <div style="overflow-x:auto;">
      <table class="cv-modern-table">
        <thead>
          <tr>
            <th rowspan="2" class="text-start" style="min-width:130px;">ช่วงอายุ</th>
            <th rowspan="2" style="min-width:70px;">เกณฑ์</th>
            ${res.meta.quarters.map(q => {
              const isSel = (q.q === qNum);
              const thStyle = isSel
                ? 'background: linear-gradient(180deg, #eeeeee 0%, #bfdbfe 100%); color:#1e40af; border-left:2px solid #3b82f6; border-right:2px solid #3b82f6;'
                : 'background: linear-gradient(180deg, #f8fafc 0%, #f0f0f0 100%);';
              return `
              <th colspan="3" style="${thStyle}">
                Q${q.q}${isSel ? ' <span style="background:#2563eb; color:#fff; font-size:9px; padding:1px 5px; border-radius:4px; font-weight:600; vertical-align:middle;">เลือก</span>' : ''}
                <br><small style="font-weight:400; text-transform:none; font-size:10px; color:${isSel ? '#1e40af' : '#94a3b8'};">${q.start.slice(0,5)} - ${q.end.slice(0,5)}</small>
              </th>`;
            }).join('')}
            <th colspan="4" style="background: linear-gradient(180deg, #f8fafc 0%, #fef3c7 100%);">รวมทั้งปี</th>
          </tr>
          <tr>
            ${res.meta.quarters.map(q => {
              const isSel = (q.q === qNum);
              const thStyle = isSel ? 'background:#f5f5f5; font-weight:700;' : '';
              return `
                <th style="${thStyle}">เป้า</th>
                <th style="${thStyle}">ครบ</th>
                <th style="${thStyle}">%</th>
              `;
            }).join('')}
            <th style="background:#fffbeb;">เป้า</th>
            <th style="background:#fffbeb;">ครบ</th>
            <th style="background:#fffbeb;">%</th>
            <th style="background:#fffbeb;">สถานะ</th>
          </tr>
        </thead>
        <tbody>
          ${res.groups.map(g => `
            <tr>
              <td class="text-start" style="font-weight:600;">${g.label}</td>
              <td><span class="cv-badge-target">${g.targetPct}%</span></td>
              ${g.quarters.map(s => {
                const isSel = (s.q === qNum);
                const cellBg = isSel ? 'background:#f0f7ff;' : '';
                return `
                <td style="color:#94a3b8; ${cellBg}">${s.target}</td>
                <td style="${cellBg}">${s.complete}</td>
                <td style="${cellBg}">
                  ${s.target
                    ? `<span class="cv-badge ${badgeClass(s.pct, g.targetPct)}">${s.pct}%</span>`
                    : '<span class="cv-badge-muted">-</span>'}
                </td>`;
              }).join('')}
              <td style="font-weight:700;">${g.total.target}</td>
              <td style="font-weight:700;">${g.total.complete}</td>
              <td><span class="cv-badge ${badgeClass(g.total.pct, g.targetPct)}">${g.total.pct}%</span></td>
              <td>
                ${g.total.target === 0
                  ? '<span class="cv-status na">-</span>'
                  : (g.total.pass
                      ? '<span class="cv-status pass"><i class="fas fa-check-circle"></i> ผ่าน</span>'
                      : '<span class="cv-status fail"><i class="fas fa-times-circle"></i> ต่ำกว่า</span>')}
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div style="display:flex; align-items:center; gap:18px; margin-top:16px; font-size:12px; color:#64748b; flex-wrap:wrap;">
      <span><i class="fas fa-circle" style="color:#10b981; font-size:8px;"></i> ผ่านเกณฑ์</span>
      <span><i class="fas fa-circle" style="color:#f59e0b; font-size:8px;"></i> ต่ำกว่าเล็กน้อย</span>
      <span><i class="fas fa-circle" style="color:#ef4444; font-size:8px;"></i> ต่ำกว่าเกณฑ์มาก</span>
      ${qNum ? `<span style="margin-left:auto; font-weight:600; color:#2563eb;"><i class="fas fa-filter"></i> มุมมองที่เลือก: ไตรมาส ${qNum}</span>` : ''}
    </div>
  </div>`;

  /* ============================================================
   *  ส่วนที่ 4 : ตารางแยกรายวัคซีน (ตาม Template แต่ละช่วงอายุ)
   * ============================================================ */
  let vacTablesHtml = '';
  res.groups.forEach(g => {
    const tplList = (g.templateVaccines && g.templateVaccines.length)
      ? g.templateVaccines
      : g.vaccines.map(v => ({ key: v, label: v }));
    if (!tplList.length) return;
    vacTablesHtml += `
    <div class="cv-table-card">
      <div class="cv-table-header">
        <div class="cv-table-title">
          <i class="fas fa-syringe"></i>
          <span>${g.label} — รายละเอียดรายวัคซีน${qNum ? ` (เน้นไตรมาส ${qNum})` : ''}</span>
        </div>
        <span class="cv-badge-target">เกณฑ์ ${g.targetPct}%</span>
      </div>
      <div style="overflow-x:auto;">
        <table class="cv-modern-table">
          <thead>
            <tr>
              <th class="text-start" style="min-width:190px;">วัคซีน</th>
              <th style="min-width:70px;">เกณฑ์</th>
              ${g.quarters.map(s => {
                const isSel = (s.q === qNum);
                const thStyle = isSel ? 'background:#eeeeee; color:#1e40af; font-weight:700;' : '';
                return `<th style="${thStyle}">Q${s.q}${isSel ? ' (เลือก)' : ''}</th>`;
              }).join('')}
              <th style="background:#fffbeb;">รวมทั้งปี</th>
            </tr>
          </thead>
          <tbody>
            ${tplList.map(tv => {
              const tgt = g.targetPct;
              const totTarget = g.total.target || 0;
              const totCnt = (g.total.byTemplate && g.total.byTemplate[tv.key] !== undefined)
                ? g.total.byTemplate[tv.key]
                : (g.total.byVaccine[tv.key] || 0);
              const totPct = (g.total.byTemplatePct && g.total.byTemplatePct[tv.key] !== undefined)
                ? g.total.byTemplatePct[tv.key]
                : (g.total.byVaccinePct[tv.key] || 0);
              return `
              <tr>
                <td class="text-start"><span class="cv-vaccine-pill"><i class="fas fa-syringe"></i> ${esc(tv.label)}</span></td>
                <td><span style="font-size:12px; color:#94a3b8; font-weight:600;">${tgt}%</span></td>
                ${g.quarters.map(s => {
                  const isSel = (s.q === qNum);
                  const cellBg = isSel ? 'background:#f0f7ff;' : '';
                  if (!s.target) return `<td style="${cellBg}"><span class="cv-badge-muted">-</span></td>`;
                  const cnt = (s.byTemplate && s.byTemplate[tv.key] !== undefined) ? s.byTemplate[tv.key] : (s.byVaccine[tv.key] || 0);
                  const p = (s.byTemplatePct && s.byTemplatePct[tv.key] !== undefined) ? s.byTemplatePct[tv.key] : (s.byVaccinePct[tv.key] || 0);
                  return `<td style="${cellBg}">
                    <span class="cv-badge ${badgeClass(p, tgt)}">
                      ${p}%<span class="cv-badge-gap">(${cnt}/${s.target})</span>
                    </span>
                  </td>`;
                }).join('')}
                <td style="background:#fffdf5;">
                  ${totTarget ? `<span class="cv-badge ${badgeClass(totPct, tgt)}">${totPct}%<span class="cv-badge-gap">(${totCnt}/${totTarget})</span></span>` : '<span class="cv-badge-muted">-</span>'}
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  });

  /* ============================================================
   *  ส่วนที่ 5 : สรุปรายหมู่บ้าน
   * ============================================================ */
  const villageHtml = renderCoverageByVillage(res, qNum);

  /* ============================================================
   *  ส่วนที่ 6 : รายชื่อเด็กค้างติดตาม
   * ============================================================ */
  const nc = (res.details || []).filter(d => d.status === 'ไม่ครบ' && (!qNum || Number(d.quarter) === qNum));
  const missingHtml = `
  <div class="cv-table-card">
    <div class="cv-table-header">
      <div class="cv-table-title">
        <i class="fas fa-user-clock" style="color:#ef4444;"></i>
        <span>รายชื่อเด็กที่ยังไม่ครบวัคซีน ${qNum ? `(ไตรมาส ${qNum})` : ''}</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <span class="cv-badge danger" style="font-size:13px;">
          <i class="fas fa-users"></i> ${nc.length} คน
        </span>
        <button class="cv-btn cv-btn-success" style="padding:6px 14px; font-size:12px; display:inline-flex; align-items:center; gap:6px;" onclick="exportCoverageChildrenExcel()">
          <i class="fas fa-file-excel"></i> ส่งออก Excel (รายชื่อเด็ก)
        </button>
      </div>
    </div>
    <div style="overflow-x:auto;">
      <table id="cvDetailTable" class="cv-modern-table display" style="width:100%;">
        <thead>
          <tr>
            <th class="text-start">ช่วงอายุ</th>
            <th>ไตรมาส</th>
            <th class="text-start">ชื่อ-สกุล</th>
            <th>วันเกิด</th>
            <th>หมู่</th>
            <th class="text-start">หน่วยบริการ</th>
            <th class="text-start">วัคซีนที่ขาด</th>
          </tr>
        </thead>
        <tbody>
          ${nc.map(d => `
            <tr>
              <td class="text-start" style="font-weight:500;">${d.group}</td>
              <td><span class="cv-badge-muted" style="padding:3px 10px; border-radius:6px; background:#f5f5f5; color:#0284c7; font-weight:700;">Q${d.quarter}</span></td>
              <td class="text-start" style="font-weight:600; color:#0284c7;">${esc(d.name)}</td>
              <td style="color:#94a3b8; font-size:13px;">${d.dob}</td>
              <td>หมู่ ${d.village || '-'}</td>
              <td class="text-start" style="font-size:13px; color:#64748b;">${esc(getFacilityDisplayName(d.hcode, d.hname))}</td>
              <td class="text-start">
                <span style="background:#fef2f2; color:#b91c1c; padding:3px 10px; border-radius:6px; font-size:12px; font-weight:600; display:inline-block;">
                  ${esc(d.missing)}
                </span>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>`;

  // Render View Tabs for easy navigation
  const tabsEl = document.getElementById('cvViewTabs');
  const activeTab = APP.cvActiveTab || 'overview';
  if (tabsEl) {
    tabsEl.style.display = 'flex';
    const tabs = [
      { key: 'overview', icon: 'fa-chart-pie', label: 'ภาพรวม & สรุปรายไตรมาส' },
      { key: 'vaccines', icon: 'fa-syringe', label: 'รายละเอียดรายวัคซีน' },
      { key: 'villages', icon: 'fa-map-marked-alt', label: 'สรุปรายหมู่บ้าน' },
      { key: 'missing', icon: 'fa-user-clock', label: `รายชื่อเด็กค้างวัคซีน (${nc.length})` }
    ];
    tabsEl.innerHTML = tabs.map(t => {
      const isAct = (t.key === activeTab);
      return `<button type="button" onclick="switchCoverageTab('${t.key}')" data-cv-tab="${t.key}"
        style="padding:8px 16px; border-radius:10px; border:1px solid ${isAct ? '#0F4C81' : '#cbd5e1'}; background:${isAct ? '#0F4C81' : '#ffffff'}; color:${isAct ? '#ffffff' : '#334155'}; font-family:'Kanit',sans-serif; font-size:13px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:7px; box-shadow:${isAct ? '0 2px 6px rgba(15,76,129,0.25)' : 'none'}; transition:all .15s;">
        <i class="fas ${t.icon}"></i> ${t.label}
      </button>`;
    }).join('');
  }

  document.getElementById('cvTables').innerHTML = `
    <div id="cvTabPane_overview" class="cv-tab-pane">${html}</div>
    <div id="cvTabPane_vaccines" class="cv-tab-pane">${vacTablesHtml}</div>
    <div id="cvTabPane_villages" class="cv-tab-pane">${villageHtml}</div>
    <div id="cvTabPane_missing" class="cv-tab-pane">${missingHtml}</div>
  `;

  switchCoverageTab(activeTab);

  try {
    destroyDT('cvDetailTable');
    initDT('cvDetailTable', {
      pageLength: 25,
      order: [[0, 'asc']],
      columnDefs: [
        { orderable: false, targets: [6] }
      ]
    });
  } catch (e) { console.warn('DataTable init:', e); }
}

function switchCoverageTab(tabKey) {
  APP.cvActiveTab = tabKey || 'overview';
  const panes = document.querySelectorAll('.cv-tab-pane');
  panes.forEach(p => {
    p.style.display = (p.id === 'cvTabPane_' + APP.cvActiveTab) ? 'block' : 'none';
  });
  const overviewChart = document.getElementById('cvOverviewChartCard');
  if (overviewChart) {
    overviewChart.style.display = (APP.cvActiveTab === 'overview') ? 'block' : 'none';
  }
  const btns = document.querySelectorAll('#cvViewTabs button[data-cv-tab]');
  btns.forEach(b => {
    const isAct = (b.getAttribute('data-cv-tab') === APP.cvActiveTab);
    b.style.background = isAct ? '#0F4C81' : '#ffffff';
    b.style.color = isAct ? '#ffffff' : '#334155';
    b.style.borderColor = isAct ? '#0F4C81' : '#cbd5e1';
    b.style.boxShadow = isAct ? '0 2px 6px rgba(15,76,129,0.25)' : 'none';
  });
}

/* ============================================================
 *  ADMIN_AMPUR : แดชบอร์ด + กราฟแท่งเปรียบเทียบ + ตารางรายหน่วยบริการรายไตรมาส
 * ============================================================ */
function renderAdminAmpurCoverageDashboard(res, qNum) {
  const box = document.getElementById('cvAmpurDashboard');
  if (!box || !res || !res.groups || !res.groups.length) return;

  if (!APP.cvAmpurAgeKey || !res.groups.some(g => g.key === APP.cvAmpurAgeKey)) {
    APP.cvAmpurAgeKey = res.groups[0].key;
  }
  if (APP.cvAmpurQuarter === undefined) {
    APP.cvAmpurQuarter = qNum || 0;
  } else if (qNum !== undefined) {
    APP.cvAmpurQuarter = qNum;
  }

  const group = res.groups.find(g => g.key === APP.cvAmpurAgeKey) || res.groups[0];
  const tplVacs = group.templateVaccines || [];
  const selQ = Number(APP.cvAmpurQuarter) || 0;

  const periods = [
    { key: 'total', label: 'รวม', bLabel: 'Bรวม', qIdx: -1 },
    { key: 'q1', label: 'ไตรมาส1', bLabel: 'Bไตรมาส1', qIdx: 0 },
    { key: 'q2', label: 'ไตรมาส2', bLabel: 'Bไตรมาส2', qIdx: 1 },
    { key: 'q3', label: 'ไตรมาส3', bLabel: 'Bไตรมาส3', qIdx: 2 },
    { key: 'q4', label: 'ไตรมาส4', bLabel: 'Bไตรมาส4', qIdx: 3 }
  ];

  const allRows = [...(group.facilityRows || [])];
  if (group.facilityTotal) allRows.push(group.facilityTotal);

  const ageBtnsHtml = res.groups.map(g => {
    const isAct = (g.key === group.key);
    return `<button type="button" onclick="APP.cvAmpurAgeKey='${g.key}'; renderAdminAmpurCoverageDashboard(APP.coverageData, APP.cvAmpurQuarter);"
      style="padding:7px 14px; border-radius:8px; border:1px solid ${isAct ? '#166534' : '#cbd5e1'}; background:${isAct ? '#166534' : '#ffffff'}; color:${isAct ? '#ffffff' : '#334155'}; font-family:'Kanit',sans-serif; font-size:13px; font-weight:600; cursor:pointer; transition:all .15s;">
      ${esc(g.label)}
    </button>`;
  }).join('');

  box.innerHTML = `
    <div class="cv-table-card" style="margin-top:16px; border:1px solid #bbf7d0;">
      <div class="cv-table-header" style="flex-wrap:wrap; gap:12px;">
        <div class="cv-table-title">
          <i class="fas fa-building" style="color:#166534;"></i>
          <span>รายงานความครอบคลุมรายหน่วยบริการ (ระดับอำเภอ) — ${esc(group.label)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${ageBtnsHtml}
          <select id="cvAmpurQuarterSelect" onchange="APP.cvAmpurQuarter=Number(this.value)||0; renderAdminAmpurCoverageChart(APP.coverageData.groups.find(g=>g.key===APP.cvAmpurAgeKey), APP.cvAmpurQuarter);"
            style="padding:7px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px; color:#1e293b; background:#fff;">
            <option value="0" ${selQ===0?'selected':''}>กราฟ: รวมทุกไตรมาส</option>
            <option value="1" ${selQ===1?'selected':''}>กราฟ: ไตรมาส 1</option>
            <option value="2" ${selQ===2?'selected':''}>กราฟ: ไตรมาส 2</option>
            <option value="3" ${selQ===3?'selected':''}>กราฟ: ไตรมาส 3</option>
            <option value="4" ${selQ===4?'selected':''}>กราฟ: ไตรมาส 4</option>
          </select>
          <button type="button" class="cv-btn cv-btn-success" onclick="exportAdminAmpurCoverageExcel('${group.key}')" style="background:#166534; padding:7px 14px; font-size:12.5px;">
            <i class="fas fa-file-excel"></i> Export Excel (${esc(group.label)})
          </button>
        </div>
      </div>

      <!-- กราฟแท่งเปรียบเทียบรายหน่วยบริการ -->
      <div style="background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:16px; margin-bottom:18px;">
        <div style="height:360px; position:relative;">
          <canvas id="cvAmpurChart"></canvas>
        </div>
      </div>

      <!-- ตารางรายหน่วยบริการ รายไตรมาส (รูปแบบ Template) -->
      <div style="overflow-x:auto; border:1px solid #cbd5e1; border-radius:10px;">
        <table style="width:100%; border-collapse:collapse; font-size:12.5px; font-family:'Kanit',sans-serif; white-space:nowrap;">
          <thead>
            <tr style="background:#166534; color:#ffffff; text-align:center;">
              <th rowspan="3" style="position:sticky; left:0; z-index:3; background:#166534; color:#ffffff; padding:8px 12px; border:1px solid #14532d; text-align:left; min-width:250px;">หน่วยบริการ</th>
              ${periods.map(p => `<th colspan="${1 + tplVacs.length * 2}" style="padding:7px 10px; border:1px solid #14532d; font-weight:700;">${p.label}</th>`).join('')}
            </tr>
            <tr style="background:#166534; color:#ffffff; text-align:center;">
              ${periods.map(p => `
                <th rowspan="2" style="padding:6px 8px; border:1px solid #14532d; font-weight:600;">${p.bLabel}</th>
                ${tplVacs.map(tv => `<th colspan="2" style="padding:6px 8px; border:1px solid #14532d; font-weight:600;">${esc(tv.label)}</th>`).join('')}
              `).join('')}
            </tr>
            <tr style="background:#15803d; color:#ffffff; text-align:center;">
              ${periods.map(() => tplVacs.map(() => `
                <th style="padding:4px 7px; border:1px solid #14532d; font-weight:600;">A</th>
                <th style="padding:4px 7px; border:1px solid #14532d; font-weight:600;">%</th>
              `).join('')).join('')}
            </tr>
          </thead>
          <tbody>
            ${allRows.map((row, rIdx) => {
              const isTotal = (row.hcode === 'TOTAL');
              const rowBg = isTotal ? '#dcfce7' : (rIdx % 2 === 1 ? '#f0fdf4' : '#ffffff');
              const fw = isTotal ? 'font-weight:700;' : 'font-weight:400;';
              return `
                <tr style="background:${rowBg}; ${fw} color:#0f172a;">
                  <td style="position:sticky; left:0; z-index:2; background:${rowBg}; padding:6px 12px; border:1px solid #cbd5e1; text-align:left; font-weight:${isTotal ? '700' : '500'};">${esc(row.fullName)}</td>
                  ${periods.map(p => {
                    const perObj = (p.qIdx === -1) ? row.total : (row.quarters && row.quarters[p.qIdx]);
                    const B = perObj ? perObj.B : 0;
                    return `
                      <td style="padding:6px 8px; border:1px solid #cbd5e1; text-align:right; font-weight:600;">${B}</td>
                      ${tplVacs.map(tv => {
                        const A = perObj && perObj.tplCounts ? (perObj.tplCounts[tv.key] || 0) : 0;
                        const pct = perObj && perObj.tplPcts ? (perObj.tplPcts[tv.key] || 0) : 0;
                        return `
                          <td style="padding:6px 7px; border:1px solid #cbd5e1; text-align:right;">${A}</td>
                          <td style="padding:6px 7px; border:1px solid #cbd5e1; text-align:right;">${Number(pct).toFixed(2)}</td>
                        `;
                      }).join('')}
                    `;
                  }).join('')}
                </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  renderAdminAmpurCoverageChart(group, selQ);
}

function renderAdminAmpurCoverageChart(group, qNum) {
  const canvas = document.getElementById('cvAmpurChart');
  if (!canvas || !group) return;
  if (!APP.charts) APP.charts = {};
  if (APP.charts.cvAmpurChart) {
    APP.charts.cvAmpurChart.destroy();
  }

  const tplVacs = group.templateVaccines || [];
  const rows = [];
  if (group.facilityTotal) rows.push(group.facilityTotal);
  if (group.facilityRows) rows.push(...group.facilityRows);

  const labels = rows.map(r => {
    if (r.hcode === 'TOTAL') return 'รวม';
    return r.fullName.length > 14 ? r.fullName.slice(0, 14) + '...' : r.fullName;
  });

  const qIdx = (qNum >= 1 && qNum <= 4) ? (qNum - 1) : -1;
  const qTitleText = qIdx >= 0 ? `ไตรมาส ${qNum}` : 'รวมทุกไตรมาส';
  const chartTitle = `ความครอบคลุมของเด็ก${group.label}ที่ได้รับวัคซีนแต่ละชนิด ${qTitleText}`;

  const palette = [
    '#22a7f0', '#5b4cdb', '#10b981', '#f59e0b', '#ef4444',
    '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
    '#3b82f6', '#6366f1', '#22c55e', '#eab308', '#f43f5e',
    '#0ea5e9', '#a855f7', '#84cc16', '#d946ef', '#64748b'
  ];

  const datasets = tplVacs.map((tv, idx) => ({
    label: tv.label,
    data: rows.map(r => {
      const perObj = qIdx >= 0 ? (r.quarters && r.quarters[qIdx]) : r.total;
      return perObj && perObj.tplPcts ? Number(perObj.tplPcts[tv.key] || 0) : 0;
    }),
    counts: rows.map(r => {
      const perObj = qIdx >= 0 ? (r.quarters && r.quarters[qIdx]) : r.total;
      return {
        A: perObj && perObj.tplCounts ? (perObj.tplCounts[tv.key] || 0) : 0,
        B: perObj ? (perObj.B || 0) : 0
      };
    }),
    backgroundColor: palette[idx % palette.length],
    borderRadius: 3,
    barPercentage: 0.82,
    categoryPercentage: 0.72
  }));

  const ampurBarValueLabels = {
    id: 'ampurBarValueLabels',
    afterDatasetsDraw(chart) {
      if (chart.data.datasets.length > 3) return;
      const { ctx } = chart;
      ctx.save();
      ctx.font = '600 10px Kanit, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      chart.data.datasets.forEach((ds, dsIdx) => {
        const meta = chart.getDatasetMeta(dsIdx);
        if (meta.hidden) return;
        meta.data.forEach((bar, i) => {
          const val = Number(ds.data[i] || 0);
          const text = val.toFixed(2);
          const yPos = Math.max(bar.y - 3, chart.chartArea.top + 11);
          ctx.fillText(text, bar.x, yPos);
        });
      });
      ctx.restore();
    }
  };

  APP.charts.cvAmpurChart = new Chart(canvas, {
    type: 'bar',
    data: { labels, datasets },
    plugins: [ampurBarValueLabels],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 20 } },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        title: {
          display: true,
          text: chartTitle,
          font: { size: 15, weight: '700', family: 'Kanit' },
          color: '#1e293b',
          padding: { bottom: 14 }
        },
        legend: {
          position: 'right',
          labels: {
            boxWidth: 12,
            boxHeight: 12,
            usePointStyle: true,
            pointStyle: 'circle',
            font: { size: 12, family: 'Kanit' }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleFont: { size: 13, weight: 'bold', family: 'Kanit' },
          bodyFont: { size: 12, family: 'Kanit' },
          padding: 10,
          callbacks: {
            title: (items) => {
              if (!items.length) return '';
              const r = rows[items[0].dataIndex];
              return r ? r.fullName : items[0].label;
            },
            label: (ctx) => {
              const ds = ctx.dataset;
              const cnt = ds.counts && ds.counts[ctx.dataIndex];
              const pct = Number(ctx.parsed.y || 0).toFixed(2);
              return cnt ? ` ${ds.label}: ${pct}% (${cnt.A}/${cnt.B})` : ` ${ds.label}: ${pct}%`;
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: {
            stepSize: 25,
            font: { family: 'Kanit', size: 12 },
            color: '#475569'
          },
          grid: { color: '#e2e8f0' }
        },
        x: {
          grid: { display: false },
          ticks: {
            maxRotation: 0,
            minRotation: 0,
            autoSkip: false,
            font: { family: 'Kanit', size: 11 },
            color: '#334155'
          }
        }
      }
    }
  });
}

async function exportAdminAmpurCoverageExcel(ageKey) {
  const res = APP.coverageData;
  if (!res || !res.groups) {
    showAlert('กรุณาประมวลผลข้อมูลก่อนส่งออก', 'warning');
    return;
  }
  const group = res.groups.find(g => g.key === (ageKey || APP.cvAmpurAgeKey)) || res.groups[0];
  if (typeof XLSX === 'undefined') {
    showAlert('ไม่พบไลบรารี XLSX สำหรับส่งออกไฟล์', 'error');
    return;
  }
  const tplVacs = group.templateVaccines || [];
  const periods = [
    { label: 'รวม', bLabel: 'Bรวม', qIdx: -1 },
    { label: 'ไตรมาส1', bLabel: 'Bไตรมาส1', qIdx: 0 },
    { label: 'ไตรมาส2', bLabel: 'Bไตรมาส2', qIdx: 1 },
    { label: 'ไตรมาส3', bLabel: 'Bไตรมาส3', qIdx: 2 },
    { label: 'ไตรมาส4', bLabel: 'Bไตรมาส4', qIdx: 3 }
  ];

  const r1 = ['หน่วยบริการ'];
  const r2 = [''];
  const r3 = [''];
  const merges = [{ s: { r: 0, c: 0 }, e: { r: 2, c: 0 } }];
  let col = 1;
  periods.forEach(p => {
    const span = 1 + tplVacs.length * 2;
    r1.push(p.label);
    for (let k = 1; k < span; k++) r1.push('');
    merges.push({ s: { r: 0, c: col }, e: { r: 0, c: col + span - 1 } });

    r2.push(p.bLabel);
    r3.push('');
    merges.push({ s: { r: 1, c: col }, e: { r: 2, c: col } });
    let vc = col + 1;
    tplVacs.forEach(tv => {
      r2.push(tv.label, '');
      r3.push('A', '%');
      merges.push({ s: { r: 1, c: vc }, e: { r: 1, c: vc + 1 } });
      vc += 2;
    });
    col += span;
  });

  const aoa = [r1, r2, r3];
  const allRows = [...(group.facilityRows || [])];
  if (group.facilityTotal) allRows.push(group.facilityTotal);
  allRows.forEach(row => {
    const line = [row.fullName];
    periods.forEach(p => {
      const perObj = (p.qIdx === -1) ? row.total : (row.quarters && row.quarters[p.qIdx]);
      line.push(perObj ? perObj.B : 0);
      tplVacs.forEach(tv => {
        const A = perObj && perObj.tplCounts ? (perObj.tplCounts[tv.key] || 0) : 0;
        const pct = perObj && perObj.tplPcts ? Number(perObj.tplPcts[tv.key] || 0) : 0;
        line.push(A, parseFloat(pct.toFixed(2)));
      });
    });
    aoa.push(line);
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!merges'] = merges;
  XLSX.utils.book_append_sheet(wb, ws, group.label);
  XLSX.writeFile(wb, `ความครอบคลุมวัคซีน_${group.label}_รายหน่วยบริการ_รายไตรมาส.xlsx`);
}


/* ============================================================
 *  ตารางสรุปรายหมู่บ้าน (Modern Styling + รองรับเลือกไตรมาส)
 * ============================================================ */
function renderCoverageByVillage(res, selectedQuarter) {
  const qNum = selectedQuarter ? parseInt(selectedQuarter, 10) : 0;
  const filteredDetails = (qNum >= 1 && qNum <= 4)
    ? (res.details || []).filter(d => Number(d.quarter) === qNum)
    : (res.details || []);

  const pivot = {};
  filteredDetails.forEach(d => {
    const v = d.village || '-';
    pivot[v] = pivot[v] || {};
    pivot[v][d.group] = pivot[v][d.group] || { t: 0, c: 0 };
    pivot[v][d.group].t++;
    if (d.status === 'ครบ') pivot[v][d.group].c++;
  });

  const villages = Object.keys(pivot).sort((a, b) => (+a || 999) - (+b || 999));
  if (!villages.length) {
    return `
    <div class="cv-table-card">
      <div class="cv-table-header">
        <div class="cv-table-title">
          <i class="fas fa-map-marked-alt" style="color:#10b981;"></i>
          <span>สรุปความครอบคลุมรายหมู่บ้าน ${qNum ? `(เฉพาะไตรมาส ${qNum})` : '(ภาพรวมทั้งปี)'}</span>
        </div>
      </div>
      <div style="padding:30px; text-align:center; color:#94a3b8;">
        <i class="fas fa-info-circle" style="font-size:24px; margin-bottom:8px; display:block;"></i>
        ไม่พบข้อมูลเด็กในไตรมาสที่เลือก
      </div>
    </div>`;
  }

  const badgeClass = (p, tgt) => {
    tgt = tgt || 90;
    if (p >= tgt) return 'excellent';
    if (p >= tgt - 10) return 'warning';
    return 'danger';
  };

  const cell = (o, tgt) => {
    if (!o || !o.t) return '<td><span class="cv-badge-muted">-</span></td>';
    const p = Math.round(o.c * 10000 / o.t) / 100;
    return `<td>
      <span class="cv-badge ${badgeClass(p, tgt)}">
        ${p}%<span class="cv-badge-gap">(${o.c}/${o.t})</span>
      </span>
    </td>`;
  };

  const totalRow = res.groups.map(g => {
    let t = 0, c = 0;
    villages.forEach(v => {
      const o = pivot[v][g.label];
      if (o) { t += o.t; c += o.c; }
    });
    const p = t ? Math.round(c * 10000 / t) / 100 : 0;
    return `<td><span class="cv-badge ${badgeClass(p, g.targetPct)}">${p}%<span class="cv-badge-gap">(${c}/${t})</span></span></td>`;
  }).join('');

  return `
  <div class="cv-table-card">
    <div class="cv-table-header">
      <div class="cv-table-title">
        <i class="fas fa-map-marked-alt" style="color:#10b981;"></i>
        <span>สรุปความครอบคลุมรายหมู่บ้าน ${qNum ? `(เฉพาะไตรมาส ${qNum})` : '(ภาพรวมทั้งปี)'}</span>
      </div>
      <span class="cv-table-meta">เทียบเกณฑ์กระทรวงสาธารณสุข</span>
    </div>
    <div style="overflow-x:auto;">
      <table class="cv-modern-table">
        <thead>
          <tr>
            <th class="text-start" style="min-width:100px;">หมู่ที่</th>
            ${res.groups.map(g => `<th>${g.label}<br><small style="font-weight:400; text-transform:none; color:#94a3b8; font-size:10px;">เกณฑ์ ${g.targetPct}%</small></th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${villages.map(v => `
            <tr>
              <td class="text-start" style="font-weight:600;">
                <span style="display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:10px; background:linear-gradient(135deg, #f0f0f0, #e8e8e8); color:#0284c7; font-weight:700;">
                  ${v}
                </span>
              </td>
              ${res.groups.map(g => cell(pivot[v][g.label], g.targetPct)).join('')}
            </tr>`).join('')}
          <tr class="total-row">
            <td class="text-start" style="font-weight:700;">รวมทุกหมู่บ้าน</td>
            ${totalRow}
          </tr>
        </tbody>
      </table>
    </div>
  </div>`;
}

/* ============================================================
 *  EXPORT EXCEL — ส่งออกเป็นไฟล์ .xlsx หลาย Sheet
 * ============================================================ */
async function exportCoverageExcel() {
  const res = APP.coverageData;
  if (!res) {
    return Swal.fire('แจ้งเตือน', 'กรุณากด "ประมวลผลข้อมูล" ก่อนส่งออก', 'warning');
  }

  const selQ = document.getElementById('cvQuarter')?.value || '';
  const selQNum = selQ ? parseInt(selQ, 10) : 0;
  const qLabelText = selQNum ? ` (ไตรมาส ${selQNum})` : ' (ทุกไตรมาส)';

  // ✅ Audit Log
  logActivity('EXPORT', 'export',
    `ส่งออก Excel รายงานความครอบคลุม ${res.meta.yearLabel}${qLabelText} ` +
    `(${res.summary?.totalChildren || 0} คน)`);

  showLoading('กำลังสร้างไฟล์ Excel...');

  try {
    // ✅ ใช้ SheetJS สร้างไฟล์ .xlsx
    const wb = XLSX.utils.book_new();

    /* ---------- Sheet 1: สรุปความครอบคลุม ---------- */
    const summaryRows = [
      ['รายงานความครอบคลุมวัคซีน'],
      [res.meta.yearLabel + (selQNum ? ` — ไตรมาส ${selQNum}` : ' — ทุกไตรมาส')],
      ['ออกรายงาน: ' + res.meta.generatedAt],
      [],
      ['ช่วงอายุ', 'เกณฑ์ (%)', 'เป้าหมาย (คน)', 'ครบ (คน)', 'ร้อยละ', 'สถานะ']
    ];

    res.groups.forEach(g => {
      const stat = (selQNum >= 1 && selQNum <= 4 && g.quarters && g.quarters[selQNum - 1])
        ? g.quarters[selQNum - 1]
        : g.total;
      summaryRows.push([
        g.label,
        g.targetPct,
        stat.target,
        stat.complete,
        stat.pct,
        stat.target === 0 ? '-' : (stat.pass ? 'ผ่านเกณฑ์' : 'ต่ำกว่าเกณฑ์')
      ]);
    });

    summaryRows.push([]);
    summaryRows.push(['สรุปเปรียบเทียบรายไตรมาส']);
    summaryRows.push(['ช่วงอายุ', 'ไตรมาส', 'ช่วงวันที่', 'เป้าหมาย', 'ครบ', 'ร้อยละ', 'สถานะ']);

    res.groups.forEach(g => {
      g.quarters.forEach(s => {
        summaryRows.push([
          g.label,
          'Q' + s.q + (s.q === selQNum ? ' (เลือก)' : ''),
          s.start + ' ถึง ' + s.end,
          s.target,
          s.complete,
          s.target ? s.pct : 0,
          s.target === 0 ? '-' : (s.pass ? 'ผ่านเกณฑ์' : 'ขาดอีก ' + s.gap + ' คน')
        ]);
      });
    });

    const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);

    // ✅ กำหนดความกว้างคอลัมน์
    ws1['!cols'] = [
      { wch: 20 }, { wch: 14 }, { wch: 25 },
      { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 18 }
    ];

    XLSX.utils.book_append_sheet(wb, ws1, 'สรุปความครอบคลุม');

    /* ---------- Sheet 2: รายวัคซีน ---------- */
    res.groups.forEach(g => {
      if (!g.vaccines || !g.vaccines.length) return;

      const vacRows = [
        [g.label + ' — รายละเอียดรายวัคซีน' + (selQNum ? ` (เน้นไตรมาส ${selQNum})` : '')],
        ['ออกรายงาน: ' + res.meta.generatedAt],
        [],
        ['วัคซีน', 'เกณฑ์ (%)', 'Q1 (%)', 'Q2 (%)', 'Q3 (%)', 'Q4 (%)']
      ];

      g.vaccines.forEach(v => {
        const tgt = (g.vaccineTargets && g.vaccineTargets[v]) || g.targetPct;
        const row = [v, tgt];
        g.quarters.forEach(s => {
          if (!s.target) {
            row.push('-');
          } else {
            const p = s.byVaccinePct[v];
            row.push(p + '% (' + s.byVaccine[v] + '/' + s.target + ')');
          }
        });
        vacRows.push(row);
      });

      const wsV = XLSX.utils.aoa_to_sheet(vacRows);
      wsV['!cols'] = [
        { wch: 20 }, { wch: 10 },
        { wch: 16 }, { wch: 16 }, { wch: 16 }, { wch: 16 }
      ];

      // ✅ ตั้งชื่อ sheet ให้ไม่ซ้ำ (สูงสุด 31 ตัวอักษร)
      let sheetName = g.label.replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31);
      XLSX.utils.book_append_sheet(wb, wsV, sheetName);
    });

    /* ---------- Sheet 3: สรุปรายหมู่บ้าน ---------- */
    if (res.details && res.details.length > 0) {
      const vilDetails = (selQNum >= 1 && selQNum <= 4)
        ? res.details.filter(d => Number(d.quarter) === selQNum)
        : res.details;

      const pivot = {};
      vilDetails.forEach(d => {
        const v = d.village || '-';
        pivot[v] = pivot[v] || {};
        pivot[v][d.group] = pivot[v][d.group] || { t: 0, c: 0 };
        pivot[v][d.group].t++;
        if (d.status === 'ครบ') pivot[v][d.group].c++;
      });

      const villages = Object.keys(pivot).sort((a, b) => (+a || 999) - (+b || 999));

      const vilRows = [
        ['สรุปความครอบคลุมรายหมู่บ้าน' + (selQNum ? ` (ไตรมาส ${selQNum})` : ' (ภาพรวมทั้งปี)')],
        ['ออกรายงาน: ' + res.meta.generatedAt],
        []
      ];

      // Header
      const header1 = ['หมู่ที่'];
      const header2 = ['เกณฑ์'];
      res.groups.forEach(g => {
        header1.push(g.label);
        header2.push(g.targetPct + '%');
      });
      vilRows.push(header1);
      vilRows.push(header2);

      // ข้อมูลแต่ละหมู่
      villages.forEach(v => {
        const row = ['หมู่ ' + v];
        row.push('-');
        res.groups.forEach(g => {
          const o = pivot[v][g.label];
          if (!o || !o.t) {
            row.push('-');
          } else {
            const p = Math.round(o.c * 10000 / o.t) / 100;
            row.push(p + '% (' + o.c + '/' + o.t + ')');
          }
        });
        vilRows.push(row);
      });

      // Total row
      const totalRow = ['รวมทุกหมู่บ้าน', '-'];
      res.groups.forEach(g => {
        let t = 0, c = 0;
        villages.forEach(v => {
          const o = pivot[v][g.label];
          if (o) { t += o.t; c += o.c; }
        });
        const p = t ? Math.round(c * 10000 / t) / 100 : 0;
        totalRow.push(p + '% (' + c + '/' + t + ')');
      });
      vilRows.push(totalRow);

      const wsVil = XLSX.utils.aoa_to_sheet(vilRows);
      wsVil['!cols'] = [{ wch: 18 }, { wch: 10 }].concat(
        res.groups.map(() => ({ wch: 20 }))
      );

      XLSX.utils.book_append_sheet(wb, wsVil, 'รายหมู่บ้าน');
    }

    /* ---------- ดึงข้อมูลประวัติวัคซีนเพิ่มเติมหากยังไม่สมบูรณ์ ---------- */
    if (res.details && res.details.length > 0 && typeof window.ensureCoverageRawRows === 'function') {
      await window.ensureCoverageRawRows(res.details);
    }

    /* ---------- Sheet 4: รายชื่อเด็กค้างวัคซีน ---------- */
    if (res.details && res.details.length > 0) {
      const rawNc = res.details.filter(d => d.status === 'ไม่ครบ' && (!selQNum || Number(d.quarter) === selQNum));
      const nc = (typeof window.dedupCoverageList === 'function') ? window.dedupCoverageList(rawNc) : rawNc;

      if (nc.length > 0) {
        const ncHeader = ['ลำดับ', 'ช่วงอายุ', 'ไตรมาส', 'เลขประจำตัวประชาชน (CID)', 'ชื่อ-สกุล', 'วันเกิด (ว/ด/ป)', 'หมู่ที่', 'ประเภทอยู่อาศัย (typeArea)', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'สถานะวัคซีน', 'วัคซีนที่ขาด'];
        if (window.VACCINE_EXPORT_COLUMNS) {
          window.VACCINE_EXPORT_COLUMNS.forEach(v => ncHeader.push(v.label));
        }

        const ncRows = [
          ['รายชื่อเด็กที่ยังไม่ครบวัคซีน' + (selQNum ? ` (ไตรมาส ${selQNum})` : '')],
          ['ออกรายงาน: ' + res.meta.generatedAt],
          ['รวม: ' + nc.length + ' คน'],
          [],
          ncHeader
        ];

        nc.forEach((d, idx) => {
          const rowData = [
            idx + 1,
            d.group,
            'Q' + d.quarter,
            d.cid || '-',
            d.name,
            d.dob,
            d.village || '-',
            window.getChildTypeArea ? window.getChildTypeArea(d) : (d.typeArea || d.type || '-'),
            d.hcode || '-',
            getFacilityDisplayName(d.hcode, d.hname) || '-',
            d.status || '-',
            d.missing || '-'
          ];
          if (window.VACCINE_EXPORT_COLUMNS) {
            window.VACCINE_EXPORT_COLUMNS.forEach(v => {
              rowData.push(window.getVaccineValue(d.rawRow || d, v.alts));
            });
          }
          ncRows.push(rowData);
        });

        const wsNc = XLSX.utils.aoa_to_sheet(ncRows);
        const ncCols = [
          { wch: 6 }, { wch: 16 }, { wch: 8 }, { wch: 18 }, { wch: 24 },
          { wch: 14 }, { wch: 10 }, { wch: 22 }, { wch: 15 }, { wch: 24 }, { wch: 12 }, { wch: 30 }
        ];
        if (window.VACCINE_EXPORT_COLUMNS) {
          window.VACCINE_EXPORT_COLUMNS.forEach(() => ncCols.push({ wch: 14 }));
        }
        wsNc['!cols'] = ncCols;

        XLSX.utils.book_append_sheet(wb, wsNc, 'เด็กค้างวัคซีน');
      }
    }

    /* ---------- Sheet 5: รายชื่อเด็กทั้งหมดในรายงานความครอบคลุม ---------- */
    if (res.details && res.details.length > 0) {
      const rawCohort = (selQNum >= 1 && selQNum <= 4)
        ? res.details.filter(d => Number(d.quarter) === selQNum)
        : res.details;
      const allCohortChildren = (typeof window.dedupCoverageList === 'function') ? window.dedupCoverageList(rawCohort) : rawCohort;

      if (allCohortChildren.length > 0) {
        const allChildHeader = ['ลำดับ', 'ช่วงอายุ', 'ไตรมาส', 'เลขประจำตัวประชาชน (CID)', 'ชื่อ-สกุล', 'วันเกิด (ว/ด/ป)', 'หมู่ที่', 'ประเภทอยู่อาศัย (typeArea)', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'สถานะวัคซีน', 'วัคซีนที่ขาด'];
        if (window.VACCINE_EXPORT_COLUMNS) {
          window.VACCINE_EXPORT_COLUMNS.forEach(v => allChildHeader.push(v.label));
        }

        const allChildRows = [
          ['รายงานรายชื่อเด็กในรายงานความครอบคลุมวัคซีน' + (selQNum ? (' (ไตรมาส ' + selQNum + ')') : ' (ภาพรวมทั้งปี)')],
          ['ออกรายงาน: ' + res.meta.generatedAt],
          ['จำนวนเด็กทั้งหมด: ' + allCohortChildren.length + ' คน (ครบ: ' + allCohortChildren.filter(d => d.status === 'ครบ').length + ' คน, ไม่ครบ: ' + allCohortChildren.filter(d => d.status === 'ไม่ครบ').length + ' คน)'],
          [],
          allChildHeader
        ];

        allCohortChildren.forEach((d, idx) => {
          const rowData = [
            idx + 1,
            d.group,
            'Q' + d.quarter,
            d.cid || '-',
            d.name,
            d.dob,
            d.village || '-',
            window.getChildTypeArea ? window.getChildTypeArea(d) : (d.typeArea || d.type || '-'),
            d.hcode || '-',
            getFacilityDisplayName(d.hcode, d.hname) || '-',
            d.status || '-',
            d.missing || '-'
          ];
          if (window.VACCINE_EXPORT_COLUMNS) {
            window.VACCINE_EXPORT_COLUMNS.forEach(v => {
              rowData.push(window.getVaccineValue(d.rawRow || d, v.alts));
            });
          }
          allChildRows.push(rowData);
        });

        const wsAll = XLSX.utils.aoa_to_sheet(allChildRows);
        const allCols = [
          { wch: 6 }, { wch: 16 }, { wch: 8 }, { wch: 18 }, { wch: 24 },
          { wch: 14 }, { wch: 10 }, { wch: 22 }, { wch: 15 }, { wch: 24 }, { wch: 12 }, { wch: 30 }
        ];
        if (window.VACCINE_EXPORT_COLUMNS) {
          window.VACCINE_EXPORT_COLUMNS.forEach(() => allCols.push({ wch: 14 }));
        }
        wsAll['!cols'] = allCols;

        XLSX.utils.book_append_sheet(wb, wsAll, 'รายชื่อเด็กทั้งหมด');
      }
    }

    /* ---------- บันทึกไฟล์ ---------- */
    const qSuffix = selQNum ? ('_Q' + selQNum) : '';
    const fileName = 'ความครอบคลุมวัคซีน_' +
                     res.meta.yearLabel.replace(/\s+/g, '_') + qSuffix + '_' +
                     new Date().toISOString().slice(0, 10) + '.xlsx';

    XLSX.writeFile(wb, fileName);

    hideLoading();

    Swal.fire({
      icon: 'success',
      title: 'ส่งออกสำเร็จ!',
      html: `ไฟล์ <strong>${esc(fileName)}</strong><br>
             <small style="color:#64748b;">มี ${wb.SheetNames.length} Sheet ในไฟล์</small>`,
      timer: 2500,
      showConfirmButton: false
    });

  } catch (error) {
    console.error('exportCoverageExcel error:', error);
    hideLoading();
    Swal.fire('ผิดพลาด', 'ไม่สามารถสร้างไฟล์ Excel ได้: ' + error.message, 'error');
  }
}

/* ============================================================
 *  ส่งออก Excel รายงานความครอบคลุมวัคซีน รายไตรมาส (ตามรูปแบบ สสจ.)
 *  แต่ละ sheet = กลุ่มอายุ 1 ปี / 2 ปี / 3 ปี / 5 ปี
 * ============================================================ */
async function exportCoverageByAgeGroupExcel() {
  var res = APP.coverageData;
  if (!res) {
    return Swal.fire('แจ้งเตือน', 'กรุณากด "ประมวลผลข้อมูล" ก่อนส่งออก', 'warning');
  }

  showLoading('กำลังสร้างไฟล์ Excel รายไตรมาส...');

  try {
    var wb = XLSX.utils.book_new();

    // ป้ายชื่อวัคซีน
    var VAC_DISPLAY = {
      'BCG':          'BCG แรกเกิด',
      'HBV1':         'HBV แรกเกิด',
      'DTP+HB+Hib1':  'DTP 2 เดือน',
      'IPV1':         'IPV 2 เดือน',
      'DTP+HB+Hib2':  'DTP 4 เดือน',
      'IPV2':         'IPV 4 เดือน',
      'DTP+HB+Hib3':  'DTP 6 เดือน',
      'OPV3':         'OPV 6 เดือน',
      'MMR1':         'MMR 9 เดือน',
      'LJE1':         'JE 9 เดือน',
      'DTP4':         'DTP4 18 เดือน',
      'OPV4':         'OPV4 18 เดือน',
      'LJE2':         'JE2 2.5 ปี',
      'MMR2':         'MMR2 2.5 ปี',
      'DTP5':         'DTP5 4 ปี',
      'OPV5':         'OPV5 4 ปี',
      'PCV1':         'PCV 2 เดือน',
      'PCV2':         'PCV 4 เดือน',
      'PCV3':         'PCV (Booster)',
      'Rota1':        'Rota 2 เดือน',
      'Rota2':        'Rota 4 เดือน',
      'Rota3':        'Rota 6 เดือน'
    };

    var Q_LABELS = ['ไตรมาส1', 'ไตรมาส2', 'ไตรมาส3', 'ไตรมาส4'];

    // ชื่อหน่วยบริการ
    var unitName = 'รวมทั้งหมด';
    try {
      var hEl = document.getElementById('cvHcodeSelect');
      if (hEl && hEl.selectedOptions && hEl.selectedOptions[0]) {
        var txt = hEl.selectedOptions[0].text;
        if (txt && txt !== '-- ทั้งหมด --') unitName = txt;
      } else {
        var hEl2 = document.getElementById('cvHcode');
        if (hEl2 && hEl2.value && hEl2.value !== 'ทั้งหมด') unitName = hEl2.value;
      }
    } catch(e) {}

    // สร้าง sheet ต่อกลุ่มอายุ
    res.groups.forEach(function(g) {
      var vacs = g.vaccines || [];
      if (!vacs.length) return;
      var nVac = vacs.length;

      // แถวหัวตาราง 3 ชั้น
      var row1 = ['หน่วยบริการ'];
      var row2 = [''];
      var row3 = [''];

      // กลุ่ม "รวม"
      row1.push('รวม');
      row2.push('รวมทั้งปี');
      row3.push('เป้าหมาย');
      vacs.forEach(function(v) {
        row1.push('', '');
        row2.push(VAC_DISPLAY[v] || v, '');
        row3.push('จำนวน', '%');
      });

      // Q1-Q4
      Q_LABELS.forEach(function(ql) {
        row1.push(ql);
        row2.push('');
        row3.push('เป้าหมาย');
        vacs.forEach(function(v) {
          row1.push('', '');
          row2.push(VAC_DISPLAY[v] || v, '');
          row3.push('จำนวน', '%');
        });
      });

      // แถวข้อมูล
      var dataRow = [unitName];
      var tot = g.total;
      dataRow.push(tot.target);
      vacs.forEach(function(v) {
        dataRow.push(tot.byVaccine[v] || 0, tot.byVaccinePct[v] || 0);
      });
      g.quarters.forEach(function(qs) {
        dataRow.push(qs.target);
        vacs.forEach(function(v) {
          dataRow.push(qs.byVaccine[v] || 0, qs.byVaccinePct[v] || 0);
        });
      });

      // สร้างตาราง
      var wsData = [
        [g.label + ' — ' + res.meta.yearLabel],
        ['ออกรายงาน: ' + res.meta.generatedAt],
        [],
        row1,
        row2,
        row3,
        dataRow
      ];

      var ws = XLSX.utils.aoa_to_sheet(wsData);

      // กำหนดความกว้างคอลัมน์
      var cols = [{ wch: 28 }];
      for (var i = 0; i < 5; i++) {
        cols.push({ wch: 10 });
        vacs.forEach(function() { cols.push({ wch: 12 }, { wch: 8 }); });
      }
      ws['!cols'] = cols;

      var sheetName = g.label.replace(/[\\\/\?\*\[\]:]/g, '').slice(0, 31);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
    });

    // Sheet สรุปภาพรวม
    var sumRows = [
      ['สรุปความครอบคลุมวัคซีนรายไตรมาส'],
      [res.meta.yearLabel],
      ['ออกรายงาน: ' + res.meta.generatedAt],
      [],
      ['กลุ่มอายุ', 'เกณฑ์ (%)', 'รวม (เป้า)', 'รวม (ครบ)', 'รวม (%)', 'Q1 เป้า', 'Q1 ครบ', 'Q1 %', 'Q2 เป้า', 'Q2 ครบ', 'Q2 %', 'Q3 เป้า', 'Q3 ครบ', 'Q3 %', 'Q4 เป้า', 'Q4 ครบ', 'Q4 %']
    ];
    res.groups.forEach(function(g) {
      var r = [g.label, g.targetPct + '%', g.total.target, g.total.complete, g.total.pct + '%'];
      g.quarters.forEach(function(qs) {
        r.push(qs.target, qs.complete, qs.pct + '%');
      });
      sumRows.push(r);
    });

    var wsSummary = XLSX.utils.aoa_to_sheet(sumRows);
    wsSummary['!cols'] = [
      { wch: 20 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 10 },
      { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 },
      { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }
    ];
    XLSX.utils.book_append_sheet(wb, wsSummary, 'สรุปรายไตรมาส');

    var fileName = 'ความครอบคลุมวัคซีนรายไตรมาส_' +
                   res.meta.yearLabel.replace(/\s+/g, '_') + '_' +
                   new Date().toISOString().slice(0, 10) + '.xlsx';

    XLSX.writeFile(wb, fileName);
    hideLoading();

    Swal.fire({
      icon: 'success',
      title: 'ส่งออกสำเร็จ!',
      html: '<span>ไฟล์ <strong>' + esc(fileName) + '</strong></span><br><small style="color:#64748b;">มี ' + wb.SheetNames.length + ' Sheet (1 Sheet ต่อกลุ่มอายุ + สรุป)</small>',
      timer: 3000,
      showConfirmButton: false
    });

  } catch (err) {
    console.error('exportCoverageByAgeGroupExcel error:', err);
    hideLoading();
    Swal.fire('ผิดพลาด', 'ไม่สามารถสร้างไฟล์ได้: ' + err.message, 'error');
  }
}

/* ============================================================
 *  ส่งออก Excel เฉพาะหน้ารายชื่อเด็ก ในรายงานความครอบคลุมวัคซีน
 * ============================================================ */
window.exportCoverageChildrenExcel = async function() {
    const res = APP.coverageData;
    if (!res || !res.details || res.details.length === 0) {
        Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลรายชื่อเด็กสำหรับส่งออก', 'info');
        return;
    }

    const qEl = document.getElementById('cvQuarter');
    const selQNum = qEl && qEl.value ? parseInt(qEl.value, 10) : 0;
    const qSuffix = selQNum ? ('_Q' + selQNum) : '';

    showLoading('กำลังสร้างไฟล์ Excel...');

    try {
        if (typeof window.ensureCoverageRawRows === 'function') {
            await window.ensureCoverageRawRows(res.details);
        }

        const wb = XLSX.utils.book_new();
        const today = new Date();
        const thaiDateStr = today.getDate() + '/' + (today.getMonth() + 1) + '/' + (today.getFullYear() + 543);

        const ncHeader = ['ลำดับ', 'ช่วงอายุ', 'ไตรมาส', 'เลขประจำตัวประชาชน (CID)', 'ชื่อ-สกุล', 'วันเกิด (ว/ด/ป)', 'หมู่ที่', 'ประเภทอยู่อาศัย (typeArea)', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'สถานะวัคซีน', 'วัคซีนที่ขาด'];
        if (window.VACCINE_EXPORT_COLUMNS) {
            window.VACCINE_EXPORT_COLUMNS.forEach(v => ncHeader.push(v.label));
        }

        // 1. เด็กค้างวัคซีน
        const rawNc = res.details.filter(d => d.status === 'ไม่ครบ' && (!selQNum || Number(d.quarter) === selQNum));
        const nc = (typeof window.dedupCoverageList === 'function') ? window.dedupCoverageList(rawNc) : rawNc;
        const ncRows = [
            ['รายงานรายชื่อเด็กที่ยังไม่ครบวัคซีน — ความครอบคลุมวัคซีน'],
            [res.meta.yearLabel + (selQNum ? (' — ไตรมาส ' + selQNum) : ' — ทุกไตรมาส')],
            ['วันที่ออกรายงาน: ' + thaiDateStr + ' | จำนวนเด็กค้างวัคซีน: ' + nc.length + ' คน'],
            [],
            ncHeader
        ];
        nc.forEach((d, idx) => {
            const rowData = [
                idx + 1,
                d.group,
                'Q' + d.quarter,
                d.cid || '-',
                d.name,
                d.dob,
                d.village || '-',
                window.getChildTypeArea ? window.getChildTypeArea(d) : (d.typeArea || d.type || '-'),
                d.hcode || '-',
                getFacilityDisplayName(d.hcode, d.hname) || '-',
                d.status || '-',
                d.missing || '-'
            ];
            if (window.VACCINE_EXPORT_COLUMNS) {
                window.VACCINE_EXPORT_COLUMNS.forEach(v => {
                    rowData.push(window.getVaccineValue(d.rawRow || d, v.alts));
                });
            }
            ncRows.push(rowData);
        });
        const wsNc = XLSX.utils.aoa_to_sheet(ncRows);
        const ncCols = [
            { wch: 6 }, { wch: 16 }, { wch: 8 }, { wch: 18 }, { wch: 24 },
            { wch: 14 }, { wch: 10 }, { wch: 22 }, { wch: 15 }, { wch: 24 }, { wch: 12 }, { wch: 30 }
        ];
        if (window.VACCINE_EXPORT_COLUMNS) {
            window.VACCINE_EXPORT_COLUMNS.forEach(() => ncCols.push({ wch: 14 }));
        }
        wsNc['!cols'] = ncCols;
        XLSX.utils.book_append_sheet(wb, wsNc, 'เด็กค้างวัคซีน');

        // 2. เด็กทั้งหมด
        const rawAll = res.details.filter(d => (!selQNum || Number(d.quarter) === selQNum));
        const allChildren = (typeof window.dedupCoverageList === 'function') ? window.dedupCoverageList(rawAll) : rawAll;
        const allRows = [
            ['รายงานรายชื่อเด็กทั้งหมด — ความครอบคลุมวัคซีน'],
            [res.meta.yearLabel + (selQNum ? (' — ไตรมาส ' + selQNum) : ' — ทุกไตรมาส')],
            ['วันที่ออกรายงาน: ' + thaiDateStr + ' | จำนวนเด็กทั้งหมด: ' + allChildren.length + ' คน (ครบ: ' + allChildren.filter(x => x.status === 'ครบ').length + ' คน, ไม่ครบ: ' + allChildren.filter(x => x.status === 'ไม่ครบ').length + ' คน)'],
            [],
            ncHeader
        ];
        allChildren.forEach((d, idx) => {
            const rowData = [
                idx + 1,
                d.group,
                'Q' + d.quarter,
                d.cid || '-',
                d.name,
                d.dob,
                d.village || '-',
                window.getChildTypeArea ? window.getChildTypeArea(d) : (d.typeArea || d.type || '-'),
                d.hcode || '-',
                getFacilityDisplayName(d.hcode, d.hname) || '-',
                d.status || '-',
                d.missing || '-'
            ];
            if (window.VACCINE_EXPORT_COLUMNS) {
                window.VACCINE_EXPORT_COLUMNS.forEach(v => {
                    rowData.push(window.getVaccineValue(d.rawRow || d, v.alts));
                });
            }
            allRows.push(rowData);
        });
        const wsAll = XLSX.utils.aoa_to_sheet(allRows);
        const allCols = [
            { wch: 6 }, { wch: 16 }, { wch: 8 }, { wch: 18 }, { wch: 24 },
            { wch: 14 }, { wch: 10 }, { wch: 22 }, { wch: 15 }, { wch: 24 }, { wch: 12 }, { wch: 30 }
        ];
        if (window.VACCINE_EXPORT_COLUMNS) {
            window.VACCINE_EXPORT_COLUMNS.forEach(() => allCols.push({ wch: 14 }));
        }
        wsAll['!cols'] = allCols;
        XLSX.utils.book_append_sheet(wb, wsAll, 'รายชื่อเด็กทั้งหมด');

        const fileName = 'ความครอบคลุมวัคซีน_รายชื่อเด็ก_' +
            res.meta.yearLabel.replace(/\s+/g, '_') + qSuffix + '_' +
            new Date().toISOString().slice(0, 10) + '.xlsx';

        XLSX.writeFile(wb, fileName);
        hideLoading();

        Swal.fire({
            icon: 'success',
            title: 'ส่งออกสำเร็จ!',
            html: '<div style="font-family:Kanit; font-size:14px;"><p>ไฟล์: <strong>' + esc(fileName) + '</strong></p><p style="color:#64748b; font-size:13px; margin-top:8px;">จำนวนเด็กทั้งหมด ' + allChildren.length + ' คน (ไม่ครบ ' + nc.length + ' คน) พร้อมประวัติวัคซีนครบถ้วน</p></div>',
            timer: 3000,
            showConfirmButton: false
        });
    } catch (err) {
        hideLoading();
        console.error('exportCoverageChildrenExcel error:', err);
        Swal.fire('ข้อผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
};
async function sendCoverageTG() {
  const res = APP.coverageData;
  if (!res) {
    return Swal.fire('แจ้งเตือน', 'กรุณากด "ประมวลผลข้อมูล" ก่อนส่ง Telegram', 'warning');
  }

  const u = APP.currentUser || {};
  const isSpecialOfficer = isSpecialOfficerUser();
  const canSelectFacility = (isAdminAmpurUser() || isSpecialOfficer);

  let selectedHcode = '';
  const facilityEl = document.getElementById('cvFacility');
  if (facilityEl && canSelectFacility) {
    selectedHcode = facilityEl.value || '';
  } else {
    selectedHcode = u.hcode || '';
  }

  const currentQ = document.getElementById('cvQuarter')?.value || '';
  const r = await Swal.fire({
    title: 'ส่งรายงานไป Telegram',
    html: `
      <div style="text-align:left; font-family:Kanit; font-size:14px;">
        <label style="font-weight:600; display:block; margin-bottom:6px;">ไตรมาสที่ต้องการส่ง:</label>
        <select id="tgQuarter" style="width:100%; padding:8px 12px; border-radius:8px; border:1px solid #e2e8f0;">
          <option value="" ${currentQ === '' ? 'selected' : ''}>-- สรุปทุกไตรมาส --</option>
          <option value="1" ${currentQ === '1' ? 'selected' : ''}>ไตรมาส 1</option>
          <option value="2" ${currentQ === '2' ? 'selected' : ''}>ไตรมาส 2</option>
          <option value="3" ${currentQ === '3' ? 'selected' : ''}>ไตรมาส 3</option>
          <option value="4" ${currentQ === '4' ? 'selected' : ''}>ไตรมาส 4</option>
        </select>
      </div>`,
    showCancelButton: true,
    confirmButtonText: '<i class="fab fa-telegram"></i> ส่งเลย',
    cancelButtonText: 'ยกเลิก',
    confirmButtonColor: '#0ea5e9',
    preConfirm: () => {
      return document.getElementById('tgQuarter').value;
    }
  });

  if (!r.isConfirmed) return;

  showLoading('กำลังส่งไป Telegram...');
  try {
    const apiRes = await callGAS('sendCoverageToTelegram', [{
      year: +document.getElementById('cvYear').value,
      yearType: document.getElementById('cvYearType').value,
      village: document.getElementById('cvVillage').value.trim(),
      hcode: selectedHcode,
      quarter: r.value ? +r.value : null
    }]);

    hideLoading();
    if (apiRes && apiRes.success) {
      Swal.fire({
        icon: 'success',
        title: 'ส่งสำเร็จ!',
        text: 'ข้อความถูกส่งไปที่ Telegram แล้ว',
        timer: 2000,
        showConfirmButton: false
      });
    } else {
      Swal.fire('ผิดพลาด', (apiRes && apiRes.message) || 'ส่งไม่สำเร็จ', 'error');
    }
  } catch (e) {
    hideLoading();
    Swal.fire('ผิดพลาด', e.message, 'error');
  }
}

/* ============================================================
 *  สลับมุมมอง: รายไตรมาสปีเดียว <-> เทียบย้อนหลังหลายปี
 * ============================================================ */
async function toggleTrendView() {
  const box = document.getElementById('cvTrend');
  const main = document.getElementById('cvTables');
  const chartCard = document.querySelector('.cv-chart-card'); // ✅ แก้ให้ตรงกับ class ใหม่

  if (!box || !main || !chartCard) {
    console.error('toggleTrendView: ไม่พบ element ที่ต้องการ', { box, main, chartCard });
    Swal.fire('ผิดพลาด', 'ไม่พบ element ที่ต้องการ กรุณารีเฟรชหน้า', 'error');
    return;
  }

  // toggle กลับมุมมองปกติ
  if (box.style.display === 'block') {
    box.style.display = 'none';
    main.style.display = '';
    chartCard.style.display = '';
    return;
  }

  main.style.display = 'none';
  chartCard.style.display = 'none';
  box.style.display = 'block';
  box.innerHTML = `
    <div style="text-align:center; padding:60px 20px; color:#94a3b8;">
      <div style="width:44px; height:44px; border:4px solid #e2e8f0; border-top-color:#0284c7; border-radius:50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px;"></div>
      <div style="font-size:15px; font-weight:500;">กำลังประมวลผลข้อมูลย้อนหลัง...</div>
      <div style="font-size:13px; margin-top:6px;">กรุณารอสักครู่</div>
    </div>`;

  const u = APP.currentUser || {};

  
  // ✅ ตรวจสอบสิทธิ์การเลือกสถานพยาบาล
  const isSpecialOfficer = isSpecialOfficerUser();
  const canSelectFacility = (isAdminAmpurUser() || isSpecialOfficer);

  let selectedHcode = '';
  const facilityEl = document.getElementById('cvFacility');
  if (facilityEl && canSelectFacility) {
    selectedHcode = facilityEl.value || '';
  } else {
    selectedHcode = u.hcode || '';
  }

  try {
    const res = await callGAS('getCoverageTrend', [{
      endYear: +document.getElementById('cvYear').value,
      years: 3,
      yearType: document.getElementById('cvYearType').value,
      village: document.getElementById('cvVillage').value.trim(),
      hcode: selectedHcode,
      role: u.role,
      userHcode: u.hcode,
      userVillage: u.village
    }]);

    if (!res || !res.success) {
      box.innerHTML = `
        <div class="cv-table-card" style="border-left:4px solid #ef4444;">
          <div style="display:flex; align-items:center; gap:12px; color:#b91c1c;">
            <i class="fas fa-exclamation-triangle" style="font-size:24px;"></i>
            <div>
              <div style="font-weight:600; margin-bottom:4px;">ไม่สามารถโหลดข้อมูลย้อนหลังได้</div>
              <div style="font-size:13px; color:#64748b;">${(res && res.message) || 'ไม่ทราบสาเหตุ'}</div>
            </div>
          </div>
          <button class="cv-btn cv-btn-outline" onclick="toggleTrendView()" style="margin-top:16px;">
            <i class="fas fa-arrow-left"></i> กลับมุมมองรายไตรมาส
          </button>
        </div>`;
      return;
    }

    APP.trendData = res;
    renderCoverageTrend(res);

  } catch (err) {
    console.error('toggleTrendView error:', err);
    box.innerHTML = `
      <div class="cv-table-card" style="border-left:4px solid #ef4444;">
        <div style="color:#b91c1c;">
          <div style="font-weight:600; margin-bottom:4px;"><i class="fas fa-exclamation-triangle"></i> เกิดข้อผิดพลาด</div>
          <div style="font-size:13px; color:#64748b;">${err.message}</div>
        </div>
        <button class="cv-btn cv-btn-outline" onclick="toggleTrendView()" style="margin-top:16px;">
          <i class="fas fa-arrow-left"></i> กลับมุมมองรายไตรมาส
        </button>
      </div>`;
  }
}

function renderCoverageTrend(res) {
  const box = document.getElementById('cvTrend');
  const color = (p, t) => p >= t ? '#10b981' : (p >= t - 10 ? '#f59e0b' : '#ef4444');
  const badgeClass = (p, t) => {
    t = t || 90;
    if (p >= t) return 'excellent';
    if (p >= t - 10) return 'warning';
    return 'danger';
  };
  const arrow = (d) => {
    if (d === null || d === undefined) return '<span style="color:#94a3b8; font-size:13px;">-</span>';
    if (d > 0) return `<span style="color:#10b981; font-weight:700; font-size:12px;">▲ +${d}%</span>`;
    if (d < 0) return `<span style="color:#ef4444; font-weight:700; font-size:12px;">▼ ${d}%</span>`;
    return '<span style="color:#94a3b8; font-weight:600; font-size:12px;">● 0%</span>';
  };
  const trendInfo = {
    up:   { icon: 'fa-arrow-trend-up',   color: '#10b981', label: 'ดีขึ้น' },
    down: { icon: 'fa-arrow-trend-down', color: '#ef4444', label: 'ลดลง' },
    flat: { icon: 'fa-minus',            color: '#94a3b8', label: 'ทรงตัว' }
  };

  let html = `
  <!-- ปุ่มกลับ -->
  <div style="margin-bottom:20px;">
    <button class="cv-btn cv-btn-outline" onclick="toggleTrendView()">
      <i class="fas fa-arrow-left"></i> กลับมุมมองรายไตรมาส
    </button>
  </div>

  <!-- Stat Cards แนวโน้ม -->
  <div class="cv-stat-grid">
    ${res.groups.map(g => {
      const last = g.years[g.years.length - 1] || {};
      const tInfo = trendInfo[g.trend] || trendInfo.flat;
      const c = color(last.pct || 0, g.targetPct);
      return `
      <div class="cv-stat-card" style="--card-accent: ${c};">
        <div class="cv-stat-header">
          <div class="cv-stat-title">
            <i class="fas fa-chart-line"></i>
            <span>${g.label}</span>
          </div>
          <span class="cv-stat-badge">เกณฑ์ ${g.targetPct}%</span>
        </div>
        <div class="cv-stat-value">
          <span class="cv-stat-number">${last.pct || 0}%</span>
          <span class="cv-stat-sub">(${last.complete || 0}/${last.target || 0})</span>
        </div>
        <div class="cv-stat-footer" style="background:${tInfo.color}15; color:${tInfo.color};">
          <i class="fas ${tInfo.icon}"></i>
          ${tInfo.label} ${g.change > 0 ? '+' : ''}${g.change}% ใน ${res.meta.years.length} ปี
        </div>
      </div>`;
    }).join('')}
  </div>

  <!-- กราฟเส้นแนวโน้ม -->
  <div class="cv-chart-card">
    <div class="cv-chart-header">
      <div class="cv-chart-title">
        <i class="fas fa-chart-line"></i>
        <span>แนวโน้มความครอบคลุมย้อนหลัง ${res.meta.years.length} ปี</span>
      </div>
      <span class="cv-table-meta">${res.meta.generatedAt}</span>
    </div>
    <div class="cv-chart-container" style="height:340px;">
      <canvas id="cvTrendChart"></canvas>
    </div>
  </div>

  <!-- ตารางเปรียบเทียบ -->
  <div class="cv-table-card">
    <div class="cv-table-header">
      <div class="cv-table-title">
        <i class="fas fa-table"></i>
        <span>เปรียบเทียบย้อนหลัง ${res.meta.years.length} ปี</span>
      </div>
    </div>
    <div style="overflow-x:auto;">
      <table class="cv-modern-table">
        <thead>
          <tr>
            <th rowspan="2" class="text-start" style="vertical-align:middle; min-width:130px;">ช่วงอายุ</th>
            <th rowspan="2" style="vertical-align:middle;">เกณฑ์</th>
            ${res.meta.yearLabels.map(l => `<th colspan="2" style="background: linear-gradient(180deg, #f8fafc 0%, #f0f0f0 100%);">${l}</th>`).join('')}
            <th rowspan="2" style="vertical-align:middle; background:#fffbeb;">แนวโน้ม</th>
          </tr>
          <tr>
            ${res.meta.yearLabels.map(() => '<th>%</th><th>เทียบปีก่อน</th>').join('')}
          </tr>
        </thead>
        <tbody>
          ${res.groups.map(g => `
            <tr>
              <td class="text-start" style="font-weight:600;">${g.label}</td>
              <td><span class="cv-badge-target">${g.targetPct}%</span></td>
              ${g.years.map(y => `
                <td>
                  <span class="cv-badge ${badgeClass(y.pct, g.targetPct)}">${y.pct}%</span>
                  <div style="font-size:10px; color:#94a3b8; margin-top:4px;">${y.complete}/${y.target}</div>
                </td>
                <td>${arrow(y.diff)}</td>`).join('')}
              <td>
                ${(() => {
                  const tInfo = trendInfo[g.trend] || trendInfo.flat;
                  return `<div style="display:flex; flex-direction:column; align-items:center; gap:2px;">
                    <i class="fas ${tInfo.icon}" style="color:${tInfo.color}; font-size:16px;"></i>
                    <span style="font-size:11px; color:${tInfo.color}; font-weight:700;">${g.change > 0 ? '+' : ''}${g.change}%</span>
                  </div>`;
                })()}
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>`;


  /* ============================================================
   *  ส่วนที่ 4 : ตารางแยกรายวัคซีน
   * ============================================================ */
  res.groups.forEach(g => {
    html += `
    <div class="cv-table-card">
      <div class="cv-table-header">
        <div class="cv-table-title">
          <i class="fas fa-layer-group"></i>
          <span>${g.label} — รายไตรมาสเทียบข้ามปี</span>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table class="cv-modern-table">
          <thead>
            <tr>
              <th class="text-start">ปี</th>
              <th>Q1</th>
              <th>Q2</th>
              <th>Q3</th>
              <th>Q4</th>
              <th style="background:#fffbeb;">รวมทั้งปี</th>
            </tr>
          </thead>
          <tbody>
            ${g.quarters.map((row, i) => `
              <tr>
                <td class="text-start" style="font-weight:600;">${res.meta.yearLabels[i]}</td>
                ${row.data.map(d => `
                  <td>
                    ${d.target
                      ? `<span class="cv-badge ${badgeClass(d.pct, g.targetPct)}">${d.pct}%<span class="cv-badge-gap">(${d.complete}/${d.target})</span></span>`
                      : '<span class="cv-badge-muted">-</span>'}
                  </td>`).join('')}
                <td><span class="cv-badge ${badgeClass(g.years[i].pct, g.targetPct)}" style="font-size:14px;">${g.years[i].pct}%</span></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
  });

  box.innerHTML = html;


  // วาดกราฟเส้นแนวโน้ม
  if (APP.charts && APP.charts.cvTrendChart) APP.charts.cvTrendChart.destroy();
  if (!APP.charts) APP.charts = {};

  const lineColors = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6'];
  const ctxTrend = document.getElementById('cvTrendChart');

  if (ctxTrend) {
    APP.charts.cvTrendChart = new Chart(ctxTrend, {
      data: {
        labels: res.meta.yearLabels,
        datasets: [
          ...res.groups.map((g, i) => ({
            type: 'line',
            label: g.label,
            data: g.years.map(y => y.pct),
            borderColor: lineColors[i % lineColors.length],
            backgroundColor: lineColors[i % lineColors.length] + '20',
            borderWidth: 3,
            tension: 0.35,
            pointRadius: 6,
            pointHoverRadius: 9,
            pointBackgroundColor: '#fff',
            pointBorderColor: lineColors[i % lineColors.length],
            pointBorderWidth: 3,
            fill: false
          })),
          {
            type: 'line',
            label: 'เกณฑ์ 90%',
            data: res.meta.yearLabels.map(() => 90),
            borderColor: '#ef4444',
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 0,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 14, boxHeight: 14, padding: 16,
              font: { size: 12, family: 'Kanit' },
              usePointStyle: true, pointStyle: 'circle'
            }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            titleFont: { size: 13, weight: 'bold', family: 'Kanit' },
            bodyFont: { size: 12, family: 'Kanit' },
            padding: 12,
            cornerRadius: 10,
            callbacks: {
              afterLabel: (ctx) => {
                const g = res.groups[ctx.datasetIndex];
                if (!g) return '';
                const y = g.years[ctx.dataIndex];
                if (!y) return '';
                return ` ครบ: ${y.complete}/${y.target} คน`;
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
            ticks: { font: { family: 'Kanit', size: 13, weight: '600' }, color: '#475569' }
          }
        }
      }
    });
  }
}

/* ============================================================
 *  ✅ สรุปตามช่วงอายุ — Stat Cards แบบใหม่
 *  ใช้ class .public-stat-card ที่มีอยู่แล้ว
 *  ============================================================ */
function renderPublicAgeSummaryCards(ageGroups) {
    const container = document.getElementById('publicAgeStatsGrid');
    let list = Array.isArray(ageGroups) ? ageGroups : [];
    if (!Array.isArray(ageGroups) && typeof ageGroups === 'object' && ageGroups !== null) {
        const keyMap = { '1 ปี': 'y1', '2 ปี': 'y2', '3 ปี': 'y3', '5 ปี': 'y5' };
        list = Object.keys(ageGroups).map(k => ({
            key: keyMap[k] || 'y1',
            label: 'อายุ ' + k,
            total: ageGroups[k].target || 0,
            complete: ageGroups[k].complete || 0,
            rate: ageGroups[k].rate || 0,
            target: 90
        }));
    }
    if (list.length === 0) {
        container.innerHTML = '<div style="text-align:center; padding:40px; color:#94a3b8;">ยังไม่มีข้อมูล</div>';
        return;
    }

    // ✅ ไอคอนและสีตามช่วงอายุ
    const styles = {
        'y1': { icon: 'fa-baby',              accent: '#0284c7', soft: '#f0f0f0' },
        'y2': { icon: 'fa-child',             accent: '#0ea5e9', soft: '#e0f2fe' },
        'y3': { icon: 'fa-child-reaching',    accent: '#f59e0b', soft: '#fef3c7' },
        'y5': { icon: 'fa-user-graduate',     accent: '#8b5cf6', soft: '#ede9fe' }
    };


    // ✅ เกณฑ์ตามกระทรวง
    const defaultTargets = { 'y1': 90, 'y2': 90, 'y3': 95, 'y5': 90 };

    container.innerHTML = list.map(g => {
        const s = styles[g.key] || styles.y1;
        const target = g.target || defaultTargets[g.key] || 90;
        const isEmpty = g.total === 0;
        const isPass = g.rate >= target;
        const gap = Math.max(0, Math.ceil(target * g.total / 100) - g.complete);


        // ✅ เลือกสีของตัวเลขตามสถานะ
        let valueColor = s.accent;
        if (!isEmpty) {
            valueColor = isPass ? '#10b981' : (g.rate >= target - 10 ? '#f59e0b' : '#ef4444');
        }

        return `
            <div class="public-stat-card" style="--accent: ${valueColor}; --accent-soft: ${s.soft};">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:14px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div class="public-stat-icon" style="margin-bottom:0; width:40px; height:40px; font-size:18px;">
                            <i class="fas ${s.icon}"></i>
                        </div>
                        <div style="font-size:14px; font-weight:700; color:#0f172a;">
                            ${esc(g.label)}
                        </div>
                    </div>
                    <span style="display:inline-flex; align-items:center; padding:3px 10px; border-radius:20px;
                                 background:#f1f5f9; color:#64748b; font-size:11px; font-weight:600;
                                 white-space:nowrap;">
                        เกณฑ์ ${target}%
                    </span>
                </div>

                <div class="public-stat-value" style="color:${valueColor}; margin-bottom:6px;">
                    <span style="font-size:34px; font-weight:700; letter-spacing:-1.5px; line-height:1;">
                        ${g.rate}
                    </span>
                    <span class="unit" style="font-size:13px; color:#94a3b8;">%</span>
                </div>

                <div style="font-size:12px; color:#64748b; margin-bottom:12px;">
                    ครบเกณฑ์ <strong style="color:#334155;">${g.complete}</strong> 
                    จาก <strong style="color:#334155;">${g.total}</strong> คน
                </div>

                ${isEmpty
                    ? `<div style="padding:8px 12px; border-radius:8px; text-align:center;
                                   background:#f1f5f9; color:#64748b; font-size:12px; font-weight:600;">
                          <i class="fas fa-minus-circle"></i> ไม่มีกลุ่มเป้าหมาย
                       </div>`
                    : (isPass
                        ? `<div style="padding:8px 12px; border-radius:8px; text-align:center;
                                       background:#ecfdf5; color:#047857; font-size:12px; font-weight:600;">
                              <i class="fas fa-check-circle"></i> ผ่านเกณฑ์มาตรฐาน
                           </div>`
                        : `<div style="padding:8px 12px; border-radius:8px; text-align:center;
                                       background:#fef2f2; color:#b91c1c; font-size:12px; font-weight:600;">
                              <i class="fas fa-exclamation-circle"></i> ขาดอีก ${gap} คน
                           </div>`)}
            </div>
        `;
    }).join('');
}

