/* ============================================================
 *  🔍 รายงานตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล (ซ้ำในอำเภอ)
 *  ============================================================ */
let DUP_DATA = [];
let DUP_SUMMARY = {};

function formatCid(cid) {
    if (!cid) return '-';
    const clean = String(cid).replace(/\D/g, '');
    if (clean.length === 13) {
        return clean.replace(/^(\d{1})(\d{4})(\d{5})(\d{2})(\d{1})$/, '$1-$2-$3-$4-$5');
    }
    return String(cid);
}

async function loadDuplicateReportPage() {
    const page = document.getElementById('duplicateReportPage');
    page.classList.add('active');

    showLoading('กำลังโหลดตัวกรอง...');

    let facilityMap = {};
    try {
        const fRes = await callGAS('getFacilityMap', []);
        facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});
    } catch (e) {
        console.error('Load facilityMap error:', e);
    }

    hideLoading();

    const currentUser = APP.currentUser || {};
    const userRole = currentUser.role || '';
    const userHcode = currentUser.hcode || '';
    const isSpecialOfficer = isSpecialOfficerUser();
    const canSelectFacility = (isAdminAmpurUser() || isSpecialOfficer);

    let facilityFilterHtml = '';
    if (canSelectFacility) {
        const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทุกสถานพยาบาล --');
        facilityFilterHtml = `
            <div class="filter-group">
                <label><i class="fas fa-hospital"></i> สถานพยาบาลที่มีเด็กซ้ำ</label>
                <select id="dupFacilityFilter">
                    ${facilityOptions}
                </select>
            </div>
        `;
    }

    page.innerHTML = `
        <div class="page-title" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
                <i class="fas fa-clone"></i> รายงานตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล (เลขบัตรประชาชนซ้ำในอำเภอ)
                <div style="font-size:12px; font-weight:400; color:#64748b; margin-top:4px;">
                    ตรวจสอบรายชื่อเด็กที่มีเลขบัตรประชาชน (CID 13 หลัก) ซ้ำซ้อนกันในฐานข้อมูลอำเภอเทพา เพื่อประสานงานและปรับปรุงข้อมูลให้ถูกต้อง
                </div>
            </div>
        </div>

        <!-- แถบตัวกรอง -->
        <div class="filter-bar" style="margin-bottom:20px;">
            ${facilityFilterHtml}
            <div class="filter-group" style="min-width:200px;">
                <label><i class="fas fa-search"></i> ค้นหา (เลขบัตร / ชื่อ-สกุล / HN)</label>
                <input type="text" id="dupSearch" placeholder="พิมพ์เลขบัตร / ชื่อ / HN...">
            </div>
            <div class="filter-group">
                <label><i class="fas fa-filter"></i> รูปแบบการตรวจสอบซ้ำ</label>
                <select id="dupCriteria">
                    <option value="all" selected>🔍 ตรวจสอบครอบคลุม (เลขบัตร CID หรือ ชื่อ-สกุล)</option>
                    <option value="cid">🆔 เฉพาะเลขบัตรประชาชน (CID ซ้ำ)</option>
                    <option value="name">👤 เฉพาะชื่อ-นามสกุล (ชื่อซ้ำ)</option>
                </select>
            </div>
            <div class="filter-group">
                <label><i class="fas fa-users"></i> กลุ่มเด็ก (Type Area)</label>
                <select id="dupTypeFilter">
                    <option value="all" selected>ทั้งหมด (รวมทุก Type 1, 2, 3, 4)</option>
                    <option value="in_area">เฉพาะในเขตรับผิดชอบ (Type 1, 3)</option>
                    <option value="out_of_target">เฉพาะนอกกลุ่มเป้าหมาย (Type 2, 4)</option>
                </select>
            </div>
            <div class="filter-group">
                <label><i class="fas fa-layer-group"></i> ขอบเขตสถานพยาบาล</label>
                <select id="dupMinFacilities">
                    <option value="1" selected>ซ้ำทั้งหมด (รวมใน รพ.สต. เดียวกัน และข้ามแห่ง)</option>
                    <option value="2">ตั้งแต่ 2 สถานพยาบาลขึ้นไป (ซ้ำข้ามแห่งเท่านั้น)</option>
                    <option value="3">ตั้งแต่ 3 สถานพยาบาลขึ้นไป</option>
                </select>
            </div>
            <div class="filter-group">
                <label><i class="fas fa-tasks"></i> เงื่อนไขสถานะ</label>
                <select id="dupStatusFilter">
                    <option value="ทั้งหมด">ทั้งหมด</option>
                    <option value="มีสถานะขัดแย้งกัน">⚠️ สถานะขัดแย้งกัน (เช่น ที่หนึ่งครบ อีกที่ขาด)</option>
                    <option value="มีสถานะขาดนัด">❌ มีสถานพยาบาลที่บันทึกว่า "ขาดนัด"</option>
                    <option value="ครบตามเกณฑ์ทุกแห่ง">✅ ครบตามเกณฑ์ทุกสถานพยาบาล</option>
                    <option value="มีสถานะปฏิเสธ">⛔ มีสถานพยาบาลที่บันทึก "ปฏิเสธ"</option>
                </select>
            </div>
            <div class="filter-actions" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span id="dupLastProcessedBadge" style="font-size:12px; color:#475569; background:#f1f5f9; padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; display:inline-flex; align-items:center; gap:6px;">
                    <i class="fas fa-clock"></i> ยังไม่ได้ประมวลผล
                </span>
                <button class="btn-filter" id="dupSearchBtn" style="background:linear-gradient(135deg, #2563eb, #1d4ed8); color:white; font-weight:600;">
                    <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
                </button>
                <button class="btn-reset" id="dupResetBtn">
                    <i class="fas fa-undo"></i> รีเซ็ต
                </button>
                <button class="btn-rpt-csv" id="dupExportExcelBtn" style="background:#28c76f;">
                    <i class="fas fa-file-excel"></i> ส่งออก Excel
                </button>
                <button class="btn-rpt-csv" id="dupPrintBtn" style="background:#17a2b8;">
                    <i class="fas fa-print"></i> พิมพ์
                </button>
            </div>
        </div>

        <!-- สรุปสถิติภาพรวมด้านบน -->
        <div id="dupSummaryStrip" class="rpt-summary-strip" style="margin-bottom:20px;"></div>

        <!-- ตารางข้อมูลหลัก -->
        <div class="data-table" style="width:100%; overflow:hidden;">
            <table id="dupTable" class="display nowrap" style="width:100%;">
                <thead>
                    <tr>
                        <th style="width:40px; text-align:center;">#</th>
                        <th style="min-width:220px;">เลขบัตรประชาชน (CID) / ข้อมูลเด็ก</th>
                        <th style="width:110px; text-align:center;">จำนวนแห่ง / ซ้ำ</th>
                        <th style="min-width:450px;">รายละเอียดแต่ละสถานพยาบาลที่พบข้อมูล</th>
                        <th style="width:80px; text-align:center;">ประวัติ</th>
                    </tr>
                </thead>
                <tbody id="dupTbody"></tbody>
            </table>
        </div>
    `;

    // ผูก event listeners
    document.getElementById('dupSearchBtn').addEventListener('click', doLoadDuplicateReport);
    document.getElementById('dupResetBtn').addEventListener('click', function() {
        const facEl = document.getElementById('dupFacilityFilter');
        if (facEl) facEl.value = 'ทั้งหมด';
        document.getElementById('dupSearch').value = '';
        if (document.getElementById('dupCriteria')) document.getElementById('dupCriteria').value = 'all';
        if (document.getElementById('dupTypeFilter')) document.getElementById('dupTypeFilter').value = 'all';
        document.getElementById('dupMinFacilities').value = '1';
        document.getElementById('dupStatusFilter').value = 'ทั้งหมด';
        doLoadDuplicateReport();
    });
    document.getElementById('dupSearch').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') doLoadDuplicateReport();
    });
    document.getElementById('dupExportExcelBtn').addEventListener('click', exportDuplicateReportExcel);
    document.getElementById('dupPrintBtn').addEventListener('click', function() {
        logActivity('PRINT', 'print', 'พิมพ์รายงานตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล');
        window.print();
    });

    await doLoadDuplicateReport();
}

