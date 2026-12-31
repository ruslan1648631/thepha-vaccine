// ============================================================
// 🌟 รายงานกลุ่มเป้าหมายวัคซีน PCV (เด็กที่เกิดตั้งแต่ 1 ต.ค. 2568 เป็นต้นมา)
// ============================================================
function debounce(fn, delay) {
    let timer = null;
    return function() {
        const context = this, args = arguments;
        clearTimeout(timer);
        timer = setTimeout(function() {
            fn.apply(context, args);
        }, delay);
    };
}

let PCV_RAW_CHILDREN = [];
let PCV_FILTERED_CHILDREN = [];
let PCV_CURRENT_PAGE = 1;
const PCV_PAGE_SIZE = 50;

async function loadPcvTargetPage() {
    let page = document.getElementById('pcvTargetPage');
    if (!page) {
        page = document.createElement('div');
        page.id = 'pcvTargetPage';
        page.className = 'page';
        document.getElementById('contentArea').appendChild(page);
    }
    page.classList.add('active');
    showLoading('กำลังโหลดข้อมูลกลุ่มเป้าหมายวัคซีน PCV...');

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
                    <select id="pcvFacility">${facilityOptions}</select>
                </div>
            `;
        }

        page.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
                <div>
                    <div class="page-title" style="margin-bottom:4px;"><i class="fas fa-syringe" style="color:#0284c7;"></i> รายงานกลุ่มเป้าหมายวัคซีน PCV</div>
                    <div style="color:#64748b; font-size:13px;">เด็กที่เกิดตั้งแต่วันที่ 1 ตุลาคม 2568 เป็นต้นมา ตามแผนงานสร้างเสริมภูมิคุ้มกันโรค กระทรวงสาธารณสุข (ตารางมาตรฐานแบบ 2p+1: อายุ 2, 4 และ 12 เดือน)</div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <span id="pcvLastProcessedBadge" style="font-size:12px; color:#475569; background:#f1f5f9; padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fas fa-clock"></i> ยังไม่ได้ประมวลผล
                    </span>
                    <button id="pcvProcessBtn" class="btn" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(2,132,199,0.25);">
                        <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
                    </button>
                    <button id="pcvPrintBtn" class="btn" style="background:#f8fafc; color:#0284c7; border:1px solid #bae6fd; padding:8px 14px; border-radius:8px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:6px;" onclick="window.print()">
                        <i class="fas fa-print"></i> พิมพ์
                    </button>
                    <button id="pcvExportBtn" class="btn" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 4px rgba(16,185,129,0.2);">
                        <i class="fas fa-file-excel"></i> ส่งออก Excel
                    </button>
                </div>
            </div>

            <!-- Infographic แผนการให้วัคซีน PCV ตามประกาศ สธ. และคำแนะนำสมาคมโรคติดเชื้อในเด็กฯ -->
            <div style="background:linear-gradient(135deg, #f0fdf4 0%, #f5f5f5 100%); border:1px solid #bbf7d0; border-radius:14px; padding:18px 20px; margin-bottom:20px; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <div style="width:40px; height:40px; border-radius:10px; background:#0284c7; color:white; display:flex; align-items:center; justify-content:center; font-size:20px;">
                            <i class="fas fa-shield-virus"></i>
                        </div>
                        <div>
                            <h4 style="margin:0; font-size:16px; font-weight:700; color:#0f172a;">แนวทางการให้บริการวัคซีน PCV (เริ่มให้บริการ 2 พ.ย. 2569)</h4>
                            <span style="font-size:12px; color:#475569;">ตารางวัคซีนตามอายุที่เริ่มฉีด รวมกรณีฉีดล่าช้า (อ้างอิง: กรมควบคุมโรค & สมาคมโรคติดเชื้อในเด็กแห่งประเทศไทย)</span>
                        </div>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <span style="font-size:12px; background:#dcfce7; color:#15803d; padding:4px 12px; border-radius:20px; font-weight:600; border:1px solid #86efac;">
                            <i class="fas fa-baby"></i> เด็กเกิดตั้งแต่ 1 ต.ค. 2568 เป็นต้นไป
                        </span>
                        <span style="font-size:12px; background:#fef3c7; color:#b45309; padding:4px 12px; border-radius:20px; font-weight:600; border:1px solid #fde68a;">
                            <i class="fas fa-clock"></i> อายุไม่เกิน 23 เดือน 29 วัน (กรณีไม่เคยรับ PCV)
                        </span>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px;">
                    <!-- สูตร 1: เริ่มก่อน 12 เดือน (ทารก 0-11 เดือน) -->
                    <div style="background:white; border-radius:10px; padding:14px 16px; border-top:4px solid #0284c7; box-shadow:0 1px 3px rgba(0,0,0,0.04);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <span style="background:#e0f2fe; color:#0284c7; font-weight:700; font-size:11px; padding:3px 8px; border-radius:12px;">สูตร 3 เข็ม (เริ่มก่อนอายุ 12 เดือน)</span>
                            <span style="font-weight:700; color:#0369a1; font-size:12px;"><i class="fas fa-syringe"></i> รวม 3 เข็ม (2p + 1 Booster)</span>
                        </div>
                        <div style="font-size:12px; color:#334155; line-height:1.6;">
                            <div><strong style="color:#0284c7;">เข็ม 1:</strong> อายุ 2 เดือน (พร้อม DTP1 + IPV1 + Rota1) หรือให้ทันที</div>
                            <div><strong style="color:#ec4899;">เข็ม 2:</strong> อายุ 4-6 เดือน (พร้อม DTP2/3) <span style="font-size:11px; color:#64748b;">*ห่างเข็ม 1 &ge; 4 สัปดาห์</span></div>
                            <div><strong style="color:#10b981;">เข็ม 3 (Booster):</strong> อายุ 12-18 เดือน (พร้อม LAJE1) <span style="font-size:11px; color:#64748b;">*ห่างเข็ม 2 &ge; 8 สัปดาห์</span></div>
                        </div>
                    </div>

                    <!-- สูตร 2: เริ่มอายุ 12-23 เดือน (เด็กโต 1-2 ปี) -->
                    <div style="background:white; border-radius:10px; padding:14px 16px; border-top:4px solid #f59e0b; box-shadow:0 1px 3px rgba(0,0,0,0.04);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <span style="background:#fef3c7; color:#b45309; font-weight:700; font-size:11px; padding:3px 8px; border-radius:12px;">สูตร 2 เข็ม (เริ่มอายุ 12-23 เดือน)</span>
                            <span style="font-weight:700; color:#d97706; font-size:12px;"><i class="fas fa-check-double"></i> รวม 2 เข็ม (ไม่ต้องฉีด Booster)</span>
                        </div>
                        <div style="font-size:12px; color:#334155; line-height:1.6;">
                            <div><strong style="color:#d97706;">เข็ม 1:</strong> อายุ 12 เดือน (พร้อม LAJE1) หรือให้ทันทีตามอายุที่เริ่ม</div>
                            <div><strong style="color:#d97706;">เข็ม 2:</strong> เร็วที่สุด ห่างจากเข็มแรก &ge; 8 สัปดาห์ (ไม่เกิน 18 ด. หรือ 2 ปี)</div>
                            <div><strong style="color:#64748b;">เข็ม 3:</strong> <span style="background:#f1f5f9; padding:1px 6px; border-radius:4px; font-weight:600; color:#475569;">ไม่ต้องให้เข็มกระตุ้นเพิ่มเติม</span></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- สรุปตัวเลขสถิติเป้าหมาย PCV -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:14px; margin-bottom:20px;">
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #0284c7;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#e0f2fe; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-baby"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:500;">กลุ่มเป้าหมายทั้งหมด</div>
                        <div id="pcvStatTotal" style="font-size:22px; font-weight:700; color:#1e293b;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #94a3b8;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#f1f5f9; color:#64748b; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-hourglass-start"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:500;">ยังไม่ถึงกำหนด (< 2 ด.)</div>
                        <div id="pcvStatNotDue" style="font-size:22px; font-weight:700; color:#475569;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #8b5cf6;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#ede9fe; color:#7c3aed; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-syringe"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:500;">ถึงเกณฑ์เข็ม 1 (2-3 ด.)</div>
                        <div id="pcvStatDue1" style="font-size:22px; font-weight:700; color:#6d28d9;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #ec4899;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#fce7f3; color:#db2777; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-syringe"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:500;">ถึงเกณฑ์เข็ม 2 (4-11 ด.)</div>
                        <div id="pcvStatDue2" style="font-size:22px; font-weight:700; color:#be185d;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #0284c7;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#e0f2fe; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-star"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:500;">ถึงเกณฑ์เข็ม 3 (12 ด. ขึ้นไป)</div>
                        <div id="pcvStatDue3" style="font-size:22px; font-weight:700; color:#0369a1;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:14px; border-left:4px solid #10b981;">
                    <div style="width:42px; height:42px; border-radius:10px; background:#dcfce7; color:#10b981; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:500;">ได้รับครบตามเกณฑ์อายุ</div>
                        <div id="pcvStatComplete" style="font-size:22px; font-weight:700; color:#059669;">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>
            </div>

            <!-- กล่องตัวกรอง -->
            <div class="filter-bar" style="background:white; border-radius:12px; padding:16px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); margin-bottom:20px; display:flex; flex-wrap:wrap; gap:12px; align-items:flex-end;">
                ${facilityFilterHtml}
                <div class="filter-group" style="min-width:140px;">
                    <label>ประเภทเด็ก</label>
                    <select id="pcvType">
                        <option value="ทั้งหมด">ทั้งหมด (ในเขตและนอกเขต)</option>
                        <option value="in_area" selected>ในเขตรับผิดชอบ (Type 1, 3)</option>
                        <option value="out_of_area">นอกเขต (Type 4)</option>
                    </select>
                </div>
                <div class="filter-group" style="min-width:180px;">
                    <label>สถานะประเมิน PCV</label>
                    <select id="pcvStatus">
                        <option value="ทั้งหมด">-- ทุกสถานะ --</option>
                        <option value="not_due">ยังไม่ถึงกำหนดฉีด (< 2 เดือน)</option>
                        <option value="due_1">ถึงเกณฑ์ฉีดเข็มที่ 1</option>
                        <option value="due_2">ถึงเกณฑ์ฉีดเข็มที่ 2</option>
                        <option value="due_3">ถึงเกณฑ์เข็มกระตุ้น (เข็ม 3)</option>
                        <option value="complete">ฉีดครบตามเกณฑ์</option>
                        <option value="overdue">เกินกำหนด / ขาดนัด (Overdue)</option>
                        <option value="two_dose">สูตร 2 เข็ม (เริ่มอายุ 12-23 เดือน)</option>
                        <option value="three_dose">สูตร 3 เข็ม (เริ่มก่อนอายุ 12 เดือน)</option>
                    </select>
                </div>
                <div class="filter-group" style="flex:1.5; min-width:220px;">
                    <label>ค้นหา (เลขบัตรประชาชน / HN / ชื่อ-สกุล / เบอร์โทร)</label>
                    <input type="text" id="pcvSearch" placeholder="พิมพ์เพื่อค้นหา..." autocomplete="off">
                </div>
            </div>

            <!-- ตารางข้อมูล -->
            <div style="background:white; border-radius:12px; box-shadow:0 1px 3px rgba(0,0,0,0.05); overflow:hidden;">
                <div style="padding:14px 20px; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div style="font-weight:600; color:#1e293b; font-size:14px;">
                        <i class="fas fa-list" style="color:#0284c7; margin-right:6px;"></i> รายชื่อเด็กกลุ่มเป้าหมายวัคซีน PCV 
                        <span id="pcvTableCountBadge" style="background:#e0f2fe; color:#0369a1; padding:2px 8px; border-radius:12px; font-size:12px; margin-left:6px;">0 คน</span>
                    </div>
                </div>

                <div style="overflow-x:auto;">
                    <table class="data-table" style="width:100%; border-collapse:collapse; font-size:13px; text-align:left;">
                        <thead>
                            <tr style="background:#f8fafc; border-bottom:2px solid #e2e8f0; color:#475569; font-weight:600; white-space:nowrap;">
                                <th style="padding:12px 14px; width:45px; text-align:center;">#</th>
                                <th style="padding:12px 14px;">เลขบัตร ปชช. / HN</th>
                                <th style="padding:12px 14px;">ชื่อ-สกุล</th>
                                <th style="padding:12px 14px;">วันเกิด (ว/ด/ป)</th>
                                <th style="padding:12px 14px;">อายุปัจจุบัน</th>
                                <th style="padding:12px 14px;">ประเภท</th>
                                <th style="padding:12px 14px;">สถานพยาบาล</th>
                                <th style="padding:12px 14px;">ที่อยู่ / เบอร์โทร</th>
                                <th style="padding:12px 14px; text-align:center; background:#faf5ff;">เข็ม 1 (2 ด.)</th>
                                <th style="padding:12px 14px; text-align:center; background:#fdf2f8;">เข็ม 2 (4 ด.)</th>
                                <th style="padding:12px 14px; text-align:center; background:#f0f9ff;">เข็ม 3 (12 ด.)</th>
                                <th style="padding:12px 14px; text-align:center;">สถานะประเมิน</th>
                                <th style="padding:12px 14px; text-align:center; width:90px;">จัดการ</th>
                            </tr>
                        </thead>
                        <tbody id="pcvTableBody">
                            <tr>
                                <td colspan="13" style="text-align:center; padding:30px; color:#64748b;">กำลังโหลดข้อมูล...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div id="pcvPagination" style="padding:12px 20px; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:13px; color:#64748b;">
                </div>
            </div>
        `;

        if (window.PCV_RAW_CHILDREN && window.PCV_RAW_CHILDREN.length > 0) {
            updatePcvStats(window.PCV_RAW_CHILDREN);
            filterAndDisplayPcvTable();
            const badge = document.getElementById('pcvLastProcessedBadge');
            if (badge && window.PCV_PROCESSED_TIME) {
                badge.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${window.PCV_PROCESSED_TIME} (ตรงจากฐานข้อมูล)`;
            }
        } else {
            const tbody = document.getElementById('pcvTableBody');
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="13" style="text-align:center; padding:45px 20px; color:#64748b;">
                            <i class="fas fa-syringe" style="font-size:36px; color:#0284c7; margin-bottom:12px; display:inline-block;"></i>
                            <div style="font-size:16px; font-weight:700; color:#1e293b; margin-bottom:6px;">พร้อมประมวลผลรายงานกลุ่มเป้าหมายวัคซีน PCV</div>
                            <div style="font-size:13px; color:#64748b; margin-bottom:16px;">กรุณากดปุ่ม <b>"ประมวลผลข้อมูล"</b> เพื่อดึงข้อมูลรายชื่อเด็กตรวจสอบวัคซีน PCV ล่าสุดตรงจากฐานข้อมูล</div>
                            <button class="btn" onclick="fetchAndRenderPcvData(true)" style="background:#0284c7; color:white; border:none; padding:9px 20px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px;">
                                <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
                            </button>
                        </td>
                    </tr>
                `;
            }
        }

        // Bind filter event listeners
        const facEl = document.getElementById('pcvFacility');
        if (facEl) facEl.addEventListener('change', () => fetchAndRenderPcvData(true));
        document.getElementById('pcvType').addEventListener('change', () => fetchAndRenderPcvData(true));
        document.getElementById('pcvStatus').addEventListener('change', filterAndDisplayPcvTable);
        document.getElementById('pcvSearch').addEventListener('input', debounce(filterAndDisplayPcvTable, 300));
        const pcvProcBtn = document.getElementById('pcvProcessBtn');
        if (pcvProcBtn) pcvProcBtn.addEventListener('click', () => fetchAndRenderPcvData(true));
        document.getElementById('pcvExportBtn').addEventListener('click', exportPcvExcel);

    } catch (err) {
        console.error('loadPcvTargetPage error:', err);
        page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + esc(err.message) + '</div>';
    } finally {
        hideLoading();
    }
}

