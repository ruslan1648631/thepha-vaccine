// ============================================================
    // VACCINE STOCK & INVENTORY CONTROLLER
    // ============================================================
    async function loadVaccineStockPage() {
        const page = document.getElementById('vaccineStockPage');
        if (!page) return;
        page.classList.add('active');
        showLoading('กำลังโหลดข้อมูลคลังวัคซีน...');

        try {
            const fRes = await callGAS('getFacilityMap', []);
            APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});

            const isAdminAmpur = isAdminAmpurUser();
            const isAdminHOS = isAdminHOSUser();
            const isOfficer = APP.currentUser && APP.currentUser.role === 'เจ้าหน้าที่';
            const userHcode = APP.currentUser ? APP.currentUser.hcode : '';

            // Dropdown facility filter for Admin_Ampur
            let facilityFilterHtml = '';
            if (isAdminAmpur) {
                const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '🏥 ทุกสถานพยาบาล (อำเภอเทพา)');
                facilityFilterHtml = `<div class="filter-group" style="max-width:280px;"><label>สถานพยาบาล</label><select id="stockFacilityFilter" onchange="doLoadVaccineStock()">${facilityOptions}</select></div>`;
            } else {
                facilityFilterHtml = `<div class="filter-group" style="max-width:280px;"><label>สถานพยาบาล</label><input type="text" value="${esc(getFacilityDisplayName(userHcode))}" disabled style="background:#f1f5f9; color:#475569; font-weight:500;"></div>`;
            }

            page.innerHTML = `
                <div class="page-title" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                    <div>
                        <i class="fas fa-boxes" style="color:#6366f1;"></i> คลังวัคซีนและเวชภัณฑ์ (Vaccine Stock & Inventory)
                        <div style="font-size:12.5px; color:#64748b; font-weight:normal; margin-top:4px;">ระบบบริหารจัดการสต๊อก การรับ-จ่าย และแจ้งเตือนวันหมดอายุวัคซีน</div>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                                                ${isAdminAmpur ? `
                        <button class="btn-telegram-notify" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:#fff; border:none; padding:9px 15px; border-radius:8px; font-weight:500; font-family:'Kanit'; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 4px rgba(2,132,199,0.25);" onclick="sendExpiringVaccinesToTelegram()">
                            <i class="fab fa-telegram-plane"></i> ส่ง Telegram วัคซีนใกล้หมดอายุ (&lt; 3 เดือน)
                        </button>
                        ` : ''}
                        <button class="btn-add" style="background:#059669; border:none; padding:9px 15px; border-radius:8px; font-weight:500; font-family:'Kanit'; cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 4px rgba(5,150,105,0.25);" onclick="openAddStockModal('RECEIVE')">
                            <i class="fas fa-plus-circle"></i> บันทึกรับวัคซีน
                        </button>
                        <button class="btn-add" style="background:#2563eb; border:none; padding:9px 15px; border-radius:8px; font-weight:500; font-family:'Kanit'; cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 4px rgba(37,99,235,0.25);" onclick="openAddStockModal('ISSUE')">
                            <i class="fas fa-minus-circle"></i> บันทึกจ่าย/เบิก
                        </button>
                        <button class="btn-add" style="background:#d97706; border:none; padding:9px 15px; border-radius:8px; font-weight:500; font-family:'Kanit'; cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 4px rgba(217,119,6,0.25);" onclick="openAddStockModal('ADJUST_LOSS')">
                            <i class="fas fa-sliders-h"></i> ปรับยอด/ชำรุด
                        </button>
                        <button class="btn-rpt-csv" style="padding:9px 14px; border-radius:8px; font-weight:500; font-family:'Kanit'; cursor:pointer;" onclick="exportVaccineStockExcel()">
                            <i class="fas fa-file-excel"></i> ส่งออก Excel
                        </button>
                    </div>
                </div>

                <!-- 5 Stat Cards Summary -->
                <div class="stats-grid" id="stockStatsGrid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:18px;">
                    <div class="stat-card" style="background:#fff; border-radius:12px; padding:16px; border-left:4px solid #6366f1; box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                        <div style="font-size:12px; color:#64748b; font-weight:500;"><i class="fas fa-box" style="color:#6366f1;"></i> คงเหลือรวม (ขวด)</div>
                        <div style="font-size:24px; font-weight:700; color:#1e293b; margin-top:6px;" id="statTotalVials">0 <span style="font-size:13px; font-weight:400; color:#64748b;">ขวด</span></div>
                        <div style="font-size:11.5px; color:#6366f1; margin-top:4px;" id="statTotalDoses">รวม 0 โดส</div>
                    </div>
                    <div class="stat-card" style="background:#fff; border-radius:12px; padding:16px; border-left:4px solid #10b981; box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                        <div style="font-size:12px; color:#64748b; font-weight:500;"><i class="fas fa-arrow-circle-down" style="color:#10b981;"></i> รับเข้าเดือนนี้</div>
                        <div style="font-size:24px; font-weight:700; color:#10b981; margin-top:6px;" id="statReceivedMonth">0 <span style="font-size:13px; font-weight:400; color:#64748b;">ขวด</span></div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:4px;">รับเข้าคลังในเดือนปัจจุบัน</div>
                    </div>
                    <div class="stat-card" style="background:#fff; border-radius:12px; padding:16px; border-left:4px solid #3b82f6; box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                        <div style="font-size:12px; color:#64748b; font-weight:500;"><i class="fas fa-arrow-circle-up" style="color:#3b82f6;"></i> จ่ายออกเดือนนี้</div>
                        <div style="font-size:24px; font-weight:700; color:#3b82f6; margin-top:6px;" id="statIssuedMonth">0 <span style="font-size:13px; font-weight:400; color:#64748b;">ขวด</span></div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:4px;">จ่ายให้เด็ก/โอนย้าย</div>
                    </div>
                    <div class="stat-card" style="background:#fff; border-radius:12px; padding:16px; border-left:4px solid #f59e0b; box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                        <div style="font-size:12px; color:#64748b; font-weight:500;"><i class="fas fa-exclamation-triangle" style="color:#f59e0b;"></i> ใกล้หมดอายุ (&le; 90 วัน)</div>
                        <div style="font-size:24px; font-weight:700; color:#f59e0b; margin-top:6px;" id="statExpiringSoon">0 <span style="font-size:13px; font-weight:400; color:#64748b;">Lot</span></div>
                        <div style="font-size:11.5px; color:#f59e0b; margin-top:4px;">ควรเร่งบริหารการใช้ก่อน</div>
                    </div>
                    <div class="stat-card" style="background:#fff; border-radius:12px; padding:16px; border-left:4px solid #ef4444; box-shadow:0 1px 3px rgba(0,0,0,0.06);">
                        <div style="font-size:12px; color:#64748b; font-weight:500;"><i class="fas fa-times-circle" style="color:#ef4444;"></i> หมดอายุแล้ว</div>
                        <div style="font-size:24px; font-weight:700; color:#ef4444; margin-top:6px;" id="statExpired">0 <span style="font-size:13px; font-weight:400; color:#64748b;">Lot</span></div>
                        <div style="font-size:11.5px; color:#ef4444; margin-top:4px;">ระงับการใช้และทำลายตามเกณฑ์</div>
                    </div>
                </div>

                <!-- Filters & Tab Navigation -->
                <div class="filter-bar" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
                    <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
                        ${facilityFilterHtml}
                        <div class="filter-group" style="max-width:200px;">
                            <label>สถานะวันหมดอายุ</label>
                            <select id="stockStatusFilter" onchange="filterStockTables()">
                                <option value="all">-- สถานะทั้งหมด --</option>
                                <option value="ปกติ">ปกติ (ยังไม่หมดอายุ)</option>
                                <option value="ใกล้หมดอายุ">ใกล้หมดอายุ (&le; 90 วัน)</option>
                                <option value="หมดอายุแล้ว">หมดอายุแล้ว</option>
                            </select>
                        </div>
                    </div>
                    <!-- Tabs -->
                    <div style="display:inline-flex; background:#e2e8f0; padding:3px; border-radius:8px;">
                        <button id="tabStockBalanceBtn" class="stock-tab-btn active" style="border:none; padding:8px 16px; border-radius:6px; font-family:'Kanit'; font-size:13px; font-weight:600; cursor:pointer; background:#fff; color:#1e293b; box-shadow:0 1px 2px rgba(0,0,0,0.05);" onclick="switchStockTab('balance')">
                            <i class="fas fa-layer-group"></i> สต๊อกคงเหลือปัจจุบัน
                        </button>
                        <button id="tabStockLedgerBtn" class="stock-tab-btn" style="border:none; padding:8px 16px; border-radius:6px; font-family:'Kanit'; font-size:13px; font-weight:500; cursor:pointer; background:transparent; color:#64748b;" onclick="switchStockTab('ledger')">
                            <i class="fas fa-list-alt"></i> ประวัติการรับ-จ่าย (Ledger)
                        </button>
                        <button id="tabStockRequisitionBtn" class="stock-tab-btn" style="border:none; padding:8px 16px; border-radius:6px; font-family:'Kanit'; font-size:13px; font-weight:500; cursor:pointer; background:transparent; color:#64748b;" onclick="switchStockTab('requisition')">
                            <i class="fas fa-file-invoice"></i> รายงานเบิกวัคซีน
                        </button>
                    </div>
                </div>

                <!-- Tab 1: Current Stock Balances Table -->
                <div id="stockBalanceTabWrap" class="stock-tab-content">
                    <div class="data-table" style="width:100%; overflow-x:auto;">
                        <table id="stockBalanceTable">
                            <thead>
                                <tr>
                                    <th>สถานพยาบาล</th>
                                    <th>รหัส</th>
                                    <th>ชื่อวัคซีน</th>
                                    <th>Lot.No</th>
                                    <th>วันหมดอายุ (Exp)</th>
                                    <th>สถานะอายุ</th>
                                    <th style="text-align:right;">คงเหลือ (ขวด)</th>
                                    <th style="text-align:right;">โดส/ขวด</th>
                                    <th style="text-align:right;">คงเหลือ (โดส)</th>
                                    <th style="text-align:center;">VVM</th>
                                    <th style="text-align:center;">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody id="stockBalanceTbody">
                                <tr><td colspan="11" style="text-align:center; padding:24px; color:#94a3b8;"><i class="fas fa-spinner fa-spin"></i> กำลังโหลดสต๊อก...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Tab 2: Stock Ledger Table -->
                <div id="stockLedgerTabWrap" class="stock-tab-content" style="display:none;">
                    <div class="data-table" style="width:100%; overflow-x:auto;">
                        <table id="stockLedgerTable">
                            <thead>
                                <tr>
                                    <th>ว/ด/ป</th>
                                    <th>ประเภท</th>
                                    <th>สถานพยาบาล</th>
                                    <th>วัคซีน</th>
                                    <th>Lot.No</th>
                                    <th>Exp.Date</th>
                                    <th style="text-align:right;">จำนวน (ขวด)</th>
                                    <th style="text-align:right;">รวมโดส</th>
                                    <th>แหล่งที่มา / ปลายทาง</th>
                                    <th>อุณหภูมิ (°C)</th>
                                    <th>ผู้บันทึก</th>
                                    <th>หมายเหตุ</th>
                                    <th style="text-align:center;">จัดการ</th>
                                </tr>
                            </thead>
                            <tbody id="stockLedgerTbody">
                                <tr><td colspan="13" style="text-align:center; padding:24px; color:#94a3b8;"><i class="fas fa-spinner fa-spin"></i> กำลังโหลดประวัติ...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Tab 3: Vaccine Requisition Report (รายงานเบิกวัคซีน) -->
                <div id="stockRequisitionTabWrap" class="stock-tab-content" style="display:none;"></div>
            `;

            hideLoading();
            ensureStockModal();
            doLoadVaccineStock();
            checkMonthlyVaccineStockAlertAuto();
        } catch (err) {
            hideLoading();
            page.innerHTML = `<div class="error-message">เกิดข้อผิดพลาดในการโหลดคลังวัคซีน: ${esc(err.message)}</div>`;
        }
    }

    window.switchStockTab = function(tab) {
        const balBtn = document.getElementById('tabStockBalanceBtn');
        const ledBtn = document.getElementById('tabStockLedgerBtn');
        const balWrap = document.getElementById('stockBalanceTabWrap');
        const ledWrap = document.getElementById('stockLedgerTabWrap');
        const reqBtn = document.getElementById('tabStockRequisitionBtn');
        const reqWrap = document.getElementById('stockRequisitionTabWrap');

        if (reqBtn && reqWrap) {
            if (tab === 'requisition') {
                [balBtn, ledBtn].forEach(b => { if (b) { b.style.background = 'transparent'; b.style.color = '#64748b'; b.style.boxShadow = 'none'; b.style.fontWeight = '500'; } });
                reqBtn.style.background = '#fff';
                reqBtn.style.color = '#1e293b';
                reqBtn.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                reqBtn.style.fontWeight = '600';
                if (balWrap) balWrap.style.display = 'none';
                if (ledWrap) ledWrap.style.display = 'none';
                reqWrap.style.display = 'block';
                if (typeof renderVaccineRequisitionTab === 'function') renderVaccineRequisitionTab();
                return;
            }
            reqBtn.style.background = 'transparent';
            reqBtn.style.color = '#64748b';
            reqBtn.style.boxShadow = 'none';
            reqBtn.style.fontWeight = '500';
            reqWrap.style.display = 'none';
        }

        if (tab === 'balance') {
            balBtn.style.background = '#fff';
            balBtn.style.color = '#1e293b';
            balBtn.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
            balBtn.style.fontWeight = '600';

            ledBtn.style.background = 'transparent';
            ledBtn.style.color = '#64748b';
            ledBtn.style.boxShadow = 'none';
            ledBtn.style.fontWeight = '500';

            balWrap.style.display = 'block';
            ledWrap.style.display = 'none';
        } else {
            ledBtn.style.background = '#fff';
            ledBtn.style.color = '#1e293b';
            ledBtn.style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
            ledBtn.style.fontWeight = '600';

            balBtn.style.background = 'transparent';
            balBtn.style.color = '#64748b';
            balBtn.style.boxShadow = 'none';
            balBtn.style.fontWeight = '500';

            ledWrap.style.display = 'block';
            balWrap.style.display = 'none';
        }
    };

    window.doLoadVaccineStock = async function() {
        showLoading('กำลังโหลดข้อมูลคลังวัคซีน...');
        const facFilterEl = document.getElementById('stockFacilityFilter');
        const selectedFacility = facFilterEl ? facFilterEl.value : (APP.currentUser ? APP.currentUser.hcode : 'ทั้งหมด');

        const filters = {
            hcode: selectedFacility,
            userRole: APP.currentUser ? APP.currentUser.role : '',
            userHcode: APP.currentUser ? APP.currentUser.hcode : ''
        };

        try {
            const res = await callGAS('getVaccineStock', [filters]);
            hideLoading();

            APP.stockBalances = (res && res.balances) ? res.balances : [];
            APP.stockTransactions = (res && res.transactions) ? res.transactions : [];
            APP.stockSummary = (res && res.summary) ? res.summary : { totalVials: 0, receivedThisMonth: 0, issuedThisMonth: 0, expiringSoonCount: 0, expiredCount: 0 };

            // Update KPI cards
            const s = APP.stockSummary;
            const elTotalVials = document.getElementById('statTotalVials');
            const elTotalDoses = document.getElementById('statTotalDoses');
            const elRec = document.getElementById('statReceivedMonth');
            const elIss = document.getElementById('statIssuedMonth');
            const elSoon = document.getElementById('statExpiringSoon');
            const elExp = document.getElementById('statExpired');

            let sumDoses = 0;
            APP.stockBalances.forEach(b => { sumDoses += Number(b.remaining_doses || 0); });

            if (elTotalVials) elTotalVials.innerHTML = `${(s.totalVials || 0).toLocaleString()} <span style="font-size:13px; font-weight:400; color:#64748b;">ขวด</span>`;
            if (elTotalDoses) elTotalDoses.textContent = `รวม ${sumDoses.toLocaleString()} โดส`;
            if (elRec) elRec.innerHTML = `${(s.receivedThisMonth || 0).toLocaleString()} <span style="font-size:13px; font-weight:400; color:#64748b;">ขวด</span>`;
            if (elIss) elIss.innerHTML = `${(s.issuedThisMonth || 0).toLocaleString()} <span style="font-size:13px; font-weight:400; color:#64748b;">ขวด</span>`;
            if (elSoon) elSoon.innerHTML = `${(s.expiringSoonCount || 0).toLocaleString()} <span style="font-size:13px; font-weight:400; color:#64748b;">Lot</span>`;
            if (elExp) elExp.innerHTML = `${(s.expiredCount || 0).toLocaleString()} <span style="font-size:13px; font-weight:400; color:#64748b;">Lot</span>`;

            filterStockTables();
            const reqWrapEl = document.getElementById('stockRequisitionTabWrap');
            if (reqWrapEl && reqWrapEl.style.display !== 'none' && typeof renderVaccineRequisitionTab === 'function') {
                renderVaccineRequisitionTab();
            }
        } catch (e) {
            hideLoading();
            console.error('doLoadVaccineStock error:', e);
            Swal.fire('ผิดพลาด', 'ไม่สามารถโหลดข้อมูลคลังวัคซีนได้: ' + e.message, 'error');
        }
    };

    window.filterStockTables = function() {
        const statusFilter = document.getElementById('stockStatusFilter') ? document.getElementById('stockStatusFilter').value : 'all';
        let balances = APP.stockBalances || [];

        if (statusFilter !== 'all') {
            balances = balances.filter(b => b.status === statusFilter);
        }

        // Render Balance Table
        const balTbody = document.getElementById('stockBalanceTbody');
        if (balTbody) {
            if (balances.length === 0) {
                balTbody.innerHTML = `<tr><td colspan="11" style="text-align:center; padding:28px; color:#94a3b8;"><i class="fas fa-boxes" style="font-size:24px; margin-bottom:8px; display:block;"></i>ไม่พบรายการสต๊อกคงเหลือ</td></tr>`;
            } else {
                balTbody.innerHTML = balances.map(b => {
                    let badgeClass = 'status-ontime';
                    let statusLabel = 'ปกติ';
                    if (b.status === 'หมดอายุแล้ว') {
                        badgeClass = 'status-missed';
                        statusLabel = 'หมดอายุแล้ว';
                    } else if (b.status === 'ใกล้หมดอายุ') {
                        badgeClass = 'status-refused';
                        statusLabel = `ใกล้หมดอายุ (${b.days_to_expire} วัน)`;
                    }

                    const expThai = b.exp_date ? formatThaiDate(b.exp_date) : '-';

                    return `
                        <tr>
                            <td><span style="color:#6366f1; font-weight:500;">${esc(getFacilityDisplayName(b.hcode))}</span></td>
                            <td><span class="role-badge role-admin-hos" style="background:#f1f5f9; color:#334155;">${esc(b.vaccine_code)}</span></td>
                            <td style="font-weight:600; color:#0f172a;">${esc(b.vaccine_name)}</td>
                            <td><code style="background:#f8fafc; padding:2px 6px; border-radius:4px; border:1px solid #e2e8f0; font-weight:600;">${esc(b.lot_no)}</code></td>
                            <td style="white-space:nowrap;">${expThai}</td>
                            <td><span class="status-badge ${badgeClass}">${statusLabel}</span></td>
                            <td style="text-align:right; font-weight:700; color:#059669; font-size:14px;">${Number(b.remaining_vials || 0).toLocaleString()}</td>
                            <td style="text-align:right; color:#64748b;">${Number(b.doses_per_vial || 1)}</td>
                            <td style="text-align:right; font-weight:600; color:#2563eb;">${Number(b.remaining_doses || 0).toLocaleString()}</td>
                            <td style="text-align:center;"><span style="font-size:11px; padding:2px 8px; border-radius:12px; background:#f0fdf4; color:#166534; font-weight:500;">${esc(b.vvm_status || 'Stage 1')}</span></td>
                            <td style="text-align:center; white-space:nowrap;">
                                <button class="action-btn" title="เบิก/จ่าย Lot นี้" style="color:#2563eb;" onclick="openQuickIssueModal('${esc(b.hcode)}', '${esc(b.vaccine_code)}', '${esc(b.lot_no)}', '${esc(b.exp_date || '')}', ${b.doses_per_vial || 1}, ${b.remaining_vials || 0})">
                                    <i class="fas fa-sign-out-alt"></i> จ่าย
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('');
            }
        }

        // Render Ledger Table
        const ledTbody = document.getElementById('stockLedgerTbody');
        const transactions = APP.stockTransactions || [];
        if (ledTbody) {
            if (transactions.length === 0) {
                ledTbody.innerHTML = `<tr><td colspan="13" style="text-align:center; padding:28px; color:#94a3b8;"><i class="fas fa-history" style="font-size:24px; margin-bottom:8px; display:block;"></i>ยังไม่มีประวัติการรับ-จ่ายวัคซีน</td></tr>`;
            } else {
                ledTbody.innerHTML = transactions.map(t => {
                    let typeBadge = '';
                    const tt = String(t.transaction_type || '').toUpperCase();
                    if (tt === 'RECEIVE' || tt === 'รับเข้า' || tt === 'OPENING_BALANCE' || tt === 'ยอดยกมา') {
                        typeBadge = '<span class="status-badge status-ontime" style="background:#ecfdf5; color:#059669;"><i class="fas fa-arrow-down"></i> รับเข้า</span>';
                    } else if (tt === 'ISSUE' || tt === 'จ่ายออก' || tt === 'TRANSFER') {
                        typeBadge = '<span class="status-badge" style="background:#f5f5f5; color:#2563eb;"><i class="fas fa-arrow-up"></i> จ่ายออก</span>';
                    } else {
                        typeBadge = '<span class="status-badge status-refused" style="background:#fffbeb; color:#d97706;"><i class="fas fa-sliders-h"></i> ปรับยอด</span>';
                    }

                    const dtThai = t.transaction_date ? formatThaiDate(t.transaction_date) : '-';
                    const expThai = t.exp_date ? formatThaiDate(t.exp_date) : '-';
                    const temp = (t.temperature_c !== null && t.temperature_c !== undefined) ? `${t.temperature_c} °C` : '-';

                    return `
                        <tr>
                            <td style="white-space:nowrap; font-weight:500;">${dtThai}</td>
                            <td>${typeBadge}</td>
                            <td><span style="color:#6366f1;">${esc(getFacilityDisplayName(t.hcode))}</span></td>
                            <td style="font-weight:600;">${esc(t.vaccine_name || t.vaccine_code)}</td>
                            <td><code>${esc(t.lot_no || '-')}</code></td>
                            <td style="white-space:nowrap;">${expThai}</td>
                            <td style="text-align:right; font-weight:600;">${Number(t.quantity_vials || 0).toLocaleString()}</td>
                            <td style="text-align:right; color:#64748b;">${Number(t.total_doses || 0).toLocaleString()}</td>
                            <td>${esc(t.source_destination || '-')}</td>
                            <td>${temp}</td>
                            <td>${esc(t.recorded_by || '-')}</td>
                            <td style="max-width:180px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${esc(t.notes || '')}">${esc(t.notes || '-')}</td>
                            <td style="text-align:center;">
                                <button class="action-btn delete" title="ลบรายการ" onclick="deleteStockItem(${t.id})">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('');
            }
        }
    };

    // ============================================================
    // รายงานเบิกวัคซีน (Vaccine Requisition Report)
    //  ข้อมูลเบิก: เป้าหมาย(คน) / ต้องการใช้(ขวด) / คงเหลือ(ขวด) / ขอเบิก(ขวด)
    //  ผลการให้วัคซีนที่ผ่านมา: ผู้รับบริการ(คน) / จำนวนเปิดใช้(ขวด) / อัตราสูญเสีย(%)
    // ============================================================
    const REQ_VACCINES = [
        { code: 'BCG', name: 'BCG (วัณโรค)', doses: 10, wastage: 50 },
        { code: 'HBV', name: 'HBV (ไวรัสตับอักเสบบี)', doses: 1, wastage: 0 },
        { code: 'DTP-HB-Hib', name: 'DTP-HB-Hib (คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ)', doses: 1, wastage: 0 },
        { code: 'OPV', name: 'OPV (โปลิโอชนิดหยอด)', doses: 20, wastage: 25 },
        { code: 'IPV', name: 'IPV (โปลิโอชนิดฉีด)', doses: 1, wastage: 0 },
        { code: 'MMR', name: 'MMR (หัด-คางทูม-หัดเยอรมัน)', doses: 1, wastage: 0 },
        { code: 'PCV', name: 'PCV (นิวโมค็อกคัส)', doses: 1, wastage: 0 },
        { code: 'JE', name: 'JE (ไข้สมองอักเสบเจอี)', doses: 1, wastage: 0 },
        { code: 'Rota', name: 'Rota (โรต้าไวรัส)', doses: 1, wastage: 0 },
        { code: 'DTP', name: 'DTP (คอตีบ-บาดทะยัก-ไอกรน)', doses: 1, wastage: 0 },
        { code: 'dT', name: 'dT (คอตีบ-บาดทะยักผู้ใหญ่)', doses: 10, wastage: 25 },
        { code: 'aP', name: 'aP (ไอกรนชนิดไร้เซลล์)', doses: 1, wastage: 0 },
        { code: 'HPV', name: 'HPV (มะเร็งปากมดลูก)', doses: 1, wastage: 0 },
        { code: 'Influenza', name: 'Influenza (ไข้หวัดใหญ่)', doses: 1, wastage: 0 }
    ];

    // จับคู่รหัส/ชื่อวัคซีน (จากนัดหมายหรือคลัง) เข้ากลุ่มวัคซีนที่ใช้เบิก
    function mapToReqVaccineGroup(codeOrName) {
        const raw = String(codeOrName || '').trim();
        if (!raw) return null;
        const exact = REQ_VACCINES.find(v => v.code.toUpperCase() === raw.toUpperCase());
        if (exact) return exact.code;
        const c = raw.toUpperCase().replace(/[\s_.]/g, '');
        if (/BCG|วัณโรค/.test(c)) return 'BCG';
        if (/DTP/.test(c) && /HB/.test(c)) return 'DTP-HB-Hib';
        if (/^DT(?!P)/.test(c) || /^TD/.test(c)) return 'dT';
        if (/DTP|DTAP|คอตีบ/.test(c)) return 'DTP';
        if (/HPV|มะเร็งปากมดลูก/.test(c)) return 'HPV';
        if (/HB|ตับอักเสบ/.test(c)) return 'HBV';
        if (/OPV|โอพีวี/.test(c)) return 'OPV';
        if (/IPV|โปลิโอ/.test(c)) return 'IPV';
        if (/MMR|^MR|หัด/.test(c)) return 'MMR';
        if (/PCV|นิวโม/.test(c)) return 'PCV';
        if (/JE|เจอี/.test(c)) return 'JE';
        if (/ROTA|โรต้า|^R23$|^R11$|^R12$|^R21$|^R22$/.test(c)) return 'Rota';
        if (/FLU|ไข้หวัดใหญ่/.test(c)) return 'Influenza';
        if (/^AP/.test(c)) return 'aP';
        return null;
    }

    function reqLocalIsoDate(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function getReqSelectedHcode() {
        const facFilterEl = document.getElementById('stockFacilityFilter');
        const val = facFilterEl ? facFilterEl.value : (APP.currentUser ? APP.currentUser.hcode : '');
        return (!val || val === 'ทั้งหมด') ? 'ALL' : String(val).padStart(5, '0');
    }

    function getReqThaiMonthLabel(ym) {
        if (!ym) return '-';
        const months = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
        const [y, m] = ym.split('-').map(Number);
        return months[m - 1] + ' ' + (y + 543);
    }

    window.renderVaccineRequisitionTab = function() {
        const wrap = document.getElementById('stockRequisitionTabWrap');
        if (!wrap) return;

        if (!document.getElementById('reqMonth')) {
            const now = new Date();
            const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
            const nextYm = next.getFullYear() + '-' + String(next.getMonth() + 1).padStart(2, '0');
            const todayIso = reqLocalIsoDate(now);
            const inpStyle = 'padding:7px 10px; border:1px solid #cbd5e1; border-radius:8px; font-family:Kanit; font-size:13px;';
            const btnStyle = 'border:none; padding:8px 14px; border-radius:8px; font-family:Kanit; font-size:13px; font-weight:500; cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px;';

            wrap.innerHTML = `
                <div style="background:#fff; border-radius:12px; box-shadow:0 1px 3px rgba(0,0,0,0.06); padding:16px; margin-bottom:14px;">
                    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
                        <div style="display:flex; gap:14px; flex-wrap:wrap; align-items:flex-end;">
                            <div>
                                <div style="font-size:12px; color:#64748b; margin-bottom:4px; font-weight:500;">เดือนที่ขอเบิก</div>
                                <input type="month" id="reqMonth" value="${nextYm}" style="${inpStyle}" onchange="loadVaccineRequisitionData()">
                            </div>
                            <div>
                                <div style="font-size:12px; color:#64748b; margin-bottom:4px; font-weight:500;">ผลการให้วัคซีนที่ผ่านมา (ตั้งแต่ วันที่ 1 ของเดือน ถึงวันที่)</div>
                                <input type="date" id="reqPastDate" value="${todayIso}" style="${inpStyle}" onchange="loadVaccineRequisitionData()">
                            </div>
                            <div id="reqFacilityLabel" style="font-size:13px; color:#6366f1; font-weight:600; padding-bottom:8px;"></div>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button style="${btnStyle} background:#0284c7;" onclick="autoFillVaccineRequisition()" title="ดึงเป้าหมายจากรายชื่อนัด, คงเหลือจากคลัง และจำนวนเปิดใช้จากรายการจ่าย"><i class="fas fa-magic"></i> ดึงข้อมูลอัตโนมัติ</button>
                            <button style="${btnStyle} background:#059669;" onclick="saveVaccineRequisition()"><i class="fas fa-save"></i> บันทึก</button>
                            <button style="${btnStyle} background:#16a34a;" onclick="exportVaccineRequisitionExcel()"><i class="fas fa-file-excel"></i> Excel</button>
                            <button style="${btnStyle} background:#475569;" onclick="printVaccineRequisition()"><i class="fas fa-print"></i> พิมพ์ใบเบิก</button>
                        </div>
                    </div>
                    <div style="font-size:11.5px; color:#64748b; margin-top:10px; line-height:1.6;">
                        <i class="fas fa-info-circle" style="color:#0284c7;"></i>
                        ช่องสีขาว = กรอกข้อมูล, ช่องสีฟ้า = คำนวณอัตโนมัติ |
                        <b>อัตราสูญเสีย(%)</b> = (จำนวนเปิดใช้ × โดส/ขวด − ผู้รับบริการ) ÷ (จำนวนเปิดใช้ × โดส/ขวด) × 100 |
                        <b>ต้องการใช้(ขวด)</b> = เป้าหมาย × [100 ÷ (100 − อัตราสูญเสีย)] ÷ โดส/ขวด (ปัดขึ้น) |
                        <b>ขอเบิก(ขวด)</b> = ต้องการใช้ − คงเหลือ
                        <span style="color:#94a3b8;">(หากยังไม่กรอกผู้รับบริการและจำนวนเปิดใช้ จะคำนวณตรงจาก เป้าหมาย ÷ โดส/ขวด โดยไม่บวกอัตราสูญเสีย)</span>
                    </div>
                </div>

                <div class="data-table" style="width:100%; overflow-x:auto;">
                    <table id="reqTable" style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr>
                                <th rowspan="2" style="text-align:center; width:40px;">#</th>
                                <th rowspan="2">วัคซีน</th>
                                <th rowspan="2" style="text-align:center;">โดส/ขวด</th>
                                <th colspan="4" style="text-align:center; background:#bfdbfe; color:#dc2626; font-weight:700;">ข้อมูลเบิก</th>
                                <th colspan="3" style="text-align:center; background:#bfdbfe; color:#dc2626; font-weight:700;">ผลการให้วัคซีนที่ผ่านมา <span id="reqPastPeriodLabel" style="color:#1e3a8a; font-weight:500; font-size:11.5px;"></span></th>
                            </tr>
                            <tr>
                                <th style="text-align:center;">เป้าหมาย(คน)</th>
                                <th style="text-align:center;">ต้องการใช้(ขวด)</th>
                                <th style="text-align:center;">คงเหลือ(ขวด)</th>
                                <th style="text-align:center;">ขอเบิก(ขวด)</th>
                                <th style="text-align:center;">ผู้รับบริการ(คน)</th>
                                <th style="text-align:center;">จำนวนเปิดใช้(ขวด)</th>
                                <th style="text-align:center;">อัตราสูญเสีย(%)</th>
                            </tr>
                        </thead>
                        <tbody id="reqTbody"></tbody>
                        <tfoot id="reqTfoot"></tfoot>
                    </table>
                </div>
                <div id="reqSavedInfo" style="font-size:12px; color:#64748b; margin-top:8px;"></div>
            `;
        }
        loadVaccineRequisitionData();
    };

    function buildReqRowsSkeleton() {
        return REQ_VACCINES.map(v => ({ code: v.code, name: v.name, doses: v.doses, target: '', remain: '', served: '', opened: '' }));
    }

    window.loadVaccineRequisitionData = async function() {
        const hcode = getReqSelectedHcode();
        const ym = (document.getElementById('reqMonth') || {}).value || '';
        const facLbl = document.getElementById('reqFacilityLabel');
        if (facLbl) facLbl.innerHTML = '<i class="fas fa-hospital"></i> ' + esc(hcode === 'ALL' ? 'ทุกสถานพยาบาล (ภาพรวมอำเภอ)' : getFacilityDisplayName(hcode)) + ' | เบิกเดือน ' + esc(getReqThaiMonthLabel(ym));
        updateReqPastPeriodLabel();

        let rows = buildReqRowsSkeleton();
        let saved = null;
        let savedSource = '';

        // 1) ลองโหลดจาก Supabase (ตาราง vaccine_requisition)
        try {
            const { data, error } = await supabaseClient.from('vaccine_requisition').select('*').eq('hcode', hcode).eq('req_month', ym);
            if (!error && data && data.length > 0) {
                saved = data.map(r => ({
                    code: r.vaccine_code, target: r.target_persons, remain: r.remaining_vials,
                    served: r.served_persons, opened: r.opened_vials, doses: r.doses_per_vial,
                    updated_at: r.updated_at, updated_by: r.updated_by, past_date: r.past_date
                }));
                savedSource = 'ฐานข้อมูล';
            }
        } catch (e) { /* ตารางยังไม่ถูกสร้าง ใช้ localStorage แทน */ }

        // 2) สำรองจาก localStorage
        if (!saved) {
            try {
                const ls = JSON.parse(localStorage.getItem('vcc_req_' + hcode + '_' + ym) || 'null');
                if (ls && Array.isArray(ls.rows)) { saved = ls.rows; savedSource = 'เครื่องนี้'; saved.updated_at = ls.updated_at; }
            } catch (e) {}
        }

        if (saved) {
            rows = rows.map(r => {
                const s = saved.find(x => String(x.code).toUpperCase() === r.code.toUpperCase());
                if (!s) return r;
                return Object.assign(r, {
                    target: s.target ?? '', remain: s.remain ?? '', served: s.served ?? '', opened: s.opened ?? '',
                    doses: Number(s.doses) || r.doses
                });
            });
            const pastDateEl = document.getElementById('reqPastDate');
            const savedPast = saved.find && saved.find(x => x.past_date);
            if (pastDateEl && savedPast && savedPast.past_date) { pastDateEl.value = String(savedPast.past_date).slice(0, 10); updateReqPastPeriodLabel(); }
        }

        APP.reqRows = rows;
        renderReqTable();

        const info = document.getElementById('reqSavedInfo');
        if (info) {
            if (saved) {
                const upd = saved[0] && saved[0].updated_at ? saved[0].updated_at : saved.updated_at;
                info.innerHTML = '<i class="fas fa-check-circle" style="color:#10b981;"></i> โหลดข้อมูลที่บันทึกไว้จาก' + savedSource + (upd ? ' (บันทึกล่าสุด ' + esc(new Date(upd).toLocaleString('th-TH')) + ')' : '');
            } else {
                info.innerHTML = '<i class="fas fa-info-circle" style="color:#0284c7;"></i> ยังไม่มีการบันทึกใบเบิกของเดือนนี้ — กด <b>"ดึงข้อมูลอัตโนมัติ"</b> เพื่อเติมข้อมูลเบื้องต้น หรือกรอกข้อมูลเอง';
            }
        }
    };

    function updateReqPastPeriodLabel() {
        const el = document.getElementById('reqPastPeriodLabel');
        const pd = (document.getElementById('reqPastDate') || {}).value;
        if (!el) return;
        if (!pd) { el.textContent = ''; return; }
        const start = pd.slice(0, 8) + '01';
        el.textContent = '(' + formatThaiDate(start) + ' - ' + formatThaiDate(pd) + ')';
    }

    function calcReqRow(r) {
        const num = (v) => { const n = Number(v); return (v === '' || v === null || v === undefined || isNaN(n)) ? 0 : n; };
        const dpv = Math.max(1, num(r.doses) || 1);
        const target = num(r.target), remain = num(r.remain), served = num(r.served), opened = num(r.opened);
        const def = (REQ_VACCINES.find(v => v.code === r.code) || {}).wastage || 5;
        // คำนวณอัตราสูญเสียจริงเฉพาะเมื่อกรอกทั้ง "ผู้รับบริการ" และ "จำนวนเปิดใช้" แล้ว
        // (ถ้ากรอกเพียงจำนวนเปิดใช้ แต่ยังไม่กรอกผู้รับบริการ จะไม่คำนวณเป็น 100%)
        const servedFilled = !(r.served === '' || r.served === null || r.served === undefined);
        let wastage = null;
        if (opened > 0 && servedFilled) {
            const openedDoses = opened * dpv;
            wastage = Math.min(100, Math.max(0, (openedDoses - served) / openedDoses * 100));
        }
        // หากยังไม่กรอกผลการให้วัคซีนครบทั้ง 2 ช่อง ให้ใช้อัตราสูญเสีย 0% (คำนวณตรงจาก เป้าหมาย ÷ โดส/ขวด)
        // หากมีอัตราสูญเสียจริง ให้จำกัดเพดานไม่เกิน 60% (หรือค่ามาตรฐานของวัคซีนนั้นหากสูงกว่า) เพื่อป้องกันค่าผิดปกติ
        const wCap = Math.max(60, def);
        const wUse = wastage !== null ? Math.min(wastage, wCap) : 0;
        const need = target > 0 ? Math.ceil((target * (100 / (100 - wUse))) / dpv - 1e-9) : 0;
        const request = Math.max(0, need - remain);
        return { need, request, wastage, wUse, usedDefault: wastage === null };
    }

    function renderReqTable() {
        const tbody = document.getElementById('reqTbody');
        const tfoot = document.getElementById('reqTfoot');
        if (!tbody) return;
        const rows = APP.reqRows || [];
        const inp = 'width:90px; padding:6px 8px; border:1px solid #cbd5e1; border-radius:6px; text-align:center; font-family:Kanit; font-size:13px; background:#fff;';
        const calcBox = 'display:inline-block; min-width:90px; padding:6px 8px; border-radius:6px; background:#bfdbfe; color:#1e3a8a; font-weight:700; text-align:center;';

        tbody.innerHTML = rows.map((r, i) => {
            const c = calcReqRow(r);
            const wTxt = c.wastage !== null ? c.wastage.toFixed(1) : '-';
            const wColor = c.wastage === null ? '#1e3a8a' : (c.wastage > ((REQ_VACCINES.find(v => v.code === r.code) || {}).wastage || 5) ? '#dc2626' : '#15803d');
            return `
                <tr>
                    <td style="text-align:center; color:#94a3b8;">${i + 1}</td>
                    <td style="font-weight:600; color:#0f172a; min-width:200px;">${esc(r.name)}</td>
                    <td style="text-align:center;"><input type="number" min="1" step="1" value="${esc(r.doses)}" style="${inp} width:60px;" oninput="onReqInput(${i}, 'doses', this.value)"></td>
                    <td style="text-align:center;"><input type="number" min="0" step="1" value="${esc(r.target)}" style="${inp}" oninput="onReqInput(${i}, 'target', this.value)"></td>
                    <td style="text-align:center;"><span id="reqNeed_${i}" style="${calcBox}" title="ใช้อัตราสูญเสีย ${c.wUse.toFixed(1)}%${c.usedDefault ? ' (ยังไม่กรอกผู้รับบริการ/เปิดใช้)' : ''}">${c.need.toLocaleString()}</span></td>
                    <td style="text-align:center;"><input type="number" min="0" step="1" value="${esc(r.remain)}" style="${inp}" oninput="onReqInput(${i}, 'remain', this.value)"></td>
                    <td style="text-align:center;"><span id="reqRequest_${i}" style="${calcBox} background:#93c5fd; color:#1e40af;">${c.request.toLocaleString()}</span></td>
                    <td style="text-align:center;"><input type="number" min="0" step="1" value="${esc(r.served)}" style="${inp}" oninput="onReqInput(${i}, 'served', this.value)"></td>
                    <td style="text-align:center;"><input type="number" min="0" step="1" value="${esc(r.opened)}" style="${inp}" oninput="onReqInput(${i}, 'opened', this.value)"></td>
                    <td style="text-align:center;"><span id="reqWaste_${i}" style="${calcBox} color:${wColor};">${wTxt}</span></td>
                </tr>
            `;
        }).join('');

        if (tfoot) tfoot.innerHTML = buildReqFooterHtml();
    }

    function buildReqFooterHtml() {
        const rows = APP.reqRows || [];
        let tTarget = 0, tNeed = 0, tRemain = 0, tReq = 0, tServed = 0, tOpened = 0;
        rows.forEach(r => {
            const c = calcReqRow(r);
            tTarget += Number(r.target) || 0; tRemain += Number(r.remain) || 0;
            tServed += Number(r.served) || 0; tOpened += Number(r.opened) || 0;
            tNeed += c.need; tReq += c.request;
        });
        const td = 'text-align:center; font-weight:700; background:#f1f5f9;';
        return `<tr><td colspan="3" style="${td} text-align:right;">รวม</td><td style="${td}">${tTarget.toLocaleString()}</td><td style="${td}">${tNeed.toLocaleString()}</td><td style="${td}">${tRemain.toLocaleString()}</td><td style="${td} color:#1e40af;">${tReq.toLocaleString()}</td><td style="${td}">${tServed.toLocaleString()}</td><td style="${td}">${tOpened.toLocaleString()}</td><td style="${td}">-</td></tr>`;
    }

    window.onReqInput = function(idx, field, value) {
        const rows = APP.reqRows || [];
        if (!rows[idx]) return;
        rows[idx][field] = value;
        const c = calcReqRow(rows[idx]);
        const needEl = document.getElementById('reqNeed_' + idx);
        const reqEl = document.getElementById('reqRequest_' + idx);
        const wEl = document.getElementById('reqWaste_' + idx);
        if (needEl) { needEl.textContent = c.need.toLocaleString(); needEl.title = 'ใช้อัตราสูญเสีย ' + c.wUse.toFixed(1) + '%' + (c.usedDefault ? ' (ยังไม่กรอกผู้รับบริการ/เปิดใช้)' : ''); }
        if (reqEl) reqEl.textContent = c.request.toLocaleString();
        if (wEl) {
            wEl.textContent = c.wastage !== null ? c.wastage.toFixed(1) : '-';
            const def = (REQ_VACCINES.find(v => v.code === rows[idx].code) || {}).wastage || 5;
            wEl.style.color = c.wastage === null ? '#1e3a8a' : (c.wastage > def ? '#dc2626' : '#15803d');
        }
        const tfoot = document.getElementById('reqTfoot');
        if (tfoot) tfoot.innerHTML = buildReqFooterHtml();
    };

    window.autoFillVaccineRequisition = async function() {
        const ym = (document.getElementById('reqMonth') || {}).value || '';
        const pastDate = (document.getElementById('reqPastDate') || {}).value || reqLocalIsoDate(new Date());
        const pastStart = pastDate.slice(0, 8) + '01';
        const hcode = getReqSelectedHcode();
        showLoading('กำลังดึงข้อมูลเป้าหมาย คงเหลือ ผู้รับบริการ และการเปิดใช้วัคซีน...');
        try {
            const targetMap = {}, remainMap = {}, openedMap = {}, servedSets = {};

            // 1) เป้าหมาย(คน): นับจากรายชื่อนัดวัคซีนในเดือนที่ขอเบิก
            try {
                const res = await callGAS('getAppointments', [{
                    hcode: hcode === 'ALL' ? 'ทั้งหมด' : hcode,
                    userRole: APP.currentUser ? APP.currentUser.role : '',
                    userHcode: APP.currentUser ? APP.currentUser.hcode : ''
                }]);
                (res && res.appointments ? res.appointments : []).forEach(a => {
                    const iso = String(a[12] || '').slice(0, 10);
                    if (!iso || iso.slice(0, 7) !== ym) return;
                    const codes = String(a[10] || '').split(',').map(s => s.trim()).filter(s => s && s !== '-');
                    const names = String(a[11] || '').split(',').map(s => s.trim()).filter(s => s && s !== '-');
                    const groups = new Set();
                    (codes.length ? codes : names).forEach((cd, k) => {
                        const g = mapToReqVaccineGroup(cd) || mapToReqVaccineGroup(names[k]);
                        if (g) groups.add(g);
                    });
                    groups.forEach(g => { targetMap[g] = (targetMap[g] || 0) + 1; });
                });
            } catch (eA) { console.warn('autoFill requisition: appointments', eA); }

            // 2) ผู้รับบริการ(คน): นับจากวันที่รับวัคซีนในตาราง data ในช่วง pastStart - pastDate
            try {
                const isAdminAmpur = isAdminAmpurUser();
                const isSpecialOfficer = isSpecialOfficerUser();
                const canSeeAll = isAdminAmpur || isSpecialOfficer;
                const userHc = APP.currentUser ? String(APP.currentUser.hcode || '').trim() : '';
                const targetHc = (!canSeeAll && userHc) ? userHc : (hcode !== 'ALL' ? hcode : '');
                const dataRows = [];
                const PAGE_SIZE = 1000;
                let from = 0;
                while (true) {
                    let q = supabaseClient.from('data').select('*').range(from, from + PAGE_SIZE - 1);
                    if (targetHc) {
                        const unp = targetHc.replace(/^0+/, '');
                        const pad = targetHc.padStart(5, '0');
                        q = q.or('hcode.eq.' + targetHc + ',hcode.eq.' + unp + ',hcode.eq.' + pad);
                    }
                    const { data: batch, error: dErr } = await q;
                    if (dErr) throw dErr;
                    if (batch && batch.length > 0) {
                        dataRows.push(...batch);
                        if (batch.length < PAGE_SIZE) break;
                        from += PAGE_SIZE;
                    } else {
                        break;
                    }
                }
                const SKIP_COLS = new Set([
                    'id', 'hcode', 'cid', 'hn', 'fullname', 'childname', 'name', 'dob', 'birthdate',
                    'type', 'typearea', 'house', 'house_no', 'moo', 'village', 'villname', 'subdistname',
                    'subdistrict', 'gps', 'father', 'mother', 'phone', 'vhv', 'asm', 'school', 'class',
                    'status', 'created_at', 'updated_at', 'age', 'hname', 'hospital'
                ]);
                dataRows.forEach((row, rIdx) => {
                    const cid = String(row.CID || row.cid || '').replace(/\D/g, '').trim();
                    const hn = String(row.HN || row.hn || '').trim();
                    const hc = String(row.hcode || '').trim().replace(/^0+/, '');
                    const personKey = cid.length >= 5 ? ('C_' + cid) : (hn && hn !== '-' ? ('H_' + hc + '_' + hn) : ('R_' + rIdx));
                    Object.keys(row).forEach(col => {
                        if (SKIP_COLS.has(col.toLowerCase())) return;
                        const val = row[col];
                        if (!val || val === '-' || val === '0') return;
                        const g = mapToReqVaccineGroup(col);
                        if (!g) return;
                        const iso = (typeof parseThaiDateToISO === 'function') ? parseThaiDateToISO(val) : String(val).slice(0, 10);
                        if (iso && iso >= pastStart && iso <= pastDate) {
                            if (!servedSets[g]) servedSets[g] = new Set();
                            servedSets[g].add(personKey);
                        }
                    });
                });
            } catch (eD) { console.warn('autoFill requisition: data vaccination dates', eD); }

            // 3) คงเหลือ(ขวด) และโดส/ขวด: จากคลังวัคซีน (ไม่นับ Lot ที่หมดอายุ)
            const dosesMap = {};
            (APP.stockBalances || []).forEach(b => {
                if (b.status === 'หมดอายุแล้ว') return;
                const g = mapToReqVaccineGroup(b.vaccine_code) || mapToReqVaccineGroup(b.vaccine_name);
                if (g) {
                    remainMap[g] = (remainMap[g] || 0) + Number(b.remaining_vials || 0);
                    if (Number(b.doses_per_vial) > 0 && !dosesMap[g]) dosesMap[g] = Number(b.doses_per_vial);
                }
            });

            // 4) จำนวนเปิดใช้(ขวด): จากรายการจ่ายออกในช่วงผลการให้วัคซีนที่ผ่านมา
            (APP.stockTransactions || []).forEach(t => {
                const tt = String(t.transaction_type || '').toUpperCase();
                if (!(tt === 'ISSUE' || tt === 'จ่ายออก')) return;
                const d = String(t.transaction_date || '').slice(0, 10);
                if (!d || d < pastStart || d > pastDate) return;
                const g = mapToReqVaccineGroup(t.vaccine_code) || mapToReqVaccineGroup(t.vaccine_name);
                if (g) openedMap[g] = (openedMap[g] || 0) + Number(t.quantity_vials || 0);
            });

            (APP.reqRows || []).forEach(r => {
                if (dosesMap[r.code] !== undefined) r.doses = dosesMap[r.code];
                if (targetMap[r.code] !== undefined) r.target = targetMap[r.code];
                r.remain = remainMap[r.code] !== undefined ? remainMap[r.code] : (r.remain === '' ? 0 : r.remain);
                if (servedSets[r.code] && servedSets[r.code].size > 0) {
                    r.served = servedSets[r.code].size;
                }
                if (openedMap[r.code] !== undefined) r.opened = openedMap[r.code];
            });
            renderReqTable();
            hideLoading();
            Swal.fire({
                icon: 'success',
                title: 'ดึงข้อมูลเรียบร้อย',
                html: '<div style="font-family:Kanit; font-size:13.5px; text-align:left; line-height:1.7;">• เป้าหมาย(คน): จากรายชื่อนัดเดือน ' + esc(getReqThaiMonthLabel(ym)) + '<br>• คงเหลือ(ขวด): จากสต๊อกคงเหลือปัจจุบัน<br>• ผู้รับบริการ(คน): นับจากวันที่รับวัคซีนช่วง ' + esc(formatThaiDate(pastStart)) + ' - ' + esc(formatThaiDate(pastDate)) + '<br>• จำนวนเปิดใช้(ขวด): จากรายการจ่ายออกช่วงเดียวกัน<br><span style="color:#0284c7;">* กรุณาตรวจสอบตัวเลขก่อนกดบันทึก</span></div>',
                confirmButtonText: 'ตกลง'
            });
        } catch (err) {
            hideLoading();
            Swal.fire('ผิดพลาด', 'ไม่สามารถดึงข้อมูลอัตโนมัติได้: ' + err.message, 'error');
        }
    };

    window.saveVaccineRequisition = async function() {
        const ym = (document.getElementById('reqMonth') || {}).value || '';
        const pastDate = (document.getElementById('reqPastDate') || {}).value || null;
        const hcode = getReqSelectedHcode();
        if (!ym) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกเดือนที่ขอเบิก', 'warning');
        const user = APP.currentUser ? (APP.currentUser.fullname || APP.currentUser.username || '') : '';
        const nowIso = new Date().toISOString();
        const rows = (APP.reqRows || []).map(r => ({ code: r.code, doses: r.doses, target: r.target, remain: r.remain, served: r.served, opened: r.opened, past_date: pastDate }));

        try { localStorage.setItem('vcc_req_' + hcode + '_' + ym, JSON.stringify({ rows, updated_at: nowIso })); } catch (e) {}

        const toNum = (v) => (v === '' || v === null || v === undefined || isNaN(Number(v))) ? null : Number(v);
        const payload = (APP.reqRows || []).map(r => {
            const c = calcReqRow(r);
            return {
                hcode: hcode, req_month: ym, vaccine_code: r.code, vaccine_name: r.name,
                doses_per_vial: toNum(r.doses) || 1,
                target_persons: toNum(r.target), need_vials: c.need, remaining_vials: toNum(r.remain), request_vials: c.request,
                past_date: pastDate, served_persons: toNum(r.served), opened_vials: toNum(r.opened),
                wastage_rate: c.wastage !== null ? Number(c.wastage.toFixed(2)) : null,
                updated_by: user, updated_at: nowIso
            };
        });

        showLoading('กำลังบันทึกใบเบิกวัคซีน...');
        try {
            const { error } = await supabaseClient.from('vaccine_requisition').upsert(payload, { onConflict: 'hcode,req_month,vaccine_code' });
            hideLoading();
            if (error) {
                console.warn('saveVaccineRequisition supabase error:', error.message);
                Swal.fire({ icon: 'info', title: 'บันทึกไว้ในเครื่องนี้แล้ว', html: '<div style="font-family:Kanit; font-size:13px;">ยังไม่สามารถบันทึกลงฐานข้อมูลได้ (' + esc(error.message) + ')<br>กรุณารันไฟล์ <b>create_vaccine_requisition.sql</b> ใน Supabase SQL Editor เพื่อสร้างตาราง</div>' });
            } else {
                try { logActivity('STOCK', 'REQUISITION', 'บันทึกใบเบิกวัคซีน ' + hcode + ' เดือน ' + ym); } catch (e) {}
                Swal.fire({ icon: 'success', title: 'บันทึกใบเบิกวัคซีนเรียบร้อย', timer: 1800, showConfirmButton: false });
            }
            const info = document.getElementById('reqSavedInfo');
            if (info) info.innerHTML = '<i class="fas fa-check-circle" style="color:#10b981;"></i> บันทึกล่าสุด ' + esc(new Date(nowIso).toLocaleString('th-TH')) + (error ? ' (เฉพาะเครื่องนี้)' : '');
        } catch (err) {
            hideLoading();
            Swal.fire('บันทึกไว้ในเครื่องนี้แล้ว', 'ไม่สามารถเชื่อมต่อฐานข้อมูล: ' + err.message, 'info');
        }
    };

    function getReqReportRows() {
        return (APP.reqRows || []).map((r, i) => {
            const c = calcReqRow(r);
            return { no: i + 1, name: r.name, doses: Number(r.doses) || 1, target: Number(r.target) || 0, need: c.need, remain: Number(r.remain) || 0, request: c.request, served: Number(r.served) || 0, opened: Number(r.opened) || 0, wastage: c.wastage };
        });
    }

    window.exportVaccineRequisitionExcel = function() {
        if (typeof XLSX === 'undefined') return Swal.fire('ผิดพลาด', 'ไม่พบไลบรารี Excel', 'error');
        const ym = (document.getElementById('reqMonth') || {}).value || '';
        const pastDate = (document.getElementById('reqPastDate') || {}).value || '';
        const hcode = getReqSelectedHcode();
        const facName = hcode === 'ALL' ? 'ทุกสถานพยาบาล (ภาพรวมอำเภอ)' : getFacilityDisplayName(hcode);
        const data = getReqReportRows();
        const aoa = [
            ['รายงานเบิกวัคซีน — ' + facName],
            ['เดือนที่ขอเบิก: ' + getReqThaiMonthLabel(ym) + ' | ผลการให้วัคซีนที่ผ่านมา: ' + (pastDate ? formatThaiDate(pastDate.slice(0, 8) + '01') + ' - ' + formatThaiDate(pastDate) : '-')],
            [],
            ['ลำดับ', 'วัคซีน', 'โดส/ขวด', 'ข้อมูลเบิก', '', '', '', 'ผลการให้วัคซีนที่ผ่านมา', '', ''],
            ['', '', '', 'เป้าหมาย(คน)', 'ต้องการใช้(ขวด)', 'คงเหลือ(ขวด)', 'ขอเบิก(ขวด)', 'ผู้รับบริการ(คน)', 'จำนวนเปิดใช้(ขวด)', 'อัตราสูญเสีย(%)']
        ];
        let t = { target: 0, need: 0, remain: 0, request: 0, served: 0, opened: 0 };
        data.forEach(d => {
            aoa.push([d.no, d.name, d.doses, d.target, d.need, d.remain, d.request, d.served, d.opened, d.wastage !== null ? Number(d.wastage.toFixed(1)) : '-']);
            Object.keys(t).forEach(k => { t[k] += d[k]; });
        });
        aoa.push(['', 'รวม', '', t.target, t.need, t.remain, t.request, t.served, t.opened, '']);
        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } },
            { s: { r: 3, c: 3 }, e: { r: 3, c: 6 } }, { s: { r: 3, c: 7 }, e: { r: 3, c: 9 } },
            { s: { r: 3, c: 0 }, e: { r: 4, c: 0 } }, { s: { r: 3, c: 1 }, e: { r: 4, c: 1 } }, { s: { r: 3, c: 2 }, e: { r: 4, c: 2 } }
        ];
        ws['!cols'] = [{ wch: 7 }, { wch: 44 }, { wch: 9 }, { wch: 13 }, { wch: 15 }, { wch: 13 }, { wch: 13 }, { wch: 16 }, { wch: 17 }, { wch: 15 }];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'รายงานเบิกวัคซีน');
        XLSX.writeFile(wb, 'รายงานเบิกวัคซีน_' + (hcode === 'ALL' ? 'ทั้งอำเภอ' : hcode) + '_' + ym + '.xlsx');
    };

    window.printVaccineRequisition = function() {
        const ym = (document.getElementById('reqMonth') || {}).value || '';
        const pastDate = (document.getElementById('reqPastDate') || {}).value || '';
        const hcode = getReqSelectedHcode();
        const facName = hcode === 'ALL' ? 'ทุกสถานพยาบาล (ภาพรวมอำเภอ)' : getFacilityDisplayName(hcode);
        const data = getReqReportRows();
        let t = { target: 0, need: 0, remain: 0, request: 0, served: 0, opened: 0 };
        const bodyRows = data.map(d => {
            Object.keys(t).forEach(k => { t[k] += d[k]; });
            return `<tr><td class="c">${d.no}</td><td>${esc(d.name)}</td><td class="c">${d.doses}</td><td class="c">${d.target || ''}</td><td class="c b">${d.need || ''}</td><td class="c">${d.remain || ''}</td><td class="c b">${d.request || ''}</td><td class="c">${d.served || ''}</td><td class="c">${d.opened || ''}</td><td class="c">${d.wastage !== null ? d.wastage.toFixed(1) : ''}</td></tr>`;
        }).join('');
        const w = window.open('', '_blank');
        if (!w) return Swal.fire('แจ้งเตือน', 'กรุณาอนุญาตป๊อปอัป (Popup) เพื่อเปิดหน้าพิมพ์เอกสาร', 'warning');
        w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>รายงานเบิกวัคซีน</title>
            <style>
                @page { size: A4 landscape; margin: 12mm; }
                body { font-family: 'Sarabun','TH Sarabun New',sans-serif; font-size: 12pt; color:#000; }
                h2 { text-align:center; margin:0 0 4px; font-size:16pt; }
                .sub { text-align:center; margin-bottom:10px; }
                table { width:100%; border-collapse:collapse; }
                th, td { border:1px solid #333; padding:5px 6px; }
                th { background:#dbeafe; }
                th.grp { color:#c00; }
                .c { text-align:center; } .b { font-weight:bold; }
                .sign { display:flex; justify-content:space-around; margin-top:40px; text-align:center; }
            </style></head>
            <body onload="window.print()">
                <h2>รายงานเบิกวัคซีน</h2>
                <div class="sub"><b>หน่วยบริการ:</b> ${esc(facName)} | <b>เดือนที่ขอเบิก:</b> ${esc(getReqThaiMonthLabel(ym))} | <b>ผลการให้วัคซีนที่ผ่านมา:</b> ${pastDate ? esc(formatThaiDate(pastDate.slice(0, 8) + '01')) + ' - ' + esc(formatThaiDate(pastDate)) : '-'}</div>
                <table>
                    <thead>
                        <tr><th rowspan="2">ลำดับ</th><th rowspan="2">วัคซีน</th><th rowspan="2">โดส/ขวด</th><th colspan="4" class="grp">ข้อมูลเบิก</th><th colspan="3" class="grp">ผลการให้วัคซีนที่ผ่านมา</th></tr>
                        <tr><th>เป้าหมาย(คน)</th><th>ต้องการใช้(ขวด)</th><th>คงเหลือ(ขวด)</th><th>ขอเบิก(ขวด)</th><th>ผู้รับบริการ(คน)</th><th>จำนวนเปิดใช้(ขวด)</th><th>อัตราสูญเสีย(%)</th></tr>
                    </thead>
                    <tbody>${bodyRows}
                        <tr><td colspan="3" class="c b">รวม</td><td class="c b">${t.target}</td><td class="c b">${t.need}</td><td class="c b">${t.remain}</td><td class="c b">${t.request}</td><td class="c b">${t.served}</td><td class="c b">${t.opened}</td><td></td></tr>
                    </tbody>
                </table>
                <div class="sign">
                    <div>ลงชื่อ ........................................ ผู้ขอเบิก<br>(........................................)<br>วันที่ ......./......./.......</div>
                    <div>ลงชื่อ ........................................ ผู้อนุมัติ<br>(........................................)<br>วันที่ ......./......./.......</div>
                    <div>ลงชื่อ ........................................ ผู้จ่าย<br>(........................................)<br>วันที่ ......./......./.......</div>
                </div>
            </body></html>`);
        w.document.close();
    };

    function ensureStockModal() {
        if (document.getElementById('stockTransactionModal')) return;

        // Default vaccine options from catalog
        const defaultVaccines = [
            { code: 'BCG', name: 'BCG (วัคซีนวัณโรค)', doses: 10 },
            { code: 'HBV', name: 'HBV (ไวรัสตับอักเสบบี)', doses: 1 },
            { code: 'DTP-HB-Hib', name: 'DTP-HB-Hib (คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ)', doses: 1 },
            { code: 'OPV', name: 'OPV (โปลิโอชนิดหยอด)', doses: 10 },
            { code: 'IPV', name: 'IPV (โปลิโอชนิดฉีด)', doses: 1 },
            { code: 'MMR', name: 'MMR (หัด-คางทูม-หัดเยอรมัน)', doses: 1 },
            { code: 'PCV', name: 'PCV (นิวโมค็อกคัส)', doses: 1 },
            { code: 'JE', name: 'JE (ไข้สมองอักเสบเจอี)', doses: 1 },
            { code: 'Rota', name: 'Rota (โรต้าไวรัส)', doses: 1 },
            { code: 'DTP', name: 'DTP (คอตีบ-บาดทะยัก-ไอกรน)', doses: 1 },
            { code: 'dT', name: 'dT (คอตีบ-บาดทะยักผู้ใหญ่)', doses: 10 },
            { code: 'aP', name: 'aP (ไอกรนชนิดไร้เซลล์)', doses: 1 },
            { code: 'HPV', name: 'HPV (มะเร็งปากมดลูก)', doses: 1 },
            { code: 'Influenza', name: 'Influenza (ไข้หวัดใหญ่)', doses: 1 }
        ];

        const vacOptions = defaultVaccines.map(v => `<option value="${v.code}" data-name="${esc(v.name)}" data-doses="${v.doses}">${v.code} - ${esc(v.name)} (${v.doses} โดส/ขวด)</option>`).join('');

        document.body.insertAdjacentHTML('beforeend', `
            <div id="stockTransactionModal" class="modal">
                <div class="modal-content" style="max-width:580px;">
                    <div class="modal-header">
                        <h3 id="stockModalTitle"><i class="fas fa-boxes"></i> บันทึกรายการสต๊อกวัคซีน</h3>
                        <button class="modal-close" onclick="closeStockModal()">×</button>
                    </div>
                    <div class="modal-body">
                        <form id="stockForm" onsubmit="event.preventDefault(); doSaveStockItem();">
                            <input type="hidden" id="stm_tx_type" value="RECEIVE">

                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label-req">ว/ด/ป ที่ทำรายการ</label>
                                    <input type="date" id="stm_tx_date" required>
                                </div>
                                <div class="form-group">
                                    <label class="form-label-req">สถานพยาบาล (hcode)</label>
                                    <select id="stm_hcode" required>
                                        <option value="00860">สสอ.เทพา (00860)</option>
                                        <option value="09491">รพ.สต.ตูหยง (09491)</option>
                                        <option value="09492">รพ.สต.ตาแปด (09492)</option>
                                        <option value="09493">รพ.สต.เกาะสะบ้า (09493)</option>
                                        <option value="09494">รพ.สต.ลำไพล (09494)</option>
                                        <option value="09495">รพ.สต.ท่าไทร (09495)</option>
                                        <option value="09496">รพ.สต.ท่าม่วง (09496)</option>
                                        <option value="09497">รพ.สต.พรุชิง (09497)</option>
                                        <option value="09498">รพ.สต.วังใหญ่ (09498)</option>
                                        <option value="09499">รพ.สต.สะกอม (09499)</option>
                                        <option value="09500">รพ.สต.ท่าแมงลัก (09500)</option>
                                        <option value="11915">รพ.สต.ทุ่งโดน (11915)</option>
                                        <option value="15107">PCU2 (15107)</option>
                                        <option value="15109">PCU1 (15109)</option>
                                    </select>
                                </div>
                            </div>

                            <div class="form-group">
                                <label class="form-label-req">ชื่อวัคซีน</label>
                                <select id="stm_vaccine_code" required onchange="onStockVaccineChange()">
                                    <option value="">-- เลือกวัคซีน --</option>
                                    ${vacOptions}
                                </select>
                                <input type="hidden" id="stm_vaccine_name">
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label-req">Lot.No (หมายเลขรุ่นผลิต)</label>
                                    <input type="text" id="stm_lot_no" placeholder="เช่น AB1234, VCC2026" required>
                                </div>
                                <div class="form-group">
                                    <label class="form-label-req">วันหมดอายุ (Exp.Date)</label>
                                    <input type="date" id="stm_exp_date" required>
                                </div>
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label-req">จำนวน (ขวด)</label>
                                    <input type="number" id="stm_quantity_vials" min="1" step="1" placeholder="ระบุจำนวนขวด" required oninput="calcStockTotalDoses()">
                                </div>
                                <div class="form-group">
                                    <label>โดสต่อขวด</label>
                                    <input type="number" id="stm_doses_per_vial" min="1" step="1" value="1" oninput="calcStockTotalDoses()">
                                </div>
                                <div class="form-group">
                                    <label>รวมทั้งหมด (โดส)</label>
                                    <input type="number" id="stm_total_doses" readonly style="background:#f1f5f9; font-weight:700; color:#2563eb;">
                                </div>
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label id="stm_src_dest_label">รับจาก (แหล่งที่มา)</label>
                                    <input type="text" id="stm_source_destination" placeholder="เช่น คลังวัคซีน สสจ./รพ.เทพา">
                                </div>
                                <div class="form-group">
                                    <label>สภาพ VVM (Vaccine Vial Monitor)</label>
                                    <select id="stm_vvm_status">
                                        <option value="Stage 1">Stage 1 (ปกติ - ใช้ได้)</option>
                                        <option value="Stage 2">Stage 2 (ปกติ - ควรใช้ก่อน)</option>
                                        <option value="Stage 3">Stage 3 (ห้ามใช้ - สีเท่ากัน)</option>
                                        <option value="Stage 4">Stage 4 (ห้ามใช้ - สีเข้มกว่า)</option>
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label>อุณหภูมิตู้เย็น (°C)</label>
                                    <input type="number" id="stm_temperature_c" step="0.1" placeholder="เช่น 4.5">
                                </div>
                            </div>

                            <div class="form-group">
                                <label>หมายเหตุ</label>
                                <textarea id="stm_notes" rows="2" placeholder="ระบุรายละเอียดเพิ่มเติม (ถ้ามี)"></textarea>
                            </div>

                            <div class="modal-footer" style="padding-top:12px;">
                                <button type="button" class="btn-cancel" onclick="closeStockModal()">ยกเลิก</button>
                                <button type="submit" class="btn-save" id="stm_submit_btn">บันทึกรับเข้า</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `);
    }

    window.onStockVaccineChange = function() {
        const sel = document.getElementById('stm_vaccine_code');
        const opt = sel.options[sel.selectedIndex];
        if (opt && opt.value) {
            document.getElementById('stm_vaccine_name').value = opt.getAttribute('data-name') || opt.value;
            const doses = opt.getAttribute('data-doses') || 1;
            document.getElementById('stm_doses_per_vial').value = doses;
            calcStockTotalDoses();
        }
    };

    window.calcStockTotalDoses = function() {
        const vials = Number(document.getElementById('stm_quantity_vials').value || 0);
        const doses = Number(document.getElementById('stm_doses_per_vial').value || 1);
        document.getElementById('stm_total_doses').value = vials * doses;
    };

    window.openAddStockModal = function(type) {
        ensureStockModal();
        const mode = type || 'RECEIVE';
        document.getElementById('stm_tx_type').value = mode;

        const title = document.getElementById('stockModalTitle');
        const submitBtn = document.getElementById('stm_submit_btn');
        const srcLabel = document.getElementById('stm_src_dest_label');
        const srcInput = document.getElementById('stm_source_destination');

        if (mode === 'RECEIVE') {
            title.innerHTML = '<i class="fas fa-plus-circle" style="color:#059669;"></i> บันทึกรับวัคซีนเข้าคลัง';
            submitBtn.textContent = 'บันทึกรับเข้า';
            submitBtn.style.background = '#059669';
            srcLabel.textContent = 'รับจาก (แหล่งที่มา)';
            srcInput.placeholder = 'เช่น คลังวัคซีน สสจ.สงขลา / รพ.เทพา';
        } else if (mode === 'ISSUE') {
            title.innerHTML = '<i class="fas fa-minus-circle" style="color:#2563eb;"></i> บันทึกจ่าย/เบิกวัคซีน';
            submitBtn.textContent = 'บันทึกจ่ายออก';
            submitBtn.style.background = '#2563eb';
            srcLabel.textContent = 'จ่ายให้แก่ (คลินิก/ปลายทาง)';
            srcInput.placeholder = 'เช่น คลินิกเด็กดี รพ.สต. / ให้บริการเด็กตามนัด';
        } else {
            title.innerHTML = '<i class="fas fa-sliders-h" style="color:#d97706;"></i> บันทึกปรับยอด / ชำรุดแตกหัก';
            submitBtn.textContent = 'บันทึกปรับยอด';
            submitBtn.style.background = '#d97706';
            srcLabel.textContent = 'สาเหตุการปรับยอด';
            srcInput.placeholder = 'เช่น ขวดแตกชำรุด / เสื่อมสภาพจากไฟดับ';
        }

        // Default fields
        document.getElementById('stm_tx_date').value = new Date().toISOString().slice(0, 10);
        if (APP.currentUser && APP.currentUser.hcode && APP.currentUser.hcode !== '-') {
            document.getElementById('stm_hcode').value = APP.currentUser.hcode;
            if (!isAdminAmpurUser()) {
                document.getElementById('stm_hcode').disabled = true;
            }
        }

        document.getElementById('stm_vaccine_code').value = '';
        document.getElementById('stm_lot_no').value = '';
        document.getElementById('stm_exp_date').value = '';
        document.getElementById('stm_quantity_vials').value = '';
        document.getElementById('stm_doses_per_vial').value = '1';
        document.getElementById('stm_total_doses').value = '';
        document.getElementById('stm_notes').value = '';

        document.getElementById('stockTransactionModal').classList.add('active');
    };

    window.openQuickIssueModal = function(hcode, vaccineCode, lotNo, expDate, dosesPerVial, remainingVials) {
        openAddStockModal('ISSUE');
        document.getElementById('stm_hcode').value = hcode;
        document.getElementById('stm_vaccine_code').value = vaccineCode;
        onStockVaccineChange();
        document.getElementById('stm_lot_no').value = lotNo;
        if (expDate) document.getElementById('stm_exp_date').value = expDate.slice(0, 10);
        document.getElementById('stm_doses_per_vial').value = dosesPerVial;
        document.getElementById('stm_quantity_vials').placeholder = `คงเหลือ ${remainingVials} ขวด`;
        document.getElementById('stm_quantity_vials').max = remainingVials;
    };

    window.closeStockModal = function() {
        const m = document.getElementById('stockTransactionModal');
        if (m) m.classList.remove('active');
    };

    window.doSaveStockItem = async function() {
        const txDate = document.getElementById('stm_tx_date').value;
        const hcode = document.getElementById('stm_hcode').value;
        const vacCode = document.getElementById('stm_vaccine_code').value;
        const vacName = document.getElementById('stm_vaccine_name').value || vacCode;
        const lotNo = document.getElementById('stm_lot_no').value.trim();
        const expDate = document.getElementById('stm_exp_date').value;
        const qty = Number(document.getElementById('stm_quantity_vials').value || 0);
        const dosesPerVial = Number(document.getElementById('stm_doses_per_vial').value || 1);
        const txType = document.getElementById('stm_tx_type').value;

        if (!txDate) return Swal.fire('แจ้งเตือน', 'กรุณาระบุวันที่ทำรายการ', 'warning');
        if (!vacCode) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกวัคซีน', 'warning');
        if (!lotNo) return Swal.fire('แจ้งเตือน', 'กรุณาระบุ Lot.No', 'warning');
        if (!expDate) return Swal.fire('แจ้งเตือน', 'กรุณาระบุวันหมดอายุ', 'warning');
        if (qty <= 0) return Swal.fire('แจ้งเตือน', 'กรุณาระบุจำนวนขวดมากกว่า 0', 'warning');

        const payload = {
            transaction_date: txDate,
            hcode: hcode,
            vaccine_code: vacCode,
            vaccine_name: vacName,
            transaction_type: txType,
            lot_no: lotNo,
            exp_date: expDate,
            quantity_vials: qty,
            doses_per_vial: dosesPerVial,
            source_destination: document.getElementById('stm_source_destination').value.trim(),
            vvm_status: document.getElementById('stm_vvm_status').value,
            temperature_c: document.getElementById('stm_temperature_c').value,
            notes: document.getElementById('stm_notes').value.trim(),
            recorded_by: APP.currentUser ? (APP.currentUser.fullname || APP.currentUser.username) : 'เจ้าหน้าที่'
        };

        showLoading('กำลังบันทึกข้อมูล...');
        try {
            const res = await callGAS('addVaccineStock', [payload]);
            hideLoading();
            if (res.success) {
                closeStockModal();
                Swal.fire({ icon: 'success', title: 'สำเร็จ', text: res.message, timer: 1500, showConfirmButton: false });
                doLoadVaccineStock();
            checkMonthlyVaccineStockAlertAuto();
            } else {
                Swal.fire('ผิดพลาด', res.message, 'error');
            }
        } catch (e) {
            hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error');
        }
    };

    window.deleteStockItem = async function(stockId) {
        const r = await Swal.fire({
            title: 'ยืนยันการลบรายการ',
            text: 'ต้องการลบประวัติรายการสต๊อกนี้ใช่หรือไม่? (ยอดคงเหลือจะถูกคำนวณใหม่)',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            confirmButtonText: 'ลบรายการ',
            cancelButtonText: 'ยกเลิก'
        });
        if (!r.isConfirmed) return;

        showLoading('กำลังลบรายการ...');
        try {
            const res = await callGAS('deleteVaccineStock', [stockId]);
            hideLoading();
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'ลบแล้ว', timer: 1200, showConfirmButton: false });
                doLoadVaccineStock();
            checkMonthlyVaccineStockAlertAuto();
            } else {
                Swal.fire('ผิดพลาด', res.message, 'error');
            }
        } catch (e) {
            hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error');
        }
    };

    window.exportVaccineStockExcel = function() {
        if (!window.XLSX) return Swal.fire('ผิดพลาด', 'ไลบรารี Excel (XLSX) ไม่พร้อมใช้งาน', 'error');
        showLoading('กำลังสร้างไฟล์ Excel...');

        try {
            const wb = XLSX.utils.book_new();

            // Sheet 1: Stock Balance
            const balRows = [
                ['รหัสสถานพยาบาล', 'สถานพยาบาล', 'รหัสวัคซีน', 'ชื่อวัคซีน', 'Lot.No', 'วันหมดอายุ (Exp)', 'สถานะวันหมดอายุ', 'คงเหลือ (ขวด)', 'โดสต่อขวด', 'คงเหลือรวม (โดส)', 'VVM']
            ];
            (APP.stockBalances || []).forEach(b => {
                balRows.push([
                    b.hcode,
                    getFacilityDisplayName(b.hcode),
                    b.vaccine_code,
                    b.vaccine_name,
                    b.lot_no,
                    b.exp_date ? b.exp_date.slice(0, 10) : '-',
                    b.status,
                    b.remaining_vials,
                    b.doses_per_vial,
                    b.remaining_doses,
                    b.vvm_status
                ]);
            });
            const wsBal = XLSX.utils.aoa_to_sheet(balRows);
            XLSX.utils.book_append_sheet(wb, wsBal, 'สต๊อกคงเหลือปัจจุบัน');

            // Sheet 2: Ledger Transactions
            const ledRows = [
                ['ว/ด/ป', 'ประเภท', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'รหัสวัคซีน', 'ชื่อวัคซีน', 'Lot.No', 'วันหมดอายุ', 'จำนวน (ขวด)', 'รวมโดส', 'แหล่งที่มา/ปลายทาง', 'VVM', 'อุณหภูมิ (°C)', 'ผู้บันทึก', 'หมายเหตุ']
            ];
            (APP.stockTransactions || []).forEach(t => {
                ledRows.push([
                    t.transaction_date ? t.transaction_date.slice(0, 10) : '-',
                    t.transaction_type,
                    t.hcode,
                    getFacilityDisplayName(t.hcode),
                    t.vaccine_code,
                    t.vaccine_name,
                    t.lot_no,
                    t.exp_date ? t.exp_date.slice(0, 10) : '-',
                    t.quantity_vials,
                    t.total_doses,
                    t.source_destination || '-',
                    t.vvm_status || '-',
                    t.temperature_c !== null ? t.temperature_c : '-',
                    t.recorded_by || '-',
                    t.notes || '-'
                ]);
            });
            const wsLed = XLSX.utils.aoa_to_sheet(ledRows);
            XLSX.utils.book_append_sheet(wb, wsLed, 'ประวัติรับ-จ่าย');

            const fileName = `รายงานสต๊อกวัคซีน_VCC_${new Date().toISOString().slice(0, 10)}.xlsx`;
            XLSX.writeFile(wb, fileName);
            hideLoading();
            Swal.fire({ icon: 'success', title: 'ส่งออกสำเร็จ', text: `บันทึกไฟล์: ${fileName}`, timer: 2000, showConfirmButton: false });
        } catch (e) {
            hideLoading();
            Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออก Excel ได้: ' + e.message, 'error');
        }
    };
    
    // ============================================================
    // ส่งรายงานแจ้งเตือนวัคซีนใกล้หมดอายุ (< 3 เดือน) เข้า Telegram
    // ทุกวันที่ 20 ของทุกเดือน หรือส่งด้วยตนเองโดย Admin_Ampur
    // ============================================================
    async function sendExpiringVaccinesToTelegram(isAuto = false) {
        if (!isAdminAmpurUser() && !isAuto) {
            return Swal.fire('ไม่มีสิทธิ์', 'ฟังก์ชันนี้อนุญาตเฉพาะผู้ดูแลระบบอำเภอ (Admin_Ampur)', 'warning');
        }

        const now = new Date();
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        const thaiDate = `${now.getDate()} ${thaiMonths[now.getMonth()]} ${now.getFullYear() + 543}`;

        if (!isAuto) showLoading('กำลังตรวจสอบสต๊อกวัคซีนใกล้หมดอายุ...');

        let balances = [];
        try {
            const res = await callGAS('getVaccineStock', [{ hcode: 'ทั้งหมด' }]);
            if (res && res.success && res.balances) {
                balances = res.balances;
            }
        } catch (e) {
            console.warn('sendExpiringVaccinesToTelegram stock fetch error:', e);
            balances = APP.stockBalances || [];
        }
        if (!isAuto) hideLoading();

        // กรองเฉพาะรายการที่ใกล้หมดอายุ <= 90 วัน หรือ หมดอายุแล้ว (< 0 วัน) และมียอดคงเหลือ > 0
        const alertList = balances.filter(b => {
            if (!b.exp_date || Number(b.remaining_vials || 0) <= 0) return false;
            const expD = new Date(b.exp_date);
            if (isNaN(expD.getTime())) return false;
            const diffDays = Math.ceil((expD - now) / (1000 * 60 * 60 * 24));
            return diffDays <= 90;
        });

        // จัดกลุ่มตามสถานพยาบาล
        const groupedByHospital = {};
        let totalAlertLots = 0;
        let totalAlertVials = 0;
        let totalAlertDoses = 0;
        let expiredLots = 0;

        alertList.forEach(b => {
            const hc = String(b.hcode || '00000').padStart(5, '0');
            const facName = b.hospital_name || getFacilityDisplayName(hc);
            if (!groupedByHospital[hc]) {
                groupedByHospital[hc] = {
                    name: facName,
                    items: []
                };
            }
            const expD = new Date(b.exp_date);
            const diffDays = Math.ceil((expD - now) / (1000 * 60 * 60 * 24));
            const expThai = `${expD.getDate()} ${thaiMonths[expD.getMonth()]} ${expD.getFullYear() + 543}`;

            totalAlertLots++;
            totalAlertVials += Number(b.remaining_vials || 0);
            totalAlertDoses += Number(b.remaining_doses || 0);
            if (diffDays < 0) expiredLots++;

            groupedByHospital[hc].items.push({
                vaccine_code: b.vaccine_code,
                vaccine_name: b.vaccine_name || b.vaccine_code,
                lot_no: b.lot_no,
                exp_date_str: expThai,
                days_left: diffDays,
                remaining_vials: b.remaining_vials,
                remaining_doses: b.remaining_doses,
                vvm: b.vvm_status || 'Stage 1'
            });
        });

        let msg = '';
        if (totalAlertLots === 0) {
            msg = `✅ <b>รายงานตรวจสอบวัคซีนใกล้หมดอายุ (&lt; 3 เดือน)</b>\n` +
                  `📅 ประจำวันที่: <b>${thaiDate}</b>\n` +
                  `🏛️ <b>เครือข่ายบริการสุขภาพอำเภอเทพา</b>\n\n` +
                  `🎉 <b>ยอดเยี่ยม! ตรวจสอบแล้วไม่มีวัคซีนใกล้หมดอายุ (&lt; 90 วัน) ในทุกสถานพยาบาล</b>\n` +
                  `วัคซีนคงคลังทุกรายการมีอายุการใช้งานมากกว่า 3 เดือน และอยู่ในเกณฑ์มาตรฐานความปลอดภัย\n\n` +
                  `🔗 ตรวจสอบคลังวัคซีน: https://ruslan1648631.github.io/vccthepha/`;
        } else {
            msg = `⚠️ <b>รายงานแจ้งเตือนวัคซีนใกล้หมดอายุ (&lt; 3 เดือน)</b>\n` +
                  `📅 ประจำวันที่: <b>${thaiDate}</b>\n` +
                  `🏛️ <b>เครือข่ายบริการสุขภาพอำเภอเทพา</b>\n` +
                  `━━━━━━━━━━━━━━━━━━━\n\n`;

            const sortedHcodes = Object.keys(groupedByHospital).sort((a,b) => a.localeCompare(b, undefined, {numeric: true}));
            sortedHcodes.forEach(hc => {
                const fac = groupedByHospital[hc];
                msg += `🏥 <b>${fac.name}</b> (${hc}):\n`;
                fac.items.forEach(it => {
                    let statusTag = '';
                    if (it.days_left < 0) {
                        statusTag = `🔴 <b>หมดอายุแล้ว (${Math.abs(it.days_left)} วัน)</b>`;
                    } else if (it.days_left <= 30) {
                        statusTag = `🟠 <b>เหลือ ${it.days_left} วัน</b>`;
                    } else {
                        statusTag = `🟡 เหลือ ${it.days_left} วัน`;
                    }
                    msg += `  • <b>${it.vaccine_name}</b> | Lot: <code>${it.lot_no}</code>\n` +
                           `    - หมดอายุ: ${it.exp_date_str} (${statusTag})\n` +
                           `    - คงเหลือ: <b>${it.remaining_vials.toLocaleString()}</b> ขวด (${it.remaining_doses.toLocaleString()} โดส) | VVM: ${it.vvm}\n`;
                });
                msg += `\n`;
            });

            msg += `━━━━━━━━━━━━━━━━━━━\n` +
                   `📊 <b>สรุปภาพรวมทั้งอำเภอ:</b>\n` +
                   `• วัคซีนใกล้หมดอายุ (&le; 90 วัน): <b>${totalAlertLots}</b> Lot (${totalAlertVials.toLocaleString()} ขวด / ${totalAlertDoses.toLocaleString()} โดส)\n` +
                   (expiredLots > 0 ? `• 🔴 มีวัคซีนหมดอายุแล้ว: <b>${expiredLots}</b> Lot (โปรดระงับการใช้)\n` : '') +
                   `• คำแนะนำ: เร่งบริหารจัดการวัคซีนตามหลัก First Expire, First Out (FEFO) หรือกระจายให้หน่วยบริการที่มีอัตราการใช้วัคซีนสูง\n\n` +
                   `🔗 ตรวจสอบคลังวัคซีน: https://ruslan1648631.github.io/vccthepha/`;
        }

        if (!isAuto) {
            const previewResult = await Swal.fire({
                title: '<i class="fab fa-telegram" style="color:#0284c7;"></i> ส่ง Telegram วัคซีนใกล้หมดอายุ',
                html: `
                    <div style="text-align:left; font-family:'Kanit',sans-serif; font-size:14px;">
                        <div style="background:#fef3c7; border:1px solid #fde68a; border-radius:8px; padding:10px 12px; margin-bottom:12px; color:#92400e; font-size:13px;">
                            <i class="fas fa-exclamation-triangle"></i> ตรวจพบวัคซีนใกล้หมดอายุ (&lt; 3 เดือน): <b>${totalAlertLots}</b> Lot (${totalAlertVials} ขวด)
                        </div>
                        <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:12px; margin-bottom:12px;">
                            <div style="font-weight:600; color:#0369a1; margin-bottom:6px;"><i class="fas fa-eye"></i> ตัวอย่างข้อความที่จะส่ง:</div>
                            <pre style="background:#fff; border:1px solid #e2e8f0; border-radius:6px; padding:10px; font-family:'Kanit',sans-serif; font-size:12px; white-space:pre-wrap; max-height:220px; overflow-y:auto; margin:0; color:#1e293b;">${msg}</pre>
                        </div>
                        <div style="font-size:12px; color:#64748b; text-align:center;">
                            * ข้อความจะถูกส่งตรงเข้ากลุ่ม Telegram เครือข่ายสุขภาพอำเภอเทพา
                        </div>
                    </div>
                `,
                showCancelButton: true,
                confirmButtonText: '<i class="fab fa-telegram-plane"></i> ยืนยันส่ง Telegram',
                cancelButtonText: 'ยกเลิก',
                confirmButtonColor: '#0284c7',
                width: 580
            });

            if (!previewResult.isConfirmed) return;
        }

        // ส่งข้อความจริงผ่าน Telegram API
        if (!isAuto) showLoading('กำลังส่งรายงานเข้า Telegram...');
        try {
            const botToken = '8758808567:AAFoP_pRaWcZkWILgPTlHFYXwpwZP2OW1B4';
            const chatId = '-5333140982';
            const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: msg,
                    parse_mode: 'HTML',
                    disable_web_page_preview: true
                })
            });

            const resJson = await res.json();
            if (!isAuto) hideLoading();

            if (resJson && resJson.ok) {
                if (typeof logActivity === 'function') {
                    logActivity('TELEGRAM', 'notify', `ส่งรายงานวัคซีนใกล้หมดอายุ (< 3 เดือน) เข้า Telegram รวม ${totalAlertLots} Lot (${totalAlertVials} ขวด)`);
                }
                if (!isAuto) {
                    Swal.fire({
                        icon: 'success',
                        title: 'ส่ง Telegram สำเร็จ!',
                        text: `ส่งรายงานวัคซีนใกล้หมดอายุประจำวันที่ ${thaiDate} เรียบร้อยแล้ว`,
                        timer: 2500,
                        showConfirmButton: false
                    });
                }
                return { success: true, ok: true, thaiDate, totalAlertLots, totalAlertVials };
            } else {
                console.error('Telegram API error:', resJson);
                if (!isAuto) {
                    Swal.fire('เกิดข้อผิดพลาด', (resJson && resJson.description) || 'ไม่สามารถส่งข้อความได้', 'error');
                }
                return { success: false, ok: false, error: resJson };
            }
        } catch (err) {
            if (!isAuto) {
                hideLoading();
                Swal.fire('ส่งไม่สำเร็จ', 'ไม่สามารถเชื่อมต่อกับ Telegram API ได้: ' + err.message, 'error');
            }
            return { success: false, ok: false, error: err.message };
        }
    }
    window.sendExpiringVaccinesToTelegram = sendExpiringVaccinesToTelegram;

    // ระบบแจ้งเตือนอัตโนมัติทุกวันที่ 20 ของทุกเดือน
    function checkMonthlyVaccineStockAlertAuto() {
        try {
            const today = new Date();
            if (today.getDate() !== 20) return;
            const curYm = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
            const lastSent = localStorage.getItem('vcc_last_stock_tg_sent_month');
            if (lastSent === curYm) return;

            if (isAdminAmpurUser()) {
                console.log('🔔 ถึงวันที่ 20 ของเดือน: กำลังส่งรายงานวัคซีนใกล้หมดอายุอัตโนมัติเข้า Telegram...');
                sendExpiringVaccinesToTelegram(true).then(res => {
                    if (res && res.ok) {
                        localStorage.setItem('vcc_last_stock_tg_sent_month', curYm);
                        console.log('✅ ส่งรายงานวัคซีนใกล้หมดอายุอัตโนมัติประจำวันที่ 20 สำเร็จ');
                    }
                });
            }
        } catch (e) {
            console.warn('Auto stock Telegram check error:', e);
        }
    }

    
    // ============================================================
    // ระบบระบุและจัดการโรงเรียน/ศพด. สำหรับรายงานติดตามวัคซีนคอตีบ
    // ============================================================
    const DTP_THEPHA_SCHOOLS = [
        'ศพด.บ้านท่าม่วง', 'ศพด.บ้านทุ่งโดน', 'ศพด.บ้านลำไพล', 'ศพด.บ้านตูหยง', 'ศพด.บ้านตาแปด',
        'ศพด.บ้านเกาะสะบ้า', 'ศพด.บ้านท่าไทร', 'ศพด.บ้านพรุชิง', 'ศพด.บ้านวังใหญ่', 'ศพด.บ้านสะกอม',
        'ศพด.บ้านท่าแมงลัก', 'ศพด.เทศบาลตำบลเทพา', 'ศพด.อบต.ท่าม่วง', 'ศพด.อบต.ลำไพล', 'ศพด.อบต.สะกอม',
        'โรงเรียนชุมชนบ้านเทพา', 'โรงเรียนบ้านท่าม่วง', 'โรงเรียนบ้านทุ่งโดน', 'โรงเรียนบ้านลำไพล',
        'โรงเรียนบ้านตูหยง', 'โรงเรียนบ้านตาแปด', 'โรงเรียนบ้านเกาะสะบ้า', 'โรงเรียนบ้านพรุชิง',
        'โรงเรียนบ้านสะกอม', 'โรงเรียนบ้านวังใหญ่', 'โรงเรียนบ้านท่าแมงลัก', 'โรงเรียนบ้านท่าไทร',
        'โรงเรียนบ้านควนหรัง', 'โรงเรียนบ้านกะโผะ', 'โรงเรียนบ้านแม่ที', 'โรงเรียนบ้านปากบางสะกอม',
        'โรงเรียนอนุบาลเทพา', 'โรงเรียนบำรุงวิทย์', 'โรงเรียนสายสินวิทยา', 'โรงเรียนมุสลิมวิทยามูลนิธิ'
    ];

    window.openEditDtpSchoolModal = async function(cid, childName, currentSchool) {
        const existingSchools = new Set(DTP_THEPHA_SCHOOLS);
        (window.DTP_RAW_CHILDREN || []).forEach(c => {
            if (c.school && c.school.trim() && c.school !== '-') existingSchools.add(c.school.trim());
        });
        const schoolList = Array.from(existingSchools).sort((a, b) => a.localeCompare(b, 'th'));
        const optionsDatalist = schoolList.map(s => `<option value="${esc(s)}"></option>`).join('');

        const { value: formValues } = await Swal.fire({
            title: '<div style="font-size:18px; font-weight:700; color:#1e293b; display:flex; align-items:center; justify-content:center; gap:8px;"><i class="fas fa-school" style="color:#2563eb;"></i> ระบุโรงเรียน / ศูนย์พัฒนาเด็กเล็ก (ศพด.)</div>',
            html: `
                <div style="text-align:left; font-family:Kanit; font-size:13px; line-height:1.6; margin-top:8px;">
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:12px; margin-bottom:14px;">
                        <div style="font-weight:700; color:#0f172a; font-size:14px;">${esc(childName)}</div>
                        <div style="color:#64748b; font-size:12px; margin-top:2px;">เลขบัตร ปชช. (CID): <strong>${esc(cid || '-')}</strong></div>
                    </div>
                    <label style="font-weight:600; color:#334155; display:block; margin-bottom:6px;">
                        ชื่อโรงเรียน หรือ ศูนย์พัฒนาเด็กเล็ก (ศพด.) ที่เด็กเรียน:
                    </label>
                    <input list="schoolSuggestionsList" id="swalSchoolInput" class="swal2-input" 
                           style="width:100%; box-sizing:border-box; margin:0 0 12px 0; font-family:Kanit; font-size:14px;" 
                           placeholder="พิมพ์ชื่อโรงเรียน หรือคลิกเลือกจากรายการแนะนำ..." 
                           value="${esc(currentSchool || '')}" autocomplete="off">
                    <datalist id="schoolSuggestionsList">
                        ${optionsDatalist}
                    </datalist>
                    <div style="font-size:12px; color:#64748b;">
                        💡 สามารถพิมพ์ชื่อโรงเรียน/ศพด. หรือคลิกเลือกจากรายการแนะนำได้ทันที
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            showDenyButton: Boolean(currentSchool),
            confirmButtonText: '<i class="fas fa-save"></i> บันทึกข้อมูล',
            denyButtonText: '<i class="fas fa-eraser"></i> ล้างข้อมูล (ไม่ระบุ)',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#2563eb',
            denyButtonColor: '#94a3b8',
            cancelButtonColor: '#cbd5e1',
            preConfirm: () => {
                const input = document.getElementById('swalSchoolInput');
                return input ? input.value.trim() : '';
            }
        });

        if (formValues === undefined) return;

        let newSchool = formValues;
        if (formValues === false) {
            newSchool = '';
        }

        showLoading('กำลังบันทึกข้อมูลโรงเรียน...');
        try {
            const childObj = (window.DTP_RAW_CHILDREN || []).find(c => c.cid === cid || c.id === cid);
            const res = await callGAS('saveChildSchool', [{
                cid: cid,
                hn: childObj ? childObj.hn : '',
                fullname: childName,
                village: childObj ? childObj.village : '',
                school: newSchool
            }]);

            hideLoading();

            if (res && res.success) {
                if (childObj) childObj.school = newSchool;
                (window.DTP_FILTERED_CHILDREN || []).forEach(c => {
                    if (c.cid === cid || c.id === cid) c.school = newSchool;
                });

                populateDtpSchoolDropdown(window.DTP_RAW_CHILDREN);
                renderDtpTargetTable();

                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: newSchool ? `ระบุโรงเรียน "${newSchool}" เรียบร้อยแล้ว` : 'ล้างข้อมูลโรงเรียนเรียบร้อยแล้ว',
                    timer: 1800,
                    showConfirmButton: false
                });
            } else {
                Swal.fire('ผิดพลาด', res ? res.message : 'ไม่สามารถบันทึกข้อมูลโรงเรียนได้', 'error');
            }
        } catch (err) {
            hideLoading();
            console.error('saveChildSchool error:', err);
            Swal.fire('ผิดพลาด', err.message, 'error');
        }
    };
    