async function doLoadDuplicateReport() {
    showLoading('กำลังตรวจสอบข้อมูลเด็กซ้ำในอำเภอ...');

    const facEl = document.getElementById('dupFacilityFilter');
    const currentUser = APP.currentUser || {};
    const critEl = document.getElementById('dupCriteria');
    const typeEl = document.getElementById('dupTypeFilter');
    const filters = {
        hcode: facEl ? facEl.value : 'ทั้งหมด',
        search: document.getElementById('dupSearch') ? document.getElementById('dupSearch').value.trim() : '',
        criteria: critEl ? critEl.value : 'all',
        typeArea: typeEl ? typeEl.value : 'all',
        minFacilities: document.getElementById('dupMinFacilities') ? document.getElementById('dupMinFacilities').value : '1',
        status: document.getElementById('dupStatusFilter') ? document.getElementById('dupStatusFilter').value : 'ทั้งหมด',
        userRole: currentUser.role || '',
        userHcode: currentUser.hcode || '',
        userSubdistrict: currentUser.subdistrict || '',
        userVillage: currentUser.village || ''
    };

    try {
        const result = await callGAS('getDuplicateChildrenReport', [filters]);

        if (!result || !result.success) {
            destroyDT('dupTable');
            document.getElementById('dupTbody').innerHTML = 
                '<tr><td colspan="5" style="text-align:center; padding:40px; color:#dc3545;">' +
                'ไม่สามารถโหลดข้อมูลได้: ' + esc((result && result.message) || 'เกิดข้อผิดพลาดในการโหลดข้อมูล') + '</td></tr>';
            return;
        }

        DUP_DATA = result.duplicateChildren || [];
        DUP_SUMMARY = result.summary || {};

        const dupNowStr = new Date().toLocaleDateString('th-TH') + ' ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' น.';
        const dupBadge = document.getElementById('dupLastProcessedBadge');
        if (dupBadge) {
            dupBadge.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${dupNowStr} (ตรงจากฐานข้อมูล)`;
        }

        renderDuplicateSummary(DUP_SUMMARY);
        renderDuplicateTable(DUP_DATA);

        logActivity('VIEW', 'view', `ตรวจสอบเด็กซ้ำในอำเภอ พบ ${DUP_DATA.length} คน`);

    } catch (e) {
        console.error('doLoadDuplicateReport error:', e);
        destroyDT('dupTable');
        document.getElementById('dupTbody').innerHTML = 
            '<tr><td colspan="5" style="text-align:center; padding:40px; color:#dc3545;">' +
            'เกิดข้อผิดพลาด: ' + esc(e.message) + '</td></tr>';
    } finally {
        hideLoading();
    }
}

function renderDuplicateSummary(sm) {
    const el = document.getElementById('dupSummaryStrip');
    if (!el) return;

    const totalChildren = sm.totalChildren || 0;
    const totalRecords = sm.totalRecords || 0;
    const facilitiesCount = sm.involvedFacilitiesCount || 0;
    const conflictCount = sm.conflictCount || 0;
    const missedCount = sm.missedCount || 0;

    el.innerHTML = `
        <div class="rpt-sum-card c-total">
            <div class="rpt-sum-label"><i class="fas fa-id-card"></i> เด็กที่มีเลขบัตรซ้ำ</div>
            <div class="rpt-sum-num">${totalChildren} <span style="font-size:14px; font-weight:normal; color:#64748b;">คน</span></div>
            <div class="rpt-sum-pct">${totalRecords} รายการในฐานข้อมูล</div>
        </div>
        <div class="rpt-sum-card c-missed">
            <div class="rpt-sum-label"><i class="fas fa-hospital-alt"></i> สถานพยาบาลที่มีเด็กซ้ำ</div>
            <div class="rpt-sum-num">${facilitiesCount} <span style="font-size:14px; font-weight:normal; color:#64748b;">แห่ง</span></div>
            <div class="rpt-sum-pct">ในเครือข่ายอำเภอเทพา</div>
        </div>
        <div class="rpt-sum-card c-refused">
            <div class="rpt-sum-label"><i class="fas fa-exclamation-triangle"></i> ข้อมูลสถานะขัดแย้งกัน</div>
            <div class="rpt-sum-num">${conflictCount} <span style="font-size:14px; font-weight:normal; color:#64748b;">คน</span></div>
            <div class="rpt-sum-pct">เช่น ที่หนึ่งครบ อีกที่ขาดนัด</div>
        </div>
        <div class="rpt-sum-card c-ontime">
            <div class="rpt-sum-label"><i class="fas fa-user-clock"></i> มีสถานะขาดนัดอย่างน้อย 1 แห่ง</div>
            <div class="rpt-sum-num">${missedCount} <span style="font-size:14px; font-weight:normal; color:#64748b;">คน</span></div>
            <div class="rpt-sum-pct">ต้องตรวจสอบการรับวัคซีนจริง</div>
        </div>
    `;
}

function renderDuplicateTable(children) {
    const tbody = document.getElementById('dupTbody');
    if (!tbody) return;

    if (!children || children.length === 0) {
        destroyDT('dupTable');
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center; padding:40px; color:#10b981;">
                    <i class="fas fa-check-circle fa-3x" style="margin-bottom:12px; display:inline-block;"></i>
                    <div style="font-size:16px; font-weight:600; color:#0f172a;">ไม่พบข้อมูลเด็กที่มีเลขบัตรประชาชนซ้ำตามเงื่อนไขที่เลือก</div>
                    <div style="font-size:13px; color:#64748b; margin-top:4px;">ยอดเยี่ยม! ฐานข้อมูลมีความถูกต้อง ไม่พบเลขประจำตัวประชาชนที่บันทึกซ้ำซ้อนข้ามสถานพยาบาล</div>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = children.map((c, i) => {
        const conflictBadge = c.isConflict ? 
            `<div style="margin-top:6px;"><span style="display:inline-flex; align-items:center; gap:4px; font-size:11px; background:#fef2f2; color:#b91c1c; border:1px solid #fecaca; border-radius:6px; padding:3px 8px; font-weight:600;"><i class="fas fa-exclamation-triangle"></i> สถานะขัดแย้งกันระหว่างสถานพยาบาล</span></div>` : '';

        const recordsHtml = (c.records || []).map(r => {
            const facName = getFacilityDisplayName(r.hcode, r.hname);
            const cleanPhone = (r.phone && r.phone !== '-') ? r.phone.replace(/[^0-9+]/g, '') : '';
            const phonePill = cleanPhone ? `<a href="tel:${cleanPhone}" class="btn-call-pill" title="โทรหาผู้ปกครอง (${esc(r.phone)})"><i class="fas fa-phone-alt"></i> ${esc(r.phone)}</a>` : '';
            const navPill = (r.gps && r.gps.includes(',')) ? `<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(r.gps.trim())}" target="_blank" class="btn-nav-pill" title="นำทาง Google Maps"><i class="fas fa-directions"></i> นำทาง</a>` : '';

            const statusBadge = `<span class="status-badge ${getStatusClass(r.status)}">${esc(r.status)}</span>`;
            const missedVac = (r.status === 'ขาดนัด' && r.missingVaccines) ? 
                `<div style="font-size:11px; color:#dc2626; margin-top:4px; line-height:1.3; background:#fff1f2; padding:3px 8px; border-radius:4px; display:inline-block;"><i class="fas fa-syringe"></i> ขาด: ${esc(r.missingVaccines)}</div>` : '';

            return `
                <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 14px; margin-bottom:8px; display:flex; flex-direction:column; gap:4px; transition:border-color .2s;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                        <div style="font-weight:600; color:#1e293b; font-size:13px;">
                            <i class="fas fa-hospital" style="color:#0284c7; margin-right:4px;"></i>
                            <span style="color:#4f46e5;">[${esc(r.hcode)}]</span> ${esc(facName)}
                            <span style="font-weight:normal; font-size:12px; color:#64748b; margin-left:6px;">(HN: <strong>${esc(r.hn || '-')}</strong>)</span>
                        </div>
                        <div>${statusBadge}</div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:12px; color:#475569; margin-top:2px;">
                        <div>
                            <i class="fas fa-map-marker-alt" style="color:#94a3b8;"></i> บ้านเลขที่ ${esc(r.houseNumber || '-')} หมู่ ${esc(r.village || '-')}${r.villageName ? ' (' + esc(r.villageName) + ')' : ''} ${r.subdistrict ? 'ต.' + esc(r.subdistrict) : ''}
                            ${r.asm && r.asm !== '-' ? `<span style="margin-left:8px; color:#64748b;"><i class="fas fa-user-nurse" style="color:#10b981;"></i> อสม. ${esc(r.asm)}</span>` : ''}
                        </div>
                        <div style="display:flex; gap:6px; align-items:center;">
                            ${phonePill}
                            ${navPill}
                        </div>
                    </div>
                    ${missedVac}
                </div>
            `;
        }).join('');

        return `
            <tr>
                <td style="text-align:center; color:#94a3b8; font-size:12px; vertical-align:middle;">${i + 1}</td>
                <td style="vertical-align:top; padding:12px 14px;">
                    <div style="margin-bottom:6px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="font-family:monospace; font-size:13px; font-weight:700; color:#0369a1; background:#e0f2fe; border:1px solid #bae6fd; padding:3px 8px; border-radius:6px; display:inline-flex; align-items:center; gap:5px;" title="เลขประจำตัวประชาชน 13 หลัก">
                            <i class="far fa-id-card"></i> ${esc(formatCid(c.cleanCid || c.id || '-'))}
                        </span>
                        <span style="font-size:11px; font-weight:600; padding:2px 7px; border-radius:6px; background:${c.matchType === 'ชื่อ-สกุลซ้ำ' ? '#fef3c7' : '#ecfdf5'}; color:${c.matchType === 'ชื่อ-สกุลซ้ำ' ? '#92400e' : '#065f46'}; border:1px solid ${c.matchType === 'ชื่อ-สกุลซ้ำ' ? '#fde68a' : '#a7f3d0'};">
                            <i class="${c.matchType === 'ชื่อ-สกุลซ้ำ' ? 'fas fa-user-tag' : 'fas fa-id-badge'}"></i> ${esc(c.matchType || 'CID ซ้ำ')}
                        </span>
                    </div>
                    <div style="font-weight:600; color:#0f172a; font-size:14px;">${esc(c.fullname)}</div>
                    <div style="font-size:12px; color:#64748b; margin-top:2px;">
                        อายุ: <strong>${esc(c.age || '-')}</strong> | เกิด: ${esc(formatDate(c.birthDate || c.dob))}
                    </div>
                    ${conflictBadge}
                </td>
                <td style="text-align:center; vertical-align:middle;">
                    <span style="display:inline-flex; flex-direction:column; align-items:center; gap:3px; padding:6px 12px; border-radius:12px; font-size:12px; font-weight:700; background:#e0e7ff; color:#4338ca; border:1px solid #c7d2fe;">
                        <span><i class="fas fa-layer-group"></i> ${c.facilityCount} แห่ง</span>
                        ${c.recordCount && c.recordCount > c.facilityCount ? `<span style="font-size:10px; font-weight:normal; color:#475569;">(${c.recordCount} รายการ)</span>` : ''}
                    </span>
                </td>
                <td style="vertical-align:top; padding:10px 14px;">
                    ${recordsHtml}
                </td>
                <td style="text-align:center; vertical-align:middle;">
                    <button class="action-btn view" title="ดูรายละเอียดประวัติการฉีดวัคซีน" onclick="viewChild('${esc(c.id || c.cleanCid || (c.records[0] && c.records[0].hn) || '')}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    destroyDT('dupTable');
    initDT('dupTable', {
        scrollX: true,
        autoWidth: false,
        order: [[2, 'desc']],
        pageLength: 25,
        lengthMenu: [[10, 25, 50, 100, -1], [10, 25, 50, 100, "ทั้งหมด"]],
        columnDefs: [{ orderable: false, targets: [3, 4] }]
    });
}

/* ============================================================
 *  ✅ ส่งออก Excel — รายงานตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล
 *  ============================================================ */
async function exportDuplicateReportExcel() {
    if (!DUP_DATA || DUP_DATA.length === 0) {
        return Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับส่งออก', 'info');
    }

    logActivity('EXPORT', 'export',
        `ดาวน์โหลดรายงานตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล (${DUP_DATA.length} คน)`);

    showLoading('กำลังสร้างไฟล์ Excel...');

    try {
        const wb = XLSX.utils.book_new();
        const today = new Date();
        const thaiDateStr = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear() + 543}`;

        // ==========================================
        // ✅ Sheet 1: ทะเบียนสรุปเด็กซ้ำรายคน
        // ==========================================
        const sheet1Rows = [
            ['รายงานตรวจสอบเด็กคนเดียว อยู่หลายสถานพยาบาล (เลขบัตรประชาชนซ้ำในอำเภอ)'],
            ['เครือข่ายสุขภาพอำเภอเทพา จังหวัดสงขลา'],
            [`วันที่ออกรายงาน: ${thaiDateStr} | ผู้พิมพ์: ${(APP.currentUser && (APP.currentUser.fullname || APP.currentUser.username)) || 'ผู้ใช้งาน'} | เด็กที่มีเลขบัตรประชาชนซ้ำ: ${DUP_DATA.length} คน`],
            [],
            ['#', 'เลขบัตรประชาชน (CID)', 'ชื่อ-สกุล', 'วันเกิด', 'อายุ', 'จำนวนสถานพยาบาลที่พบ', 'สถานพยาบาลที่พบข้อมูล', 'สถานะขัดแย้ง', 'มีสถานะขาดนัด']
        ];

        DUP_DATA.forEach((c, i) => {
            const facListStr = c.records.map(r => `[${r.hcode}] ${getFacilityDisplayName(r.hcode, r.hname)} (HN: ${r.hn || '-'} - ${r.status})`).join(' | ');
            sheet1Rows.push([
                i + 1,
                c.id ? String(c.id) : (c.cleanCid ? String(c.cleanCid) : ''),
                c.fullname || '',
                (c.school && c.school !== '-' && c.school !== '0') ? c.school : 'ยังไม่ระบุ',
                c.birthDate || '',
                c.age || '',
                c.facilityCount || 2,
                facListStr,
                c.isConflict ? 'ขัดแย้ง' : 'สอดคล้อง',
                c.hasMissed ? 'มีขาดนัด' : 'ไม่มีขาดนัด'
            ]);
        });

        const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
        ws1['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } }
        ];
        ws1['!cols'] = [
            { wch: 6 },   // #
            { wch: 18 },  // CID
            { wch: 26 },  // ชื่อ-สกุล
            { wch: 24 },  // โรงเรียน / ศพด.
            { wch: 14 },  // วันเกิด
            { wch: 12 },  // อายุ
            { wch: 22 },  // จำนวนสถานพยาบาล
            { wch: 60 },  // สถานพยาบาล
            { wch: 14 },  // สถานะขัดแย้ง
            { wch: 16 }   // ขาดนัด
        ];
        XLSX.utils.book_append_sheet(wb, ws1, 'สรุปเด็กซ้ำรายคน');

        // ==========================================
        // ✅ Sheet 1: ทะเบียนสรุปเด็กซ้ำรายคน
        // ==========================================
        const sheet2Rows = [
            ['รายละเอียดเด็กซ้ำแยกรายสถานพยาบาล (Data List)'],
            [`วันที่: ${thaiDateStr}`],
            [],
            ['#', 'เลขบัตรประชาชน', 'ชื่อ-สกุล', 'อายุ', 'รหัสสถานพยาบาล', 'ชื่อสถานพยาบาล', 'HN', 'บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'เบอร์โทร', 'อสม. ผู้รับผิดชอบ', 'สถานะวัคซีน', 'วัคซีนที่ขาด']
        ];

        let recordIdx = 1;
        DUP_DATA.forEach(c => {
            (c.records || []).forEach(r => {
                const facName = getFacilityDisplayName(r.hcode, r.hname);
                sheet2Rows.push([
                    recordIdx++,
                    c.id || '',
                    c.fullname || '',
                    c.age || '',
                    r.hcode || '',
                    facName,
                    r.hn || '',
                    r.houseNumber || '',
                    r.village || '',
                    r.subdistrict || '',
                    r.phone || '',
                    r.asm || '',
                    r.status || '',
                    r.missingVaccines || ''
                ]);
            });
        });

        const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
        ws2['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 13 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 13 } }
        ];
        ws2['!cols'] = [
            { wch: 6 },   // #
            { wch: 18 },  // CID
            { wch: 26 },  // ชื่อ-สกุล
            { wch: 12 },  // อายุ
            { wch: 14 },  // HCODE
            { wch: 26 },  // HNAME
            { wch: 12 },  // HN
            { wch: 12 },  // บ้านเลขที่
            { wch: 8 },   // หมู่
            { wch: 14 },  // ตำบล
            { wch: 14 },  // โทรศัพท์
            { wch: 20 },  // อสม.
            { wch: 14 },  // สถานะ
            { wch: 30 }   // วัคซีนที่ขาด
        ];
        XLSX.utils.book_append_sheet(wb, ws2, 'รายละเอียดแยกรายแห่ง');

        // ==========================================
        // ✅ Sheet 3: สรุปสถิติแยกตามสถานพยาบาล
        // ==========================================
        const sheet3Rows = [
            ['สถิติจำนวนเด็กซ้ำแยกตามสถานพยาบาล'],
            [`วันที่: ${thaiDateStr}`],
            [],
            ['รหัสสถานพยาบาล', 'ชื่อสถานพยาบาล', 'จำนวนเด็กที่พบซ้ำ (คน)']
        ];

        const facBreakdown = DUP_SUMMARY.facilityBreakdown || {};
        Object.keys(facBreakdown).forEach(hc => {
            const facName = getFacilityDisplayName(hc, 'ไม่ระบุ');
            sheet3Rows.push([hc, facName, facBreakdown[hc]]);
        });

        const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
        ws3['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } }
        ];
        ws3['!cols'] = [{ wch: 16 }, { wch: 32 }, { wch: 22 }];
        XLSX.utils.book_append_sheet(wb, ws3, 'สถิติตามสถานพยาบาล');

        // ==========================================
        // ✅ บันทึกและดาวน์โหลดไฟล์
        // ==========================================
        const fileName = 'รายงานตรวจสอบเด็กเลขบัตรประชาชนซ้ำ_' + today.toISOString().slice(0, 10) + '.xlsx';
        XLSX.writeFile(wb, fileName);

        hideLoading();

        Swal.fire({
            icon: 'success',
            title: 'ส่งออกไฟล์สำเร็จ!',
            html: `
                <div style="font-family:Kanit; font-size:14px;">
                    <p>ไฟล์: <strong>${esc(fileName)}</strong></p>
                    <p style="color:#64748b; font-size:13px; margin-top:8px;">
                        รวมเด็กที่พบข้อมูลซ้ำ ${DUP_DATA.length} คน (มี ${wb.SheetNames.length} แผ่นงาน)
                    </p>
                </div>
            `,
            timer: 3000,
            showConfirmButton: false
        });

    } catch (err) {
        console.error('exportDuplicateReportExcel error:', err);
        hideLoading();
        Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
}