async function fetchAndRenderPcvData(forceRefresh = false) {
    if (forceRefresh) {
        window.PCV_RAW_CHILDREN = null;
    }
    showLoading('กำลังประมวลผลรายชื่อเด็กเป้าหมาย PCV ตรงจากฐานข้อมูล...');
    try {
        const facEl = document.getElementById('pcvFacility');
        const isAdminAmpur = isAdminAmpurUser();
        const isSpecialOfficer = isSpecialOfficerUser();
        const canSelectAll = isAdminAmpur || isSpecialOfficer;
        const selectedFacility = canSelectAll
            ? (facEl ? facEl.value : 'ทั้งหมด')
            : (APP.currentUser && APP.currentUser.hcode ? APP.currentUser.hcode : '');
        const typeEl = document.getElementById('pcvType');
        const selectedType = typeEl ? typeEl.value : 'in_area';

        const res = await callGAS('getPcvTargetReport', [{
            hcode: selectedFacility || 'ทั้งหมด',
            type: selectedType,
            userRole: APP.currentUser ? APP.currentUser.role : '',
            userHcode: APP.currentUser ? APP.currentUser.hcode : ''
        }]);

        if (res && res.success) {
            let list = res.children || [];
            // ✅ Client-side Guard: ป้องกันข้อมูลข้ามสถานพยาบาลสำหรับเจ้าหน้าที่
            if (!canSelectAll && APP.currentUser && APP.currentUser.hcode) {
                const myHcNorm = String(APP.currentUser.hcode).replace(/^0+/, '');
                list = list.filter(function(c) {
                    const cHcNorm = String(c.hcode || '').replace(/^0+/, '');
                    return cHcNorm === myHcNorm;
                });
            }
            PCV_RAW_CHILDREN = list;
            window.PCV_RAW_CHILDREN = list;
        } else {
            console.error('getPcvTargetReport failed:', res ? res.message : 'Unknown error');
            PCV_RAW_CHILDREN = [];
            window.PCV_RAW_CHILDREN = [];
            if (res && res.message) {
                Swal.fire('แจ้งเตือน', 'เกิดข้อผิดพลาดในการประมวลผล: ' + res.message, 'error');
            }
        }

        const nowStr = new Date().toLocaleDateString('th-TH') + ' ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' น.';
        window.PCV_PROCESSED_TIME = nowStr;
        const pcvBadge = document.getElementById('pcvLastProcessedBadge');
        if (pcvBadge) {
            pcvBadge.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${nowStr} (ตรงจากฐานข้อมูล)`;
        }

        updatePcvStats(PCV_RAW_CHILDREN);
        filterAndDisplayPcvTable();

    } catch (e) {
        console.error('fetchAndRenderPcvData error:', e);
        PCV_RAW_CHILDREN = [];
        updatePcvStats([]);
        filterAndDisplayPcvTable();
    } finally {
        hideLoading();
    }
}

function updatePcvStats(list) {
    let notDue = 0, due1 = 0, due2 = 0, due3 = 0, complete = 0;
    (list || []).forEach(c => {
        if (c.statusCode === 'not_due') notDue++;
        else if (c.statusCode === 'due_1' || c.statusCode === 'overdue_1') due1++;
        else if (c.statusCode === 'due_2' || c.statusCode === 'overdue_2' || c.statusCode === 'overdue_1_2') due2++;
        else if (c.statusCode === 'due_3' || c.statusCode === 'overdue_3' || c.statusCode === 'overdue_all') due3++;
        else if (c.statusCode === 'complete') complete++;
        else if (c.statusCode === 'pcv1_done') due2++; // ได้เข็ม 1 แล้ว รอนัดเข็ม 2
        else if (c.statusCode === 'pcv2_done') {
            if (c.isTwoDoseSchedule) complete++;
            else due3++; // ได้เข็ม 2 แล้ว รอนัดเข็มกระตุ้น
        } else if (c.statusCode === 'exceeded_age') {
            // เกินอายุบริการ
        } else {
            complete++;
        }
    });

    const setEl = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = `${val} <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span>`;
    };

    setEl('pcvStatTotal', list.length);
    setEl('pcvStatNotDue', notDue);
    setEl('pcvStatDue1', due1);
    setEl('pcvStatDue2', due2);
    setEl('pcvStatDue3', due3);
    setEl('pcvStatComplete', complete);
}

function filterAndDisplayPcvTable() {
    const statusVal = document.getElementById('pcvStatus') ? document.getElementById('pcvStatus').value : 'ทั้งหมด';
    const searchVal = document.getElementById('pcvSearch') ? document.getElementById('pcvSearch').value.toLowerCase().trim() : '';

    PCV_FILTERED_CHILDREN = PCV_RAW_CHILDREN.filter(c => {
        if (statusVal !== 'ทั้งหมด') {
            if (statusVal === 'not_due' && c.statusCode !== 'not_due') return false;
            if (statusVal === 'due_1' && c.statusCode !== 'due_1' && c.statusCode !== 'overdue_1') return false;
            if (statusVal === 'due_2' && c.statusCode !== 'due_2' && c.statusCode !== 'overdue_2' && c.statusCode !== 'pcv1_done') return false;
            if (statusVal === 'due_3' && c.statusCode !== 'due_3' && c.statusCode !== 'overdue_3' && c.statusCode !== 'pcv2_done') return false;
            if (statusVal === 'complete' && c.statusCode !== 'complete') return false;
            if (statusVal === 'overdue' && !c.statusCode.startsWith('overdue')) return false;
            if (statusVal === 'two_dose' && !c.isTwoDoseSchedule) return false;
            if (statusVal === 'three_dose' && c.isTwoDoseSchedule) return false;
        }

        if (searchVal) {
            const rowText = `${c.cid || ''} ${c.hn || ''} ${c.fullname || ''} ${c.phone || ''} ${c.subdistrict || ''}`.toLowerCase();
            if (!rowText.includes(searchVal)) return false;
        }

        return true;
    });

    PCV_CURRENT_PAGE = 1;
    renderPcvTargetTable();
}

function renderPcvTargetTable() {
    const tbody = document.getElementById('pcvTableBody');
    const badgeCount = document.getElementById('pcvTableCountBadge');
    const paginationEl = document.getElementById('pcvPagination');
    if (!tbody) return;

    if (badgeCount) badgeCount.textContent = `${PCV_FILTERED_CHILDREN.length} คน`;

    if (PCV_FILTERED_CHILDREN.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="13" style="text-align:center; padding:40px 20px; color:#64748b;">
                    <div style="font-size:36px; margin-bottom:10px; color:#cbd5e1;"><i class="fas fa-folder-open"></i></div>
                    <div style="font-size:15px; font-weight:600; color:#334155;">ไม่พบข้อมูลเด็กที่ตรงตามเงื่อนไข</div>
                    <div style="font-size:13px; color:#94a3b8; margin-top:4px;">(เงื่อนไข: เด็กเกิดตั้งแต่วันที่ 1 ต.ค. 2568 เป็นต้นมา ตามตาราง Nurse Ked)</div>
                </td>
            </tr>
        `;
        if (paginationEl) paginationEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(PCV_FILTERED_CHILDREN.length / PCV_PAGE_SIZE);
    const startIdx = (PCV_CURRENT_PAGE - 1) * PCV_PAGE_SIZE;
    const pageItems = PCV_FILTERED_CHILDREN.slice(startIdx, startIdx + PCV_PAGE_SIZE);

    const getStatusBadge = (c) => {
        if (c.statusCode === 'not_due') {
            return '<span style="background:#f1f5f9; color:#475569; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-hourglass-start"></i> ยังไม่ถึงเกณฑ์ (< 2 ด.)</span>';
        }
        if (c.statusCode === 'due_1') {
            return `<span style="background:#ede9fe; color:#6d28d9; border:1px solid #ddd6fe; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-syringe"></i> ถึงเกณฑ์เข็ม 1 ${c.isTwoDoseSchedule ? '(สูตร 2 เข็ม)' : ''}</span>`;
        }
        if (c.statusCode === 'pcv1_done') {
            return '<span style="background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-check"></i> ฉีดเข็ม 1 แล้ว (รอเข็ม 2)</span>';
        }
        if (c.statusCode === 'due_2') {
            return `<span style="background:#fce7f3; color:#be185d; border:1px solid #fbcfe8; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-syringe"></i> ถึงเกณฑ์เข็ม 2 ${c.isTwoDoseSchedule ? '(เข็มสุดท้าย)' : ''}</span>`;
        }
        if (c.statusCode === 'pcv2_done') {
            return c.isTwoDoseSchedule ? 
                '<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-check-circle"></i> ฉีดครบ 2 เข็ม</span>' :
                '<span style="background:#ecfdf5; color:#059669; border:1px solid #a7f3d0; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-check-double"></i> ฉีดเข็ม 2 แล้ว (รอเข็ม 3)</span>';
        }
        if (c.statusCode === 'due_3') {
            return '<span style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-star"></i> ถึงเกณฑ์เข็มกระตุ้น</span>';
        }
        if (c.statusCode === 'complete') {
            return `<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-check-circle"></i> ${c.isTwoDoseSchedule ? 'ครบตามเกณฑ์ (2 เข็ม)' : 'ครบตามเกณฑ์ (3 เข็ม)'}</span>`;
        }
        if (c.statusCode === 'exceeded_age') {
            return '<span style="background:#f1f5f9; color:#64748b; border:1px solid #cbd5e1; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-ban"></i> เกินอายุบริการ (&gt; 2 ปี)</span>';
        }
        return '<span style="background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-exclamation-triangle"></i> ' + esc(c.status) + '</span>';
    };

    const formatVacCell = (vacDate, dueDate, coVac, isNotRequired, coNote) => {
        if (isNotRequired) {
            return '<span style="background:#f1f5f9; color:#94a3b8; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:500; display:inline-block; line-height:1.3;">ไม่ต้องฉีด<br><span style="font-size:10px; color:#64748b;">(สูตร 2 เข็ม)</span></span>';
        }
        if (vacDate) {
            const dStr = window.formatThaiDateShort ? window.formatThaiDateShort(vacDate) : vacDate;
            return '<div style="color:#059669; font-weight:600; font-size:12px; display:inline-flex; align-items:center; gap:3px;"><i class="fas fa-check-circle"></i> ' + esc(dStr) + '</div>';
        }
        if (!dueDate) {
            return '<span style="color:#cbd5e1;">-</span>';
        }
        const dueStr = window.formatThaiDateShort ? window.formatThaiDateShort(dueDate) : dueDate;
        let noteHtml = coNote ? '<div style="font-size:10.5px; color:#475569; margin-top:3px; line-height:1.25;">' + esc(coNote) + '</div>' : '';
        return '<div><span style="color:#0284c7; font-weight:600; font-size:11px; background:#e0f2fe; padding:2px 7px; border-radius:4px; white-space:nowrap; display:inline-block;"><i class="far fa-calendar-alt" style="font-size:10px; margin-right:3px;"></i>นัด: ' + esc(dueStr) + '</span>' + noteHtml + '</div>';
    };

    tbody.innerHTML = pageItems.map((c, idx) => {
        const facName = getFacilityDisplayName(c.hcode, c.hname);
        const dobStr = window.formatThaiDateShort ? window.formatThaiDateShort(c.birthDate) : c.birthDate;
        const typeBadge = Number(c.type) === 4 ? 
            '<span style="background:#fef3c7; color:#b45309; padding:2px 6px; border-radius:4px; font-size:11px;">Type 4 (นอกเขต)</span>' : 
            `<span style="background:#e0e7ff; color:#4338ca; padding:2px 6px; border-radius:4px; font-size:11px;">Type ${esc(c.type)}</span>`;

        return `
            <tr style="border-bottom:1px solid #f1f5f9; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                <td style="padding:10px 14px; text-align:center; color:#94a3b8; font-size:12px;">${startIdx + idx + 1}</td>
                <td style="padding:10px 14px;">
                    <div style="font-weight:600; color:#1e293b; font-size:12px;">${esc(c.cid || '-')}</div>
                    <div style="font-size:11px; color:#64748b;">HN: ${esc(c.hn || '-')}</div>
                </td>
                <td style="padding:10px 14px;">
                    <div style="font-weight:600; color:#0f172a; font-size:13px;">${esc(c.fullname)}</div>
                </td>
                <td style="padding:10px 14px; font-size:12px; color:#334155; white-space:nowrap;">
                    ${esc(dobStr)}
                </td>
                <td style="padding:10px 14px; font-size:12px; color:#334155; white-space:nowrap;">
                    <strong>${esc(c.age)}</strong>
                    ${c.isTwoDoseSchedule ? '<div style="font-size:10px; color:#d97706; font-weight:600;">(สูตร 2 เข็ม)</div>' : '<div style="font-size:10px; color:#0284c7; font-weight:500;">(สูตร 3 เข็ม)</div>'}
                </td>
                <td style="padding:10px 14px; white-space:nowrap;">
                    ${typeBadge}
                </td>
                <td style="padding:10px 14px; font-size:12px; color:#334155;">
                    <div style="font-weight:500;">${esc(facName)}</div>
                    <div style="font-size:11px; color:#94a3b8;">(${esc(c.hcode)})</div>
                </td>
                <td style="padding:10px 14px; font-size:12px; color:#475569;">
                    <div>${esc(c.houseNumber ? 'บ.' + c.houseNumber : '')} ${esc(c.village ? 'ม.' + c.village : '')} ${esc(c.subdistrict ? 'ต.' + c.subdistrict : '')}</div>
                    ${c.phone && c.phone !== '-' ? `<div style="font-size:11px; color:#0284c7;"><i class="fas fa-phone-alt" style="font-size:9px;"></i> ${esc(c.phone)}</div>` : ''}
                </td>
                <td style="padding:10px 14px; text-align:center; background:#faf5ff;">
                    ${formatVacCell(c.pcv1Date, c.pcv1DueDate, c.coVac1, false, c.pcv1CoNote)}
                </td>
                <td style="padding:10px 14px; text-align:center; background:#fdf2f8;">
                    ${formatVacCell(c.pcv2Date, c.pcv2DueDate, c.coVac2, false, c.pcv2CoNote)}
                </td>
                <td style="padding:10px 14px; text-align:center; background:#f0f9ff;">
                    ${formatVacCell(c.pcv3Date, c.pcv3DueDate, c.coVac3, c.isTwoDoseSchedule, c.pcv3CoNote)}
                </td>
                <td style="padding:10px 14px; text-align:center;">
                    ${getStatusBadge(c)}
                </td>
                <td style="padding:10px 14px; text-align:center; white-space:nowrap;">
                    <button class="action-btn" style="background:#e0f2fe; color:#0369a1; border:none; width:30px; height:30px; border-radius:6px; cursor:pointer; margin-right:4px;" title="ดูประวัติวัคซีน" onclick="viewPcvChildDetail('${esc(c.cid || c.hn)}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="action-btn" style="background:#f1f5f9; color:#475569; border:none; width:30px; height:30px; border-radius:6px; cursor:pointer;" title="พิมพ์ใบนัด" onclick="openPrintModalForChild('${esc(c.cid || c.hn)}')">
                        <i class="fas fa-print"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    // Render pagination
    if (paginationEl) {
        paginationEl.innerHTML = `
            <div>แสดง ${startIdx + 1} ถึง ${Math.min(startIdx + PCV_PAGE_SIZE, PCV_FILTERED_CHILDREN.length)} จากทั้งหมด ${PCV_FILTERED_CHILDREN.length} คน (หน้า ${PCV_CURRENT_PAGE}/${totalPages || 1})</div>
            <div style="display:flex; gap:6px;">
                <button class="btn" style="padding:4px 10px; font-size:12px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer;" ${PCV_CURRENT_PAGE <= 1 ? 'disabled' : ''} onclick="changePcvPage(${PCV_CURRENT_PAGE - 1})">ก่อนหน้า</button>
                <button class="btn" style="padding:4px 10px; font-size:12px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer;" ${PCV_CURRENT_PAGE >= totalPages ? 'disabled' : ''} onclick="changePcvPage(${PCV_CURRENT_PAGE + 1})">ถัดไป</button>
            </div>
        `;
    }
}

function changePcvPage(newPage) {
    const totalPages = Math.ceil(PCV_FILTERED_CHILDREN.length / PCV_PAGE_SIZE);
    if (newPage >= 1 && newPage <= totalPages) {
        PCV_CURRENT_PAGE = newPage;
        renderPcvTargetTable();
    }
}

window.openPrintModalForChild = function(cidOrHn) {
    if (!cidOrHn) return;
    const child = (window.PCV_FILTERED_CHILDREN || []).find(x => x.cid === cidOrHn || x.hn === cidOrHn || x.id === cidOrHn);
    if (child && typeof ensureMiniSlipModal === 'function') {
        let nextDoseDate = '';
        let nextDoseName = '';
        if (!child.pcv1Date && child.pcv1DueDate) {
            nextDoseDate = child.pcv1DueDate;
            nextDoseName = 'วัคซีน PCV เข็ม 1' + (child.pcv1CoNote ? ' (' + child.pcv1CoNote + ')' : '');
        } else if (!child.pcv2Date && child.pcv2DueDate) {
            nextDoseDate = child.pcv2DueDate;
            nextDoseName = 'วัคซีน PCV เข็ม 2' + (child.pcv2CoNote ? ' (' + child.pcv2CoNote + ')' : '');
        } else if (!child.isTwoDoseSchedule && !child.pcv3Date && child.pcv3DueDate) {
            nextDoseDate = child.pcv3DueDate;
            nextDoseName = 'วัคซีน PCV เข็ม 3 (Booster)' + (child.pcv3CoNote ? ' (' + child.pcv3CoNote + ')' : '');
        }

        ensureMiniSlipModal();
        const facName = getFacilityDisplayName(child.hcode, child.hname || 'คลินิกเด็กดี');
        window.CURRENT_MINI_SLIP_DATA = {
            hcode: child.hcode || '',
            facilityName: facName,
            hn: child.hn || '-',
            fullname: child.fullname || '-',
            dob: child.birthDate || '-',
            age: child.age || '-',
            houseNumber: child.houseNumber || '-',
            village: child.village || '-',
            phone: child.phone || '-',
            apptDate: nextDoseDate ? (window.formatThaiDateShort ? window.formatThaiDateShort(nextDoseDate) : nextDoseDate) : 'ตามนัดหมาย',
            vacCode: 'PCV',
            vacName: nextDoseName || 'วัคซีน PCV ตามเกณฑ์',
            cid: child.cid || cidOrHn
        };
        if (typeof onSlipSettingChange === 'function') onSlipSettingChange();
        const m = document.getElementById('miniSlipModal');
        if (m) m.classList.add('active');
        return;
    }
    if (typeof openSlipForChildFromDetail === 'function') {
        openSlipForChildFromDetail(cidOrHn);
    }
};

function viewPcvChildDetail(cidOrHn) {
    if (!cidOrHn) return;
    if (typeof window.viewChild === 'function') {
        window.viewChild(cidOrHn);
    } else if (typeof viewChild === 'function') {
        viewChild(cidOrHn);
    } else if (typeof window.viewChildFromMap === 'function') {
        window.viewChildFromMap(cidOrHn);
    } else {
        const c = PCV_RAW_CHILDREN.find(x => x.cid === cidOrHn || x.hn === cidOrHn);
        if (!c) return;
        Swal.fire({
            title: c.fullname,
            html: `
                <div style="text-align:left; font-family:Kanit; font-size:13px; line-height:1.6;">
                    <p><strong>CID:</strong> ${esc(c.cid)} | <strong>HN:</strong> ${esc(c.hn)}</p>
                    <p><strong>วันเกิด:</strong> ${esc(c.birthDate)} | <strong>อายุ:</strong> ${esc(c.age)}</p>
                    <p><strong>สถานพยาบาล:</strong> ${esc(getFacilityDisplayName(c.hcode, c.hname))} (${esc(c.hcode)})</p>
                    <p><strong>ที่อยู่:</strong> บ.${esc(c.houseNumber)} ม.${esc(c.village)} ต.${esc(c.subdistrict)}</p>
                    <p><strong>สถานะ PCV:</strong> ${esc(c.status)}</p>
                    <hr style="margin:10px 0; border:none; border-top:1px solid #e2e8f0;">
                    <p><strong>PCV เข็ม 1 (2 ด.):</strong> ${c.pcv1Date ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.pcv1Date) + '</span>' : 'ครบกำหนด: ' + esc(c.pcv1DueDate)}</p>
                    <p><strong>PCV เข็ม 2 (4 ด.):</strong> ${c.pcv2Date ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.pcv2Date) + '</span>' : 'ครบกำหนด: ' + esc(c.pcv2DueDate)}</p>
                    <p><strong>PCV เข็ม 3 (12 ด.):</strong> ${c.pcv3Date ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.pcv3Date) + '</span>' : 'ครบกำหนด: ' + esc(c.pcv3DueDate)}</p>
                </div>
            `,
            confirmButtonText: 'ปิด',
            confirmButtonColor: '#0284c7'
        });
    }
}

function exportPcvExcel() {
    if (!PCV_FILTERED_CHILDREN || PCV_FILTERED_CHILDREN.length === 0) {
        Swal.fire('\u0E41\u0E08\u0E49\u0E07\u0E40\u0E15\u0E37\u0E2D\u0E19', '\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E2A\u0E48\u0E07\u0E2D\u0E2D\u0E01 Excel', 'info');
        return;
    }

    try {
        showLoading('\u0E01\u0E33\u0E25\u0E31\u0E07\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E47\u0E1F\u0E25\u0E4C Excel...');

        // Deduplicate rows by primary key = hcode, CID
        const seen = new Set();
        const uniqueChildren = [];
        PCV_FILTERED_CHILDREN.forEach(c => {
            const hcode = String(c.hcode || '').trim();
            const cid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
            const hn = String(c.hn || '').trim();
            const key = cid.length >= 5 ? `${hcode}_${cid}` : `${hcode}_${hn}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueChildren.push(c);
            }
        });

        const wb = XLSX.utils.book_new();
        const today = new Date();
        const thaiDateStr = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear() + 543}`;

        const rows = [
            ['รายงานกลุ่มเป้าหมายวัคซีน PCV (เด็กที่เกิดตั้งแต่ 1 ต.ค. 2568 เป็นต้นมา)'],
            ['ตามแผนงานสร้างเสริมภูมิคุ้มกันโรค กระทรวงสาธารณสุข (สูตร 2p+1: อายุ 2, 4 และ 12 เดือน)'],
            [`วันที่ออกรายงาน: ${thaiDateStr} | จำนวนเด็กกลุ่มเป้าหมายทั้งหมด: ${uniqueChildren.length} คน`],
            [],
            ['#', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'เลขประจำตัวประชาชน (CID)', 'HN', 'ชื่อ-สกุล', 'ว/ด/ปเกิด', 'อายุปัจจุบัน', 'ประเภท', 'บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'เบอร์โทรศัพท์', 'วันครบกำหนด PCV1 (2ด.)', 'วันที่ได้รับ PCV1', 'วันครบกำหนด PCV2 (4ด.)', 'วันที่ได้รับ PCV2', 'วันครบกำหนด PCV3 (12ด.)', 'วันที่ได้รับ PCV3', 'การประเมินสถานะ PCV']
        ];

        uniqueChildren.forEach((c, idx) => {
            const facName = getFacilityDisplayName(c.hcode, c.hname);
            rows.push([
                idx + 1,
                c.hcode || '',
                facName,
                String(c.cid || c.id || ''),
                c.hn || '',
                c.fullname || '',
                c.birthDate || '',
                c.age || '',
                c.typeLabel || '',
                c.houseNumber || '',
                c.village || '',
                c.subdistrict || '',
                c.phone || '',
                c.pcv1DueDate || '',
                c.pcv1Date || '',
                c.pcv2DueDate || '',
                c.pcv2Date || '',
                c.pcv3DueDate || '',
                c.pcv3Date || '',
                c.status || ''
            ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 19 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 19 } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: 19 } }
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
            { wch: 10 },  // บ้านเลขที่
            { wch: 8 },   // หมู่
            { wch: 16 },  // ตำบล
            { wch: 16 },  // โทรศัพท์
            { wch: 18 },  // กำหนด PCV1
            { wch: 16 },  // ได้รับ PCV1
            { wch: 18 },  // กำหนด PCV2
            { wch: 16 },  // ได้รับ PCV2
            { wch: 18 },  // กำหนด PCV3
            { wch: 16 },  // ได้รับ PCV3
            { wch: 28 }   // สถานะประเมิน
        ];

        XLSX.utils.book_append_sheet(wb, ws, 'กลุ่มเป้าหมาย_PCV');
        const fileName = 'รายงานกลุ่มเป้าหมายวัคซีน_PCV_เกิดตั้งแต่_1ตค2568_' + today.toISOString().slice(0, 10) + '.xlsx';
        XLSX.writeFile(wb, fileName);

        hideLoading();
        Swal.fire({
            icon: 'success',
            title: 'ส่งออกไฟล์สำเร็จ!',
            html: `<div style="font-family:Kanit; font-size:14px;"><p>ไฟล์: <strong>${esc(fileName)}</strong></p><p style="color:#64748b; font-size:13px; margin-top:8px;">จำนวนเด็กทั้งหมด ${uniqueChildren.length} คน</p></div>`,
            timer: 3000,
            showConfirmButton: false
        });
    } catch (err) {
        console.error('exportPcvExcel error:', err);
        hideLoading();
        Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
}





