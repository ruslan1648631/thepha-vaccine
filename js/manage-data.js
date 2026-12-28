    async function loadManageDataPage() {
        const page = document.getElementById('manageDataPage');
        page.classList.add('active');

        page.innerHTML =
            '<div class="page-title" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">' +
            '<div>' +
            '<i class="fas fa-database"></i> จัดการข้อมูลระบบและประวัติการนำเข้า (Data Management & Import History)' +
            '<div style="font-size:12px; font-weight:400; color:#64748b; margin-top:4px;">นำเข้า อัปเดตข้อมูลเด็ก 0-5 ปี และข้อมูลนัดหมาย พร้อมตรวจสอบสถานะความครอบคลุมการนำเข้าข้อมูลรายสถานพยาบาลในอำเภอ</div>' +
            '</div>' +
            '</div>' +

            '</div>' +

            // ส่วนบน: โปรแกรมส่งข้อมูลและการจัดการข้อมูล (2 คอลัมน์)
            '<div class="manage-data-grid">' +
            // คอลัมน์ 1: โปรแกรมส่งข้อมูล VCC Client Sync และประมวลผล
            '<div class="import-action-card">' +
            '<h4 style="color: #0F4C81; font-size: 16px; margin-bottom: 6px; display:flex; align-items:center; gap:8px;">' +
            '<i class="fas fa-cloud-upload-alt"></i> โปรแกรมส่งข้อมูลอัตโนมัติ (VCC Client Sync)' +
            '</h4>' +
            '<p style="font-size: 12.5px; color: #475569; margin-bottom: 14px;">ดาวน์โหลดโปรแกรมสำหรับติดตั้งที่เครื่อง รพ.สต. / PCU เพื่อส่งข้อมูลตรงเข้าสู่ระบบ</p>' +

            // การ์ด 1: ดาวน์โหลดโปรแกรม VCC Client Sync
            '<div style="display: flex; justify-content: space-between; align-items: center; gap: 14px; padding: 16px 18px; background: #EFF6FF; border: 1.5px solid #93C5FD; border-radius: 12px; margin-bottom: 14px; flex-wrap: wrap;">' +
            '<div style="flex: 1; min-width: 220px;">' +
            '<h5 style="margin: 0 0 6px 0; color: #0F4C81; font-size: 15px; font-weight: 700; display:flex; align-items:center; gap:6px;">' +
            '<i class="fas fa-desktop"></i> โปรแกรมส่งข้อมูล VCC Client Sync' +
            '</h5>' +
            '<p style="font-size: 12.5px; color: #1E293B; margin: 0; line-height: 1.55;">' +
            'โปรแกรมนี้ช่วยให้เจ้าหน้าที่ รพ.สต. / PCU สามารถ <strong>"กดส่งข้อมูล"</strong> เด็ก 0-5 ปี + ประวัติวัคซีน เข้าสู่ระบบ VCC Thepha ได้ทันที โดยไม่ต้อง Export Excel และนำเข้าด้วยตนเอง ' +
            '<span style="display:inline-block; margin-top:4px; color:#0F4C81; font-weight:600;">✨ เวอร์ชันใหม่: เพิ่มดึงรายชื่อนักเรียนหญิง ป.5 และนักเรียน ป.6</span>' +
            '</p>' +
            '</div>' +
            '<div style="display:flex; flex-direction:column; gap:8px; align-items:stretch;">' +
            '<a href="https://drive.google.com/file/d/1UMxT4whEzOQ-XZ6LwRrHl0NL6-LMy7C-/view?usp=sharing" target="_blank" rel="noopener noreferrer" class="btn-add" style="border: none; padding: 10px 18px; font-size: 13.5px; font-weight: 600; background: linear-gradient(135deg, #0F4C81, #0D9488); color: #fff; text-decoration: none; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap; box-shadow: 0 3px 10px rgba(15,76,129,0.25);">' +
            '<i class="fas fa-download"></i> ดาวน์โหลดโปรแกรม (ใหม่)' +
            '</a>' +
            '<a href="https://drive.google.com/file/d/15CQeuawxspLvg2mLNdI5q9piVtUJ_eHH/view?usp=sharing" target="_blank" rel="noopener noreferrer" style="border: 1.5px solid #0F4C81; padding: 8px 16px; font-size: 13px; font-weight: 600; background: #FFFFFF; color: #0F4C81; text-decoration: none; border-radius: 10px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; white-space: nowrap;">' +
            '<i class="fas fa-book-open"></i> ขั้นตอนการติดตั้งโปรแกรม' +
            '</a>' +
            '</div>' +
            '</div>' +

            // การ์ด 2: อัปเดตสถานะขาดนัด
            '<div style="display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px;">' +
            '<div style="flex: 1; padding-right: 10px;">' +
            '<h5 style="margin-bottom: 4px; color: #92400e; font-size: 14px; font-weight: 600;">' +
            '<i class="fas fa-calculator"></i> ประมวลผลเด็กขาดนัด (Update Status)' +
            '</h5>' +
            '<p style="font-size: 11.5px; color: #475569; margin: 0; line-height: 1.4;">' +
            'ตรวจสอบวัคซีนล่าสุดเทียบอายุ (ไม่นับ Rota หากได้วัคซีนตามเกณฑ์อายุแล้วถือว่าได้ตามเกณฑ์)' +
            '</p>' +
            '</div>' +
            '<button class="btn-filter" style="border: none; padding: 9px 14px; font-size: 13px; background: #d97706; color: white; white-space: nowrap;" onclick="processMissingVaccines()">' +
            '<i class="fas fa-user-md"></i> อัปเดตขาดนัด' +
            '</button>' +
            '</div>' +
            '</div>' +

            // คอลัมน์ 2: พื้นที่อันตราย (Danger Zone)
            '<div class="import-action-card" style="border-color: #fee2e2;">' +
            '<h4 style="color: #dc2626; font-size: 16px; margin-bottom: 6px; display:flex; align-items:center; gap:8px;">' +
            '<i class="fas fa-exclamation-triangle"></i> พื้นที่อันตราย (Danger Zone)' +
            '</h4>' +
            '<p style="font-size: 12.5px; color: #64748b; margin-bottom: 16px;">การลบข้อมูลในส่วนนี้จะไม่สามารถกู้คืนได้ กรุณาตรวจสอบให้แน่ใจก่อนดำเนินการ</p>' +

            // ลบ Data
            '<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #fff8f8; border: 1px solid #ffcdd2; border-radius: 10px; margin-bottom: 10px;">' +
            '<div>' +
            '<h5 style="margin-bottom: 2px; color: #333; font-size: 13.5px; font-weight: 600;">ลบข้อมูลเด็ก 0-5 ปี (Sheet: data)</h5>' +
            '<p style="font-size: 11.5px; color: #888; margin: 0;">ลบรายชื่อเด็กทั้งหมดในระบบ</p>' +
            '</div>' +
            '<button class="btn-cancel" style="background: #dc3545; color: white; border: none; padding: 8px 12px; font-size: 12.5px; white-space: nowrap;" onclick="confirmClearDataSheet()">' +
            '<i class="fas fa-trash-alt"></i> ลบ Data' +
            '</button>' +
            '</div>' +

            // ลบข้อมูลนักเรียนทั้งหมด (data_student)
            '<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #fff8f8; border: 1px solid #ffcdd2; border-radius: 10px; margin-bottom: 10px;">' +
            '<div>' +
            '<h5 style="margin-bottom: 2px; color: #333; font-size: 13.5px; font-weight: 600;">ลบข้อมูลนักเรียนทั้งหมด (data_student)</h5>' +
            '<p style="font-size: 11.5px; color: #888; margin: 0;">ลบรายชื่อนักเรียน ศพด./อนุบาล/ป.1/ป.5/ป.6 ทั้งหมด</p>' +
            '</div>' +
            '<button class="btn-cancel" style="background: #b91c1c; color: white; border: none; padding: 8px 12px; font-size: 12.5px; white-space: nowrap;" onclick="confirmClearStudentData()">' +
            '<i class="fas fa-user-graduate"></i> ลบนักเรียน' +
            '</button>' +
            '</div>' +


            // ลบนัดหมายเก่า
            '<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #fff8f8; border: 1px solid #ffcdd2; border-radius: 10px; margin-bottom: 10px;">' +
            '<div>' +
            '<h5 style="margin-bottom: 2px; color: #333; font-size: 13.5px; font-weight: 600;">ลบนัดหมายที่ผ่านมาแล้ว (Sheet: Appointment)</h5>' +
            '<p style="font-size: 11.5px; color: #888; margin: 0;">ลบเฉพาะนัดหมายที่ล่วงเลยวันนัดมาแล้ว</p>' +
            '</div>' +
            '<button class="btn-cancel" style="background: #f59e0b; color: white; border: none; padding: 8px 12px; font-size: 12.5px; white-space: nowrap;" onclick="confirmClearOldAppointments()">' +
            '<i class="fas fa-history"></i> ลบนัดเก่า' +
            '</button>' +
            '</div>' +

            // ลบประวัติ Auto
            '<div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #fff8f8; border: 1px solid #ffcdd2; border-radius: 10px;">' +
            '<div>' +
            '<h5 style="margin-bottom: 2px; color: #333; font-size: 13.5px; font-weight: 600;">ลบประวัติ Auto Tracking</h5>' +
            '<p style="font-size: 11.5px; color: #888; margin: 0;">ลบเฉพาะแถว System (Auto) ใน VCC_tracking</p>' +
            '</div>' +
            '<button class="btn-cancel" style="background: #ea5455; color: white; border: none; padding: 8px 12px; font-size: 12.5px; white-space: nowrap;" onclick="confirmClearAutoTracking()">' +
            '<i class="fas fa-robot"></i> ลบ Auto' +
            '</button>' +
            '</div>' +
            '</div>' +
            '</div>' +

            '</div>' +
            '</div>' +

            // ส่วนล่าง: รายงานประวัติและสถานะการนำเข้าข้อมูล
            '<div class="import-history-card">' +
            '<div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; padding-bottom: 14px; border-bottom: 1px solid #e2e8f0;">' +
            '<div>' +
            '<h4 style="margin: 0; font-size: 17px; color: #0f172a; font-weight: 700; display: flex; align-items: center; gap: 8px;">' +
            '<i class="fas fa-history" style="color: #4f46e5;"></i> รายงานประวัติและสถานะการนำเข้าข้อมูลรายสถานพยาบาล' +
            '</h4>' +
            '<div style="font-size: 12.5px; color: #64748b; margin-top: 3px;">' +
            'ตรวจสอบว่าสถานพยาบาลใดในอำเภอนำเข้าข้อมูลแล้วบ้าง เมื่อไหร่ มีข้อมูลเด็ก/นัดหมายในระบบจำนวนเท่าใด' +
            '</div>' +
            '</div>' +
            '<div style="display: flex; gap: 8px; flex-wrap: wrap;">' +
            '<button class="btn-rpt-search" onclick="loadImportHistory(true)" style="background: #4f46e5; padding: 8px 14px; font-size: 13px;" title="โหลดข้อมูลล่าสุดจากระบบ">' +
            '<i class="fas fa-sync-alt"></i> รีเฟรชข้อมูล' +
            '</button>' +
            '<button class="btn-rpt-print" onclick="exportImportHistoryExcel()" style="padding: 8px 14px; font-size: 13px;" title="ดาวน์โหลดเป็นไฟล์ Excel">' +
            '<i class="fas fa-file-excel"></i> ส่งออก Excel' +
            '</button>' +
            '</div>' +
            '</div>' +

            // KPI Summary Strip
            '<div class="import-kpi-strip">' +
            '<div class="import-kpi-item">' +
            '<div class="import-kpi-icon blue"><i class="fas fa-hospital"></i></div>' +
            '<div class="import-kpi-info">' +
            '<div class="kpi-label">สถานพยาบาลทั้งหมด</div>' +
            '<div class="kpi-val" id="kpiTotalFac">-</div>' +
            '</div>' +
            '</div>' +
            '<div class="import-kpi-item">' +
            '<div class="import-kpi-icon green"><i class="fas fa-check-circle"></i></div>' +
            '<div class="import-kpi-info">' +
            '<div class="kpi-label">นำเข้าครบถ้วน (เด็ก+นัด)</div>' +
            '<div class="kpi-val" id="kpiCompleteFac" style="color:#059669;">-</div>' +
            '</div>' +
            '</div>' +
            '<div class="import-kpi-item">' +
            '<div class="import-kpi-icon amber"><i class="fas fa-exclamation-circle"></i></div>' +
            '<div class="import-kpi-info">' +
            '<div class="kpi-label">นำเข้าบางส่วน</div>' +
            '<div class="kpi-val" id="kpiPartialFac" style="color:#d97706;">-</div>' +
            '</div>' +
            '</div>' +
            '<div class="import-kpi-item">' +
            '<div class="import-kpi-icon red"><i class="fas fa-times-circle"></i></div>' +
            '<div class="import-kpi-info">' +
            '<div class="kpi-label">ยังไม่เคยนำเข้า</div>' +
            '<div class="kpi-val" id="kpiNoneFac" style="color:#dc2626;">-</div>' +
            '</div>' +
            '</div>' +
            '</div>' +

            // Tab Navigation & Filters Bar
            '<div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; margin-bottom: 14px;">' +
            '<div class="import-tab-nav" style="margin-bottom: 0;">' +
            '<button class="import-tab-btn active" id="btnTabFacility" onclick="switchImportHistoryTab(\'facility\')">' +
            '<i class="fas fa-table"></i> ตรวจสอบสถานะรายสถานพยาบาล' +
            '</button>' +
            '<button class="import-tab-btn" id="btnTabLogs" onclick="switchImportHistoryTab(\'logs\')">' +
            '<i class="fas fa-list-ul"></i> ประวัติการนำเข้าทั้งหมด (<span id="tabLogsCount">0</span>)' +
            '</button>' +
            '</div>' +

            // Search & Quick Filters
            '<div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">' +
            '<div style="position: relative; min-width: 220px;">' +
            '<i class="fas fa-search" style="position: absolute; left: 10px; top: 11px; color: #94a3b8; font-size: 12px;"></i>' +
            '<input type="text" id="importSearchInput" oninput="onImportFilterChange()" placeholder="ค้นหาสถานพยาบาล / ผู้ใช้งาน..." style="padding: 7px 10px 7px 30px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: \'Kanit\'; font-size: 13px; width: 100%;">' +
            '</div>' +
            '<select id="importStatusFilter" onchange="onImportFilterChange()" style="padding: 7px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: \'Kanit\'; font-size: 13px;">' +
            '<option value="all">สถานะทั้งหมด</option>' +
            '<option value="completed">🟢 นำเข้าครบถ้วน</option>' +
            '<option value="partial">🟡 นำเข้าบางส่วน</option>' +
            '<option value="none">🔴 ยังไม่เคยนำเข้า</option>' +
            '</select>' +
            '</div>' +
            '</div>' +

            // Tab 1: ตารางสถานะรายสถานพยาบาล
            '<div id="tabFacilityContainer">' +
            '<div class="data-table-container" style="overflow-x: auto;">' +
            '<table id="importFacilityTable" class="data-table" style="width: 100%;">' +
            '<thead>' +
            '<tr>' +
            '<th style="width: 45px; text-align: center;">#</th>' +
            '<th style="width: 90px; text-align: center;">รหัส</th>' +
            '<th>สถานพยาบาล</th>' +
            '<th style="min-width: 190px;">ข้อมูลเด็ก 0-5 ปี (data)</th>' +
            '<th style="min-width: 190px;">ข้อมูลนัดหมาย (Appointment)</th>' +
            '<th style="width: 150px; text-align: center;">สถานะภาพรวม</th>' +
            '<th style="width: 120px; text-align: center;">นำเข้าข้อมูล</th>' +
            '</tr>' +
            '</thead>' +
            '<tbody id="importFacilityTbody">' +
            '<tr><td colspan="7" style="text-align: center; padding: 30px; color: #64748b;"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>กำลังโหลดข้อมูลสถานะการนำเข้า...</td></tr>' +
            '</tbody>' +
            '</table>' +
            '</div>' +
            '</div>' +

            '</div>' +

            // Tab 2: ตารางประวัติการนำเข้าทั้งหมด
            '<div id="tabLogsContainer" style="display: none;">' +
            '<div class="data-table-container" style="overflow-x: auto;">' +
            '<table id="importLogsTable" class="data-table" style="width: 100%;">' +
            '<thead>' +
            '<tr>' +
            '<th style="width: 45px; text-align: center;">#</th>' +
            '<th style="width: 150px;">วัน-เวลาที่นำเข้า</th>' +
            '<th style="width: 190px;">สถานพยาบาล</th>' +
            '<th style="width: 160px; text-align: center;">ประเภทข้อมูล</th>' +
            '<th style="width: 150px;">ผู้นำเข้า</th>' +
            '<th>ผลการนำเข้าและรายละเอียด</th>' +
            '</tr>' +
            '</thead>' +
            '<tbody id="importLogsTbody">' +
            '<tr><td colspan="6" style="text-align: center; padding: 30px; color: #64748b;"><i class="fas fa-spinner fa-spin fa-2x"></i><br><br>กำลังโหลดประวัติการนำเข้า...</td></tr>' +
            '</tbody>' +
            '</table>' +
            '</div>' +
            '</div>' +
            '</div>';

        ensureImportDataModal();
        ensureImportApptModal();
        loadImportHistory();
    }

    /* ============================================================
     *  📊 รายงานประวัติและสถานะการนำเข้าข้อมูล (Import History Logic)
     *  ============================================================ */
    let IMPORT_REPORT_DATA = null;
    let CURRENT_IMPORT_TAB = 'facility';

    async function loadImportHistory(forceRefresh) {
        try {
            if (forceRefresh) {
                showLoading('กำลังโหลดประวัติและสถานะการนำเข้า...');
            }
            const currentUser = APP.currentUser || {};
            const res = await callGAS('getImportHistoryReport', [currentUser.role, currentUser.hcode]);
            if (forceRefresh) hideLoading();

            if (!res || !res.success) {
                console.error('getImportHistoryReport failed:', res);
                const tbody = document.getElementById('importFacilityTbody');
                if (tbody) {
                    tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 25px; color: #ef4444;"><i class="fas fa-exclamation-triangle"></i> ไม่สามารถโหลดข้อมูลได้: ' + esc(res?.message || 'เกิดข้อผิดพลาด') + '</td></tr>';
                }
                return;
            }

            IMPORT_REPORT_DATA = res;


            // อัปเดตตัวเลข KPI
            const s = res.summary || {};
            const elTotal = document.getElementById('kpiTotalFac');
            const elComp = document.getElementById('kpiCompleteFac');
            const elPart = document.getElementById('kpiPartialFac');
            const elNone = document.getElementById('kpiNoneFac');
            const elLogsCount = document.getElementById('tabLogsCount');

            if (elTotal) elTotal.textContent = (s.totalFacilities || 0) + ' แห่ง';
            if (elComp) elComp.textContent = (s.completedCount || 0) + ' แห่ง';
            if (elPart) elPart.textContent = (s.partialCount || 0) + ' แห่ง';
            if (elNone) elNone.textContent = (s.notImportedCount || 0) + ' แห่ง';
            if (elLogsCount) elLogsCount.textContent = (s.totalImportLogs || (res.logs && res.logs.length) || 0);

            renderImportFacilityTable();
            renderImportLogsTable();
        } catch (err) {
            if (forceRefresh) hideLoading();
            console.error('loadImportHistory error:', err);
        }
    }

    function switchImportHistoryTab(tabName) {
        CURRENT_IMPORT_TAB = tabName;
        const btnFac = document.getElementById('btnTabFacility');
        const btnLogs = document.getElementById('btnTabLogs');
        const cFac = document.getElementById('tabFacilityContainer');
        const cLogs = document.getElementById('tabLogsContainer');
        const selFilter = document.getElementById('importStatusFilter');

        if (tabName === 'facility') {
            if (btnFac) btnFac.classList.add('active');
            if (btnLogs) btnLogs.classList.remove('active');
            if (cFac) cFac.style.display = 'block';
            if (cLogs) cLogs.style.display = 'none';

            if (selFilter) {
                selFilter.innerHTML =
                    '<option value="all">สถานะทั้งหมด</option>' +
                    '<option value="completed">🟢 นำเข้าครบถ้วน</option>' +
                    '<option value="partial">🟡 นำเข้าบางส่วน</option>' +
                    '<option value="none">🔴 ยังไม่เคยนำเข้า</option>';
            }
        } else {
            if (btnFac) btnFac.classList.remove('active');
            if (btnLogs) btnLogs.classList.add('active');
            if (cFac) cFac.style.display = 'none';
            if (cLogs) cLogs.style.display = 'block';

            if (selFilter) {
                selFilter.innerHTML =
                    '<option value="all">ประเภทข้อมูลทั้งหมด</option>' +
                    '<option value="data">👶 ข้อมูลเด็ก 0-5 ปี (data)</option>' +
                    '<option value="appointment">📅 ข้อมูลนัดหมาย (Appointment)</option>';
            }
        }

        setTimeout(() => {
            if ($.fn.dataTable) {
                $.fn.dataTable.tables({ visible: true, api: true }).columns.adjust();
            }
        }, 50);
    }

    function onImportFilterChange() {
        if (CURRENT_IMPORT_TAB === 'facility') {
            renderImportFacilityTable();
        } else {
            renderImportLogsTable();
        }
    }

    function renderImportFacilityTable() {
        if (!IMPORT_REPORT_DATA || !IMPORT_REPORT_DATA.facilities) return;

        const searchInput = document.getElementById('importSearchInput');
        const statusSelect = document.getElementById('importStatusFilter');
        const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        const statusFilter = statusSelect ? statusSelect.value : 'all';

        let list = IMPORT_REPORT_DATA.facilities.slice();

        if (statusFilter && statusFilter !== 'all') {
            list = list.filter(f => f.status === statusFilter);
        }

        if (query) {
            list = list.filter(f => {
                const code = (f.code || '').toLowerCase();
                const name = (f.name || '').toLowerCase();
                return code.includes(query) || name.includes(query);
            });
        }

        const tbody = document.getElementById('importFacilityTbody');
        if (!tbody) return;

        if (list.length === 0) {
            destroyDT('importFacilityTable');
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding:30px; color:#94a3b8;"><i class="fas fa-inbox fa-2x" style="margin-bottom:8px;"></i><br>ไม่พบข้อมูลสถานพยาบาลตามเงื่อนไข</td></tr>';
            return;
        }

        tbody.innerHTML = list.map((fac, idx) => {
            const hasData = (fac.dataRows > 0) || (fac.lastDataImport !== null);
            const hasAppt = (fac.apptRows > 0) || (fac.lastApptImport !== null);


            // ข้อมูลเด็ก
            let dataHtml = '';
            if (hasData) {
                dataHtml =
                    '<div><strong style="color:#059669; font-size:13px;"><i class="fas fa-check-circle" style="color:#10b981;"></i> ' + (fac.dataRows || 0).toLocaleString() + ' คน</strong></div>' +
                    (fac.lastDataImport ?
                        '<div style="font-size:11px; color:#64748b; margin-top:2px;" title="' + esc(fac.lastDataImport.details) + '">' +
                        '<i class="far fa-clock"></i> ล่าสุด: ' + esc(fac.lastDataImport.timestamp) +
                        '</div>' +
                        '<div style="font-size:11px; color:#64748b;">โดย: ' + esc(fac.lastDataImport.fullname || fac.lastDataImport.username) + '</div>'
                        : '<div style="font-size:11px; color:#64748b; margin-top:2px;">(มีข้อมูลเดิมในระบบ)</div>');
            } else {
                dataHtml = '<span style="color:#ef4444; font-size:12px; font-weight:600;"><i class="fas fa-times-circle"></i> ยังไม่มีข้อมูล</span>';
            }

            // ข้อมูลนัดหมาย
            let apptHtml = '';
            if (hasAppt) {
                apptHtml =
                    '<div><strong style="color:#0284c7; font-size:13px;"><i class="fas fa-check-circle" style="color:#0ea5e9;"></i> ' + (fac.apptRows || 0).toLocaleString() + ' รายการ</strong></div>' +
                    (fac.lastApptImport ?
                        '<div style="font-size:11px; color:#64748b; margin-top:2px;" title="' + esc(fac.lastApptImport.details) + '">' +
                        '<i class="far fa-clock"></i> ล่าสุด: ' + esc(fac.lastApptImport.timestamp) +
                        '</div>' +
                        '<div style="font-size:11px; color:#64748b;">โดย: ' + esc(fac.lastApptImport.fullname || fac.lastApptImport.username) + '</div>'
                        : '<div style="font-size:11px; color:#64748b; margin-top:2px;">(มีข้อมูลเดิมในระบบ)</div>');
            } else {
                apptHtml = '<span style="color:#ef4444; font-size:12px; font-weight:600;"><i class="fas fa-times-circle"></i> ยังไม่มีข้อมูล</span>';
            }

            // สถานะภาพรวม
            let statusBadge = '';
            if (fac.status === 'completed') {
                statusBadge = '<span class="import-status-badge completed"><i class="fas fa-check-circle"></i> นำเข้าครบถ้วน</span>';
            } else if (fac.status === 'partial') {
                statusBadge = '<span class="import-status-badge partial" title="' + esc(fac.statusLabel) + '"><i class="fas fa-exclamation-triangle"></i> นำเข้าบางส่วน</span>';
            } else {
                statusBadge = '<span class="import-status-badge none"><i class="fas fa-times-circle"></i> ยังไม่เคยนำเข้า</span>';
            }

            return (
                '<tr>' +
                '<td style="text-align: center; color: #94a3b8; font-size: 12px; vertical-align: middle;">' + (idx + 1) + '</td>' +
                '<td style="text-align: center; vertical-align: middle;">' +
                '<span style="font-family: monospace; font-size: 12px; font-weight: 700; background: #f1f5f9; padding: 2px 7px; border-radius: 6px; color: #334155;">' +
                esc(fac.code) +
                '</span>' +
                '</td>' +
                '<td style="vertical-align: middle;">' +
                '<div style="font-weight: 600; color: #0f172a; font-size: 13.5px;">' + esc(getFacilityDisplayName(fac.code, fac.name)) + '</div>' +
                '</td>' +
                '<td style="vertical-align: middle;">' +
                dataHtml +
                '</td>' +
                '<td style="vertical-align: middle;">' +
                apptHtml +
                '</td>' +
                '<td style="text-align: center; vertical-align: middle;">' +
                statusBadge +
                '</td>' +
                '<td style="text-align: center; vertical-align: middle; white-space: nowrap;">' +
                '<button class="btn-call-pill" style="background:#ecfdf5; border-color:#a7f3d0; color:#047857;" onclick="openImportDataModal()" title="นำเข้าข้อมูลเด็ก 0-5 ปี">' +
                '<i class="fas fa-upload"></i> เด็ก' +
                '</button>' +
                '<button class="btn-call-pill" style="background:#f5f5f5; border-color:#bfdbfe; color:#1d4ed8; margin-left:4px;" onclick="openImportApptModal()" title="นำเข้าข้อมูลนัดหมาย">' +
                '<i class="fas fa-calendar-plus"></i> นัด' +
                '</button>' +
                '</td>' +
                '</tr>'
            );
        }).join('');

        destroyDT('importFacilityTable');
        initDT('importFacilityTable', {
            scrollX: true,
            autoWidth: false,
            pageLength: 25,
            order: [[0, 'asc']],
            columnDefs: [{ orderable: false, targets: [3, 4, 6] }]
        });
    }

    function renderImportLogsTable() {
        if (!IMPORT_REPORT_DATA || !IMPORT_REPORT_DATA.logs) return;

        const searchInput = document.getElementById('importSearchInput');
        const statusSelect = document.getElementById('importStatusFilter');
        const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
        const typeFilter = statusSelect ? statusSelect.value : 'all';

        let list = IMPORT_REPORT_DATA.logs.slice();

        // เรียงลำดับจากล่าสุดไปหลังสุด (Descending)
        list.sort((a, b) => (b.timeVal || 0) - (a.timeVal || 0));

        if (typeFilter && typeFilter !== 'all') {
            list = list.filter(l => l.datasetType === typeFilter);
        }

        if (query) {
            list = list.filter(l => {
                const code = (l.hcode || '').toLowerCase();
                const name = (l.facilityName || '').toLowerCase();
                const user = (l.username || '').toLowerCase();
                const fn = (l.fullname || '').toLowerCase();
                const det = (l.details || '').toLowerCase();
                return code.includes(query) || name.includes(query) || user.includes(query) || fn.includes(query) || det.includes(query);
            });
        }

        const tbody = document.getElementById('importLogsTbody');
        if (!tbody) return;

        if (list.length === 0) {
            destroyDT('importLogsTable');
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:30px; color:#94a3b8;"><i class="fas fa-inbox fa-2x" style="margin-bottom:8px;"></i><br>ไม่พบประวัติการนำเข้าตามเงื่อนไข</td></tr>';
            return;
        }

        tbody.innerHTML = list.map((l, idx) => {
            const isData = (l.datasetType === 'data');
            const typeBadge = isData
                ? '<span class="import-dataset-tag data"><i class="fas fa-child"></i> ข้อมูลเด็ก 0-5 ปี (data)</span>'
                : '<span class="import-dataset-tag appt"><i class="fas fa-calendar-check"></i> นัดหมาย (Appointment)</span>';

            return (
                '<tr>' +
                '<td style="text-align: center; color: #94a3b8; font-size: 12px; vertical-align: middle;">' + (idx + 1) + '</td>' +
                '<td data-order="' + (l.timeVal || 0) + '" style="vertical-align: middle; white-space: nowrap;">' +
                '<div style="font-weight: 600; color: #334155; font-size: 13px;">' + esc(l.timestamp) + '</div>' +
                '</td>' +
                '<td style="vertical-align: middle;">' +
                '<div style="font-weight: 600; color: #0f172a; font-size: 13px;">' + esc(l.facilityName) + '</div>' +
                '<div style="font-size: 11px; color: #64748b; font-family: monospace;">รหัส: ' + esc(l.hcode) + '</div>' +
                '</td>' +
                '<td style="text-align: center; vertical-align: middle;">' +
                typeBadge +
                '</td>' +
                '<td style="vertical-align: middle;">' +
                '<div style="font-weight: 600; color: #334155; font-size: 12.5px;">' + esc(l.fullname !== '-' ? l.fullname : l.username) + '</div>' +
                '<div style="font-size: 11px; color: #64748b;">@' + esc(l.username) + (l.role ? ' (' + esc(l.role) + ')' : '') + '</div>' +
                '</td>' +
                '<td style="vertical-align: middle;">' +
                '<div style="font-size: 12.5px; color: #1e293b; line-height: 1.4;">' + esc(l.details) + '</div>' +
                '</td>' +
                '</tr>'
            );
        }).join('');

        destroyDT('importLogsTable');
        initDT('importLogsTable', {
            scrollX: true,
            autoWidth: false,
            pageLength: 25,
            order: [[1, 'desc']], // เรียงตามคอลัมน์ วัน-เวลาที่นำเข้า (ล่าสุด -> หลังสุด)
            columnDefs: [{ orderable: false, targets: [5] }]
        });
    }

    async function exportImportHistoryExcel() {
        if (!IMPORT_REPORT_DATA || (!IMPORT_REPORT_DATA.facilities && !IMPORT_REPORT_DATA.logs)) {
            return Swal.fire('แจ้งเตือน', 'ยังไม่มีข้อมูลสำหรับส่งออก', 'info');
        }

        logActivity('EXPORT', 'export', 'ดาวน์โหลดรายงานประวัติและสถานะการนำเข้าข้อมูลรายสถานพยาบาล');
        showLoading('กำลังสร้างไฟล์ Excel...');

        try {
            const wb = XLSX.utils.book_new();
            const today = new Date();
            const thaiDateStr = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear() + 543}`;
            const sm = IMPORT_REPORT_DATA.summary || {};

            // Sheet 1: สถานะรายสถานพยาบาล
            const sheet1Rows = [
                ['รายงานสถานะการนำเข้าข้อมูลรายสถานพยาบาล'],
                ['เครือข่ายสุขภาพอำเภอเทพา จังหวัดสงขลา'],
                [`วันที่ออกรายงาน: ${thaiDateStr} | สถานพยาบาลทั้งหมด: ${sm.totalFacilities || 0} แห่ง | นำเข้าครบถ้วน: ${sm.completedCount || 0} | นำเข้าบางส่วน: ${sm.partialCount || 0} | ยังไม่เคยนำเข้า: ${sm.notImportedCount || 0}`],
                [],
                ['#', 'รหัสสถานพยาบาล', 'ชื่อสถานพยาบาล', 'จำนวนเด็กในฐาน (คน)', 'วันเวลานำเข้าข้อมูลเด็กล่าสุด', 'ผู้นำเข้าข้อมูลเด็ก', 'จำนวนนัดหมายในฐาน (รายการ)', 'วันเวลานำเข้านัดหมายล่าสุด', 'ผู้นำเข้านัดหมาย', 'สถานะภาพรวม']
            ];

            (IMPORT_REPORT_DATA.facilities || []).forEach((f, idx) => {
                sheet1Rows.push([
                    idx + 1,
                    f.code ? String(f.code) : '',
                    f.name || '',
                    f.dataRows || 0,
                    f.lastDataImport ? f.lastDataImport.timestamp : (f.dataRows > 0 ? 'มีข้อมูลเดิม' : 'ยังไม่มีข้อมูล'),
                    f.lastDataImport ? (f.lastDataImport.fullname || f.lastDataImport.username) : '-',
                    f.apptRows || 0,
                    f.lastApptImport ? f.lastApptImport.timestamp : (f.apptRows > 0 ? 'มีข้อมูลเดิม' : 'ยังไม่มีข้อมูล'),
                    f.lastApptImport ? (f.lastApptImport.fullname || f.lastApptImport.username) : '-',
                    f.status === 'completed' ? 'นำเข้าครบถ้วน' : (f.status === 'partial' ? 'นำเข้าบางส่วน' : 'ยังไม่เคยนำเข้า')
                ]);
            });

            const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
            ws1['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } },
                { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
                { s: { r: 2, c: 0 }, e: { r: 2, c: 9 } }
            ];
            ws1['!cols'] = [
                { wch: 6 },  // #
                { wch: 14 }, // รหัส
                { wch: 28 }, // ชื่อ
    // Health facility tracking
    // Health facility tracking
    // Health facility tracking
                { wch: 20 }, // นัดหมาย
    // Health facility tracking
    // Health facility tracking
                { wch: 18 }  // สถานะ
            ];
            XLSX.utils.book_append_sheet(wb, ws1, 'สถานะรายสถานพยาบาล');


            // Sheet 2: ประวัติการนำเข้าทั้งหมด
            const sheet2Rows = [
                ['ประวัติการนำเข้าข้อมูลทั้งหมด (Import Activity Logs)'],
                ['เครือข่ายสุขภาพอำเภอเทพา จังหวัดสงขลา'],
                [`วันที่ออกรายงาน: ${thaiDateStr} | จำนวนบันทึกทั้งหมด: ${(IMPORT_REPORT_DATA.logs || []).length} รายการ`],
                [],
                ['#', 'วัน-เวลาที่นำเข้า', 'รหัสสถานพยาบาล', 'ชื่อสถานพยาบาล', 'ประเภทข้อมูล', 'ผู้ใช้งาน (Username)', 'ชื่อ-สกุลผู้นำเข้า', 'ตำแหน่ง/สิทธิ์', 'รายละเอียดผลการนำเข้า']
            ];

            (IMPORT_REPORT_DATA.logs || []).forEach((l, idx) => {
                sheet2Rows.push([
                    idx + 1,
                    l.timestamp || '',
                    l.hcode || '',
                    l.facilityName || '',
                    l.datasetLabel || l.datasetType || '',
                    l.username || '',
                    l.fullname || '',
                    l.role || '',
                    l.details || ''
                ]);
            });

            const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
            ws2['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
                { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
                { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } }
            ];
            ws2['!cols'] = [
                { wch: 6 },  // #

                { wch: 14 }, // รหัส
                { wch: 28 }, // ชื่อ
                { wch: 24 }, // ประเภท
                { wch: 16 }, // user
                { wch: 22 }, // ชื่อสกุล
                { wch: 16 }, // role
                { wch: 50 }  // รายละเอียด
            ];
            XLSX.utils.book_append_sheet(wb, ws2, 'ประวัติการนำเข้าทั้งหมด');

            XLSX.writeFile(wb, `รายงานสถานะและประวัติการนำเข้าข้อมูล_อำเภอเทพา_${today.getFullYear() + 543}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}.xlsx`);

            hideLoading();
            Swal.fire({
                icon: 'success',
                title: 'ส่งออกไฟล์สำเร็จ!',
                text: 'ดาวน์โหลดไฟล์รายงานประวัติการนำเข้าเรียบร้อย',
                timer: 2000,
                showConfirmButton: false
            });
        } catch (err) {
            hideLoading();
            console.error('exportImportHistoryExcel error:', err);
            Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
        }
    }

    // ============================================================
    // IMPORT MODALS (MODERN)
    // ============================================================

    function ensureImportApptModal() {
        if (document.getElementById('importApptModal')) return;
        document.body.insertAdjacentHTML('beforeend',
            '<div id="importApptModal" class="modal modern-modal">' +
            '<div class="modal-content">' +
            '<div class="modal-header">' +
            '<h3><span class="icon-wrapper green"><i class="fas fa-calendar-check"></i></span> นำเข้าข้อมูลนัดหมายวัคซีน</h3>' +
            '<button class="modal-close" onclick="closeImportApptModal()">×</button>' +
            '</div>' +
            '<div class="modal-body">' +
            '<div class="info-box warning" style="border-color: #28c76f;">' +
            '<p><span class="info-icon" style="background: rgba(40, 199, 111, 0.12); color: #28c76f;"><i class="fas fa-check-double"></i></span> <strong>ระบบจะตรวจสอบการซ้ำซ้อนอัตโนมัติ</strong></p>' +
            '<p style="margin-top: 8px; font-size: 12px; color: #888;">📌 ระบบจะอ้างอิงจาก <strong>HN</strong> และ <strong>รหัสวัคซีน</strong> หากมีนัดหมายนี้อยู่แล้วจะทำการ<span style="color:#ea5455; font-weight:bold;">ข้าม (Skip)</span> แต่ถ้าเป็นนัดใหม่จะเพิ่มต่อท้ายให้ทันที</p>' +
            '<p style="margin-top: 4px; font-size: 12px; color: #dc3545;">⚠️ <strong>Admin_HOS</strong> จะสามารถเพิ่มข้อมูลได้เฉพาะสถานพยาบาลของตนเองเท่านั้น</p>' +
            '</div>' +
            '<div class="info-box" style="margin-bottom: 16px;">' +
            '<p><span class="info-icon"><i class="fas fa-info-circle"></i></span> ระบบจะใช้ <strong>"หัวตาราง" (Header)</strong> ตามไฟล์ที่อัปโหลดอัตโนมัติ</p>' +
            '<p style="font-size: 12px; color: #888; margin-top: 4px;">แนะนำให้มีคอลัมน์: HN, ชื่อ-สกุล, วันที่นัด, วัคซีน, บ้านเลขที่, หมู่ที่, เบอร์โทร, หมายเหตุ</p>' +
            '</div>' +
            '<div class="upload-area" id="apptUploadArea">' +
            '<span class="upload-icon green"><i class="fas fa-cloud-upload-alt"></i></span>' +
            '<h5>คลิกเพื่อเลือกไฟล์ หรือลากไฟล์มาวาง</h5>' +
            '<p>รองรับไฟล์ Excel (.xls, .xlsx) และ CSV</p>' +
            '<div class="file-types"><span>.xls</span><span>.xlsx</span><span>.csv</span></div>' +
            '<input type="file" id="apptFileInput" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel">' +
            '</div>' +
            '<div id="apptFileList" class="file-list-modern" style="display: none;"></div>' +
            '<div id="apptUploadProgress" class="upload-progress-modern">' +
            '<div class="progress-spinner"></div>' +
            '<div class="progress-text">กำลังอัปโหลดและนำเข้า...</div>' +
            '<div class="progress-bar-bg"><div class="progress-bar-fill" id="apptProgressFill"></div></div>' +
            '</div>' +
            '</div>' +
            '<div class="modal-footer">' +
            '<button class="btn-cancel-modern" onclick="closeImportApptModal()">ยกเลิก</button>' +
            '<button class="btn-import green" onclick="processApptImport()"><i class="fas fa-upload"></i> นำเข้าข้อมูล</button>' +
            '</div>' +
            '</div>' +
            '</div>'
        );

        // Drag and Drop support
        const uploadArea = document.getElementById('apptUploadArea');
        const fileInput = document.getElementById('apptFileInput');

        if (uploadArea) {
            uploadArea.addEventListener('dragover', function(e) {
                e.preventDefault();
                this.classList.add('dragover');
            });

            uploadArea.addEventListener('dragleave', function(e) {
                e.preventDefault();
                this.classList.remove('dragover');
            });

            uploadArea.addEventListener('drop', function(e) {
                e.preventDefault();
                this.classList.remove('dragover');
                if (e.dataTransfer.files.length) {
                    fileInput.files = e.dataTransfer.files;
                    handleApptFiles(e.dataTransfer.files);
                }
            });
        }

        if (fileInput) {
            fileInput.addEventListener('change', function() {
                if (this.files.length) {
                    handleApptFiles(this.files);
                }
            });
        }
    }

    function ensureImportDataModal() {
        if (document.getElementById('importDataModal')) return;
        document.body.insertAdjacentHTML('beforeend',
            '<div id="importDataModal" class="modal modern-modal">' +
            '<div class="modal-content">' +
            '<div class="modal-header">' +
            '<h3><span class="icon-wrapper purple"><i class="fas fa-child"></i></span> นำเข้ารายชื่อเด็ก 0–5 ปี</h3>' +
            '<button class="modal-close" onclick="closeImportDataModal()">×</button>' +
            '</div>' +
            '<div class="modal-body">' +
            
            
            // ---- ปรับปรุงกล่องข้อความเตือนให้เป็นแบบ Upsert ----
            '<div class="info-box warning" style="border-color: #0284c7;">' +
            '<p><span class="info-icon" style="background: rgba(0, 0, 0, 0.05); color: #0284c7;"><i class="fas fa-sync"></i></span> <strong>ระบบจะทำงานแบบ Upsert (อัปเดต & เพิ่มใหม่)</strong></p>' +
            '<p style="margin-top: 8px; font-size: 12px; color: #888;">📌 ให้อ้างอิง <strong>hcode</strong> และ <strong>ID</strong> เป็นหลัก: หากมีรหัสอยู่แล้วระบบจะอัปเดตข้อมูลทับของเดิม หากไม่พบระบบจะเพิ่มข้อมูลใหม่</p>' +
            '<p style="margin-top: 4px; font-size: 12px; color: #dc3545;">⚠️ <strong>Admin_HOS</strong> จะสามารถอัปเดต/เพิ่มข้อมูลได้เฉพาะในสถานพยาบาลของตนเองเท่านั้น ข้อมูลที่ไม่ตรงสิทธิ์จะถูกข้าม</p>' +
            '</div>' +
            // ---------------------------------------------
            
            '<div class="upload-area" id="dataUploadArea">' +
            '<span class="upload-icon purple"><i class="fas fa-cloud-upload-alt"></i></span>' +
            '<h5>คลิกเพื่อเลือกไฟล์ หรือลากไฟล์มาวาง</h5>' +
            '<p>รองรับไฟล์ Excel (.xls, .xlsx) และ CSV</p>' +
            '<div class="file-types"><span>.xls</span><span>.xlsx</span><span>.csv</span></div>' +
            '<input type="file" id="dataFileInput" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel">' +
            '</div>' +
            '<div id="dataFileList" class="file-list-modern" style="display: none;"></div>' +
            '<div id="dataUploadProgress" class="upload-progress-modern">' +
            '<div class="progress-spinner"></div>' +
            '<div class="progress-text">กำลังอัปโหลดและนำเข้า...</div>' +
            '<div class="progress-bar-bg"><div class="progress-bar-fill" id="dataProgressFill"></div></div>' +
            '</div>' +
            '</div>' +
            '<div class="modal-footer">' +
            '<button class="btn-cancel-modern" onclick="closeImportDataModal()">ยกเลิก</button>' +
            '<button class="btn-import purple" onclick="processDataImport()"><i class="fas fa-upload"></i> นำเข้าข้อมูล</button>' +
            '</div>' +
            '</div>' +
            '</div>'
        );

        // Drag and Drop support
        const uploadArea = document.getElementById('dataUploadArea');
        const fileInput = document.getElementById('dataFileInput');

        if (uploadArea) {
            uploadArea.addEventListener('dragover', function(e) {
                e.preventDefault();
                this.classList.add('dragover');
            });

            uploadArea.addEventListener('dragleave', function(e) {
                e.preventDefault();
                this.classList.remove('dragover');
            });

            uploadArea.addEventListener('drop', function(e) {
                e.preventDefault();
                this.classList.remove('dragover');
                if (e.dataTransfer.files.length) {
                    fileInput.files = e.dataTransfer.files;
                    handleDataFiles(e.dataTransfer.files);
                }
            });
        }

        if (fileInput) {
            fileInput.addEventListener('change', function() {
                if (this.files.length) {
                    handleDataFiles(this.files);
                }
            });
        }
    }

    // ============================================================
    // MODERN FILE HANDLING (Refactored)
    // ============================================================

    // --- 1. ฟังก์ชันตัวกลางสำหรับสร้าง UI รายชื่อไฟล์ ---
    function renderModernFileList(files, listElementId, removeFuncName) {
        const fileList = document.getElementById(listElementId);
        if (!files || !files.length) {
            fileList.style.display = 'none';
            return;
        }

        fileList.style.display = 'block';
        fileList.innerHTML = Array.from(files).map(function(f, i) {
            const size = (f.size / 1024).toFixed(1) + ' KB';
            const isExcel = f.name.match(/\.(xls|xlsx)$/i);
            const isCsv = f.name.match(/\.csv$/i);
            
            const icon = isExcel ? 'fa-file-excel' : (isCsv ? 'fa-file-csv' : 'fa-file');
            const color = isExcel ? '#28c76f' : (isCsv ? '#17a2b8' : '#0284c7');
            
            return '<div class="file-item-modern">' +
                '<div class="file-info">' +
                '<div class="file-icon" style="color:' + color + ';"><i class="fas ' + icon + '"></i></div>' +
                '<div><div class="file-name">' + esc(f.name) + '</div>' +
                '<div class="file-size">' + size + '</div></div>' +
                '</div>' +
                '<button class="btn-remove" onclick="' + removeFuncName + '(' + i + ')" title="ลบไฟล์"><i class="fas fa-times"></i></button>' +
                '</div>';
        }).join('');
    }

    // --- 2. ฟังก์ชันตัวกลางสำหรับลบไฟล์ออกจาก Input ---
    function removeModernFile(index, inputId, renderFunc) {
        const fileInput = document.getElementById(inputId);
        if (fileInput && fileInput.files) {
            const dt = new DataTransfer();
            const files = Array.from(fileInput.files);
            
            files.splice(index, 1); // ลบไฟล์ตาม index
            files.forEach(f => dt.items.add(f)); // นำไฟล์ที่เหลือใส่กลับเข้าไป
            
            
            fileInput.files = dt.files;
            renderFunc(dt.files); // อัปเดต UI
        }
    }


    // --- 3. ฟังก์ชันหลักที่ผูกกับเหตุการณ์ (Event) ของฝั่ง Data ---
    function handleDataFiles(files) {
        renderModernFileList(files, 'dataFileList', 'removeDataFile');
    }

    function removeDataFile(index) {
        removeModernFile(index, 'dataFileInput', handleDataFiles);
    }


    // --- 4. ฟังก์ชันหลักที่ผูกกับเหตุการณ์ (Event) ของฝั่ง Appointment ---
    function handleApptFiles(files) {
        renderModernFileList(files, 'apptFileList', 'removeApptFile');
    }

    function removeApptFile(index) {
        removeModernFile(index, 'apptFileInput', handleApptFiles);
    }

    // ============================================================
    // OPEN/CLOSE IMPORT MODALS (Refactored)
    // ============================================================

    // OPEN/CLOSE IMPORT MODALS (Refactored)
    // ============================================================

    // --- ฟังก์ชันตัวกลางสำหรับรีเซ็ตหน้าตา UI ของ Modal ---
    function resetImportModalUI(fileInputId, fileListId, progressId) {
        const fileInput = document.getElementById(fileInputId);
        if (fileInput) fileInput.value = '';
        
        const fileList = document.getElementById(fileListId);
        if (fileList) fileList.style.display = 'none';
        
        const progressDiv = document.getElementById(progressId);
        if (progressDiv) progressDiv.style.display = 'none';
    }

    // --- ส่วนของ Appointment ---
    function openImportApptModal() {
        ensureImportApptModal();
        resetImportModalUI('apptFileInput', 'apptFileList', 'apptUploadProgress');
        document.getElementById('importApptModal').classList.add('active');
    }

    function closeImportApptModal() {
        const m = document.getElementById('importApptModal');
        if (m) {
            m.classList.remove('active');
            // รีเซ็ต content หลังปิด 100ms เพื่อให้แอนิเมชันตอนปิดดูสมูท
            setTimeout(function() {
                resetImportModalUI('apptFileInput', 'apptFileList', 'apptUploadProgress');
            }, 100);
        }
    }


    // --- ส่วนของ Data (เด็ก 0-5 ปี) ---
    function openImportDataModal() {
        ensureImportDataModal();
        resetImportModalUI('dataFileInput', 'dataFileList', 'dataUploadProgress');
        document.getElementById('importDataModal').classList.add('active');
    }

    function closeImportDataModal() {
        const m = document.getElementById('importDataModal');
        if (m) {
            m.classList.remove('active');
            // รีเซ็ต content หลังปิด 100ms เพื่อให้แอนิเมชันตอนปิดดูสมูท
            setTimeout(function() {
                resetImportModalUI('dataFileInput', 'dataFileList', 'dataUploadProgress');
            }, 100);
        }
    }

    // ============================================================
    // PROCESS IMPORT
    // ============================================================

    async function processApptImport() {
        try {
            const fileInput = document.getElementById('apptFileInput');
            if (!fileInput || !fileInput.files.length) {
                await Swal.fire('แจ้งเตือน', 'กรุณาเลือกไฟล์ก่อนอัปโหลด', 'warning');
                return;
            }

            const file = fileInput.files[0];
            const progressDiv = document.getElementById('apptUploadProgress');
            const progressFill = document.getElementById('apptProgressFill');

            if (progressDiv) {
                progressDiv.style.display = 'flex';
                if (progressFill) progressFill.style.width = '0%';
            }

            let progress = 0;
            const progressInterval = setInterval(function() {
                if (progress < 90) {
                    progress += Math.random() * 15;
                    if (progress > 90) progress = 90;
                    if (progressFill) progressFill.style.width = progress + '%';
                }
            }, 200);

            showLoading('กำลังอ่านไฟล์...');

            const arrayBuffer = await readFileAsArrayBuffer(file);
            const dataRows = await readExcelData(arrayBuffer);

            clearInterval(progressInterval);
            if (progressFill) progressFill.style.width = '100%';

            if (progressDiv) progressDiv.style.display = 'none';
            hideLoading();

            if (!dataRows || dataRows.length <= 1) {
                await Swal.fire('ผิดพลาด', 'ไม่พบข้อมูลในไฟล์ หรือไฟล์ไม่ถูกต้อง', 'error');
                return;
            }

            const importModal = document.getElementById('importApptModal');
            if (importModal) {
                importModal.classList.remove('active');
            }

            await new Promise(function(resolve) { setTimeout(resolve, 100); });

            const confirmResult = await Swal.fire({
                title: 'ยืนยันการนำเข้านัดหมาย',
                html: `พบข้อมูลในไฟล์ <strong>${dataRows.length - 1} รายการ</strong><br>
                      <span style="color:#059669;font-size:13px;margin-top:8px;display:inline-block;">
                      <i class="fas fa-filter"></i> ระบบจะนำเข้าเฉพาะข้อมูลใหม่เท่านั้น<br>(ข้ามรายการที่มี HN และ รหัสวัคซีน ซ้ำกับข้อมูลเดิม)</span>`,
                icon: 'info',
                showCancelButton: true,
                confirmButtonColor: '#28c76f',
                confirmButtonText: 'ยืนยัน นำเข้าเลย',
                cancelButtonText: 'ยกเลิก',
                allowOutsideClick: false,
                allowEscapeKey: false
            });

            if (!confirmResult.isConfirmed) {
                if (importModal) importModal.classList.add('active');
                return;
            }

            showLoading('กำลังบันทึกข้อมูลเข้าระบบ...');

            if (progressDiv) {
                progressDiv.style.display = 'flex';
                if (progressFill) progressFill.style.width = '0%';
            }

            let uploadProgress = 0;
            const uploadInterval = setInterval(function() {
                if (uploadProgress < 90) {
                    uploadProgress += Math.random() * 10;
                    if (uploadProgress > 90) uploadProgress = 90;
                    if (progressFill) progressFill.style.width = uploadProgress + '%';
                }
            }, 200);

            // ✅ ส่ง role และ hcode ไปให้ Backend
            const response = await callGAS('importAppointments', [dataRows, APP.currentUser.role, APP.currentUser.hcode]);

            clearInterval(uploadInterval);
            if (progressFill) progressFill.style.width = '100%';
            hideLoading();

            await new Promise(function(resolve) { setTimeout(resolve, 500); });
            if (progressDiv) progressDiv.style.display = 'none';

            if (response && response.success) {
                if (importModal) importModal.classList.remove('active');

                // ✅ Audit Log
                logActivity('UPLOAD', 'import',
                    `Import ข้อมูลนัดหมาย (Appointment) ${dataRows.length - 1} แถว — ${response.message}`);

                if (typeof loadImportHistory === 'function') {
                    loadImportHistory(true);
                }
                
                Swal.fire({
                    icon: 'success',
                    title: 'สำเร็จ!',
                    text: response.message || 'นำเข้าข้อมูลเรียบร้อย',
                    timer: 2500,
                    showConfirmButton: false
                }).then(function() {
                    if (fileInput) fileInput.value = '';
                    const fileList = document.getElementById('apptFileList');
                    if (fileList) fileList.style.display = 'none';
                });
            } else {
                if (importModal) importModal.classList.add('active');
                await Swal.fire('ผิดพลาด', response?.message || 'เกิดข้อผิดพลาด', 'error');
            }

        } catch (error) {
            console.error('Error in processApptImport:', error);
            hideLoading();
            const progressDiv = document.getElementById('apptUploadProgress');
            if (progressDiv) progressDiv.style.display = 'none';

            const importModal = document.getElementById('importApptModal');
            if (importModal) importModal.classList.add('active');

            await Swal.fire('ผิดพลาด', error.message || 'เกิดข้อผิดพลาดในการนำเข้า', 'error');
        }
    }

    async function processDataImport() {
        try {
            const fileInput = document.getElementById('dataFileInput');
            if (!fileInput || !fileInput.files.length) {
                await Swal.fire('แจ้งเตือน', 'กรุณาเลือกไฟล์ก่อนอัปโหลด', 'warning');
                return;
            }

            const file = fileInput.files[0];
            const progressDiv = document.getElementById('dataUploadProgress');
            const progressFill = document.getElementById('dataProgressFill');

            if (progressDiv) {
                progressDiv.style.display = 'flex';
                if (progressFill) progressFill.style.width = '0%';
            }

            let progress = 0;
            const progressInterval = setInterval(function() {
                if (progress < 90) {
                    progress += Math.random() * 15;
                    if (progress > 90) progress = 90;
                    if (progressFill) progressFill.style.width = progress + '%';
                }
            }, 200);

            showLoading('กำลังอ่านไฟล์...');

            const arrayBuffer = await readFileAsArrayBuffer(file);
            const dataRows = await readExcelData(arrayBuffer);

            clearInterval(progressInterval);
            if (progressFill) progressFill.style.width = '100%';

            if (progressDiv) progressDiv.style.display = 'none';
            hideLoading();

            if (!dataRows || dataRows.length <= 1) {
                await Swal.fire('ผิดพลาด', 'ไม่พบข้อมูลในไฟล์ หรือไฟล์ไม่ถูกต้อง', 'error');
                return;
            }

            // ✅ ปิด modal ก่อนให้ Swal ทำงาน
            const importModal = document.getElementById('importDataModal');
            if (importModal) {
                importModal.classList.remove('active');
            }


            // ✅ ให้ modal ปิดเสร็จก่อน
            await new Promise(function(resolve) {
                setTimeout(resolve, 100);
            });


            // ✅ เรียก Swal หลังจากปิด modal (เปลี่ยนข้อความให้ตรงกับระบบ Upsert)
            const confirmResult = await Swal.fire({
                title: 'ยืนยันการนำเข้าข้อมูล',
                html: `พบข้อมูลที่ต้องการนำเข้า <strong>${dataRows.length - 1} รายการ</strong><br>
                      <span style="color:#059669;font-size:13px;margin-top:8px;display:inline-block;">
                      <i class="fas fa-sync"></i> ระบบจะทำการ <strong>อัปเดตข้อมูลเดิมและเพิ่มข้อมูลใหม่ (Upsert)</strong><br>โดยอ้างอิงจากรหัสสถานพยาบาล (hcode) และ ID</span>`,
                icon: 'info', 
                showCancelButton: true,
                confirmButtonColor: '#7c3aed',
                confirmButtonText: 'ยืนยัน นำเข้าเลย',
                cancelButtonText: 'ยกเลิก',
                allowOutsideClick: false,
                allowEscapeKey: false
            });

            if (!confirmResult.isConfirmed) {
                // ✅ เปิด modal อีกครั้งถ้ายกเลิก
                if (importModal) {
                    importModal.classList.add('active');
                }
                return;
            }


            showLoading('กำลังบันทึกข้อมูลเข้าระบบ...');

            if (progressDiv) {
                progressDiv.style.display = 'flex';
                if (progressFill) progressFill.style.width = '0%';
            }

            let uploadProgress = 0;
            const uploadInterval = setInterval(function() {
                if (uploadProgress < 90) {
                    uploadProgress += Math.random() * 10;
                    if (uploadProgress > 90) uploadProgress = 90;
                    if (progressFill) progressFill.style.width = uploadProgress + '%';
                }
            }, 200);


            // ✅ รอให้ GAS function ทำเสร็จ พร้อมส่ง role และ hcode ไปเพื่อเช็คสิทธิ์
            const response = await callGAS('importDataSheet', [dataRows, APP.currentUser.role, APP.currentUser.hcode]);

            clearInterval(uploadInterval);
            if (progressFill) progressFill.style.width = '100%';
            hideLoading();


            // ✅ ให้ progress bar แสดงเสร็จ แล้วค่อยปิด
            await new Promise(function(resolve) {
                setTimeout(resolve, 500);
            });

            if (progressDiv) progressDiv.style.display = 'none';

            if (response && response.success) {
             if (importModal) importModal.classList.remove('active');
    
              // ✅ Audit Log
             logActivity('UPLOAD', 'import',
                 `Import ข้อมูลเด็ก (data) ${dataRows.length - 1} แถว — ${response.message}`);

             if (typeof loadImportHistory === 'function') {
                 loadImportHistory(true);
             }
    
                // ✅ เคลียร์แคชรายงานทั้งหมด เพื่อให้ผู้ใช้กดประมวลผลใหม่ได้อย่างถูกต้อง
                if (typeof APP !== 'undefined' && APP) {
                    APP.coverageData = null;
                }
                window.DTP_RAW_CHILDREN = null;
                window.PCV_RAW_CHILDREN = null;
                window.DTP_CACHE = null;
                window.PCV_CACHE = null;

                Swal.fire({
                    icon: 'success',
                    title: 'นำเข้าและอัปเดตข้อมูลสำเร็จ!',
                    html: `<div style="font-family:Kanit; font-size:14px; text-align:left;">
                        <p style="margin-bottom:8px;">${esc(response.message || 'นำเข้าและอัปเดตข้อมูลเด็กเรียบร้อย')}</p>
                        <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px 12px; color:#166534; font-size:13px;">
                            <i class="fas fa-info-circle"></i> <b>ข้อแนะนำ:</b> ระบบอัปเดตข้อมูลและตัดข้อมูลซ้ำเรียบร้อยแล้ว กรุณากดปุ่ม <b>"ประมวลผลข้อมูล"</b> ในแต่ละหน้ารายงานเพื่อดูผลลัพธ์ล่าสุดตรงจากฐานข้อมูล
                        </div>
                    </div>`,
                    confirmButtonText: 'ตกลง',
                    confirmButtonColor: '#10b981'
                }).then(function() {

                    if (fileInput) fileInput.value = '';
                    const fileList = document.getElementById('dataFileList');
                    if (fileList) fileList.style.display = 'none';
                });
            } else {
                // ✅ เปิด modal อีกครั้งถ้ามีข้อผิดพลาด
                if (importModal) {
                    importModal.classList.add('active');
                }
                await Swal.fire('ผิดพลาด', response?.message || 'เกิดข้อผิดพลาด', 'error');
            }

        } catch (error) {
            console.error('Error in processDataImport:', error);
            hideLoading();
            const progressDiv = document.getElementById('dataUploadProgress');
            if (progressDiv) progressDiv.style.display = 'none';


            // ✅ เปิด modal อีกครั้งเมื่อเกิด error
            const importModal = document.getElementById('importDataModal');
            if (importModal) {
                importModal.classList.add('active');
            }

            await Swal.fire('ผิดพลาด', error.message || 'เกิดข้อผิดพลาดในการนำเข้า', 'error');
        }
    }

    // ============================================================
    // ADMIN FUNCTIONS (Manage Data)
    // ============================================================

    window.processMissingVaccines = async function() {
        const r = await Swal.fire({
            title: 'ประมวลผลเด็กขาดนัดวัคซีน?',
            html: `ระบบจะตรวจสอบวัคซีนล่าสุดเทียบกับอายุเด็กตามเกณฑ์:<br>
                   <ul style="text-align: left; font-size: 13px; margin: 10px 0 0 15px; color: #4b5563; line-height: 1.6;">
                     <li><strong>หากได้วัคซีนตามเกณฑ์อายุล่าสุดแล้ว</strong> ถือว่าได้ตามเกณฑ์ (แม้ประวัติก่อนหน้าจะว่างจากการบันทึกไม่ครอบคลุม)</li>
                     <li><strong>หากยังไม่ได้วัคซีนตามเกณฑ์อายุ</strong> จึงจะถือว่าขาดนัด</li>
                     <li><strong>ไม่นับรวมวัคซีน Rota</strong> ในเกณฑ์เด็กขาดนัด (เนื่องจากเกินอายุรับไม่ได้)</li>
                   </ul>`,
            icon: 'info',
            showCancelButton: true,
            confirmButtonColor: '#d97706',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'เริ่มประมวลผล',
            cancelButtonText: 'ยกเลิก'
        });
        if (r.isConfirmed) {
            showLoading('กำลังประมวลผลและอัปเดตสถานะ... (อาจใช้เวลาสักครู่)');
            try {
                // ส่ง Role และ Hcode ไปให้ Backend รู้ว่าใครเป็นคนสั่ง
                const res = await callGAS('updateMissingVaccineStatus', [APP.currentUser.role, APP.currentUser.hcode]);
                hideLoading();
                if (res.success) Swal.fire('สำเร็จ', res.message, 'success');
                else Swal.fire('ผิดพลาด', res.message, 'error');
            } catch (e) {
                hideLoading();
                Swal.fire('ผิดพลาด', e.message, 'error');
            }
        }
    };

    window.confirmClearStudentData = async function() {
        const warningText = APP.currentUser.role === 'Admin_Ampur'
            ? "คุณแน่ใจหรือไม่ที่จะลบข้อมูลนักเรียนทั้งหมดทุกสถานพยาบาลในตาราง data_student (ลบแล้วกู้คืนไม่ได้!)"
            : "คุณแน่ใจหรือไม่ที่จะลบข้อมูลนักเรียนทั้งหมดของสถานพยาบาลคุณในตาราง data_student (ลบแล้วกู้คืนไม่ได้!)";

        const r = await Swal.fire({
            title: 'ยืนยันการลบข้อมูลนักเรียนทั้งหมด?',
            text: warningText,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#b91c1c',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'ใช่, ลบข้อมูลนักเรียนเลย',
            cancelButtonText: 'ยกเลิก'
        });

        if (r.isConfirmed) {
            showLoading('กำลังลบข้อมูลนักเรียน...');
            try {
                const res = await callGAS('clearStudentData', [APP.currentUser.role, APP.currentUser.hcode]);
                hideLoading();
                if (res.success) {
                    window.STUDENT_RAW_DATA = [];
                    window.STUDENT_SURVEY_GROUPS = null;
                    Swal.fire('สำเร็จ', res.message, 'success');
                } else {
                    Swal.fire('ผิดพลาด', res.message, 'error');
                }
            } catch (e) {
                hideLoading();
                Swal.fire('ผิดพลาด', e.message, 'error');
            }
        }
    };

    window.confirmClearDataSheet = async function() {
        const warningText = APP.currentUser.role === 'Admin_Ampur' 
            ? "คุณแน่ใจหรือไม่ที่จะลบข้อมูลเป้าหมายเด็กทั้งหมดทุกสถานพยาบาล (ลบแล้วกู้คืนไม่ได้!)"
            : "คุณแน่ใจหรือไม่ที่จะลบข้อมูลเป้าหมายเด็กทั้งหมดของสถานพยาบาลคุณ (ลบแล้วกู้คืนไม่ได้!)";
            
        const r = await Swal.fire({
            title: 'ยืนยันการลบข้อมูล Data?',
            text: warningText,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'ใช่, ลบข้อมูลเลย',
            cancelButtonText: 'ยกเลิก'
        });

        if (r.isConfirmed) {
            showLoading('กำลังลบข้อมูล...');
            try {
                const res = await callGAS('clearDataSheet', [APP.currentUser.role, APP.currentUser.hcode]);
                hideLoading();
                if (res.success) {
                    Swal.fire('สำเร็จ', res.message, 'success');
                } else {
                    Swal.fire('ผิดพลาด', res.message, 'error');
                }
            } catch (e) {
                hideLoading();
                Swal.fire('ผิดพลาด', e.message, 'error');
            }
        }
    };

    /* ============================================================
 *  ✅ ลบนัดหมายที่ผ่านมาแล้ว (แบบเลือกช่วงเวลา)
 *  ============================================================ */
window.confirmClearOldAppointments = async function() {
    // ✅ Step 1: เลือกช่วงเวลาที่ต้องการลบ
    const firstConfirm = await Swal.fire({
        title: 'ลบนัดหมายที่ผ่านมาแล้ว',
        html: `
            <div style="text-align:left; font-family:Kanit; padding: 10px 0;">
                <p style="color:#475569; font-size:14px; margin-bottom:16px;">
                    เลือกช่วงเวลาที่ต้องการลบ:
                </p>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <label style="display:flex; align-items:center; gap:10px; padding:12px 16px; background:#f8fafc; border-radius:10px; cursor:pointer; border: 2px solid transparent; transition: all .2s;" onmouseover="this.style.borderColor='#0284c7'" onmouseout="this.style.borderColor='transparent'">
                        <input type="radio" name="oldApptRange" value="0" checked style="transform: scale(1.3);">
                        <div>
                            <div style="font-weight:600; color:#0f172a;">ลบนัดหมายที่ผ่านมาแล้วทั้งหมด</div>
                            <div style="font-size:12px; color:#64748b;">นัดหมายทุกวันที่ผ่านมาแล้ว (ก่อนวันนี้)</div>
                        </div>
                    </label>
                    <label style="display:flex; align-items:center; gap:10px; padding:12px 16px; background:#f8fafc; border-radius:10px; cursor:pointer; border: 2px solid transparent; transition: all .2s;" onmouseover="this.style.borderColor='#0284c7'" onmouseout="this.style.borderColor='transparent'">
                        <input type="radio" name="oldApptRange" value="6" style="transform: scale(1.3);">
                        <div>
                            <div style="font-weight:600; color:#0f172a;">ลบเฉพาะนัดหมายที่ผ่านมาเกิน 6 เดือน</div>
                            <div style="font-size:12px; color:#64748b;">เก็บนัดหมายใน 6 เดือนล่าสุดไว้</div>
                        </div>
                    </label>
                    <label style="display:flex; align-items:center; gap:10px; padding:12px 16px; background:#f8fafc; border-radius:10px; cursor:pointer; border: 2px solid transparent; transition: all .2s;" onmouseover="this.style.borderColor='#0284c7'" onmouseout="this.style.borderColor='transparent'">
                        <input type="radio" name="oldApptRange" value="12" style="transform: scale(1.3);">
                        <div>
                            <div style="font-weight:600; color:#0f172a;">ลบเฉพาะนัดหมายที่ผ่านมาเกิน 1 ปี</div>
                            <div style="font-size:12px; color:#64748b;">เก็บนัดหมายใน 1 ปีล่าสุดไว้</div>
                        </div>
                    </label>
                </div>
                <div style="margin-top:16px; padding:12px; background:#fffbeb; border-radius:8px; font-size:12px; color:#92400e;">
                    <i class="fas fa-lightbulb"></i> <strong>คำแนะนำ:</strong> ก่อนลบแนะนำให้ backup ข้อมูลไว้ก่อน
                </div>
            </div>
        `,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#f59e0b',
        confirmButtonText: '<i class="fas fa-arrow-right"></i> ถัดไป',
        cancelButtonText: 'ยกเลิก',
        preConfirm: () => {
            const selected = document.querySelector('input[name="oldApptRange"]:checked');
            return selected ? parseInt(selected.value) : 0;
        }
    });

    if (!firstConfirm.isConfirmed) return;
    const monthsBack = firstConfirm.value;

    // ✅ Step 2: ยืนยันครั้งสุดท้าย
    const rangeText = monthsBack === 0 
        ? 'นัดหมายที่ผ่านมาแล้วทั้งหมด' 
        : `นัดหมายที่ผ่านมาเกิน ${monthsBack} เดือน`;

    const finalConfirm = await Swal.fire({
        title: 'ยืนยันการลบ',
        html: `
            <div style="font-family:Kanit; font-size:14px; color:#475569; line-height:1.6;">
                <p>คุณต้องการลบ <strong style="color:#dc3545;">${rangeText}</strong> ใช่หรือไม่?</p>
                ${APP.currentUser.role === 'Admin_Ampur' 
                    ? '<p style="color:#dc3545;"><strong>ทุกสถานพยาบาล</strong></p>' 
                    : `<p style="color:#dc3545;">เฉพาะ <strong>${APP.currentUser.hcode}</strong></p>`}
                <p style="margin-top:12px; padding:10px; background:#fef2f2; border-radius:6px; font-size:13px;">
                    ⚠️ การลบไม่สามารถกู้คืนได้
                </p>
            </div>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        confirmButtonText: '<i class="fas fa-trash-alt"></i> ยืนยันลบ',
        cancelButtonText: 'ยกเลิก'
    });

    if (!finalConfirm.isConfirmed) return;


    // ✅ Step 3: เรียก API
    showLoading('กำลังลบนัดหมายที่ผ่านมาแล้ว...');
    try {
        const res = await callGAS('clearOldAppointments', [
            APP.currentUser.role,
            APP.currentUser.hcode,
            monthsBack
        ]);
        hideLoading();

        if (res.success) {
            Swal.fire({
                icon: 'success',
                title: 'ลบสำเร็จ!',
                html: `
                    <div style="font-family:Kanit; font-size:14px;">
                        <p style="color:#047857; font-weight:600; margin-bottom:8px;">
                            <i class="fas fa-check-circle"></i> ${res.message}
                        </p>
                        <div style="display:flex; gap:20px; justify-content:center; margin-top:16px;">
                            <div style="text-align:center;">
                                <div style="font-size:24px; font-weight:700; color:#dc3545;">${res.deleted || 0}</div>
                                <div style="font-size:12px; color:#64748b;">ลบแล้ว</div>
                            </div>
                            <div style="text-align:center;">
                                <div style="font-size:24px; font-weight:700; color:#10b981;">${res.kept || 0}</div>
                                <div style="font-size:12px; color:#64748b;">เก็บไว้</div>
                            </div>
                        </div>
                    </div>
                `,
                confirmButtonText: 'ตกลง',
                confirmButtonColor: '#0284c7'
            });
        } else {
            Swal.fire('ผิดพลาด', res.message, 'error');
        }
    } catch (e) {
        hideLoading();
        Swal.fire('ผิดพลาด', e.message, 'error');
    }
};

    window.confirmClearAutoTracking = async function() {
        const r = await Swal.fire({
            title: 'ยืนยันการลบประวัติ Auto?',
            text: "ระบบจะลบเฉพาะประวัติ 'ขาดนัด' ที่ระบบสร้างขึ้นอัตโนมัติเท่านั้น ข้อมูลที่ อสม./เจ้าหน้าที่ บันทึกเองจะไม่ถูกลบ",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'ใช่, ลบเลย',
            cancelButtonText: 'ยกเลิก'
        });

        if (r.isConfirmed) {
            showLoading('กำลังลบข้อมูลประวัติอัตโนมัติ...');
            try {
                const res = await callGAS('clearAutoTrackingRecords', [APP.currentUser.role, APP.currentUser.hcode]);
                hideLoading();
                if (res.success) {
                    Swal.fire('สำเร็จ', res.message, 'success');
                } else {
                    Swal.fire('ผิดพลาด', res.message, 'error');
                }
            } catch (e) {
                hideLoading();
                Swal.fire('ผิดพลาด', e.message, 'error');
            }
        }
    };

    // ============================================================
    // CLOSE MODAL ON OUTSIDE CLICK
    // ============================================================

    document.addEventListener('click', function(e) {
        ['userModal', 'villageModal', 'importApptModal', 'importDataModal', 'clinicBatchModal'].forEach(function(id) {
            const m = document.getElementById(id);
            if (m && m.classList.contains('active') && e.target === m) {
                m.classList.remove('active');
            }
        });
    });

    // ============================================================
    // PULL TO REFRESH (MOBILE TOUCH EVENTS)
    // ============================================================
    let ptrStartY = 0;
    let ptrCurrentY = 0;
    let ptrIsPulling = false;
    
    const ptrEl = document.getElementById('ptr');


    // เริ่มจับการสัมผัสหน้าจอ
    document.addEventListener('touchstart', function(e) {
        // อนุญาตให้ดึงรีเฟรชได้เฉพาะตอนที่หน้าจออยู่บนสุดเท่านั้น
        if (window.scrollY === 0) {
            ptrStartY = e.touches[0].clientY;
            ptrIsPulling = true;
        }
    }, { passive: true });

    // ระหว่างลากนิ้ว
    document.addEventListener('touchmove', function(e) {
        if (!ptrIsPulling || !ptrEl) return;
        
        ptrCurrentY = e.touches[0].clientY;
        const distance = ptrCurrentY - ptrStartY;


        // ตรวจสอบว่าเป็นการดึงลง
        if (distance > 0 && window.scrollY === 0) {
            ptrEl.classList.add('visible');
            const icon = ptrEl.querySelector('.ptr-icon i');
            const text = ptrEl.querySelector('.ptr-text');
            
            
            // หากดึงเกิน 60px จะแสดงสถานะว่าปล่อยนิ้วได้เลย
            if (distance > 60) {
                ptrEl.classList.add('release');
                if(text) text.textContent = 'ปล่อยเพื่อรีเฟรช';
                if(icon) icon.className = 'fas fa-arrow-up';
            } else {
                ptrEl.classList.remove('release');
                if(text) text.textContent = 'ดึงลงเพื่อรีเฟรช';
                if(icon) icon.className = 'fas fa-arrow-down';
            }
        }
    }, { passive: true });


    // เมื่อปล่อยนิ้วออกจากจอ
    document.addEventListener('touchend', function(e) {
        if (!ptrIsPulling || !ptrEl) return;
        ptrIsPulling = false;
        
        const distance = ptrCurrentY - ptrStartY;
        
        if (distance > 60 && window.scrollY === 0) {
            // ดึงลงถึงระยะที่กำหนด เปลี่ยนสถานะเป็น Loading
            ptrEl.classList.add('loading');
            const icon = ptrEl.querySelector('.ptr-icon i');
            const text = ptrEl.querySelector('.ptr-text');
            if(icon) icon.className = 'fas fa-spinner';
            if(text) text.textContent = 'กำลังโหลดข้อมูล...';
            
            
            // โหลดหน้าปัจจุบันใหม่ (เสมือนการ Refresh Data)
            if (APP.currentPage) {
                navigateTo(APP.currentPage);
            }
            
            
            // ซ่อนแถบหลังจากผ่านไป 1 วินาที เพื่อให้แอนิเมชันดูสมูท
            setTimeout(function() {
                ptrEl.classList.remove('visible', 'release', 'loading');
            }, 1000);
        } else {
            // ถ้าดึงลงไม่ถึงระยะ ให้ยกเลิกและซ่อนกลับไป
            ptrEl.classList.remove('visible', 'release');
        }
        
        
        // รีเซ็ตค่า
        ptrStartY = 0;
        ptrCurrentY = 0;
    });