// ============================================================
// OUT OF AREA CHILDREN PAGE (Type = 2, 4 — นอกกลุ่มเป้าหมาย)
// ============================================================
let OUT_OF_AREA_DATA = [];

async function loadOutOfAreaChildrenPage() {
    let page = document.getElementById('outOfAreaChildrenPage');
    if (!page) {
        page = document.createElement('div');
        page.id = 'outOfAreaChildrenPage';
        page.className = 'page';
        document.getElementById('contentArea').appendChild(page);
    }
    page.classList.add('active');
    showLoading('กำลังโหลดข้อมูลเด็กนอกกลุ่มเป้าหมาย...');

    try {
        const fRes = await callGAS('getFacilityMap', []);
        APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});

        const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทุกสถานพยาบาล --');
        const isSpecialOfficer = isSpecialOfficerUser();
        let facilityFilterHtml = '';
        if (isAdminAmpurUser() || isSpecialOfficer) {
            facilityFilterHtml = `
                <div class="filter-group">
                    <label>สถานพยาบาล</label>
                    <select id="oofFacility">${facilityOptions}</select>
                </div>
            `;
        }

        page.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
                <div>
                    <div class="page-title" style="margin-bottom:4px;"><i class="fas fa-users-slash"></i> ค้นหารายชื่อเด็กนอกกลุ่มเป้าหมาย (Type 2, 4)</div>
                    <div style="color:#64748b; font-size:13px;">รายชื่อเด็กที่ไม่อยู่ในกลุ่มเป้าหมายหลัก (Type 2: ไม่มีชื่อในทะเบียนบ้านแต่อาศัยอยู่จริง, Type 4: ไม่มีชื่อในทะเบียนบ้านและไม่ได้อาศัยอยู่จริง แต่มารับบริการ) เพื่อค้นหาประวัติวัคซีน</div>
                </div>
                <div>
                    <button id="oofExportBtn" class="btn" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 4px rgba(16,185,129,0.2);">
                        <i class="fas fa-file-excel"></i> ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- สรุปตัวเลขสถิติเด็กนอกกลุ่มเป้าหมาย -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:16px; margin-bottom:20px;">
                <div style="background:white; border-radius:12px; padding:16px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:16px; border-left:4px solid #6366f1;">
                    <div style="width:48px; height:48px; border-radius:10px; background:#e0e7ff; color:#4f46e5; display:flex; align-items:center; justify-content:center; font-size:20px;">
                        <i class="fas fa-street-view"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">เด็กนอกกลุ่มเป้าหมายทั้งหมด (Type 2, 4)</div>
                        <div id="oofStatTotal" style="font-size:24px; font-weight:700; color:#1e293b;">0 <span style="font-size:14px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:16px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:16px; border-left:4px solid #10b981;">
                    <div style="width:48px; height:48px; border-radius:10px; background:#dcfce7; color:#10b981; display:flex; align-items:center; justify-content:center; font-size:20px;">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">ตามนัดปกติ / ครบตามเกณฑ์</div>
                        <div id="oofStatNormal" style="font-size:24px; font-weight:700; color:#059669;">0 <span style="font-size:14px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:16px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:16px; border-left:4px solid #ef4444;">
                    <div style="width:48px; height:48px; border-radius:10px; background:#fee2e2; color:#ef4444; display:flex; align-items:center; justify-content:center; font-size:20px;">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">ขาดนัด</div>
                        <div id="oofStatMissed" style="font-size:24px; font-weight:700; color:#dc2626;">0 <span style="font-size:14px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
            </div>

            <!-- กล่องตัวกรอง -->
            <div class="filter-bar" style="background:white; border-radius:12px; padding:16px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); margin-bottom:20px;">
                ${facilityFilterHtml}
                <div class="filter-group" style="flex:1.5; min-width:240px;">
                    <label>ค้นหา (เลขบัตร 13 หลัก / HN / ชื่อ-สกุล / เบอร์โทร)</label>
                    <input type="text" id="oofSearch" placeholder="พิมพ์เพื่อค้นหา..." autocomplete="off">
                </div>
                <div class="filter-group">
                    <label>สถานะวัคซีน</label>
                    <select id="oofStatus">
                        <option value="ทั้งหมด">ทั้งหมด</option>
                        <option value="ตามนัดปกติ">ตามนัดปกติ</option>
                        <option value="ขาดนัด">ขาดนัด</option>
                        <option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>
                        <option value="ครบตามเกณฑ์">ครบตามเกณฑ์</option>
                    </select>
                </div>
                <div class="filter-actions" style="display:flex; gap:8px; align-items:flex-end;">
                    <button class="btn-filter" id="oofSearchBtn"><i class="fas fa-search"></i> ค้นหา</button>
                    <button class="btn-reset" id="oofResetBtn"><i class="fas fa-undo"></i> รีเซ็ต</button>
                </div>
            </div>

            <!-- ตารางข้อมูล -->
            <div class="data-table" style="width:100%; overflow-x:auto; background:white; border-radius:12px; padding:16px; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                <table id="outOfAreaTable" class="display nowrap" style="width:100%;">
                    <thead>
                        <tr>
                            <th>สถานพยาบาล</th>
                            <th>เลขบัตรประชาชน</th>
                            <th>HN</th>
                            <th>ชื่อ-สกุล</th>
                            <th>ว/ด/ปเกิด</th>
                            <th>อายุ</th>
                            <th>ประเภท</th>
                            <th>บ้านเลขที่</th>
                            <th>หมู่ที่</th>
                            <th>ตำบล</th>
                            <th>เบอร์โทร</th>
                            <th>สถานะวัคซีน</th>
                            <th>จัดการ</th>
                        </tr>
                    </thead>
                    <tbody id="outOfAreaTbody">
                        <tr><td colspan="13" class="no-data" style="text-align:center; padding:40px;"><i class="fas fa-spinner fa-pulse"></i> กำลังโหลดข้อมูล...</td></tr>
                    </tbody>
                </table>
            </div>
        `;

        document.getElementById('oofSearchBtn').addEventListener('click', doOutOfAreaChildSearch);
        document.getElementById('oofResetBtn').addEventListener('click', function() {
            const facEl = document.getElementById('oofFacility');
            if (facEl) facEl.value = 'ทั้งหมด';
            document.getElementById('oofSearch').value = '';
            document.getElementById('oofStatus').value = 'ทั้งหมด';
            doOutOfAreaChildSearch();
        });
        document.getElementById('oofSearch').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') doOutOfAreaChildSearch();
        });
        document.getElementById('oofExportBtn').addEventListener('click', exportOutOfAreaToExcel);

        await doOutOfAreaChildSearch();
        hideLoading();
    } catch (err) {
        hideLoading();
        console.error('loadOutOfAreaChildrenPage error:', err);
        page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาดในการโหลดหน้าเด็กนอกกลุ่มเป้าหมาย: ' + esc(err.message) + '</div>';
    }
}

async function doOutOfAreaChildSearch() {
    showLoading('กำลังค้นหาข้อมูลเด็กนอกกลุ่มเป้าหมาย...');
    
    const searchVal = document.getElementById('oofSearch') ? document.getElementById('oofSearch').value.trim() : '';
    const statusVal = document.getElementById('oofStatus') ? document.getElementById('oofStatus').value : 'ทั้งหมด';
    const facEl = document.getElementById('oofFacility');
    
    if (searchVal || statusVal !== 'ทั้งหมด') {
        logActivity('VIEW', 'view', `ค้นหารายชื่อเด็กนอกกลุ่มเป้าหมาย Type 2,4 — คำค้น: "${searchVal || '-'}", สถานะ: ${statusVal}`);
    }

    const filters = {
        hcode: facEl ? facEl.value : 'ทั้งหมด',
        search: searchVal,
        status: statusVal,
        userRole: APP.currentUser.role,
        userHcode: APP.currentUser.hcode
    };

    try {
        const result = await callGAS('getOutOfAreaChildren', [filters]);
        hideLoading();
        const tbody = document.getElementById('outOfAreaTbody');
        if (!tbody) return;

        destroyDT('outOfAreaTable');

        OUT_OF_AREA_DATA = (result && result.success && result.children) ? result.children : [];

        // อัปเดตการ์ดสถิติ
        const total = OUT_OF_AREA_DATA.length;
        let normalCount = 0;
        let missedCount = 0;

        OUT_OF_AREA_DATA.forEach(c => {
            if (c.status === 'ตามนัดปกติ' || c.status === 'ครบตามเกณฑ์') normalCount++;
            else if (c.status === 'ขาดนัด') missedCount++;
        });

        const statTotalEl = document.getElementById('oofStatTotal');
        const statNormalEl = document.getElementById('oofStatNormal');
        const statMissedEl = document.getElementById('oofStatMissed');
        if (statTotalEl) statTotalEl.innerHTML = `${total.toLocaleString()} <span style="font-size:14px; font-weight:400; color:#64748b;">คน</span>`;
        if (statNormalEl) statNormalEl.innerHTML = `${normalCount.toLocaleString()} <span style="font-size:14px; font-weight:400; color:#64748b;">คน</span>`;
        if (statMissedEl) statMissedEl.innerHTML = `${missedCount.toLocaleString()} <span style="font-size:14px; font-weight:400; color:#64748b;">คน</span>`;

        if (OUT_OF_AREA_DATA.length === 0) {
            tbody.innerHTML = '<tr><td colspan="13" class="no-data" style="text-align:center; padding:40px;"><i class="fas fa-inbox" style="font-size:24px; margin-bottom:10px; color:#94a3b8;"></i><br>ไม่พบข้อมูลเด็กนอกกลุ่มเป้าหมาย (Type 2, 4) ตามเงื่อนไขที่ค้นหา</td></tr>';
        } else {
            tbody.innerHTML = OUT_OF_AREA_DATA.map(function(c) {
                const statusOpts = ['ตามนัดปกติ', 'ขาดนัด', 'ปฏิเสธวัคซีน', 'ครบตามเกณฑ์'].map(function(s) {
                    return `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`;
                }).join('');

                const ageSortVal = parseAgeToMonths(c.age);
                let statusDisplay = '<span class="status-badge ' + getStatusClass(c.status) + '">' + esc(c.status) + '</span>';
                if (c.status === 'ขาดนัด' && c.missingVaccines) {
                    statusDisplay += '<div style="font-size: 11px; color: #ef4444; margin-top: 4px; line-height: 1.3; max-width: 180px; white-space: normal;">ขาด: ' + esc(c.missingVaccines) + '</div>';
                }

                const displayName = getFacilityDisplayName(c.hcode, c.hname);
                const cleanPhone = (c.phone && c.phone !== '-') ? c.phone.replace(/[^0-9+]/g, '') : '';
                const quickCallBtn = cleanPhone ? '<a href="tel:' + cleanPhone + '" class="action-btn" style="color:#10b981;" title="โทร ' + esc(c.phone) + '"><i class="fas fa-phone-alt"></i></a> ' : '';
                const quickNavBtn = (c.gps && c.gps.includes(',')) ? '<a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(c.gps.trim()) + '" target="_blank" class="action-btn" style="color:#2563eb;" title="นำทาง Google Maps"><i class="fas fa-directions"></i></a> ' : '';
                const formattedCid = formatCid(c.cid || c.id);

                return '<tr>' +
                    '<td><span style="color:#0284c7; font-weight:500;">' + esc(displayName) + '</span></td>' +
                    '<td style="font-family:monospace; font-size:13px; font-weight:500;">' + esc(formattedCid) + '</td>' +
                    '<td style="font-family:monospace; font-size:13px;">' + esc(c.hn) + '</td>' +
                    '<td style="font-weight:500;">' + esc(c.fullname) + '</td>' +
                    '<td>' + esc(c.birthDate || '-') + '</td>' +
                    '<td data-sort="' + ageSortVal + '">' + esc(c.age) + '</td>' +
                    '<td><span style="display:inline-block; font-size:11px; background:' + (c.type === 2 ? '#fef9c3' : '#e0e7ff') + '; color:' + (c.type === 2 ? '#854d0e' : '#4338ca') + '; padding:3px 8px; border-radius:6px; font-weight:600;">' + (c.type === 2 ? 'Type 2 (นอกกลุ่มเป้าหมาย)' : 'Type 4 (นอกเขต)') + '</span></td>' +
                    '<td>' + esc(c.houseNumber) + '</td>' +
                    '<td>' + esc(c.village) + '</td>' +
                    '<td>' + esc(c.subdistrict || '-') + '</td>' +
                    '<td>' + (cleanPhone ? '<span style="color:#10b981; font-weight:500;">' + esc(c.phone) + '</span>' : '-') + '</td>' +
                    '<td>' + statusDisplay + '</td>' +
                    '<td style="white-space:nowrap;">' +
                        quickCallBtn +
                        quickNavBtn +
                        '<button class="action-btn view" title="รายละเอียดประวัติวัคซีน" onclick="viewChildFromMap(\'' + esc((c.id && c.id !== '-' && c.id !== '0') ? c.id : (c.hn && c.hn !== '-' ? c.hn : (c.cid || ''))) + '\',\'' + esc(c.fullname || '') + '\')"><i class="fas fa-eye"></i></button> ' +
                        '<select class="status-select" title="เปลี่ยนสถานะ" onchange="changeStatus(\'' + esc(c.fullname) + '\',this)" data-childid="' + esc(c.id || c.hn) + '">' +
                            '<option value="">เปลี่ยนสถานะ</option>' + statusOpts +
                        '</select>' +
                    '</td>' +
                    '</tr>';
            }).join('');
        }

        initDT('outOfAreaTable', {
            scrollX: true,
            autoWidth: false,
            order: [[3, 'asc']],
            columnDefs: [{ orderable: false, targets: [12] }]
        });
    } catch (err) {
        hideLoading();
        console.error('doOutOfAreaChildSearch error:', err);
        const tbody = document.getElementById('outOfAreaTbody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="13" class="no-data" style="color:#dc3545;">เกิดข้อผิดพลาด: ' + esc(err.message) + '</td></tr>';
        }
    }
}

function exportOutOfAreaToExcel() {
    if (!OUT_OF_AREA_DATA || OUT_OF_AREA_DATA.length === 0) {
        Swal.fire('\u0E41\u0E08\u0E49\u0E07\u0E40\u0E15\u0E37\u0E2D\u0E19', '\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E2A\u0E48\u0E07\u0E2D\u0E2D\u0E01 Excel', 'info');
        return;
    }

    try {
        showLoading('\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E47\u0E1F\u0E25\u0E4C Excel...');

        // Deduplicate rows by primary key = hcode, CID
        const seen = new Set();
        const uniqueOutOfArea = [];
        OUT_OF_AREA_DATA.forEach(c => {
            const hcode = String(c.hcode || '').trim();
            const cid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
            const hn = String(c.hn || '').trim();
            const key = cid.length >= 5 ? `${hcode}_${cid}` : `${hcode}_${hn}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueOutOfArea.push(c);
            }
        });

        const wb = XLSX.utils.book_new();
        const today = new Date();
        const thaiDateStr = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear() + 543}`;

        const rows = [
            ['รายงานรายชื่อเด็กนอกกลุ่มเป้าหมาย (Type 2, 4)'],
            ['เครือข่ายสุขภาพอำเภอเทพา จังหวัดสงขลา'],
            [`วันที่ออกรายงาน: ${thaiDateStr} | จำนวนเด็กนอกกลุ่มเป้าหมายทั้งหมด: ${uniqueOutOfArea.length} คน`],
            [],
            ['#', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'เลขบัตรประชาชน (CID)', 'HN', 'ชื่อ-สกุล', 'ว/ด/ปเกิด', 'อายุ', 'ประเภท', 'บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'เบอร์โทรศัพท์', 'สถานะวัคซีน', 'วัคซีนที่ขาด']
        ];

        uniqueOutOfArea.forEach((c, idx) => {
            const facName = getFacilityDisplayName(c.hcode, c.hname);
            rows.push([
                idx + 1,
                c.hcode || '',
                facName,
                String(c.cid || c.id || ''),
                c.hn || '',
                c.fullname || '',
                (c.school && c.school !== '-' && c.school !== '0') ? c.school : 'ยังไม่ระบุ',
                c.birthDate || '',
                c.age || '',
                'Type ' + (c.type || 4) + (c.type === 2 ? ' (นอกกลุ่มเป้าหมาย)' : ' (นอกเขต)'),
                c.houseNumber || '',
                c.village || '',
                c.subdistrict || '',
                c.phone || '',
                c.status || '',
                c.missingVaccines || ''
            ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 14 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 14 } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: 14 } }
        ];
        ws['!cols'] = [
            { wch: 6 },   // #
            { wch: 14 },  // รหัสสถานพยาบาล
            { wch: 28 },  // สถานพยาบาล
            { wch: 20 },  // CID
            { wch: 14 },  // HN
            { wch: 26 },  // ชื่อ-สกุล
            { wch: 14 },  // วันเกิด
            { wch: 12 },  // อายุ
            { wch: 18 },  // ประเภท
            { wch: 12 },  // บ้านเลขที่
            { wch: 10 },  // หมู่
            { wch: 16 },  // ตำบล
            { wch: 16 },  // โทรศัพท์
            { wch: 16 },  // สถานะวัคซีน
            { wch: 28 }   // วัคซีนที่ขาด
        ];

        XLSX.utils.book_append_sheet(wb, ws, 'เด็กนอกกลุ่มเป้าหมาย');
        const fileName = 'รายงานรายชื่อเด็กนอกกลุ่มเป้าหมาย_Type2_4_' + today.toISOString().slice(0, 10) + '.xlsx';
        XLSX.writeFile(wb, fileName);

        hideLoading();
        Swal.fire({
            icon: 'success',
            title: 'ส่งออกไฟล์สำเร็จ!',
            html: `<div style="font-family:Kanit; font-size:14px;"><p>ไฟล์: <strong>${esc(fileName)}</strong></p><p style="color:#64748b; font-size:13px; margin-top:8px;">จำนวนเด็กนอกกลุ่มเป้าหมายทั้งหมด ${uniqueOutOfArea.length} คน</p></div>`,
            timer: 3000,
            showConfirmButton: false
        });
    } catch (err) {
        console.error('exportOutOfAreaToExcel error:', err);
        hideLoading();
        Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
}

// ============================================================
// 🔍 ค้นหาชื่อเด็กในอำเภอ เพื่อตรวจสอบวัคซีนเด็ก กรณีเด็กไม่ได้อยู่ในเขต
// (District-wide Child Vaccine Search across all facilities & types)
// ============================================================
window.DISTRICT_CHILD_DATA = [];

async function loadDistrictChildSearchPage() {
    let page = document.getElementById('districtChildSearchPage');
    if (!page) {
        page = document.createElement('div');
        page.id = 'districtChildSearchPage';
        page.className = 'page';
        document.getElementById('contentArea').appendChild(page);
    }
    page.classList.add('active');
    showLoading('กำลังโหลดหน้าค้นหาเด็กในอำเภอ...');

    try {
        const fRes = await callGAS('getFacilityMap', []);
        APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});

        // รายชื่อสถานพยาบาลทั้งหมดในอำเภอสำหรับตัวเลือก
        const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทุกสถานพยาบาลในอำเภอ (ค้นหาทั้งอำเภอ) --');

        page.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
                <div>
                    <div class="page-title" style="margin-bottom:4px;"><i class="fas fa-search-location"></i> ค้นหาชื่อเด็กในอำเภอ (ตรวจสอบประวัติวัคซีนข้ามเขต)</div>
                    <div style="color:#64748b; font-size:13px;">ระบบค้นหาประวัติวัคซีนเด็กครอบคลุมทุกสถานพยาบาลในอำเภอ สำหรับตรวจสอบประวัติเด็กที่ไม่ได้อยู่ในเขตรับผิดชอบ หรือมารับบริการข้ามสถานพยาบาล</div>
                </div>
                <div>
                    <button id="dcsExportBtn" class="btn" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 4px rgba(16,185,129,0.2);">
                        <i class="fas fa-file-excel"></i> ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- กล่องตัวกรองและค้นหาหลัก -->
            <div class="filter-bar" style="background:white; border-radius:12px; padding:18px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); margin-bottom:18px; border:1px solid #e2e8f0;">
                <div style="display:flex; flex-wrap:wrap; gap:14px; width:100%; align-items:flex-end;">
                    <div class="filter-group" style="flex:2.5; min-width:280px;">
                        <label style="font-weight:600; color:#0f172a; display:flex; align-items:center; gap:6px;">
                            <i class="fas fa-search" style="color:#0284c7;"></i> ค้นหา (ชื่อ, นามสกุล, เลขบัตร ปชช. 13 หลัก, หรือ HN)
                        </label>
                        <input type="text" id="dcsSearch" placeholder="พิมพ์ชื่อ, นามสกุล, เลขบัตร 13 หลัก หรือ HN เพื่อค้นหา..." autocomplete="off" style="border:1.5px solid #cbd5e1; border-radius:8px; padding:9px 12px; font-size:14px;">
                    </div>
                    <div class="filter-group" style="flex:1.8; min-width:220px;">
                        <label style="font-weight:600; color:#0f172a;">สถานพยาบาลที่สังกัด</label>
                        <select id="dcsFacility" style="border:1.5px solid #cbd5e1; border-radius:8px; padding:9px 12px; font-size:13.5px;">${facilityOptions}</select>
                    </div>
                    <div class="filter-group" style="flex:1.2; min-width:180px;">
                        <label style="font-weight:600; color:#0f172a;">กลุ่มเป้าหมาย (Type)</label>
                        <select id="dcsType" style="border:1.5px solid #cbd5e1; border-radius:8px; padding:9px 12px; font-size:13.5px;">
                            <option value="ทั้งหมด">-- ทุก Type (1, 2, 3, 4) --</option>
                            <option value="1">Type 1: ในเขต (มีชื่อและตัวอยู่)</option>
                            <option value="2">Type 2: นอกพื้นที่ (ตัวอยู่แต่ไม่มีชื่อ)</option>
                            <option value="3">Type 3: ในพื้นที่ (มีชื่อแต่ตัวไม่อยู่)</option>
                            <option value="4">Type 4: นอกเขต (มารับบริการ)</option>
                        </select>
                    </div>
                    <div class="filter-group" style="flex:1.2; min-width:160px;">
                        <label style="font-weight:600; color:#0f172a;">สถานะวัคซีน</label>
                        <select id="dcsStatus" style="border:1.5px solid #cbd5e1; border-radius:8px; padding:9px 12px; font-size:13.5px;">
                            <option value="ทั้งหมด">ทั้งหมด</option>
                            <option value="ตามนัดปกติ">ตามนัดปกติ</option>
                            <option value="ขาดนัด">ขาดนัด</option>
                            <option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>
                            <option value="ครบตามเกณฑ์">ครบตามเกณฑ์</option>
                        </select>
                    </div>
                    <div class="filter-actions" style="display:flex; gap:8px;">
                        <button class="btn-filter" id="dcsSearchBtn" style="background:linear-gradient(135deg, #0284c7, #0d9488); color:white; border:none; padding:10px 18px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 4px rgba(2,132,199,0.25);">
                            <i class="fas fa-search"></i> ค้นหา
                        </button>
                        <button class="btn-reset" id="dcsResetBtn" style="padding:10px 14px; border-radius:8px;">
                            <i class="fas fa-undo"></i> ล้างค่า
                        </button>
                    </div>
                </div>
            </div>

            <!-- สรุปตัวเลขสถิติผลการค้นหา -->
            <div id="dcsStatContainer" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:14px; margin-bottom:18px;">
                <div style="background:white; border-radius:12px; padding:14px 18px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #0284c7;">
                    <div style="width:44px; height:44px; border-radius:10px; background:#e0f2fe; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-child"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">เด็กที่ค้นพบทั้งหมด</div>
                        <div id="dcsStatTotal" style="font-size:22px; font-weight:700; color:#0f172a;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 18px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #10b981;">
                    <div style="width:44px; height:44px; border-radius:10px; background:#dcfce7; color:#10b981; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">ตามนัดปกติ / ครบเกณฑ์</div>
                        <div id="dcsStatNormal" style="font-size:22px; font-weight:700; color:#059669;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 18px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #ef4444;">
                    <div style="width:44px; height:44px; border-radius:10px; background:#fee2e2; color:#ef4444; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-user-times"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">ขาดนัดวัคซีน</div>
                        <div id="dcsStatMissed" style="font-size:22px; font-weight:700; color:#dc2626;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 18px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #f59e0b;">
                    <div style="width:44px; height:44px; border-radius:10px; background:#fef3c7; color:#f59e0b; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-shield-alt"></i>
                    </div>
                    <div>
                        <div style="font-size:12px; color:#64748b; font-weight:500;">เด็กนอกเขต (Type 2, 4)</div>
                        <div id="dcsStatOutOfArea" style="font-size:22px; font-weight:700; color:#d97706;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
            </div>

            <!-- การ์ดแจ้งเตือนคำแนะนำ -->
            <div id="dcsHelpTip" style="background:#f0f9ff; border:1px dashed #0284c7; border-radius:10px; padding:12px 16px; margin-bottom:16px; display:flex; align-items:center; gap:12px; color:#0369a1; font-size:13px;">
                <i class="fas fa-info-circle" style="font-size:18px; flex-shrink:0;"></i>
                <div>
                    <strong>คำแนะนำ:</strong> สามารถพิมพ์เพียงบางส่วนของชื่อ นามสกุล หรือเลขบัตร 13 หลัก แล้วกด <strong>"ค้นหา"</strong> หรือกด <strong>Enter</strong> ระบบจะดึงประวัติวัคซีนครบถ้วนจากทุก รพ.สต. ในอำเภอเทพา สามารถกดปุ่ม <strong><i class="fas fa-eye"></i> ดูประวัติวัคซีน</strong> เพื่อดูและพิมพ์สมุดวัคซีนได้ทันที
                </div>
            </div>

            <!-- ตารางแสดงผลข้อมูล -->
            <div class="data-table" style="width:100%; overflow-x:auto; background:white; border-radius:12px; padding:16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); border:1px solid #e2e8f0;">
                <table id="districtChildSearchTable" class="display nowrap" style="width:100%;">
                    <thead>
                        <tr>
                            <th>สถานพยาบาลที่สังกัด</th>
                            <th>เลขบัตรประชาชน (CID)</th>
                            <th>HN</th>
                            <th>ชื่อ-สกุล</th>
                            <th>ว/ด/ปเกิด</th>
                            <th>อายุ</th>
                            <th>กลุ่ม (Type)</th>
                            <th>ที่อยู่ (บ้าน/หมู่/ตำบล)</th>
                            <th>ผู้ปกครอง / เบอร์โทร</th>
                            <th>สถานะวัคซีน</th>
                            <th style="text-align:center;">จัดการ / ประวัติวัคซีน</th>
                        </tr>
                    </thead>
                    <tbody id="districtChildSearchTbody">
                        <tr><td colspan="11" class="no-data" style="text-align:center; padding:40px;"><i class="fas fa-spinner fa-pulse"></i> กำลังโหลดข้อมูล...</td></tr>
                    </tbody>
                </table>
            </div>
        `;

        document.getElementById('dcsSearchBtn').addEventListener('click', doDistrictChildSearch);
        document.getElementById('dcsResetBtn').addEventListener('click', function() {
            document.getElementById('dcsSearch').value = '';
            document.getElementById('dcsFacility').value = 'ทั้งหมด';
            document.getElementById('dcsType').value = 'ทั้งหมด';
            document.getElementById('dcsStatus').value = 'ทั้งหมด';
            doDistrictChildSearch();
        });
        document.getElementById('dcsSearch').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') doDistrictChildSearch();
        });
        document.getElementById('dcsFacility').addEventListener('change', doDistrictChildSearch);
        document.getElementById('dcsType').addEventListener('change', doDistrictChildSearch);
        document.getElementById('dcsStatus').addEventListener('change', doDistrictChildSearch);
        document.getElementById('dcsExportBtn').addEventListener('click', exportDistrictChildSearchToExcel);

        // ดึงข้อมูลครั้งแรก
        await doDistrictChildSearch();
        hideLoading();

    } catch (err) {
        hideLoading();
        console.error('loadDistrictChildSearchPage error:', err);
        page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาดในการโหลดหน้าค้นหาเด็กในอำเภอ: ' + esc(err.message) + '</div>';
    }
}

