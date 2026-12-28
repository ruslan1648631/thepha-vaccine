/* ============================================================================
 * VCC Thepha — Modern Features Module (js/vcc-modern-features.js)
 * 1. Dark Mode & Font Size Accessibility
 * 2. Offline-Ready Tracking Queue (Field Mode สำหรับ อสม./เจ้าหน้าที่)
 * 3. Smart Data Quality Check
 * 4. 30-Day Vaccine Demand Forecast (RPC-first with client fallback)
 * 5. Proactive Tomorrow Appointment Reminder Summary
 * ============================================================================ */
(function () {
  'use strict';

  const OFFLINE_QUEUE_KEY = 'vcc_offline_tracking_queue_v1';
  const DARK_MODE_KEY = 'vcc_theme_dark_v1';
  const FONT_SCALE_KEY = 'vcc_font_scale_v1';

  /* --------------------------------------------------------------------------
   * 1. DARK MODE & FONT ACCESSIBILITY
   * -------------------------------------------------------------------------- */
  function applySavedAppearance() {
    try {
      if (localStorage.getItem(DARK_MODE_KEY) === '1') {
        document.body.classList.add('vcc-dark');
      }
      const scale = parseFloat(localStorage.getItem(FONT_SCALE_KEY) || '1');
      if (!isNaN(scale) && scale >= 0.85 && scale <= 1.25) {
        document.documentElement.style.fontSize = (scale * 100).toFixed(0) + '%';
      }
    } catch (e) {}
  }

  window.toggleVccDarkMode = function () {
    const isDark = document.body.classList.toggle('vcc-dark');
    try { localStorage.setItem(DARK_MODE_KEY, isDark ? '1' : '0'); } catch (e) {}
    const btn = document.getElementById('vccDarkBtn');
    if (btn) btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  };

  window.adjustVccFontScale = function (delta) {
    let cur = 1;
    try { cur = parseFloat(localStorage.getItem(FONT_SCALE_KEY) || '1') || 1; } catch (e) {}
    const next = delta === 0 ? 1 : Math.min(1.2, Math.max(0.9, Math.round((cur + delta) * 20) / 20));
    document.documentElement.style.fontSize = (next * 100).toFixed(0) + '%';
    try { localStorage.setItem(FONT_SCALE_KEY, String(next)); } catch (e) {}
  };

  function injectTopBarControls() {
    const topBar = document.querySelector('.top-bar');
    if (!topBar || document.getElementById('vccModernTopControls')) return;
    const isDark = document.body.classList.contains('vcc-dark');
    const wrap = document.createElement('div');
    wrap.id = 'vccModernTopControls';
    wrap.style.cssText = 'display:inline-flex; align-items:center; gap:6px; margin-left:auto;';
    wrap.innerHTML = `
      <button type="button" onclick="adjustVccFontScale(-0.05)" title="ลดขนาดตัวอักษร"
              style="padding:5px 8px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-family:Kanit,sans-serif; font-size:12px; font-weight:600; cursor:pointer;">ก-</button>
      <button type="button" onclick="adjustVccFontScale(0.05)" title="เพิ่มขนาดตัวอักษร"
              style="padding:5px 8px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#334155; font-family:Kanit,sans-serif; font-size:12px; font-weight:600; cursor:pointer;">ก+</button>
      <button type="button" id="vccDarkBtn" onclick="toggleVccDarkMode()" title="สลับโหมดกลางคืน (Dark Mode)"
              style="padding:5px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#fff; color:#0F4C81; font-size:13px; cursor:pointer;">
        <i class="fas ${isDark ? 'fa-sun' : 'fa-moon'}"></i>
      </button>
    `;
    topBar.appendChild(wrap);
  }

  /* --------------------------------------------------------------------------
   * 2. OFFLINE-READY TRACKING QUEUE (สำหรับ อสม. / ลงพื้นที่)
   * -------------------------------------------------------------------------- */
  function getOfflineQueue() {
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveOfflineQueue(arr) {
    try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(arr || [])); } catch (e) {}
    renderOfflineQueueBanner();
  }

  window.queueOfflineTracking = function (record) {
    const q = getOfflineQueue();
    q.push(Object.assign({ queuedAt: new Date().toISOString() }, record));
    saveOfflineQueue(q);
  };

  window.renderOfflineQueueBanner = function () {
    let banner = document.getElementById('vccOfflineBanner');
    const q = getOfflineQueue();
    const isOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
    if (!isOffline && q.length === 0) {
      if (banner) banner.remove();
      return;
    }
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'vccOfflineBanner';
      banner.style.cssText = 'position:fixed; bottom:74px; right:18px; z-index:9990; max-width:340px; background:#0f172a; color:#fff; padding:12px 16px; border-radius:14px; box-shadow:0 10px 28px rgba(0,0,0,0.28); font-family:Kanit,sans-serif; font-size:13px; display:flex; align-items:center; justify-content:space-between; gap:12px; border:1px solid rgba(255,255,255,0.15);';
      document.body.appendChild(banner);
    }
    banner.innerHTML = `
      <div>
        <div style="font-weight:700; color:${isOffline ? '#fbbf24' : '#34d399'};">
          <i class="fas ${isOffline ? 'fa-wifi' : 'fa-cloud-upload-alt'}"></i>
          ${isOffline ? 'โหมดออฟไลน์' : 'รอซิงค์ข้อมูลติดตาม'}
        </div>
        <div style="font-size:12px; color:#cbd5e1; margin-top:2px;">ค้างส่ง ${q.length} รายการ</div>
      </div>
      ${(!isOffline && q.length > 0)
        ? `<button type="button" onclick="syncOfflineTrackingQueue()" style="padding:6px 12px; border-radius:8px; border:none; background:#10b981; color:#fff; font-family:Kanit,sans-serif; font-size:12px; font-weight:600; cursor:pointer;">ซิงค์ทันที</button>`
        : ''}
    `;
  };

  window.syncOfflineTrackingQueue = async function () {
    const q = getOfflineQueue();
    if (!q.length || typeof supabaseClient === 'undefined') return;
    const remaining = [];
    let synced = 0;
    for (const item of q) {
      try {
        const payload = {
          ChildId: Number(String(item.cid || item.hn || item.id || 0).replace(/\D/g, '')) || 0,
          ChildName: item.fullname || item.name || '-',
          Village: item.village || '-',
          Status: item.status || '-',
          Remarks: (item.notes || item.remarks || '-') + ' [Offline Sync]',
          VisitDate: item.visitDate || new Date().toISOString().slice(0, 10),
          Reporter: (typeof APP !== 'undefined' && APP.currentUser) ? APP.currentUser.username : 'officer',
          Timestamp: item.queuedAt || new Date().toISOString()
        };
        const { error } = await supabaseClient.from('VCC_tracking').insert([payload]);
        if (error) remaining.push(item);
        else synced++;
      } catch (e) {
        remaining.push(item);
      }
    }
    saveOfflineQueue(remaining);
    if (synced > 0 && typeof showAlert === 'function') {
      showAlert(`ซิงค์ข้อมูลติดตามออฟไลน์สำเร็จ ${synced} รายการ`, 'success');
    }
  };

  /* --------------------------------------------------------------------------
   * 3. SHARED MODAL HELPER
   * -------------------------------------------------------------------------- */
  function openModernModal(titleHtml, bodyHtml) {
    let modal = document.getElementById('vccModernModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'vccModernModal';
      modal.style.cssText = 'position:fixed; inset:0; z-index:10050; background:rgba(15,23,42,0.58); backdrop-filter:blur(3px); display:flex; align-items:center; justify-content:center; padding:16px;';
      modal.addEventListener('click', function (e) {
        if (e.target === modal) modal.style.display = 'none';
      });
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="vcc-modal-card" style="background:#fff; color:#0f172a; width:100%; max-width:920px; max-height:88vh; border-radius:18px; box-shadow:0 24px 60px rgba(15,23,42,0.28); display:flex; flex-direction:column; overflow:hidden; font-family:Kanit,sans-serif;">
        <div style="background:linear-gradient(135deg,#0F4C81,#0D9488); color:#fff; padding:16px 22px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <div style="font-size:17px; font-weight:700; display:flex; align-items:center; gap:10px;">${titleHtml}</div>
          <button type="button" onclick="document.getElementById('vccModernModal').style.display='none'"
                  style="width:32px; height:32px; border-radius:8px; border:none; background:rgba(255,255,255,0.2); color:#fff; font-size:16px; cursor:pointer;">✕</button>
        </div>
        <div style="padding:20px 22px; overflow-y:auto; flex:1;">${bodyHtml}</div>
      </div>
    `;
  }

  /* --------------------------------------------------------------------------
   * 4. SMART DATA QUALITY CHECK (ตรวจคุณภาพข้อมูลเด็ก 0–5 ปี)
   * -------------------------------------------------------------------------- */
  window.openDataQualityModal = async function () {
    openModernModal('<i class="fas fa-stethoscope"></i> ตรวจสอบคุณภาพข้อมูล (Data Quality Check)',
      '<div style="text-align:center; padding:40px; color:#64748b;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#0F4C81;"></i><div style="margin-top:10px;">กำลังสแกนฐานข้อมูล...</div></div>');
    try {
      const hcode = (typeof APP !== 'undefined' && APP.selectedDashboardFacility && APP.selectedDashboardFacility !== 'ทั้งหมด')
        ? APP.selectedDashboardFacility
        : ((typeof APP !== 'undefined' && APP.currentUser && typeof isAdminAmpurUser === 'function' && !isAdminAmpurUser()) ? APP.currentUser.hcode : '');
      const filterFn = hcode ? (q) => q.eq('hcode', String(hcode).padStart(5, '0')) : null;
      const rows = (typeof fetchAllFromTable === 'function')
        ? await fetchAllFromTable('data', 'CID,HN,fullname,DOB,moo,village,hcode,type', filterFn)
        : [];

      const cidMap = new Map();
      const issues = [];
      let badCid = 0, badDob = 0, noVillage = 0, dupCid = 0;

      rows.forEach(r => {
        const cid = String(r.CID || '').replace(/\D/g, '');
        const name = r.fullname || '-';
        const hc = String(r.hcode || '-').trim();
        const rowIssues = [];

        if (!cid || cid.length !== 13) {
          badCid++;
          rowIssues.push('CID ไม่ครบ 13 หลัก');
        } else {
          if (!cidMap.has(cid)) cidMap.set(cid, new Set());
          cidMap.get(cid).add(hc);
        }

        const iso = (typeof parseThaiDateToISO === 'function') ? parseThaiDateToISO(r.DOB) : '';
        if (!iso) {
          badDob++;
          rowIssues.push('วันเกิดไม่ถูกต้อง');
        }

        const moo = String(r.moo || r.village || '').trim();
        if (!moo || moo === '-' || moo === '0') {
          noVillage++;
          rowIssues.push('ไม่ระบุหมู่ที่');
        }

        if (rowIssues.length) {
          issues.push({ cid: r.CID || '-', name, hcode: hc, dob: r.DOB || '-', detail: rowIssues.join(', ') });
        }
      });

      cidMap.forEach((hset, cid) => {
        if (hset.size > 1) {
          dupCid++;
          issues.unshift({ cid, name: '(ซ้ำข้ามหน่วยบริการ)', hcode: Array.from(hset).join(', '), dob: '-', detail: `พบ CID ซ้ำ ${hset.size} แห่ง` });
        }
      });

      const escFn = (typeof esc === 'function') ? esc : (s => String(s || ''));
      const html = `
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:16px;">
          <div style="padding:12px 14px; border-radius:12px; background:#eff6ff; border:1px solid #bfdbfe;">
            <div style="font-size:12px; color:#1d4ed8;">ข้อมูลที่ตรวจทั้งหมด</div>
            <div style="font-size:22px; font-weight:700; color:#0f172a;">${rows.length.toLocaleString()} ราย</div>
          </div>
          <div style="padding:12px 14px; border-radius:12px; background:#fef2f2; border:1px solid #fecaca;">
            <div style="font-size:12px; color:#b91c1c;">CID ผิดรูปแบบ</div>
            <div style="font-size:22px; font-weight:700; color:#b91c1c;">${badCid} ราย</div>
          </div>
          <div style="padding:12px 14px; border-radius:12px; background:#fffbeb; border:1px solid #fde68a;">
            <div style="font-size:12px; color:#b45309;">ซ้ำข้ามหน่วยบริการ</div>
            <div style="font-size:22px; font-weight:700; color:#b45309;">${dupCid} CID</div>
          </div>
          <div style="padding:12px 14px; border-radius:12px; background:#f8fafc; border:1px solid #cbd5e1;">
            <div style="font-size:12px; color:#475569;">ไม่ระบุหมู่/วันเกิดผิด</div>
            <div style="font-size:22px; font-weight:700; color:#334155;">${noVillage + badDob} ราย</div>
          </div>
        </div>
        <div style="font-size:13px; font-weight:700; margin-bottom:8px;">รายการที่ควรตรวจสอบ (แสดงสูงสุด 100 รายการแรกจาก ${issues.length} รายการ)</div>
        <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:10px; max-height:360px;">
          <table style="width:100%; border-collapse:collapse; font-size:12.5px;">
            <thead>
              <tr style="background:#f1f5f9; text-align:left;">
                <th style="padding:8px 10px;">CID</th>
                <th style="padding:8px 10px;">ชื่อ-สกุล</th>
                <th style="padding:8px 10px;">หน่วยบริการ</th>
                <th style="padding:8px 10px;">ประเด็นที่พบ</th>
              </tr>
            </thead>
            <tbody>
              ${issues.slice(0, 100).map(it => `
                <tr style="border-top:1px solid #e2e8f0;">
                  <td style="padding:7px 10px; font-family:monospace;">${escFn(it.cid)}</td>
                  <td style="padding:7px 10px; font-weight:600;">${escFn(it.name)}</td>
                  <td style="padding:7px 10px;">${escFn(it.hcode)}</td>
                  <td style="padding:7px 10px; color:#b91c1c; font-weight:500;">${escFn(it.detail)}</td>
                </tr>
              `).join('') || '<tr><td colspan="4" style="padding:20px; text-align:center; color:#10b981; font-weight:600;">ไม่พบข้อผิดพลาดของข้อมูล</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
      openModernModal('<i class="fas fa-stethoscope"></i> ตรวจสอบคุณภาพข้อมูล (Data Quality Check)', html);
    } catch (err) {
      openModernModal('<i class="fas fa-stethoscope"></i> ตรวจสอบคุณภาพข้อมูล', `<div style="color:#ef4444;">เกิดข้อผิดพลาด: ${err.message}</div>`);
    }
  };

  /* --------------------------------------------------------------------------
   * 5. VACCINE DEMAND FORECAST (คาดการณ์ปริมาณวัคซีน 30 วันข้างหน้า)
   * -------------------------------------------------------------------------- */
  window.openVaccineForecastModal = async function () {
    openModernModal('<i class="fas fa-syringe"></i> คาดการณ์ความต้องการวัคซีน (30 วันข้างหน้า)',
      '<div style="text-align:center; padding:40px; color:#64748b;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#0D9488;"></i><div style="margin-top:10px;">กำลังคำนวณจากตารางนัดหมาย...</div></div>');
    try {
      const hcode = (typeof APP !== 'undefined' && APP.selectedDashboardFacility && APP.selectedDashboardFacility !== 'ทั้งหมด')
        ? APP.selectedDashboardFacility
        : ((typeof APP !== 'undefined' && APP.currentUser && typeof isAdminAmpurUser === 'function' && !isAdminAmpurUser()) ? APP.currentUser.hcode : null);

      let list = [];
      let sourceLabel = 'PostgreSQL RPC';
      try {
        const { data: rpcData, error: rpcErr } = await supabaseClient.rpc('get_vaccine_forecast_rpc', { p_hcode: hcode || null, p_days: 30 });
        if (!rpcErr && Array.isArray(rpcData)) {
          list = rpcData;
        } else {
          throw new Error('RPC fallback');
        }
      } catch (e) {
        sourceLabel = 'Client Calculation (appoint)';
        const today = new Date().toISOString().slice(0, 10);
        const end = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
        let q = supabaseClient.from('appoint').select('vaccinename,vaccinecode,hcode,appointdate').gte('appointdate', today).lte('appointdate', end);
        if (hcode) q = q.eq('hcode', String(hcode).padStart(5, '0'));
        const { data: appts } = await q.limit(5000);
        const map = new Map();
        (appts || []).forEach(a => {
          const vn = String(a.vaccinename || a.vaccinecode || 'ไม่ระบุวัคซีน').trim() || 'ไม่ระบุวัคซีน';
          map.set(vn, (map.get(vn) || 0) + 1);
        });
        list = Array.from(map.entries())
          .map(([vaccine_name, scheduled_doses]) => ({
            vaccine_name,
            scheduled_doses,
            recommended_with_buffer: Math.ceil(scheduled_doses * 1.1)
          }))
          .sort((a, b) => b.scheduled_doses - a.scheduled_doses);
      }

      const totalDoses = list.reduce((s, r) => s + Number(r.scheduled_doses || 0), 0);
      const escFn = (typeof esc === 'function') ? esc : (s => String(s || ''));
      const html = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px; padding:12px 16px; background:#f0fdf4; border:1px solid #bbf7d0; border-radius:12px;">
          <div>
            <div style="font-size:13px; color:#166534; font-weight:700;">รวมยอดนัดหมายวัคซีนทั้งหมด 30 วันข้างหน้า: ${totalDoses.toLocaleString()} โดส</div>
            <div style="font-size:12px; color:#475569;">แนะนำสำรองเพิ่ม +10% เผื่อสูญเสีย/เด็กนอกนัด (${sourceLabel})</div>
          </div>
        </div>
        <div style="overflow-x:auto; border:1px solid #e2e8f0; border-radius:10px;">
          <table style="width:100%; border-collapse:collapse; font-size:13px;">
            <thead>
              <tr style="background:#0F4C81; color:#fff; text-align:left;">
                <th style="padding:9px 12px;">ชนิดวัคซีน</th>
                <th style="padding:9px 12px; text-align:right;">จำนวนตามนัด (โดส)</th>
                <th style="padding:9px 12px; text-align:right;">แนะนำเบิกสำรอง +10%</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((r, i) => `
                <tr style="border-top:1px solid #e2e8f0; background:${i % 2 ? '#f8fafc' : '#fff'};">
                  <td style="padding:8px 12px; font-weight:600;">${escFn(r.vaccine_name)}</td>
                  <td style="padding:8px 12px; text-align:right;">${Number(r.scheduled_doses).toLocaleString()}</td>
                  <td style="padding:8px 12px; text-align:right; font-weight:700; color:#0D9488;">${Number(r.recommended_with_buffer).toLocaleString()}</td>
                </tr>
              `).join('') || '<tr><td colspan="3" style="padding:20px; text-align:center; color:#64748b;">ไม่พบรายการนัดหมายในช่วง 30 วันข้างหน้า</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
      openModernModal('<i class="fas fa-syringe"></i> คาดการณ์ความต้องการวัคซีน (30 วันข้างหน้า)', html);
    } catch (err) {
      openModernModal('<i class="fas fa-syringe"></i> คาดการณ์วัคซีน', `<div style="color:#ef4444;">เกิดข้อผิดพลาด: ${err.message}</div>`);
    }
  };

  /* --------------------------------------------------------------------------
   * 6. PROACTIVE TOMORROW APPOINTMENT REMINDER (แจ้งเตือนนัดพรุ่งนี้)
   * -------------------------------------------------------------------------- */
  window.openProactiveReminderModal = async function () {
    openModernModal('<i class="fas fa-bell"></i> สรุปแจ้งเตือนนัดหมายวันพรุ่งนี้',
      '<div style="text-align:center; padding:40px; color:#64748b;"><i class="fas fa-spinner fa-spin fa-2x" style="color:#f59e0b;"></i><div style="margin-top:10px;">กำลังดึงรายการนัดหมายวันพรุ่งนี้...</div></div>');
    try {
      const tmr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const hcode = (typeof APP !== 'undefined' && APP.selectedDashboardFacility && APP.selectedDashboardFacility !== 'ทั้งหมด')
        ? APP.selectedDashboardFacility
        : ((typeof APP !== 'undefined' && APP.currentUser && typeof isAdminAmpurUser === 'function' && !isAdminAmpurUser()) ? APP.currentUser.hcode : '');
      let q = supabaseClient.from('appoint').select('fullname,moo,vaccinename,vaccinecode,phone,hcode').eq('appointdate', tmr);
      if (hcode) q = q.eq('hcode', String(hcode).padStart(5, '0'));
      const { data: rows } = await q.limit(200);
      const list = rows || [];

      const summaryLines = [
        `📢 แจ้งเตือนนัดหมายรับวัคซีนพรุ่งนี้ (${tmr})`,
        `จำนวนทั้งหมด: ${list.length} ราย`,
        ...list.slice(0, 20).map((r, i) => `${i + 1}. ${r.fullname || '-'} (หมู่ ${r.moo || '-'}) — ${r.vaccinename || r.vaccinecode || '-'}`)
      ];
      const msgText = summaryLines.join('\n');
      const escFn = (typeof esc === 'function') ? esc : (s => String(s || ''));

      openModernModal('<i class="fas fa-bell"></i> สรุปแจ้งเตือนนัดหมายวันพรุ่งนี้', `
        <div style="margin-bottom:12px; font-size:13px; color:#334155;">
          พบเด็กที่มีนัดรับวัคซีนในวันพรุ่งนี้ (${tmr}) จำนวน <b>${list.length}</b> ราย สามารถคัดลอกข้อความเพื่อส่งให้ อสม. ในกลุ่มไลน์ได้ทันที:
        </div>
        <textarea id="vccReminderText" rows="8" style="width:100%; padding:10px; border-radius:10px; border:1px solid #cbd5e1; font-family:Kanit,sans-serif; font-size:13px;">${escFn(msgText)}</textarea>
        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:10px;">
          <button type="button" onclick="navigator.clipboard.writeText(document.getElementById('vccReminderText').value); if(typeof showAlert==='function') showAlert('คัดลอกข้อความแจ้งเตือนแล้ว','success');"
                  style="padding:8px 16px; border-radius:10px; border:none; background:#0F4C81; color:#fff; font-family:Kanit,sans-serif; font-size:13px; font-weight:600; cursor:pointer;">
            <i class="fas fa-copy"></i> คัดลอกข้อความส่ง LINE / อสม.
          </button>
        </div>
      `);
    } catch (err) {
      openModernModal('<i class="fas fa-bell"></i> สรุปแจ้งเตือนนัดหมาย', `<div style="color:#ef4444;">เกิดข้อผิดพลาด: ${err.message}</div>`);
    }
  };

  window.addEventListener('online', function () {
    renderOfflineQueueBanner();
    syncOfflineTrackingQueue();
  });
  window.addEventListener('offline', renderOfflineQueueBanner);
  document.addEventListener('DOMContentLoaded', function () {
    applySavedAppearance();
    injectTopBarControls();
    renderOfflineQueueBanner();
  });
})();