async function doDistrictChildSearch() {
    showLoading('กำลังค้นหาข้อมูลเด็กในอำเภอ...');

    const searchVal = document.getElementById('dcsSearch') ? document.getElementById('dcsSearch').value.trim() : '';
    const facVal = document.getElementById('dcsFacility') ? document.getElementById('dcsFacility').value : 'ทั้งหมด';
    const typeVal = document.getElementById('dcsType') ? document.getElementById('dcsType').value : 'ทั้งหมด';
    const statusVal = document.getElementById('dcsStatus') ? document.getElementById('dcsStatus').value : 'ทั้งหมด';

    if (searchVal || facVal !== 'ทั้งหมด' || typeVal !== 'ทั้งหมด' || statusVal !== 'ทั้งหมด') {
        logActivity('VIEW', 'search', `ค้นหาเด็กในอำเภอ: คำค้น "${searchVal || '-'}", สถานพยาบาล: ${facVal}, Type: ${typeVal}, สถานะ: ${statusVal}`);
    }

    const filters = {
        search: searchVal,
        hcode: facVal,
        type: typeVal,
        status: statusVal
    };

    try {
        const result = await callGAS('searchDistrictChildren', [filters]);
        hideLoading();

        const tbody = document.getElementById('districtChildSearchTbody');
        if (!tbody) return;

        destroyDT('districtChildSearchTable');

        let children = (result.success && result.children) ? result.children : [];
        window.DISTRICT_CHILD_DATA = children;

        // สรุปสถิติผลการค้นหา
        const total = children.length;
        const normalCount = children.filter(c => c.status === 'ตามนัดปกติ' || c.status === 'ครบตามเกณฑ์').length;
        const missedCount = children.filter(c => c.status === 'ขาดนัด').length;
        const outOfAreaCount = children.filter(c => c.type === 2 || c.type === 4).length;

        const elTot = document.getElementById('dcsStatTotal');
        const elNorm = document.getElementById('dcsStatNormal');
        const elMiss = document.getElementById('dcsStatMissed');
        const elOut = document.getElementById('dcsStatOutOfArea');

        if (elTot) elTot.innerHTML = `${total} <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span>`;
        if (elNorm) elNorm.innerHTML = `${normalCount} <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span>`;
        if (elMiss) elMiss.innerHTML = `${missedCount} <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span>`;
        if (elOut) elOut.innerHTML = `${outOfAreaCount} <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span>`;

        if (children.length === 0) {
            tbody.innerHTML = '<tr><td colspan="11" class="no-data" style="text-align:center; padding:36px; color:#64748b;"><i class="fas fa-search" style="font-size:24px; color:#94a3b8; margin-bottom:8px; display:block;"></i> ไม่พบข้อมูลเด็กตามคำค้นหาในอำเภอเทพา</td></tr>';
            return;
        }

        tbody.innerHTML = children.map(function(c) {
            const statusOpts = ['ตามนัดปกติ', 'ขาดนัด', 'ปฏิเสธวัคซีน', 'ครบตามเกณฑ์'].map(function(s) {
                return `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`;
            }).join('');

            const dynamicAge = (typeof calculateAgeString === 'function') ? calculateAgeString(c.birthDate || c.dob) : '';
            const displayAge = (dynamicAge && dynamicAge !== '-') ? dynamicAge : (c.age || '-');

            let statusDisplay = '<span class="status-badge ' + getStatusClass(c.status) + '">' + esc(c.status) + '</span>';
            if (c.status === 'ขาดนัด' && c.missingVaccines) {
                statusDisplay += '<div style="font-size:11px; color:#ef4444; margin-top:3px; line-height:1.2; max-width:180px; white-space:normal;">ขาด: ' + esc(c.missingVaccines) + '</div>';
            }

            const facDisplayName = getFacilityDisplayName(c.hcode, c.hname);
            const facBadge = `<span class="badge" style="background:#e0f2fe; color:#0369a1; padding:4px 8px; border-radius:6px; font-weight:600; display:inline-flex; align-items:center; gap:5px; font-size:12px;">
                <i class="fas fa-hospital-alt"></i> [${esc(c.hcode)}] ${esc(facDisplayName)}
            </span>`;

            // Badge ประเภท (Type)
            let typeBadge = '';
            if (c.type === 1) {
                typeBadge = '<span class="badge" style="background:#dcfce7; color:#15803d;">Type 1 (ในเขต)</span>';
            } else if (c.type === 2) {
                typeBadge = '<span class="badge" style="background:#fef3c7; color:#b45309;">Type 2 (นอกพื้นที่)</span>';
            } else if (c.type === 3) {
                typeBadge = '<span class="badge" style="background:#e0e7ff; color:#4338ca;">Type 3 (ในพื้นที่)</span>';
            } else if (c.type === 4) {
                typeBadge = '<span class="badge" style="background:#fee2e2; color:#b91c1c;">Type 4 (นอกเขต)</span>';
            } else {
                typeBadge = `<span class="badge" style="background:#f1f5f9; color:#475569;">Type ${esc(c.type)}</span>`;
            }

            const cleanPhone = (c.phone && c.phone !== '-') ? String(c.phone).replace(/[^0-9+]/g, '') : '';
            const quickCallBtn = cleanPhone ? '<a href="tel:' + cleanPhone + '" class="action-btn" style="color:#10b981;" title="โทร ' + esc(c.phone) + '"><i class="fas fa-phone-alt"></i></a> ' : '';
            const quickNavBtn = (c.gps && c.gps.includes(',')) ? '<a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(c.gps.trim()) + '" target="_blank" class="action-btn" style="color:#2563eb;" title="นำทาง Google Maps"><i class="fas fa-directions"></i></a> ' : '';

            const parentInfo = [];
            if (c.father && c.father !== '-') parentInfo.push('บิดา: ' + esc(c.father));
            if (c.mother && c.mother !== '-') parentInfo.push('มารดา: ' + esc(c.mother));
            if (c.phone && c.phone !== '-') parentInfo.push('📞 ' + esc(c.phone));
            const parentText = parentInfo.length > 0 ? parentInfo.join('<br>') : '-';

            const addressText = `${esc(c.houseNumber || '-')} ม.${esc(c.village || '-')} ต.${esc(c.subdistrict || '-')}`;
            const targetChildId = (c.id && c.id !== '-' && c.id !== '0') ? c.id : (c.hn && c.hn !== '-' ? c.hn : (c.cid || ''));

            return '<tr>' +
                '<td>' + facBadge + '</td>' +
                '<td style="font-family:monospace; font-size:13px; font-weight:600; color:#0369a1;">' + esc(c.cid || '-') + '</td>' +
                '<td style="font-family:monospace; font-size:12.5px;">' + esc(c.hn || '-') + '</td>' +
                '<td style="font-weight:600; color:#0f172a;">' + esc(c.fullname) + '</td>' +
                '<td style="font-size:12.5px;">' + esc(formatDate(c.birthDate || c.dob)) + '</td>' +
                '<td>' + esc(displayAge) + '</td>' +
                '<td>' + typeBadge + '</td>' +
                '<td style="font-size:12.5px;">' + addressText + '</td>' +
                '<td style="font-size:12px; line-height:1.3;">' + parentText + '</td>' +
                '<td>' + statusDisplay + '</td>' +
                '<td style="white-space:nowrap; text-align:center;">' +
                    quickCallBtn +
                    quickNavBtn +
                    '<button class="action-btn view" style="background:#0284c7; color:white; border-radius:6px; padding:5px 10px; font-size:12px; font-weight:500; display:inline-flex; align-items:center; gap:5px;" title="ดูประวัติการฉีดวัคซีนสมบูรณ์" onclick="viewChildFromMap(\'' + esc(targetChildId) + '\',\'' + esc(c.fullname || '') + '\')">' +
                        '<i class="fas fa-eye"></i> ดูประวัติวัคซีน' +
                    '</button> ' +
                    '<select class="status-select" title="เปลี่ยนสถานะ" onchange="changeStatus(\'' + esc(c.fullname) + '\',this)" data-childid="' + esc(targetChildId) + '">' +
                        '<option value="">เปลี่ยนสถานะ</option>' + statusOpts +
                    '</select>' +
                '</td>' +
            '</tr>';
        }).join('');

        initDT('districtChildSearchTable', {
            scrollX: true,
            autoWidth: false,
            order: [[3, 'asc']],
            columnDefs: [{ orderable: false, targets: [10] }]
        });

    } catch (err) {
        hideLoading();
        console.error('doDistrictChildSearch error:', err);
        const tbody = document.getElementById('districtChildSearchTbody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="11" class="no-data" style="color:#dc3545;">เกิดข้อผิดพลาดในการค้นหา: ' + esc(err.message) + '</td></tr>';
        }
    }
}

function exportDistrictChildSearchToExcel() {
    if (!window.DISTRICT_CHILD_DATA || window.DISTRICT_CHILD_DATA.length === 0) {
        Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับส่งออก Excel กรุณากดค้นหาข้อมูลก่อน', 'info');
        return;
    }

    try {
        showLoading('กำลังสร้างไฟล์ Excel...');

        const seen = new Set();
        const uniqueList = [];
        window.DISTRICT_CHILD_DATA.forEach(c => {
            const hcode = String(c.hcode || '').trim();
            const cid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
            const hn = String(c.hn || '').trim();
            const key = cid.length >= 5 ? `${hcode}_${cid}` : `${hcode}_${hn}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueList.push(c);
            }
        });

        const wb = XLSX.utils.book_new();
        const today = new Date();
        const thaiDateStr = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear() + 543}`;

        const rows = [
            ['รายงานค้นหารายชื่อเด็กในอำเภอ เพื่อตรวจสอบประวัติวัคซีน (ค้นหาข้ามเขต)'],
            ['เครือข่ายสุขภาพอำเภอเทพา จังหวัดสงขลา'],
            [`วันที่ออกรายงาน: ${thaiDateStr} | จำนวนเด็กที่ค้นพบ: ${uniqueList.length} คน`],
            [],
            ['#', 'รหัสสถานพยาบาล', 'สถานพยาบาลที่สังกัด', 'เลขบัตรประชาชน (CID)', 'HN', 'ชื่อ-สกุล', 'ว/ด/ปเกิด', 'อายุ', 'กลุ่ม (Type)', 'บ้านเลขที่', 'หมู่ที่', 'ชื่อหมู่บ้าน', 'ตำบล', 'บิดา', 'มารดา', 'เบอร์โทรศัพท์', 'สถานะวัคซีน', 'วัคซีนที่ขาด']
        ];

        uniqueList.forEach((c, idx) => {
            const facName = getFacilityDisplayName(c.hcode, c.hname);
            rows.push([
                idx + 1,
                c.hcode || '',
                facName,
                String(c.cid || c.id || ''),
                c.hn || '',
                c.fullname || '',
                c.birthDate || c.dob || '',
                c.age || '',
                'Type ' + (c.type || 1),
                c.houseNumber || '',
                c.village || '',
                c.villageName || '',
                c.subdistrict || '',
                c.father || '',
                c.mother || '',
                c.phone || '',
                c.status || '',
                c.missingVaccines || ''
            ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 17 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 17 } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: 17 } }
        ];
        ws['!cols'] = [
            { wch: 6 },   // #
            { wch: 14 },  // รหัสสถานพยาบาล
            { wch: 28 },  // สถานพยาบาล
            { wch: 20 },  // CID
            { wch: 14 },  // HN
            { wch: 26 },  // ชื่อ-สกุล
            { wch: 14 },  // ว/ด/ปเกิด
            { wch: 12 },  // อายุ
            { wch: 14 },  // กลุ่ม
            { wch: 12 },  // บ้านเลขที่
            { wch: 10 },  // หมู่
            { wch: 18 },  // ชื่อหมู่บ้าน
            { wch: 16 },  // ตำบล
            { wch: 20 },  // บิดา
            { wch: 20 },  // มารดา
            { wch: 16 },  // เบอร์โทร
            { wch: 16 },  // สถานะ
            { wch: 30 }   // วัคซีนที่ขาด
        ];

        XLSX.utils.book_append_sheet(wb, ws, 'ค้นหาเด็กในอำเภอ');
        const fileName = 'รายงานค้นหาเด็กในอำเภอ_ตรวจสอบวัคซีน_' + today.toISOString().slice(0, 10) + '.xlsx';
        XLSX.writeFile(wb, fileName);

        hideLoading();
        Swal.fire({
            icon: 'success',
            title: 'ส่งออกไฟล์สำเร็จ!',
            html: `<div style="font-family:Kanit; font-size:14px;"><p>ไฟล์: <strong>${esc(fileName)}</strong></p><p style="color:#64748b; font-size:13px; margin-top:8px;">จำนวนเด็กที่ค้นพบทั้งหมด ${uniqueList.length} คน</p></div>`,
            timer: 3000,
            showConfirmButton: false
        });
    } catch (err) {
        console.error('exportDistrictChildSearchToExcel error:', err);
        hideLoading();
        Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
}




    
