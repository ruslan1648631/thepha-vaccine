    // ============================================================
// DIPHTHERIA OUTBREAK REPORT CONTROLLER (DTP Outbreak Response)
// แผนงานสร้างเสริมภูมิคุ้มกันโรค กระทรวงสาธารณสุข ปี 2569
// ============================================================
window.DTP_RAW_CHILDREN = [];
window.DTP_FILTERED_CHILDREN = [];
window.DTP_PAGE_SIZE = 50;
window.DTP_CURRENT_PAGE = 1;

async function loadDtpReportPage() {
    let page = document.getElementById('dtpReportPage');
    if (!page) {
        page = document.createElement('div');
        page.id = 'dtpReportPage';
        page.className = 'page';
        document.getElementById('contentArea').appendChild(page);
    }
    page.classList.add('active');
    showLoading('กำลังโหลดข้อมูลรายงานวัคซีนคอตีบไอกรน...');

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
                    <select id="dtpFacility">${facilityOptions}</select>
                </div>
            `;
        }

        page.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
                <div>
                    <div class="page-title" style="margin-bottom:4px; display:flex; align-items:center; gap:8px;">
                        <i class="fas fa-shield-virus" style="color:#dc2626; font-size:24px;"></i>
                        <span style="font-size:20px; font-weight:700; color:#0f172a;">รายงานตรวจสอบและส่งออกรายชื่อเด็กที่ยังไม่ได้วัคซีนคอตีบไอกรน</span>
                        <span style="background:#dc2626; color:white; font-size:11px; padding:3px 10px; border-radius:12px; font-weight:700; letter-spacing:0.5px;">พื้นที่ระบาด</span>
                    </div>
                    <div style="color:#64748b; font-size:13px;">
                        ระบบเฝ้าระวัง ติดตาม และเร่งรัดความครอบคลุมวัคซีนคอตีบไอกรน (DTP-HB-Hib และ DTP) อำเภอเทพา ตามเกณฑ์สร้างเสริมภูมิคุ้มกันโรค สธ. ปี 2569
                    </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                    <span id="dtpLastProcessedBadge" style="font-size:12px; color:#475569; background:#f1f5f9; padding:6px 12px; border-radius:8px; border:1px solid #cbd5e1; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fas fa-clock"></i> ยังไม่ได้ประมวลผล
                    </span>
                    <button id="dtpProcessBtn" class="btn" style="background:linear-gradient(135deg, #dc2626, #b91c1c); color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(220,38,38,0.25);">
                        <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
                    </button>
                    <button id="dtpPrintOutreachBtn" class="btn" style="background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; padding:8px 14px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fas fa-clipboard-list"></i> พิมพ์ใบติดตาม อสม. (ลงพื้นที่)
                    </button>
                    <button id="dtpPrintSelectedBtn" class="btn" onclick="openDtpBatchPrintSelected()" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:white; border:none; padding:8px 14px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(2,132,199,0.25);">
                        <i class="fas fa-calendar-plus"></i> นัดหมาย / พิมพ์ใบนัดที่เลือก (<span id="dtpSelectedCount">0</span>)
                    </button>
                    <button id="dtpExportBtn" class="btn" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 4px rgba(16,185,129,0.25);">
                        <i class="fas fa-file-excel"></i> ส่งออก Excel (ตามตัวกรอง)
                    </button>
                    <button id="dtpExportBySchoolBtn" class="btn" style="background:linear-gradient(135deg, #2563eb, #1d4ed8); color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(37,99,235,0.3); transition:all 0.2s;">
                        <i class="fas fa-school"></i> ส่งออกแยกรายโรงเรียน
                    </button>
                    ${(isAdminAmpurUser() || isSpecialOfficerUser()) ? `
                    <button id="dtpTelegramBtn" class="btn" style="background:linear-gradient(135deg, #0F4C81, #0D9488); color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(13,148,136,0.3); transition:all 0.2s;" title="ส่งสรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP1–DTP5 + Zero Dose แยกสถานพยาบาล) เข้า Telegram">
                        <i class="fab fa-telegram-plane"></i> ส่งสรุป DTP1–DTP5 + Zero Dose เข้า Telegram
                    </button>
                    ` : ''}
                </div>
            </div>

            <!-- กล่องแจ้งเตือนพื้นที่ระบาดและเกณฑ์วัคซีนคอตีบปี 2569 -->
            <div style="background:linear-gradient(135deg, #fef2f2 0%, #fff7ed 100%); border:1px solid #fecaca; border-radius:14px; padding:18px 20px; margin-bottom:20px; box-shadow:0 2px 6px rgba(220,38,38,0.06);">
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
                    <div style="background:white; border-radius:10px; padding:10px 14px; border:1px solid #fee2e2; border-left:4px solid #ef4444;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div style="font-size:11px; font-weight:700; color:#dc2626;">เข็มที่ 1 (DTP1)</div>
                            <span id="dtpCardPct1" style="font-size:11.5px; font-weight:700; padding:1px 7px; border-radius:999px; background:#f1f5f9; color:#64748b;">-</span>
                        </div>
                        <div style="font-size:13px; font-weight:700; color:#1e293b;">DTP-HB-Hib 1</div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:2px;">อายุครบ <strong>2 เดือน</strong></div>
                        <div id="dtpCardStat1" style="margin-top:6px; padding-top:6px; border-top:1px dashed #fee2e2; font-size:11.5px; color:#334155;">ผลงาน/เป้า: <strong>0/0</strong></div>
                    </div>
                    <div style="background:white; border-radius:10px; padding:10px 14px; border:1px solid #fee2e2; border-left:4px solid #f97316;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div style="font-size:11px; font-weight:700; color:#ea580c;">เข็มที่ 2 (DTP2)</div>
                            <span id="dtpCardPct2" style="font-size:11.5px; font-weight:700; padding:1px 7px; border-radius:999px; background:#f1f5f9; color:#64748b;">-</span>
                        </div>
                        <div style="font-size:13px; font-weight:700; color:#1e293b;">DTP-HB-Hib 2</div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:2px;">อายุครบ <strong>4 เดือน</strong></div>
                        <div id="dtpCardStat2" style="margin-top:6px; padding-top:6px; border-top:1px dashed #ffedd5; font-size:11.5px; color:#334155;">ผลงาน/เป้า: <strong>0/0</strong></div>
                    </div>
                    <div style="background:white; border-radius:10px; padding:10px 14px; border:1px solid #fee2e2; border-left:4px solid #eab308;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div style="font-size:11px; font-weight:700; color:#ca8a04;">เข็มที่ 3 (DTP3)</div>
                            <span id="dtpCardPct3" style="font-size:11.5px; font-weight:700; padding:1px 7px; border-radius:999px; background:#f1f5f9; color:#64748b;">-</span>
                        </div>
                        <div style="font-size:13px; font-weight:700; color:#1e293b;">DTP-HB-Hib 3</div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:2px;">อายุครบ <strong>6 เดือน</strong></div>
                        <div id="dtpCardStat3" style="margin-top:6px; padding-top:6px; border-top:1px dashed #fef9c3; font-size:11.5px; color:#334155;">ผลงาน/เป้า: <strong>0/0</strong></div>
                    </div>
                    <div style="background:white; border-radius:10px; padding:10px 14px; border:1px solid #fee2e2; border-left:4px solid #8b5cf6;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div style="font-size:11px; font-weight:700; color:#7c3aed;">เข็มที่ 4 (DTP4 Booster 1)</div>
                            <span id="dtpCardPct4" style="font-size:11.5px; font-weight:700; padding:1px 7px; border-radius:999px; background:#f1f5f9; color:#64748b;">-</span>
                        </div>
                        <div style="font-size:13px; font-weight:700; color:#1e293b;">DTP 4</div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:2px;">อายุครบ <strong>1 ปี 6 เดือน</strong></div>
                        <div id="dtpCardStat4" style="margin-top:6px; padding-top:6px; border-top:1px dashed #ede9fe; font-size:11.5px; color:#334155;">ผลงาน/เป้า: <strong>0/0</strong></div>
                    </div>
                    <div style="background:white; border-radius:10px; padding:10px 14px; border:1px solid #fee2e2; border-left:4px solid #0284c7;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div style="font-size:11px; font-weight:700; color:#0284c7;">เข็มที่ 5 (DTP5 Booster 2)</div>
                            <span id="dtpCardPct5" style="font-size:11.5px; font-weight:700; padding:1px 7px; border-radius:999px; background:#f1f5f9; color:#64748b;">-</span>
                        </div>
                        <div style="font-size:13px; font-weight:700; color:#1e293b;">DTP 5</div>
                        <div style="font-size:11.5px; color:#64748b; margin-top:2px;">อายุครบ <strong>4 ปี</strong></div>
                        <div id="dtpCardStat5" style="margin-top:6px; padding-top:6px; border-top:1px dashed #e0f2fe; font-size:11.5px; color:#334155;">ผลงาน/เป้า: <strong>0/0</strong></div>
                    </div>
                </div>
            </div>

            <!-- กล่องสถิติภาพรวม 6 การ์ด -->
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; margin-bottom:20px;">
                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #0284c7;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#e0f2fe; color:#0284c7; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-users"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:600;">เป้าหมายทั้งหมด</div>
                        <div id="dtpStatTotal" style="font-size:22px; font-weight:700; color:#1e293b;">0 <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>

                <div style="background:#fff5f5; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(220,38,38,0.1); display:flex; align-items:center; gap:12px; border-left:4px solid #dc2626; border:1px solid #fecaca;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#fee2e2; color:#dc2626; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-exclamation-circle"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#991b1b; font-weight:700;">❌ ขาดวัคซีนคอตีบ (เร่งรัด)</div>
                        <div id="dtpStatMissed" style="font-size:22px; font-weight:800; color:#dc2626;">0 <span style="font-size:12px; font-weight:400; color:#991b1b;">คน</span></div>
                    </div>
                </div>

                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #10b981;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#dcfce7; color:#10b981; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:600;">✔️ ครบตามเกณฑ์อายุ</div>
                        <div id="dtpStatComplete" style="font-size:22px; font-weight:700; color:#059669;">0 <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>

                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #f59e0b;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#fef3c7; color:#d97706; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-hand-paper"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:600;">⚠️ ปฏิเสธวัคซีน</div>
                        <div id="dtpStatRefused" style="font-size:22px; font-weight:700; color:#b45309;">0 <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>

                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #94a3b8;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#f1f5f9; color:#64748b; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-hourglass-start"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:600;">ยังไม่ถึงเกณฑ์ (< 2 ด.)</div>
                        <div id="dtpStatNotDue" style="font-size:22px; font-weight:700; color:#475569;">0 <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                </div>

                <div style="background:white; border-radius:12px; padding:14px 16px; box-shadow:0 1px 3px rgba(0,0,0,0.05); display:flex; align-items:center; gap:12px; border-left:4px solid #6366f1;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#e0e7ff; color:#4f46e5; display:flex; align-items:center; justify-content:center; font-size:18px;">
                        <i class="fas fa-percentage"></i>
                    </div>
                    <div>
                        <div style="font-size:11px; color:#64748b; font-weight:600;">ความครอบคลุมคอตีบไอกรน</div>
                        <div id="dtpStatCoverage" style="font-size:22px; font-weight:700; color:#4338ca;">0%</div>
                    </div>
                </div>
            </div>

            <!-- กล่องสรุปจำแนกเด็กขาดนัดแยกรายเข็ม -->
            <div style="background:white; border-radius:12px; padding:14px 18px; box-shadow:0 1px 3px rgba(0,0,0,0.05); margin-bottom:20px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
                <div style="font-size:13px; font-weight:700; color:#334155; display:flex; align-items:center; gap:6px;">
                    <i class="fas fa-syringe" style="color:#dc2626;"></i> จำแนกเด็กขาดวัคซีนคอตีบไอกรนแยกรายเข็ม (คน):
                </div>
                <div id="dtpDoseBreakdown" style="display:flex; flex-wrap:wrap; gap:8px;">
                    <span style="background:#991b1b; color:#ffffff; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; box-shadow:0 1px 2px rgba(153,27,27,0.25);" onclick="quickFilterDtpMissed('ZERO_DOSE')" title="คลิกเพื่อกรองเฉพาะเด็ก Zero Dose (ไม่เคยได้รับวัคซีน DTP เลยสักเข็ม)">Zero Dose (ไม่เคยได้สักเข็ม): <strong id="dtpZeroDoseCount">0</strong></span>
                    <span style="background:#fee2e2; color:#b91c1c; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;" onclick="quickFilterDtpMissed('DTP1')" title="คลิกเพื่อเลือก/ยกเลิกกรอง DTP1">DTP1: <strong id="dtpDose1Count">0</strong></span>
                    <span style="background:#ffedd5; color:#c2410c; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;" onclick="quickFilterDtpMissed('DTP2')" title="คลิกเพื่อเลือก/ยกเลิกกรอง DTP2">DTP2: <strong id="dtpDose2Count">0</strong></span>
                    <span style="background:#fef9c3; color:#a16207; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;" onclick="quickFilterDtpMissed('DTP3')" title="คลิกเพื่อเลือก/ยกเลิกกรอง DTP3">DTP3: <strong id="dtpDose3Count">0</strong></span>
                    <span style="background:#ede9fe; color:#6d28d9; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;" onclick="quickFilterDtpMissed('DTP4')" title="คลิกเพื่อเลือก/ยกเลิกกรอง DTP4">DTP4: <strong id="dtpDose4Count">0</strong></span>
                    <span style="background:#e0f2fe; color:#0369a1; padding:3px 10px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer;" onclick="quickFilterDtpMissed('DTP5')" title="คลิกเพื่อเลือก/ยกเลิกกรอง DTP5">DTP5: <strong id="dtpDose5Count">0</strong></span>
                </div>
            </div>

            <!-- กล่องตัวกรอง (Filter Bar) -->
            <div class="filter-bar" style="background:white; border-radius:12px; padding:16px 20px; box-shadow:0 1px 3px rgba(0,0,0,0.05); margin-bottom:20px; display:flex; flex-wrap:wrap; gap:12px; align-items:flex-end;">
                ${facilityFilterHtml}
                <div class="filter-group" style="min-width:140px;">
                    <label>หมู่ที่ / หมู่บ้าน</label>
                    <select id="dtpVillage">
                        <option value="ทั้งหมด">-- ทุกหมู่บ้าน --</option>
                    </select>
                </div>
                <div class="filter-group" style="min-width:140px;">
                    <label>ประเภทเด็ก</label>
                    <select id="dtpType">
                        <option value="in_area" selected>ในเขตรับผิดชอบ (Type 1, 3)</option>
                        <option value="out_of_area">นอกเขต (Type 4)</option>
                        <option value="ทั้งหมด">ทั้งหมด (ในเขตและนอกเขต)</option>
                    </select>
                </div>
                <div class="filter-group" style="min-width:180px;">
                    <label>สถานะประเมินวัคซีน</label>
                    <select id="dtpStatus">
                        <option value="missed" selected>❌ ขาดวัคซีนคอตีบ (เป้าหมายเร่งรัด)</option>
                        <option value="ทั้งหมด">-- ทุกสถานะ --</option>
                        <option value="complete">✔️ ครบตามเกณฑ์อายุ</option>
                        <option value="refused">⚠️ ปฏิเสธวัคซีน</option>
                        <option value="not_due">ยังไม่ถึงเกณฑ์ (< 2 เดือน)</option>
                    </select>
                </div>
                <div class="filter-group" style="min-width:190px; position:relative;" id="dtpMissedDoseGroup">
                    <label>กรองตามเข็มที่ขาด (เลือกได้ > 1 เข็ม)</label>
                    <div id="dtpMissedDoseToggleBtn" onclick="toggleDtpMissedDoseMenu(event)" style="display:flex; justify-content:space-between; align-items:center; background:#fff; border:1px solid #cbd5e1; border-radius:8px; padding:7px 12px; font-size:13px; cursor:pointer; min-height:38px; box-sizing:border-box;">
                        <span id="dtpMissedDoseLabel" style="color:#0f172a; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:160px;">-- ทุกเข็ม --</span>
                        <i class="fas fa-chevron-down" style="font-size:11px; color:#64748b; margin-left:8px; flex-shrink:0;"></i>
                    </div>
                    <div id="dtpMissedDoseMenu" style="display:none; position:absolute; top:calc(100% + 4px); left:0; min-width:240px; background:#fff; border:1px solid #cbd5e1; border-radius:10px; box-shadow:0 10px 25px rgba(0,0,0,0.15); z-index:1050; padding:6px 0;">
                        <label style="display:flex; align-items:center; gap:8px; padding:7px 14px; margin:0; cursor:pointer; font-weight:700; font-size:12.5px; color:#0f172a; border-bottom:1px solid #f1f5f9; background:#f8fafc;">
                            <input type="checkbox" id="dtpMissedAllChk" checked onchange="handleDtpMissedAllChange(this)" style="cursor:pointer; width:15px; height:15px;">
                            <span>-- ทุกเข็ม (ไม่จำกัด) --</span>
                        </label>
                        <div style="padding:4px 0;">
                            <label style="display:flex; align-items:center; gap:8px; padding:6px 14px; margin:0; cursor:pointer; font-size:12.5px; color:#334155; transition:background 0.15s; border-bottom:1px dashed #e2e8f0;" onmouseover="this.style.background='#fef2f2'" onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="dtp-missed-chk" value="ZERO_DOSE" onchange="handleDtpMissedItemChange()" style="cursor:pointer; width:15px; height:15px;">
                                <span><span style="background:#991b1b; color:#ffffff; padding:1px 6px; border-radius:4px; font-weight:700; font-size:11px; margin-right:4px;">Zero Dose</span> ไม่เคยได้สักเข็มเดียว</span>
                            </label>
                            <label style="display:flex; align-items:center; gap:8px; padding:6px 14px; margin:0; cursor:pointer; font-size:12.5px; color:#334155; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="dtp-missed-chk" value="DTP1" onchange="handleDtpMissedItemChange()" style="cursor:pointer; width:15px; height:15px;">
                                <span><span style="background:#fee2e2; color:#b91c1c; padding:1px 6px; border-radius:4px; font-weight:700; font-size:11px; margin-right:4px;">DTP1</span> ขาดเข็ม 1 (2 ด.)</span>
                            </label>
                            <label style="display:flex; align-items:center; gap:8px; padding:6px 14px; margin:0; cursor:pointer; font-size:12.5px; color:#334155; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="dtp-missed-chk" value="DTP2" onchange="handleDtpMissedItemChange()" style="cursor:pointer; width:15px; height:15px;">
                                <span><span style="background:#ffedd5; color:#c2410c; padding:1px 6px; border-radius:4px; font-weight:700; font-size:11px; margin-right:4px;">DTP2</span> ขาดเข็ม 2 (4 ด.)</span>
                            </label>
                            <label style="display:flex; align-items:center; gap:8px; padding:6px 14px; margin:0; cursor:pointer; font-size:12.5px; color:#334155; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="dtp-missed-chk" value="DTP3" onchange="handleDtpMissedItemChange()" style="cursor:pointer; width:15px; height:15px;">
                                <span><span style="background:#fef9c3; color:#a16207; padding:1px 6px; border-radius:4px; font-weight:700; font-size:11px; margin-right:4px;">DTP3</span> ขาดเข็ม 3 (6 ด.)</span>
                            </label>
                            <label style="display:flex; align-items:center; gap:8px; padding:6px 14px; margin:0; cursor:pointer; font-size:12.5px; color:#334155; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="dtp-missed-chk" value="DTP4" onchange="handleDtpMissedItemChange()" style="cursor:pointer; width:15px; height:15px;">
                                <span><span style="background:#ede9fe; color:#6d28d9; padding:1px 6px; border-radius:4px; font-weight:700; font-size:11px; margin-right:4px;">DTP4</span> ขาดเข็ม 4 (18 ด.)</span>
                            </label>
                            <label style="display:flex; align-items:center; gap:8px; padding:6px 14px; margin:0; cursor:pointer; font-size:12.5px; color:#334155; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                                <input type="checkbox" class="dtp-missed-chk" value="DTP5" onchange="handleDtpMissedItemChange()" style="cursor:pointer; width:15px; height:15px;">
                                <span><span style="background:#e0f2fe; color:#0369a1; padding:1px 6px; border-radius:4px; font-weight:700; font-size:11px; margin-right:4px;">DTP5</span> ขาดเข็ม 5 (4 ปี)</span>
                            </label>
                        </div>
                    </div>
                </div>
                <div class="filter-group" style="min-width:180px;">
                    <label><i class="fas fa-school" style="color:#2563eb;"></i> โรงเรียน / ศพด.</label>
                    <select id="dtpSchool">
                        <option value="ทั้งหมด">-- ทุกโรงเรียน/ศพด. --</option>
                        <option value="unassigned">⚠️ ยังไม่ได้ระบุโรงเรียน</option>
                    </select>
                </div>
                <div class="filter-group" style="flex:1.5; min-width:220px;">
                    <label>ค้นหา (เลขบัตร ปชช. / HN / ชื่อ-สกุล / โรงเรียน / โทรศัพท์)</label>
                    <input type="text" id="dtpSearch" placeholder="พิมพ์เพื่อค้นหา..." autocomplete="off">
                </div>
            </div>

            <!-- 📊 รายงานสรุปผลการติดตามวัคซีนคอตีบไอกรน แยกสถานพยาบาล (เป้าหมาย/ผลงาน แยกเข็ม) -->
            <div id="dtpFacilitySummarySection" style="margin-bottom:20px;"></div>

            <!-- ตารางข้อมูล -->
            <div style="background:white; border-radius:12px; box-shadow:0 1px 3px rgba(0,0,0,0.05); overflow:hidden;">
                <div style="padding:14px 20px; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div style="font-weight:700; color:#1e293b; font-size:14px; display:flex; align-items:center; gap:6px;">
                        <i class="fas fa-list-ul" style="color:#dc2626;"></i> รายชื่อเด็กตรวจสอบวัคซีนคอตีบ
                        <span id="dtpTableCountBadge" style="background:#fee2e2; color:#b91c1c; padding:2px 8px; border-radius:12px; font-size:12px; font-weight:700; margin-left:6px;">0 คน</span>
                    </div>
                </div>

                <div style="overflow-x:auto;">
                    <table class="data-table" style="width:100%; border-collapse:collapse; font-size:13px; text-align:left;">
                        <thead>
                            <tr style="background:#f8fafc; border-bottom:2px solid #e2e8f0; color:#475569; font-weight:600; white-space:nowrap;">
                                <th style="padding:12px 8px; width:38px; text-align:center;">
                                    <input type="checkbox" id="dtpSelectAllChk" onchange="toggleDtpSelectAll(this.checked)" title="เลือกทั้งหมดในหน้านี้" style="width:15px; height:15px; accent-color:#0284c7; cursor:pointer;">
                                </th>
                                <th style="padding:12px 10px; width:45px; text-align:center;">#</th>
                                <th style="padding:12px 12px;">เลขบัตร ปชช. / HN</th>
                                <th style="padding:12px 12px;">ชื่อ-สกุล</th>
                                <th style="padding:12px 12px;">วันเกิด (ว/ด/ป)</th>
                                <th style="padding:12px 12px;">อายุปัจจุบัน</th>
                                <th style="padding:12px 12px;">ประเภท</th>
                                <th style="padding:12px 12px;">สถานพยาบาล</th>
                                <th style="padding:12px 12px;">ที่อยู่ / เบอร์โทร</th>
                                <th style="padding:12px 12px; min-width:150px;"><i class="fas fa-school" style="color:#2563eb;"></i> โรงเรียน / ศพด.</th>
                                <th style="padding:12px 10px; text-align:center; background:#fef2f2;">DTP1 (2ด.)</th>
                                <th style="padding:12px 10px; text-align:center; background:#fff7ed;">DTP2 (4ด.)</th>
                                <th style="padding:12px 10px; text-align:center; background:#fefce8;">DTP3 (6ด.)</th>
                                <th style="padding:12px 10px; text-align:center; background:#faf5ff;">DTP4 (18ด.)</th>
                                <th style="padding:12px 10px; text-align:center; background:#f0f9ff;">DTP5 (4ปี)</th>
                                <th style="padding:12px 12px; text-align:center;">เข็มที่ต้องเร่งรัด</th>
                                <th style="padding:12px 12px; text-align:center; background:#f0f9ff; color:#0369a1;"><i class="far fa-calendar-check"></i> วันนัด</th>
                                <th style="padding:12px 12px; text-align:center;">สถานะประเมิน</th>
                                <th style="padding:12px 12px; text-align:center; width:100px;">จัดการ</th>
                            </tr>
                        </thead>
                        <tbody id="dtpTableBody">
                            <tr>
                                <td colspan="19" style="text-align:center; padding:30px; color:#64748b;">กำลังโหลดข้อมูล...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div id="dtpPagination" style="padding:12px 20px; border-top:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; font-size:13px; color:#64748b;">
                </div>
            </div>
        `;

        if (window.DTP_RAW_CHILDREN && window.DTP_RAW_CHILDREN.length > 0) {
            populateDtpVillageDropdown(window.DTP_RAW_CHILDREN);
        populateDtpSchoolDropdown(window.DTP_RAW_CHILDREN);
            updateDtpStats(window.DTP_RAW_CHILDREN);
            filterAndDisplayDtpTable();
            const badge = document.getElementById('dtpLastProcessedBadge');
            if (badge && window.DTP_PROCESSED_TIME) {
                badge.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${window.DTP_PROCESSED_TIME} (ตรงจากฐานข้อมูล)`;
            }
        } else {
            const tbody = document.getElementById('dtpTableBody');
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="19" style="text-align:center; padding:45px 20px; color:#64748b;">
                            <i class="fas fa-shield-virus" style="font-size:36px; color:#dc2626; margin-bottom:12px; display:inline-block;"></i>
                            <div style="font-size:16px; font-weight:700; color:#1e293b; margin-bottom:6px;">พร้อมประมวลผลรายงานเด็กขาดวัคซีนคอตีบ</div>
                            <div style="font-size:13px; color:#64748b; margin-bottom:16px;">กรุณากดปุ่ม <b>"ประมวลผลข้อมูล"</b> เพื่อดึงข้อมูลรายชื่อเด็กตรวจสอบวัคซีนคอตีบล่าสุดตรงจากฐานข้อมูล</div>
                            <button class="btn" onclick="fetchAndRenderDtpData(true)" style="background:#dc2626; color:white; border:none; padding:9px 20px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px;">
                                <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
                            </button>
                        </td>
                    </tr>
                `;
            }
        }

        // Bind filter event listeners
        const facEl = document.getElementById('dtpFacility');
        if (facEl) facEl.addEventListener('change', () => fetchAndRenderDtpData(true));
        document.getElementById('dtpType').addEventListener('change', () => fetchAndRenderDtpData(true));
        document.getElementById('dtpVillage').addEventListener('change', filterAndDisplayDtpTable);
        const dtpSchEl = document.getElementById('dtpSchool'); if (dtpSchEl) dtpSchEl.addEventListener('change', filterAndDisplayDtpTable);
        document.getElementById('dtpStatus').addEventListener('change', filterAndDisplayDtpTable);
        const dtpMissedEl = document.getElementById('dtpMissedDose');
        if (dtpMissedEl) dtpMissedEl.addEventListener('change', filterAndDisplayDtpTable);
        document.getElementById('dtpSearch').addEventListener('input', debounce(filterAndDisplayDtpTable, 300));
        const dtpProcBtn = document.getElementById('dtpProcessBtn');
        if (dtpProcBtn) dtpProcBtn.addEventListener('click', () => fetchAndRenderDtpData(true));
        document.getElementById('dtpExportBtn').addEventListener('click', exportDtpExcel);
        const schoolExpBtn = document.getElementById('dtpExportBySchoolBtn');
        if (schoolExpBtn) schoolExpBtn.addEventListener('click', exportDtpBySchoolExcel);
        const dtpTgBtn = document.getElementById('dtpTelegramBtn');
        if (dtpTgBtn) dtpTgBtn.addEventListener('click', () => {
            sendDtpOutbreakToTelegram(false);
        });
        document.getElementById('dtpPrintOutreachBtn').addEventListener('click', printDtpOutreachSheet);

    } catch (err) {
        console.error('loadDtpReportPage error:', err);
        page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + esc(err.message) + '</div>';
    } finally {
        hideLoading();
    }
}

async function fetchAndRenderDtpData(forceRefresh = false) {
    if (forceRefresh) {
        window.DTP_RAW_CHILDREN = null;
    }
    showLoading('กำลังประมวลผลรายชื่อเด็กตรวจสอบวัคซีนคอตีบไอกรนตรงจากฐานข้อมูล...');
    try {
        const facEl = document.getElementById('dtpFacility');
        const isAdminAmpur = isAdminAmpurUser();
        const isSpecialOfficer = isSpecialOfficerUser();
        const canSelectAll = isAdminAmpur || isSpecialOfficer;
        const selectedFacility = canSelectAll
            ? (facEl ? facEl.value : 'ทั้งหมด')
            : (APP.currentUser && APP.currentUser.hcode ? APP.currentUser.hcode : '');
        const typeEl = document.getElementById('dtpType');
        const selectedType = typeEl ? typeEl.value : 'in_area';

        const res = await callGAS('getDtpOutbreakReport', [{
            hcode: selectedFacility || 'ทั้งหมด',
            type: selectedType,
            userRole: APP.currentUser ? APP.currentUser.role : '',
            userHcode: APP.currentUser ? APP.currentUser.hcode : ''
        }]);

        if (res && res.success) {
            let list = res.children || [];
            if (!canSelectAll && APP.currentUser && APP.currentUser.hcode) {
                const myHcNorm = String(APP.currentUser.hcode).replace(/^0+/, '');
                list = list.filter(function(c) {
                    const cHcNorm = String(c.hcode || '').replace(/^0+/, '');
                    return cHcNorm === myHcNorm;
                });
            }
            window.DTP_RAW_CHILDREN = list;
        } else {
            window.DTP_RAW_CHILDREN = [];
        }

        // อัปเดตรายการหมู่บ้านใน Dropdown dtpVillage
        populateDtpVillageDropdown(window.DTP_RAW_CHILDREN);

        const nowStr = new Date().toLocaleDateString('th-TH') + ' ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' น.';
        window.DTP_PROCESSED_TIME = nowStr;
        const dtpBadge = document.getElementById('dtpLastProcessedBadge');
        if (dtpBadge) {
            dtpBadge.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ประมวลผลล่าสุด: ${nowStr} (ตรงจากฐานข้อมูล)`;
        }

        updateDtpStats(window.DTP_RAW_CHILDREN);
        filterAndDisplayDtpTable();

    } catch (e) {
        console.error('fetchAndRenderDtpData error:', e);
        window.DTP_RAW_CHILDREN = [];
        updateDtpStats([]);
        filterAndDisplayDtpTable();
    } finally {
        hideLoading();
    }
}


function populateDtpSchoolDropdown(children) {
    const sEl = document.getElementById('dtpSchool');
    if (!sEl) return;
    const currentVal = sEl.value;

    const schoolSet = new Set();
    (children || []).forEach(c => {
        const s = String(c.school || '').trim();
        if (s && s !== '-' && s !== '0' && s !== 'ไม่ระบุ') schoolSet.add(s);
    });

    const schools = Array.from(schoolSet).sort((a, b) => a.localeCompare(b, 'th'));

    let opts = '<option value="ทั้งหมด">-- ทุกโรงเรียน/ศพด. --</option>';
    opts += '<option value="unassigned">⚠️ ยังไม่ได้ระบุโรงเรียน</option>';
    schools.forEach(sch => {
        opts += `<option value="${esc(sch)}">${esc(sch)}</option>`;
    });
    sEl.innerHTML = opts;
    if (currentVal && (schoolSet.has(currentVal) || currentVal === 'unassigned')) {
        sEl.value = currentVal;
    }
}
function populateDtpVillageDropdown(children) {
    const vEl = document.getElementById('dtpVillage');
    if (!vEl) return;
    const currentVal = vEl.value;

    const mooSet = new Set();
    (children || []).forEach(c => {
        const m = String(c.village || '').trim();
        if (m && m !== '-' && m !== '0') mooSet.add(m);
    });

    const moos = Array.from(mooSet).sort((a, b) => {
        const na = parseInt(a, 10);
        const nb = parseInt(b, 10);
        if (!isNaN(na) && !isNaN(nb)) return na - nb;
        return a.localeCompare(b);
    });

    let opts = '<option value="ทั้งหมด">-- ทุกหมู่บ้าน --</option>';
    moos.forEach(m => {
        opts += `<option value="${esc(m)}">หมู่ที่ ${esc(m)}</option>`;
    });
    vEl.innerHTML = opts;
    if (mooSet.has(currentVal)) {
        vEl.value = currentVal;
    }
}

function isDtpZeroDose(c) {
    if (!c || !c.dtp1 || !c.dtp1.isDue) return false;
    return !c.dtp1.given && !(c.dtp2 && c.dtp2.given) && !(c.dtp3 && c.dtp3.given) && !(c.dtp4 && c.dtp4.given) && !(c.dtp5 && c.dtp5.given);
}

function updateDtpStats(list) {
    let missedCount = 0;
    let completeCount = 0;
    let refusedCount = 0;
    let notDueCount = 0;
    let d1Count = 0, d2Count = 0, d3Count = 0, d4Count = 0, d5Count = 0, zeroDoseCount = 0;
    let d1T = 0, d1A = 0, d2T = 0, d2A = 0, d3T = 0, d3A = 0, d4T = 0, d4A = 0, d5T = 0, d5A = 0;

    (list || []).forEach(c => {
        if (c.statusCode === 'missed') {
            missedCount++;
        } else if (c.statusCode === 'complete') {
            completeCount++;
        } else if (c.statusCode === 'refused') {
            refusedCount++;
        } else if (c.statusCode === 'not_due') {
            notDueCount++;
        }

        // ตรวจสอบรายเข็ม (ขาด, เป้าหมาย, ผลงาน)
        if (isDtpZeroDose(c)) zeroDoseCount++;
        if (c.dtp1 && c.dtp1.isDue) { d1T++; if (c.dtp1.given) d1A++; else d1Count++; }
        if (c.dtp2 && c.dtp2.isDue) { d2T++; if (c.dtp2.given) d2A++; else d2Count++; }
        if (c.dtp3 && c.dtp3.isDue) { d3T++; if (c.dtp3.given) d3A++; else d3Count++; }
        if (c.dtp4 && c.dtp4.isDue) { d4T++; if (c.dtp4.given) d4A++; else d4Count++; }
        if (c.dtp5 && c.dtp5.isDue) { d5T++; if (c.dtp5.given) d5A++; else d5Count++; }
    });

    const setHtml = (id, html) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
    };

    const targetEvaluated = (list.length - notDueCount);
    const coverage = targetEvaluated > 0 ? Math.round((completeCount / targetEvaluated) * 100) : 0;

    setHtml('dtpStatTotal', `${list.length} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span>`);
    setHtml('dtpStatMissed', `${missedCount} <span style="font-size:12px; font-weight:400; color:#991b1b;">คน</span>`);
    setHtml('dtpStatComplete', `${completeCount} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span>`);
    setHtml('dtpStatRefused', `${refusedCount} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span>`);
    setHtml('dtpStatNotDue', `${notDueCount} <span style="font-size:12px; font-weight:400; color:#64748b;">คน</span>`);
    setHtml('dtpStatCoverage', `${coverage}%`);

    setHtml('dtpZeroDoseCount', zeroDoseCount);
    setHtml('dtpDose1Count', d1Count);
    setHtml('dtpDose2Count', d2Count);
    setHtml('dtpDose3Count', d3Count);
    setHtml('dtpDose4Count', d4Count);
    setHtml('dtpDose5Count', d5Count);

    const updateDoseCard = (idx, a, t) => {
        const pctEl = document.getElementById('dtpCardPct' + idx);
        const statEl = document.getElementById('dtpCardStat' + idx);
        const pct = t > 0 ? ((a / t) * 100).toFixed(1) : '0.0';
        const pNum = Number(pct);
        const clr = pNum >= 90 ? '#15803d' : (pNum >= 80 ? '#b45309' : '#b91c1c');
        const bg  = pNum >= 90 ? '#dcfce7' : (pNum >= 80 ? '#fef3c7' : '#fee2e2');
        if (pctEl) {
            pctEl.textContent = t > 0 ? pct + '%' : '-';
            pctEl.style.color = t > 0 ? clr : '#64748b';
            pctEl.style.background = t > 0 ? bg : '#f1f5f9';
        }
        if (statEl) {
            statEl.innerHTML = `ผลงาน/เป้า: <strong style="color:#0f172a;">${a.toLocaleString()} / ${t.toLocaleString()}</strong> คน` +
                `<div style="height:4px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin-top:4px;">` +
                `<div style="height:100%; width:${Math.min(100, pNum)}%; background:${clr}; border-radius:999px;"></div></div>`;
        }
    };
    updateDoseCard(1, d1A, d1T);
    updateDoseCard(2, d2A, d2T);
    updateDoseCard(3, d3A, d3T);
    updateDoseCard(4, d4A, d4T);
    updateDoseCard(5, d5A, d5T);

    renderDtpFacilitySummary(list);
}

function renderDtpFacilitySummary(list) {
    const container = document.getElementById('dtpFacilitySummarySection');
    if (!container) return;
    if (!list || list.length === 0) {
        container.innerHTML = '';
        return;
    }

    const facMap = new Map();
    const makeRow = (hc, hname) => ({
        hcode: hc,
        hname: hname,
        total: 0,
        targetEval: 0,
        complete: 0,
        missed: 0,
        refused: 0,
        zeroDose: 0,
        doses: {
            dtp1: { t: 0, a: 0 },
            dtp2: { t: 0, a: 0 },
            dtp3: { t: 0, a: 0 },
            dtp4: { t: 0, a: 0 },
            dtp5: { t: 0, a: 0 }
        }
    });

    const grand = makeRow('TOTAL', 'รวมทั้งหมด');

    (list || []).forEach(c => {
        const rawHc = String(c.hcode || '-').trim();
        const padHc = (rawHc && rawHc !== '-') ? rawHc.padStart(5, '0') : '-';
        const dispName = (typeof getFacilityDisplayName === 'function')
            ? getFacilityDisplayName(padHc, c.hname || '')
            : (c.hname || padHc);
        if (!facMap.has(padHc)) {
            facMap.set(padHc, makeRow(padHc, dispName));
        }
        const f = facMap.get(padHc);
        const addTo = (row) => {
            row.total++;
            if (c.statusCode !== 'not_due') row.targetEval++;
            if (c.statusCode === 'complete') row.complete++;
            else if (c.statusCode === 'missed') row.missed++;
            else if (c.statusCode === 'refused') row.refused++;
            if (isDtpZeroDose(c)) row.zeroDose++;
            ['dtp1', 'dtp2', 'dtp3', 'dtp4', 'dtp5'].forEach(k => {
                if (c[k] && c[k].isDue) {
                    row.doses[k].t++;
                    if (c[k].given) row.doses[k].a++;
                }
            });
        };
        addTo(f);
        addTo(grand);
    });

    const facRows = Array.from(facMap.values()).sort((a, b) => String(a.hcode).localeCompare(String(b.hcode)));
    window.DTP_FACILITY_SUMMARY_ROWS = facRows;
    window.DTP_FACILITY_SUMMARY_TOTAL = grand;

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

    const renderDataRow = (r, isTotal) => {
        const covPct = fmtPct(r.complete, r.targetEval);
        const bg = isTotal ? '#f1f5f9' : '#ffffff';
        const fw = isTotal ? 'font-weight:700;' : 'font-weight:500;';
        const stickyBg = isTotal ? '#e2e8f0' : '#ffffff';
        return `
            <tr style="background:${bg}; ${fw} border-top:1px solid #e2e8f0; color:#0f172a;">
                <td style="position:sticky; left:0; z-index:2; background:${stickyBg}; padding:8px 12px; border-right:1px solid #e2e8f0; white-space:nowrap;">
                    ${isTotal ? 'รวมทั้งหมด' : `${esc(r.hcode)} : ${esc(r.hname)}`}
                </td>
                <td style="padding:8px 10px; text-align:right;">${r.total.toLocaleString()}</td>
                <td style="padding:8px 10px; text-align:right; color:${r.zeroDose > 0 ? '#991b1b' : '#64748b'}; font-weight:700;">${r.zeroDose.toLocaleString()}</td>
                ${doseCols.map(dc => {
                    const d = r.doses[dc.k];
                    const p = fmtPct(d.a, d.t);
                    return `
                        <td style="padding:8px 7px; text-align:right; color:#64748b; border-left:1px solid #f1f5f9;">${d.t.toLocaleString()}</td>
                        <td style="padding:8px 7px; text-align:right; font-weight:600;">${d.a.toLocaleString()}</td>
                        <td style="padding:8px 7px; text-align:right;">
                            ${d.t > 0 ? `<span style="padding:2px 6px; border-radius:6px; font-size:11.5px; font-weight:700; ${badgeColor(p)}">${p}%</span>` : '<span style="color:#cbd5e1;">-</span>'}
                        </td>
                    `;
                }).join('')}
                <td style="padding:8px 10px; text-align:right; border-left:1px solid #e2e8f0;">${r.complete.toLocaleString()}/${r.targetEval.toLocaleString()}</td>
                <td style="padding:8px 10px; text-align:center;">
                    <span style="padding:3px 8px; border-radius:8px; font-size:12px; font-weight:700; ${badgeColor(covPct)}">${covPct}%</span>
                </td>
            </tr>`;
    };

    container.innerHTML = `
        <div style="background:white; border-radius:12px; box-shadow:0 1px 3px rgba(0,0,0,0.06); border:1px solid #e2e8f0; overflow:hidden;">
            <div style="padding:14px 20px; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:#f8fafc;">
                <div style="font-weight:700; color:#0f172a; font-size:14.5px; display:flex; align-items:center; gap:8px;">
                    <i class="fas fa-hospital-user" style="color:#0F4C81;"></i>
                    <span>สรุปผลการติดตามวัคซีนคอตีบไอกรน แยกสถานพยาบาล (เป้าหมาย / ผลงาน แยกเข็ม)</span>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    <button type="button" onclick="exportDtpFacilitySummaryExcel()" style="background:#10b981; color:#fff; border:none; padding:6px 14px; border-radius:8px; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px;">
                        <i class="fas fa-file-excel"></i> ส่งออก Excel (สรุปรายสถานพยาบาล)
                    </button>
                    <button type="button" onclick="const w=document.getElementById('dtpFacSummaryWrap'); if(w){ const h=w.style.display==='none'; w.style.display=h?'block':'none'; this.innerHTML=h?'<i class=\\'fas fa-chevron-up\\'></i> ซ่อน':'<i class=\\'fas fa-chevron-down\\'></i> แสดง'; }" style="background:#fff; color:#475569; border:1px solid #cbd5e1; padding:6px 12px; border-radius:8px; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:600; cursor:pointer;">
                        <i class="fas fa-chevron-up"></i> ซ่อน
                    </button>
                </div>
            </div>
            <div id="dtpFacSummaryWrap" style="overflow-x:auto;">
                <table style="width:100%; border-collapse:collapse; font-size:12.5px; font-family:'Kanit',sans-serif; white-space:nowrap;">
                    <thead>
                        <tr style="background:#0F4C81; color:#fff; text-align:center;">
                            <th rowspan="2" style="position:sticky; left:0; z-index:3; background:#0F4C81; padding:10px 12px; text-align:left; border-right:1px solid rgba(255,255,255,0.2); min-width:220px;">สถานพยาบาล</th>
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
                        ${facRows.map(r => renderDataRow(r, false)).join('')}
                        ${renderDataRow(grand, true)}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

window.exportDtpFacilitySummaryExcel = function() {
    const rows = window.DTP_FACILITY_SUMMARY_ROWS || [];
    const grand = window.DTP_FACILITY_SUMMARY_TOTAL;
    if (!rows.length || typeof XLSX === 'undefined') {
        if (typeof showAlert === 'function') showAlert('กรุณาประมวลผลข้อมูลก่อนส่งออก', 'warning');
        return;
    }
    const r1 = ['สถานพยาบาล', 'เป้าหมายทั้งหมด', 'Zero Dose',
        'DTP1 (2ด.)', '', '', 'DTP2 (4ด.)', '', '', 'DTP3 (6ด.)', '', '', 'DTP4 (18ด.)', '', '', 'DTP5 (4ปี)', '', '',
        'ครบตามเกณฑ์', 'เป้าหมายประเมิน', 'ความครอบคลุม (%)'];
    const r2 = ['', '', '',
        'เป้า', 'ผลงาน', '%', 'เป้า', 'ผลงาน', '%', 'เป้า', 'ผลงาน', '%', 'เป้า', 'ผลงาน', '%', 'เป้า', 'ผลงาน', '%',
        '', '', ''];
    const merges = [
        { s: { r: 0, c: 0 }, e: { r: 1, c: 0 } },
        { s: { r: 0, c: 1 }, e: { r: 1, c: 1 } },
        { s: { r: 0, c: 2 }, e: { r: 1, c: 2 } },
        { s: { r: 0, c: 3 }, e: { r: 0, c: 5 } },
        { s: { r: 0, c: 6 }, e: { r: 0, c: 8 } },
        { s: { r: 0, c: 9 }, e: { r: 0, c: 11 } },
        { s: { r: 0, c: 12 }, e: { r: 0, c: 14 } },
        { s: { r: 0, c: 15 }, e: { r: 0, c: 17 } },
        { s: { r: 0, c: 18 }, e: { r: 1, c: 18 } },
        { s: { r: 0, c: 19 }, e: { r: 1, c: 19 } },
        { s: { r: 0, c: 20 }, e: { r: 1, c: 20 } }
    ];
    const fmt = (a, t) => t > 0 ? parseFloat(((a / t) * 100).toFixed(1)) : 0;
    const toLine = (r, isTot) => [
        isTot ? 'รวมทั้งหมด' : `${r.hcode} : ${r.hname}`,
        r.total,
        r.zeroDose,
        r.doses.dtp1.t, r.doses.dtp1.a, fmt(r.doses.dtp1.a, r.doses.dtp1.t),
        r.doses.dtp2.t, r.doses.dtp2.a, fmt(r.doses.dtp2.a, r.doses.dtp2.t),
        r.doses.dtp3.t, r.doses.dtp3.a, fmt(r.doses.dtp3.a, r.doses.dtp3.t),
        r.doses.dtp4.t, r.doses.dtp4.a, fmt(r.doses.dtp4.a, r.doses.dtp4.t),
        r.doses.dtp5.t, r.doses.dtp5.a, fmt(r.doses.dtp5.a, r.doses.dtp5.t),
        r.complete,
        r.targetEval,
        fmt(r.complete, r.targetEval)
    ];
    const aoa = [r1, r2, ...rows.map(r => toLine(r, false))];
    if (grand) aoa.push(toLine(grand, true));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!merges'] = merges;
    XLSX.utils.book_append_sheet(wb, ws, 'สรุปDTPรายสถานพยาบาล');
    XLSX.writeFile(wb, `สรุปผลการติดตามวัคซีนคอตีบไอกรน_แยกสถานพยาบาล_${new Date().toISOString().slice(0, 10)}.xlsx`);
};

// ฟังก์ชันควบคุมตัวกรองเข็มที่ขาดแบบหลายเข็ม (Multi-select DTP Missed Doses)
window.toggleDtpMissedDoseMenu = function(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById('dtpMissedDoseMenu');
    if (!menu) return;
    const isShowing = menu.style.display === 'block';
    menu.style.display = isShowing ? 'none' : 'block';
};

window.handleDtpMissedAllChange = function(allChk) {
    const chks = document.querySelectorAll('.dtp-missed-chk');
    chks.forEach(c => c.checked = false);
    updateDtpMissedLabelAndFilter();
};

window.handleDtpMissedItemChange = function() {
    const chks = document.querySelectorAll('.dtp-missed-chk:checked');
    const allChk = document.getElementById('dtpMissedAllChk');
    if (chks.length === 0) {
        if (allChk) allChk.checked = true;
    } else {
        if (allChk) allChk.checked = false;
    }
    updateDtpMissedLabelAndFilter();
};

window.quickFilterDtpMissed = function(doseCode) {
    const allChk = document.getElementById('dtpMissedAllChk');
    const targetChk = document.querySelector(`.dtp-missed-chk[value="${doseCode}"]`);
    if (!targetChk) return;
    
    // Toggle เข็มที่เลือก
    targetChk.checked = !targetChk.checked;
    const anyChecked = document.querySelectorAll('.dtp-missed-chk:checked').length > 0;
    if (allChk) allChk.checked = !anyChecked;
    updateDtpMissedLabelAndFilter();
};

window.getDtpSelectedMissedDoses = function() {
    const allChk = document.getElementById('dtpMissedAllChk');
    if (allChk && allChk.checked) return [];
    const chks = document.querySelectorAll('.dtp-missed-chk:checked');
    return Array.from(chks).map(c => c.value);
};

function updateDtpMissedLabelAndFilter() {
    const selected = (typeof window.getDtpSelectedMissedDoses === 'function') ? window.getDtpSelectedMissedDoses() : [];
    const label = document.getElementById('dtpMissedDoseLabel');
    if (label) {
        if (selected.length === 0) {
            label.textContent = '-- ทุกเข็ม --';
            label.style.color = '#0f172a';
            label.style.fontWeight = '500';
        } else if (selected.length <= 2) {
            label.textContent = selected.join(', ');
            label.style.color = '#dc2626';
            label.style.fontWeight = '700';
        } else {
            label.textContent = `เลือก ${selected.length} เข็ม (${selected.join(', ')})`;
            label.style.color = '#dc2626';
            label.style.fontWeight = '700';
        }
    }
    filterAndDisplayDtpTable();
}

// ปิดเมนูเมื่อคลิกพื้นที่อื่น
document.addEventListener('click', function(e) {
    const grp = document.getElementById('dtpMissedDoseGroup');
    const menu = document.getElementById('dtpMissedDoseMenu');
    if (menu && menu.style.display === 'block') {
        if (!grp || !grp.contains(e.target)) {
            menu.style.display = 'none';
        }
    }
});

function filterAndDisplayDtpTable() {
    const statusVal = document.getElementById('dtpStatus') ? document.getElementById('dtpStatus').value : 'missed';
    const villageVal = document.getElementById('dtpVillage') ? document.getElementById('dtpVillage').value : 'ทั้งหมด';
    const schoolVal = document.getElementById('dtpSchool') ? document.getElementById('dtpSchool').value : 'ทั้งหมด';
    const searchVal = document.getElementById('dtpSearch') ? document.getElementById('dtpSearch').value.toLowerCase().trim() : '';

    // กรองตามเข็มที่ขาด (รองรับการเลือกมากกว่า 1 เข็ม)
    const selectedMissedDoses = (typeof window.getDtpSelectedMissedDoses === 'function') 
        ? window.getDtpSelectedMissedDoses() 
        : [];
    const legacyMissedVal = document.getElementById('dtpMissedDose') ? document.getElementById('dtpMissedDose').value : 'ทั้งหมด';

    window.DTP_FILTERED_CHILDREN = window.DTP_RAW_CHILDREN.filter(c => {
        // กรองตามหมู่บ้าน
        if (villageVal !== 'ทั้งหมด') {
            const rowMoo = String(c.village || '').trim();
            if (rowMoo !== villageVal) return false;
        }

        // กรองตามสถานะ
        if (statusVal !== 'ทั้งหมด') {
            if (c.statusCode !== statusVal) return false;
        }

        // กรองตามโรงเรียน / ศพด.
        if (schoolVal !== 'ทั้งหมด') {
            const rowSchool = String(c.school || '').trim();
            if (schoolVal === 'unassigned') {
                if (rowSchool && rowSchool !== '-' && rowSchool !== '0' && rowSchool !== 'ไม่ระบุ') return false;
            } else {
                if (rowSchool !== schoolVal) return false;
            }
        }

        // กรองตามเข็มที่ขาด (เลือกได้มากกว่า 1 เข็ม + รองรับ ZERO_DOSE)
        if (selectedMissedDoses.length > 0) {
            const matched = selectedMissedDoses.some(d => d === 'ZERO_DOSE' ? isDtpZeroDose(c) : (c.missedDoses && c.missedDoses.includes(d)));
            if (!matched) return false;
        } else if (legacyMissedVal && legacyMissedVal !== 'ทั้งหมด') {
            if (!c.missedDoses || !c.missedDoses.includes(legacyMissedVal)) return false;
        }

        // กรองคำค้นหา
        if (searchVal) {
            const apptThaiSearch = (c.appointDate && typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.appointDate) : (c.appointDate || '');
            const rowText = `${c.cid || ''} ${c.hn || ''} ${c.fullname || ''} ${c.school || ''} ${c.phone || ''} ${c.village || ''} ${c.subdistrict || ''} ${c.appointDate || ''} ${apptThaiSearch}`.toLowerCase();
            if (!rowText.includes(searchVal)) return false;
        }

        return true;
    });

    window.DTP_CURRENT_PAGE = 1;
    renderDtpTargetTable();
}

function renderDtpTargetTable() {
    const tbody = document.getElementById('dtpTableBody');
    const badgeCount = document.getElementById('dtpTableCountBadge');
    const paginationEl = document.getElementById('dtpPagination');
    if (!tbody) return;

    if (badgeCount) badgeCount.textContent = `${window.DTP_FILTERED_CHILDREN.length} คน`;

    if (window.DTP_FILTERED_CHILDREN.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="19" style="text-align:center; padding:40px 20px; color:#64748b;">
                    <div style="font-size:36px; margin-bottom:10px; color:#cbd5e1;"><i class="fas fa-folder-open"></i></div>
                    <div style="font-size:15px; font-weight:600; color:#334155;">ไม่พบข้อมูลเด็กที่ตรงตามเงื่อนไขการค้นหา</div>
                    <div style="font-size:13px; color:#94a3b8; margin-top:4px;">(ลองเปลี่ยนตัวกรองสถานะ หรือเปลี่ยนสถานพยาบาล/หมู่บ้าน)</div>
                </td>
            </tr>
        `;
        if (paginationEl) paginationEl.innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(window.DTP_FILTERED_CHILDREN.length / window.DTP_PAGE_SIZE);
    const startIdx = (window.DTP_CURRENT_PAGE - 1) * window.DTP_PAGE_SIZE;
    const pageItems = window.DTP_FILTERED_CHILDREN.slice(startIdx, startIdx + window.DTP_PAGE_SIZE);

    const renderDoseCell = (doseObj) => {
        if (!doseObj) return '<span style="color:#cbd5e1;">-</span>';
        if (doseObj.given) {
            const dStr = (typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(doseObj.date) : doseObj.date;
            return `<div style="color:#059669; font-weight:600; font-size:11.5px; display:inline-flex; align-items:center; gap:2px;"><i class="fas fa-check-circle"></i> ${esc(dStr || 'ได้รับ')}</div>`;
        }
        if (!doseObj.isDue) {
            return '<span style="color:#94a3b8; font-size:11px;">ยังไม่ถึงเกณฑ์</span>';
        }
        return '<span style="background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; padding:2px 6px; border-radius:4px; font-size:11px; font-weight:700; white-space:nowrap; display:inline-flex; align-items:center; gap:2px;"><i class="fas fa-times-circle"></i> ขาดเข็มนี้</span>';
    };

    const getStatusBadge = (c) => {
        if (c.statusCode === 'missed') {
            return '<span style="background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:700; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-exclamation-triangle"></i> ขาดวัคซีนคอตีบ</span>';
        }
        if (c.statusCode === 'complete') {
            return '<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-check-circle"></i> ครบตามเกณฑ์</span>';
        }
        if (c.statusCode === 'refused') {
            return '<span style="background:#fef3c7; color:#b45309; border:1px solid #fde68a; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-hand-paper"></i> ปฏิเสธวัคซีน</span>';
        }
        return '<span style="background:#f1f5f9; color:#475569; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-hourglass-start"></i> ยังไม่ถึงเกณฑ์ (< 2 ด.)</span>';
    };

    tbody.innerHTML = pageItems.map((c, idx) => {
        const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(c.hcode, c.hname) : (c.hname || c.hcode);
        const dobStr = (typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.birthDate) : c.birthDate;
        const typeBadge = Number(c.type) === 4 ? 
            '<span style="background:#fef3c7; color:#b45309; padding:2px 6px; border-radius:4px; font-size:11px;">Type 4 (นอกเขต)</span>' : 
            `<span style="background:#e0e7ff; color:#4338ca; padding:2px 6px; border-radius:4px; font-size:11px;">Type ${esc(c.type)}</span>`;

        const rowKey = String(c.cid || c.hn || c.id || '').trim();
        window.DTP_SELECTED_CIDS = window.DTP_SELECTED_CIDS || new Set();
        const isRowChecked = rowKey && window.DTP_SELECTED_CIDS.has(rowKey);

        // Render missed doses badges
        let missedBadges = '<span style="color:#059669; font-size:11px;"><i class="fas fa-check"></i> ไม่มีค้างฉีด</span>';
        if (c.missedDoses && c.missedDoses.length > 0) {
            missedBadges = c.missedDoses.map(m => `<span style="background:#dc2626; color:white; padding:2px 6px; border-radius:4px; font-size:10.5px; font-weight:700; margin-right:3px; display:inline-block;">${esc(m)}</span>`).join('');
        }

        // Render appointment date badge (if available)
        const apptDateStr = c.appointDate ? ((typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.appointDate) : c.appointDate) : '';
        const apptInlineBadge = apptDateStr ?
            `<div style="margin-top:3px;"><span style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; padding:1px 6px; border-radius:4px; font-size:10.5px; font-weight:600; display:inline-flex; align-items:center; gap:3px; white-space:nowrap;" title="${esc(c.appointVac ? 'วันนัด: ' + apptDateStr + ' (' + c.appointVac + ')' : 'วันนัด: ' + apptDateStr)}"><i class="far fa-calendar-check" style="font-size:9.5px;"></i> นัด: ${esc(apptDateStr)}</span></div>` : '';
        const apptCellHtml = apptDateStr ?
            `<div style="display:inline-flex; flex-direction:column; align-items:center; gap:2px;">
                <span style="background:#e0f2fe; color:#0369a1; border:1px solid #7dd3fc; padding:3px 8px; border-radius:6px; font-size:11.5px; font-weight:700; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;">
                    <i class="far fa-calendar-alt" style="font-size:10.5px;"></i> ${esc(apptDateStr)}
                </span>
                ${c.appointVac ? `<span style="font-size:10.5px; color:#475569; max-width:150px; white-space:normal; line-height:1.25;" title="${esc(c.appointVac)}">${esc(c.appointVac)}</span>` : ''}
            </div>` :
            '<span style="color:#cbd5e1; font-size:12px;">-</span>';

        const phoneBtn = (c.phone && c.phone !== '-' && c.phone.trim() !== '') ? 
            `<a href="tel:${esc(c.phone)}" class="action-btn" style="background:#dcfce7; color:#15803d; border:none; width:28px; height:28px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; text-decoration:none; margin-right:3px;" title="โทร: ${esc(c.phone)}"><i class="fas fa-phone-alt" style="font-size:11px;"></i></a>` : '';

        return `
            <tr style="border-bottom:1px solid #f1f5f9; transition:background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                <td style="padding:10px 8px; text-align:center;">
                    <input type="checkbox" class="dtp-row-chk" data-key="${esc(rowKey)}" ${isRowChecked ? 'checked' : ''} onchange="toggleDtpRowCheck('${esc(rowKey)}', this.checked)" style="width:15px; height:15px; accent-color:#0284c7; cursor:pointer;">
                </td>
                <td style="padding:10px 10px; text-align:center; color:#94a3b8; font-size:12px;">${startIdx + idx + 1}</td>
                <td style="padding:10px 12px;">
                    <div style="font-weight:600; color:#1e293b; font-size:12px;">${esc(c.cid || '-')}</div>
                    <div style="font-size:11px; color:#64748b;">HN: ${esc(c.hn || '-')}</div>
                </td>
                <td style="padding:10px 12px;">
                    <div style="font-weight:600; color:#0f172a; font-size:13px;">${esc(c.fullname)}</div>
                    ${apptInlineBadge}
                </td>
                <td style="padding:10px 12px; font-size:12px; color:#334155; white-space:nowrap;">
                    ${esc(dobStr)}
                </td>
                <td style="padding:10px 12px; font-size:12px; color:#334155; white-space:nowrap;">
                    <strong>${esc(c.age)}</strong>
                </td>
                <td style="padding:10px 12px; white-space:nowrap;">
                    ${typeBadge}
                </td>
                <td style="padding:10px 12px; font-size:12px; color:#334155;">
                    <div style="font-weight:500;">${esc(facName)}</div>
                    <div style="font-size:11px; color:#94a3b8;">(${esc(c.hcode)})</div>
                </td>
                <td style="padding:10px 12px; font-size:12px; color:#475569;">
                    <div>${esc(c.houseNumber ? 'บ.' + c.houseNumber : '')} ${esc(c.village ? 'ม.' + c.village : '')} ${esc(c.subdistrict ? 'ต.' + c.subdistrict : '')}</div>
                    ${c.phone && c.phone !== '-' ? `<div style="font-size:11px; color:#0284c7;"><i class="fas fa-phone-alt" style="font-size:9px;"></i> ${esc(c.phone)}</div>` : ''}
                    ${c.asm && c.asm !== '-' && c.asm !== '0' ? `<div style="font-size:11px; color:#059669; margin-top:2px;"><i class="fas fa-user-nurse" style="font-size:9px;"></i> อสม: ${esc(c.asm)}</div>` : ''}
                </td>
                <td style="padding:10px 12px; font-size:12px; vertical-align:middle; white-space:nowrap;">
                    ${(c.school && c.school !== '-' && c.school !== 'ไม่ระบุ') ? `
                        <div style="display:inline-flex; align-items:center; gap:6px; background:#f5f5f5; border:1px solid #bfdbfe; color:#1e40af; padding:4px 9px; border-radius:6px; font-weight:600; font-size:12px;">
                            <i class="fas fa-school" style="color:#2563eb; font-size:11px;"></i>
                            <span>${esc(c.school)}</span>
                        </div>
                    ` : `
                        <span style="color:#cbd5e1; font-size:13px;">-</span>
                    `}
                </td>
                <td style="padding:8px 8px; text-align:center; background:#fef2f2;">
                    ${renderDoseCell(c.dtp1)}
                </td>
                <td style="padding:8px 8px; text-align:center; background:#fff7ed;">
                    ${renderDoseCell(c.dtp2)}
                </td>
                <td style="padding:8px 8px; text-align:center; background:#fefce8;">
                    ${renderDoseCell(c.dtp3)}
                </td>
                <td style="padding:8px 8px; text-align:center; background:#faf5ff;">
                    ${renderDoseCell(c.dtp4)}
                </td>
                <td style="padding:8px 8px; text-align:center; background:#f0f9ff;">
                    ${renderDoseCell(c.dtp5)}
                </td>
                <td style="padding:10px 12px; text-align:center; white-space:nowrap;">
                    ${missedBadges}
                </td>
                <td style="padding:10px 12px; text-align:center; background:#f0f9ff;">
                    ${apptCellHtml}
                </td>
                <td style="padding:10px 12px; text-align:center;">
                    ${getStatusBadge(c)}
                </td>
                <td style="padding:10px 12px; text-align:center; white-space:nowrap;">
                    ${phoneBtn}
                    <button class="action-btn" style="background:#e0f2fe; color:#0369a1; border:none; width:28px; height:28px; border-radius:6px; cursor:pointer; margin-right:3px;" title="ดูประวัติวัคซีน" onclick="viewDtpChildDetail('${esc(c.cid || c.hn)}')">
                        <i class="fas fa-eye" style="font-size:11px;"></i>
                    </button>
                    <button class="action-btn" style="background:#fee2e2; color:#dc2626; border:none; width:28px; height:28px; border-radius:6px; cursor:pointer;" title="พิมพ์ใบนัดติดตามคอตีบ" onclick="openDtpPrintModalForChild('${esc(c.cid || c.hn)}')">
                        <i class="fas fa-print" style="font-size:11px;"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    // Render pagination
    if (paginationEl) {
        paginationEl.innerHTML = `
            <div>แสดง ${startIdx + 1} ถึง ${Math.min(startIdx + window.DTP_PAGE_SIZE, window.DTP_FILTERED_CHILDREN.length)} จากทั้งหมด ${window.DTP_FILTERED_CHILDREN.length} คน (หน้า ${window.DTP_CURRENT_PAGE}/${totalPages || 1})</div>
            <div style="display:flex; gap:6px;">
                <button class="btn" style="padding:4px 10px; font-size:12px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer;" ${window.DTP_CURRENT_PAGE <= 1 ? 'disabled' : ''} onclick="changeDtpPage(${window.DTP_CURRENT_PAGE - 1})">ก่อนหน้า</button>
                <button class="btn" style="padding:4px 10px; font-size:12px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer;" ${window.DTP_CURRENT_PAGE >= totalPages ? 'disabled' : ''} onclick="changeDtpPage(${window.DTP_CURRENT_PAGE + 1})">ถัดไป</button>
            </div>
        `;
    }
}

function changeDtpPage(newPage) {
    const totalPages = Math.ceil(window.DTP_FILTERED_CHILDREN.length / window.DTP_PAGE_SIZE);
    if (newPage >= 1 && newPage <= totalPages) {
        window.DTP_CURRENT_PAGE = newPage;
        renderDtpTargetTable();
    }
}

window.DTP_SELECTED_CIDS = window.DTP_SELECTED_CIDS || new Set();

window.updateDtpSelectedCount = function() {
    const el = document.getElementById('dtpSelectedCount');
    if (el) el.textContent = String((window.DTP_SELECTED_CIDS || new Set()).size);
};

window.toggleDtpRowCheck = function(key, checked) {
    if (!key) return;
    window.DTP_SELECTED_CIDS = window.DTP_SELECTED_CIDS || new Set();
    if (checked) window.DTP_SELECTED_CIDS.add(key);
    else window.DTP_SELECTED_CIDS.delete(key);
    updateDtpSelectedCount();
};

window.toggleDtpSelectAll = function(checked) {
    window.DTP_SELECTED_CIDS = window.DTP_SELECTED_CIDS || new Set();
    document.querySelectorAll('.dtp-row-chk').forEach(chk => {
        chk.checked = checked;
        const k = chk.getAttribute('data-key');
        if (k) {
            if (checked) window.DTP_SELECTED_CIDS.add(k);
            else window.DTP_SELECTED_CIDS.delete(k);
        }
    });
    updateDtpSelectedCount();
};

window.openDtpBatchPrintSelected = function() {
    window.DTP_SELECTED_CIDS = window.DTP_SELECTED_CIDS || new Set();
    const selectedChildren = (window.DTP_FILTERED_CHILDREN || []).filter(c => {
        const k = String(c.cid || c.hn || c.id || '').trim();
        return k && window.DTP_SELECTED_CIDS.has(k);
    });
    if (selectedChildren.length === 0) {
        return Swal.fire('แจ้งเตือน', 'กรุณาติ๊กเลือกเด็กในตารางที่ต้องการนัดหมายอย่างน้อย 1 คน', 'warning');
    }
    if (selectedChildren.length === 1) {
        const c = selectedChildren[0];
        return openDtpPrintModalForChild(c.cid || c.hn || c.id);
    }

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowISO = tomorrow.toISOString().split('T')[0];
    const tomorrowThai = (typeof formatIsoDateToThai === 'function') ? formatIsoDateToThai(tomorrowISO) : tomorrowISO;

    const slipList = selectedChildren.map(child => {
        const missedList = (child.missedDoses && child.missedDoses.length > 0) ? child.missedDoses : ['DTP'];
        const missedCodesStr = missedList.join(', ');
        const vacName = (typeof lookupThaiVaccineName === 'function' ? lookupThaiVaccineName(missedList[0]) : '') || ('วัคซีนคอตีบ (' + missedList[0] + ')');
        const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(child.hcode, child.hname || 'คลินิกเด็กดี') : (child.hname || 'คลินิกเด็กดี');
        return {
            hcode: child.hcode || '',
            facilityName: facName,
            hn: child.hn || '-',
            fullname: child.fullname || '-',
            dob: child.birthDate || '-',
            age: child.age || '-',
            houseNumber: child.houseNumber || '-',
            village: child.village || '-',
            phone: child.phone || '-',
            apptDate: tomorrowThai,
            vacCode: missedCodesStr,
            vacName: vacName,
            cid: child.cid || child.hn || ''
        };
    });

    if (typeof openBatchPrintMiniSlipsModal === 'function') {
        openBatchPrintMiniSlipsModal(slipList);
        const newDateInp = document.getElementById('batchNewApptDate');
        if (newDateInp) {
            newDateInp.value = tomorrowISO;
            if (typeof onBatchNewDateChange === 'function') onBatchNewDateChange();
        }
        const saveChk = document.getElementById('batchSaveToApptChk');
        if (saveChk) saveChk.checked = true;
    }
};

window.openDtpPrintModalForChild = function(cidOrHn) {
    if (!cidOrHn) return;
    const child = (window.DTP_FILTERED_CHILDREN || []).find(x => x.cid === cidOrHn || x.hn === cidOrHn || x.id === cidOrHn);
    if (child && typeof ensureMiniSlipModal === 'function') {
        const missedList = (child.missedDoses && child.missedDoses.length > 0) ? child.missedDoses : ['DTP'];
        const missedCodesStr = missedList.join(', ');
        const firstMissed = missedList[0];
        const vacName = lookupThaiVaccineName(firstMissed) || ('วัคซีนคอตีบ (' + firstMissed + ') - เร่งรัดติดตาม');
        
        ensureMiniSlipModal();
        const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(child.hcode, child.hname || 'คลินิกเด็กดี') : (child.hname || 'คลินิกเด็กดี');
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowISO = tomorrow.toISOString().split('T')[0];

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
            apptDate: (typeof formatIsoDateToThai === 'function') ? formatIsoDateToThai(tomorrowISO) : 'ใบนัดด่วน(พื้นที่ระบาด)',
            vacCode: missedCodesStr,
            vacName: vacName,
            cid: child.cid || cidOrHn
        };
        const dateInp = document.getElementById('slipNewApptDate');
        if (dateInp) dateInp.value = tomorrowISO;
        const saveChk = document.getElementById('slipSaveToApptChk');
        if (saveChk) saveChk.checked = true;
        if (typeof syncSlipVaccineCheckboxes === 'function') syncSlipVaccineCheckboxes(missedCodesStr);
        if (typeof onSlipSettingChange === 'function') onSlipSettingChange();
        const m = document.getElementById('miniSlipModal');
        if (m) m.classList.add('active');
        return;
    }
    if (typeof openSlipForChildFromDetail === 'function') {
        openSlipForChildFromDetail(cidOrHn);
    }
};

function viewDtpChildDetail(cidOrHn) {
    if (!cidOrHn) return;
    if (typeof window.viewChild === 'function') {
        window.viewChild(cidOrHn);
    } else if (typeof viewChild === 'function') {
        viewChild(cidOrHn);
    } else if (typeof window.viewChildFromMap === 'function') {
        window.viewChildFromMap(cidOrHn);
    } else {
        const c = window.DTP_RAW_CHILDREN.find(x => x.cid === cidOrHn || x.hn === cidOrHn);
        if (!c) return;
        const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(c.hcode, c.hname) : (c.hname || c.hcode);
        Swal.fire({
            title: c.fullname,
            html: `
                <div style="text-align:left; font-family:Kanit; font-size:13px; line-height:1.6;">
                    <p><strong>CID:</strong> ${esc(c.cid)} | <strong>HN:</strong> ${esc(c.hn)}</p>
                    <p><strong>วันเกิด:</strong> ${esc(c.birthDate)} | <strong>อายุ:</strong> ${esc(c.age)}</p>
                    <p><strong>สถานพยาบาล:</strong> ${esc(facName)} (${esc(c.hcode)})</p>
                    <p><strong>ที่อยู่:</strong> บ.${esc(c.houseNumber)} ม.${esc(c.village)} ต.${esc(c.subdistrict)} | โทร: ${esc(c.phone)}</p>
                    <hr style="margin:8px 0; border:none; border-top:1px solid #e2e8f0;">
                    <p><strong>DTP1 (2ด.):</strong> ${c.dtp1 && c.dtp1.given ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.dtp1.date) + '</span>' : (c.dtp1 && c.dtp1.isDue ? '<span style="color:#dc2626; font-weight:700;">ขาดเข็มนี้</span>' : 'ยังไม่ถึงเกณฑ์')}</p>
                    <p><strong>DTP2 (4ด.):</strong> ${c.dtp2 && c.dtp2.given ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.dtp2.date) + '</span>' : (c.dtp2 && c.dtp2.isDue ? '<span style="color:#dc2626; font-weight:700;">ขาดเข็มนี้</span>' : 'ยังไม่ถึงเกณฑ์')}</p>
                    <p><strong>DTP3 (6ด.):</strong> ${c.dtp3 && c.dtp3.given ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.dtp3.date) + '</span>' : (c.dtp3 && c.dtp3.isDue ? '<span style="color:#dc2626; font-weight:700;">ขาดเข็มนี้</span>' : 'ยังไม่ถึงเกณฑ์')}</p>
                    <p><strong>DTP4 (18ด.):</strong> ${c.dtp4 && c.dtp4.given ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.dtp4.date) + '</span>' : (c.dtp4 && c.dtp4.isDue ? '<span style="color:#dc2626; font-weight:700;">ขาดเข็มนี้</span>' : 'ยังไม่ถึงเกณฑ์')}</p>
                    <p><strong>DTP5 (4ปี):</strong> ${c.dtp5 && c.dtp5.given ? '<span style="color:#059669;">ได้รับแล้ว: ' + esc(c.dtp5.date) + '</span>' : (c.dtp5 && c.dtp5.isDue ? '<span style="color:#dc2626; font-weight:700;">ขาดเข็มนี้</span>' : 'ยังไม่ถึงเกณฑ์')}</p>
                    ${c.appointDate ? '<p><strong>วันนัดหมาย:</strong> <span style="color:#0369a1; font-weight:700;">' + esc((typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.appointDate) : c.appointDate) + '</span>' + (c.appointVac ? ' (' + esc(c.appointVac) + ')' : '') + '</p>' : ''}
                    <p><strong>สถานะประเมิน:</strong> <strong>${esc(c.status)}</strong></p>
                </div>
            `,
            confirmButtonText: 'ปิด',
            confirmButtonColor: '#dc2626'
        });
    }
}

function exportDtpExcel() {
    if (!window.DTP_FILTERED_CHILDREN || window.DTP_FILTERED_CHILDREN.length === 0) {
        Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับส่งออก Excel ตามเงื่อนไขตัวกรอง', 'info');
        return;
    }

    try {
        showLoading('กำลังสร้างไฟล์ Excel วัคซีนคอตีบ...');

        // Deduplicate rows by primary key = hcode, CID
        const seen = new Set();
        const uniqueChildren = [];
        window.DTP_FILTERED_CHILDREN.forEach(c => {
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
            ['รายงานตรวจสอบและเร่งรัดติดตามเด็กขาดวัคซีนคอตีบ (Diphtheria Outbreak Response)'],
            ['พื้นที่ระบาดโรคคอตีบ อำเภอเทพา จังหวัดสงขลา | ตามเกณฑ์สร้างเสริมภูมิคุ้มกันโรค สธ. ปี 2569'],
            [`วันที่ออกรายงาน: ${thaiDateStr} | จำนวนเด็กในรายงาน: ${uniqueChildren.length} คน`],
            [],
            [
                '#', 'รหัสสถานพยาบาล', 'สถานพยาบาล', 'เลขประจำตัวประชาชน (CID)', 'HN', 'ชื่อ-สกุล',
                'โรงเรียน / ศพด.', 'ว/ด/ปเกิด', 'อายุปัจจุบัน', 'อายุ (เดือน)', 'ประเภทเด็ก', 'บ้านเลขที่', 'หมู่ที่',
                'ตำบล', 'เบอร์โทรศัพท์', 'อสม.ผู้รับผิดชอบ', 'DTP1 (2ด.)', 'DTP2 (4ด.)', 'DTP3 (6ด.)', 'DTP4 (18ด.)',
                'DTP5 (4ปี)', 'เข็มที่ขาด/ต้องฉีดเร่งรัด', 'วันนัดหมาย', 'สถานะการประเมิน'
            ]
        ];

        uniqueChildren.forEach((c, idx) => {
            const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(c.hcode, c.hname) : (c.hname || c.hcode);
            const missedStr = (c.missedDoses && c.missedDoses.length > 0) ? c.missedDoses.join(', ') : 'ครบ';
            const apptExcelStr = c.appointDate ? (((typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.appointDate) : c.appointDate) + (c.appointVac ? ' (' + c.appointVac + ')' : '')) : '-';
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
                c.ageMonths !== undefined ? c.ageMonths : '',
                c.typeLabel || '',
                c.houseNumber || '',
                c.village || '',
                c.subdistrict || '',
                c.phone || '',
                c.asm && c.asm !== '-' ? c.asm : 'ไม่ระบุ',
                c.dtp1 && c.dtp1.given ? c.dtp1.date : (c.dtp1 && c.dtp1.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                c.dtp2 && c.dtp2.given ? c.dtp2.date : (c.dtp2 && c.dtp2.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                c.dtp3 && c.dtp3.given ? c.dtp3.date : (c.dtp3 && c.dtp3.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                c.dtp4 && c.dtp4.given ? c.dtp4.date : (c.dtp4 && c.dtp4.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                c.dtp5 && c.dtp5.given ? c.dtp5.date : (c.dtp5 && c.dtp5.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                missedStr,
                apptExcelStr,
                c.status || ''
            ]);
        });

        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 23 } },
            { s: { r: 1, c: 0 }, e: { r: 1, c: 23 } },
            { s: { r: 2, c: 0 }, e: { r: 2, c: 23 } }
        ];
        ws['!cols'] = [
            { wch: 6 },   // #
            { wch: 14 },  // รหัสสถานพยาบาล
            { wch: 28 },  // สถานพยาบาล
            { wch: 20 },  // CID
            { wch: 14 },  // HN
            { wch: 26 },  // ชื่อ-สกุล
            { wch: 24 },  // โรงเรียน / ศพด.
            { wch: 14 },  // วันเกิด
            { wch: 14 },  // อายุ
            { wch: 10 },  // อายุ (ด.)
            { wch: 18 },  // ประเภท
            { wch: 10 },  // บ้านเลขที่
            { wch: 8 },   // หมู่
            { wch: 16 },  // ตำบล
            { wch: 16 },  // โทรศัพท์
            { wch: 22 },  // อสม.ผู้รับผิดชอบ
            { wch: 14 },  // DTP1
            { wch: 14 },  // DTP2
            { wch: 14 },  // DTP3
            { wch: 14 },  // DTP4
            { wch: 14 },  // DTP5
            { wch: 22 },  // เข็มที่ขาด
            { wch: 22 },  // วันนัดหมาย
            { wch: 26 }   // สถานะประเมิน
        ];

        XLSX.utils.book_append_sheet(wb, ws, 'เด็กขาดวัคซีนคอตีบ');
        const schoolFilterVal = document.getElementById('dtpSchool') ? document.getElementById('dtpSchool').value : 'ทั้งหมด';
        const schoolSuffix = (schoolFilterVal && schoolFilterVal !== 'ทั้งหมด' && schoolFilterVal !== 'unassigned') ? '_' + schoolFilterVal.replace(/[/\\?%*:|"<>]/g, '') : '';
        const fileName = 'รายงานเด็กขาดวัคซีนคอตีบ' + schoolSuffix + '_พื้นที่ระบาดเทพา_' + today.toISOString().slice(0, 10) + '.xlsx';
        XLSX.writeFile(wb, fileName);

        hideLoading();
        Swal.fire({
            icon: 'success',
            title: 'ส่งออกไฟล์ Excel สำเร็จ!',
            html: `<div style="font-family:Kanit; font-size:14px;"><p>ไฟล์: <strong>${esc(fileName)}</strong></p><p style="color:#64748b; font-size:13px; margin-top:8px;">จำนวนเด็กในรายงาน ${uniqueChildren.length} คน</p></div>`,
            timer: 3000,
            showConfirmButton: false
        });
    } catch (err) {
        console.error('exportDtpExcel error:', err);
        hideLoading();
        Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
}




function printDtpOutreachSheet() {
    if (!window.DTP_FILTERED_CHILDREN || window.DTP_FILTERED_CHILDREN.length === 0) {
        Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับพิมพ์ใบติดตามลงพื้นที่', 'info');
        return;
    }

    const today = new Date();
    const thaiDateStr = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear() + 543}`;
    const villageVal = document.getElementById('dtpVillage') ? document.getElementById('dtpVillage').value : 'ทั้งหมด';
    const villageText = villageVal !== 'ทั้งหมด' ? `หมู่ที่ ${villageVal}` : 'ทุกหมู่บ้าน';

    const printWin = window.open('', '_blank');
    if (!printWin) {
        Swal.fire('แจ้งเตือน', 'กรุณาอนุญาตป๊อปอัป (Popup) เพื่อเปิดหน้าพิมพ์เอกสาร', 'warning');
        return;
    }

    const rowsHtml = window.DTP_FILTERED_CHILDREN.map((c, idx) => {
        const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(c.hcode, c.hname) : (c.hname || c.hcode);
        const missedStr = (c.missedDoses && c.missedDoses.length > 0) ? c.missedDoses.join(', ') : 'ครบ';
        const vhvName = (c.asm && c.asm !== '-' && c.asm !== '0') ? c.asm : '-';
        return `
            <tr>
                <td style="text-align:center; padding:6px 4px; border:1px solid #333;">${idx + 1}</td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:11px;">
                    <strong>${esc(c.fullname)}</strong><br>
                    CID: ${esc(c.cid || '-')}<br>
                    HN: ${esc(c.hn || '-')}
                </td>
                <td style="text-align:center; padding:6px 4px; border:1px solid #333; font-size:11px;">${esc(c.age)}</td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:11px;">
                    บ.${esc(c.houseNumber || '-')} ม.${esc(c.village || '-')} ต.${esc(c.subdistrict || '-')}<br>
                    ${c.school && c.school !== '-' ? '<span style="color:#1d4ed8; font-weight:600;"><i class="fas fa-school"></i> ' + esc(c.school) + '</span><br>' : ''}
                    โทร: <strong>${esc(c.phone || '-')}</strong>
                </td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:11px; text-align:center;">
                    <strong>${esc(vhvName)}</strong>
                </td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:11px;">
                    ${esc(facName)}
                </td>
                <td style="text-align:center; padding:6px 4px; border:1px solid #333; font-size:11px; font-weight:700; color:#b91c1c;">
                    ${esc(missedStr)}
                </td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:10px; line-height:1.4;">
                    [ &nbsp; ] ฉีดแล้วที่อื่น ระบุ:............<br>
                    [ &nbsp; ] นัดมาฉีด รพ./รพ.สต.<br>
                    [ &nbsp; ] ปฏิเสธวัคซีน เหตุผล:...........<br>
                    [ &nbsp; ] ย้ายที่อยู่ / ติดตามไม่ได้
                </td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:10px;">
                    ${c.appointDate ? '<div style="color:#0369a1; font-weight:700; margin-bottom:3px;">นัดเดิม: ' + esc((typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.appointDate) : c.appointDate) + '</div>' : ''}
                    วันนัด: ......./......./.......
                </td>
                <td style="padding:6px 6px; border:1px solid #333; font-size:10px;">
                    ..................................
                </td>
            </tr>
        `;
    }).join('');

    printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <title>แบบฟอร์มติดตามเด็กขาดวัคซีนคอตีบไอกรนในพื้นที่(เคาะประตูบ้าน /อสม./เจ้าหน้าที่)</title>
            <style>
                @page { size: A4 landscape; margin: 10mm; }
                body { font-family: 'Sarabun', 'TH Sarabun New', sans-serif; font-size: 11pt; color: #000; margin: 0; padding: 10px; }
                .header-title { text-align: center; font-size: 14pt; font-weight: bold; margin-bottom: 2px; }
                .header-sub { text-align: center; font-size: 11pt; margin-bottom: 12px; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                th { background: #f2f2f2; border: 1px solid #333; padding: 6px 4px; font-size: 10.5pt; text-align: center; }
                td { border: 1px solid #333; }
                .footer { margin-top: 15px; display: flex; justify-content: space-between; font-size: 10pt; }
            </style>
        </head>
        <body onload="window.print()">
            <div class="header-title">แบบฟอร์มติดตามเด็กขาดวัคซีนคอตีบไอกรนในพื้นที่(เคาะประตูบ้าน /อสม./เจ้าหน้าที่)</div>
            <div class="header-sub">
                พื้นที่ระบาดโรคคอตีบ อำเภอเทพา จังหวัดสงขลา | ตามแผนงานสร้างเสริมภูมิคุ้มกันโรค สธ. ปี 2569<br>
                <strong>หมู่บ้าน:</strong> ${esc(villageText)} | <strong>วันที่พิมพ์:</strong> ${thaiDateStr} | <strong>จำนวนเป้าหมาย:</strong> ${window.DTP_FILTERED_CHILDREN.length} คน
            </div>
            <table>
                <thead>
                    <tr>
                        <th style="width:28px;">#</th>
                        <th style="width:150px;">ชื่อ-สกุล เด็ก / เลขบัตร</th>
                        <th style="width:65px;">อายุ</th>
                        <th style="width:145px;">ที่อยู่ / เบอร์โทร</th>
                        <th style="width:115px;">ชื่อ อสม. ที่รับผิดชอบ</th>
                        <th style="width:115px;">สถานพยาบาล</th>
                        <th style="width:105px;">เข็มที่ต้องฉีดเร่งรัด</th>
                        <th style="width:175px;">ผลการติดตามลงพื้นที่</th>
                        <th style="width:90px;">วันนัดหมายใหม่</th>
                        <th style="width:100px;">ลายมือชื่อผู้ติดตาม</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
            <div class="footer">
                <div>* หมายเหตุ: หากพบเด็กมีอาการไข้ เจ็บคอ มีแผ่นฝ้าสีขาวปนเทาในลำคอ หรือหายใจลำบาก ให้รีบส่งพบแพทย์ทันที</div>
                <div style="text-align:right;">ลงชื่อหัวหน้าทีมติดตาม .................................................... วันที่ ......./......./.......</div>
            </div>
        </body>
        </html>
    `);
    printWin.document.close();
}



// ============================================================
// ฟังก์ชันส่งออกทะเบียนติดตามวัคซีนคอตีบ แยกรายโรงเรียน/ศพด. (สำหรับ สสอ.)
// ============================================================
window.exportDtpBySchoolExcel = async function() {
    if (!window.DTP_RAW_CHILDREN || window.DTP_RAW_CHILDREN.length === 0) {
        Swal.fire('แจ้งเตือน', 'กรุณากดปุ่ม "ประมวลผลข้อมูล" ก่อนทำการส่งออก', 'info');
        return;
    }

    // Deduplicate รายชื่อเด็กทั้งหมด
    const seen = new Set();
    const allUniqueChildren = [];
    window.DTP_RAW_CHILDREN.forEach(c => {
        const hcode = String(c.hcode || '').trim();
        const cid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
        const hn = String(c.hn || '').trim();
        const key = cid.length >= 5 ? (hcode + '_' + cid) : (hcode + '_' + hn);
        if (!seen.has(key)) {
            seen.add(key);
            allUniqueChildren.push(c);
        }
    });

    // จัดกลุ่มเด็กตามโรงเรียน
    const schoolGroups = new Map();
    const unassignedChildren = [];

    allUniqueChildren.forEach(c => {
        const sch = String(c.school || '').trim();
        if (sch && sch !== '-' && sch !== '0' && sch !== 'ไม่ระบุ') {
            if (!schoolGroups.has(sch)) schoolGroups.set(sch, []);
            schoolGroups.get(sch).push(c);
        } else {
            unassignedChildren.push(c);
        }
    });

    const schoolNames = Array.from(schoolGroups.keys()).sort((a, b) => a.localeCompare(b, 'th'));
    const totalAssignedChildren = allUniqueChildren.length - unassignedChildren.length;

    // สร้างตัวเลือก Dropdown สำหรับเลือกโรงเรียนเดี่ยว
    let schoolOptionsHtml = '';
    schoolNames.forEach(s => {
        const count = schoolGroups.get(s).length;
        schoolOptionsHtml += '<option value="' + esc(s) + '">' + esc(s) + ' (' + count + ' คน)</option>';
    });

    const swalHtml = '' +
        '<div style="text-align:left; font-family:Kanit; font-size:13px; line-height:1.6; color:#334155;">' +
            '<div style="background:#f5f5f5; border:1px solid #bfdbfe; border-radius:10px; padding:12px; margin-bottom:14px;">' +
                '<div style="font-weight:700; color:#1e40af; font-size:14px; margin-bottom:4px;">' +
                    '<i class="fas fa-info-circle"></i> สรุปข้อมูลเด็กในพื้นที่ระบาด อ.เทพา' +
                '</div>' +
                '<div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; font-size:12.5px; color:#1e3a8a;">' +
                    '<div>• เด็กทั้งหมด: <strong>' + allUniqueChildren.length + '</strong> คน</div>' +
                    '<div>• ระบุโรงเรียนแล้ว: <strong>' + totalAssignedChildren + '</strong> คน</div>' +
                    '<div>• โรงเรียน/ศพด. ที่พบ: <strong>' + schoolNames.length + '</strong> แห่ง</div>' +
                    '<div>• ยังไม่ระบุโรงเรียน: <strong>' + unassignedChildren.length + '</strong> คน</div>' +
                '</div>' +
            '</div>' +

            '<div style="font-weight:600; margin-bottom:8px; color:#1e293b;">' +
                'เลือกรูปแบบที่ต้องการส่งออก:' +
            '</div>' +

            '<!-- แบบที่ 1: เล่มรวมแยก Sheet -->' +
            '<div style="border:1.5px solid #3b82f6; border-radius:10px; padding:12px; margin-bottom:12px; background:#f8fafc; cursor:pointer;" onclick="document.getElementById(\'optAllSheets\').checked = true;">' +
                '<label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; font-weight:600; color:#1e40af;">' +
                    '<input type="radio" name="schoolExportOpt" id="optAllSheets" value="all_sheets" checked style="margin-top:3px;">' +
                    '<div>' +
                        '<div>📦 รวมเล่ม Excel เล่มเดียว (แยก Sheet รายโรงเรียน) <span style="background:#2563eb; color:white; font-size:10px; padding:1px 6px; border-radius:6px; margin-left:4px;">แนะนำสำหรับ สสอ.</span></div>' +
                        '<div style="font-weight:normal; font-size:11.5px; color:#64748b; margin-top:2px;">' +
                            'รวมทุกโรงเรียนในไฟล์เดียว โดย Sheet ที่ 1 เป็นสรุปยอดรวม และ Sheet ถัดไปแยกเป็นรายโรงเรียน/ศพด. แต่ละแห่ง พร้อมช่องให้ครูบันทึกผลติดตาม' +
                        '</div>' +
                    '</div>' +
                '</label>' +
            '</div>' +

            '<!-- แบบที่ 2: เลือกเฉพาะโรงเรียนเดียว -->' +
            '<div style="border:1px solid #cbd5e1; border-radius:10px; padding:12px; background:#fff; cursor:pointer;" onclick="document.getElementById(\'optSingleSchool\').checked = true;">' +
                '<label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; font-weight:600; color:#334155;">' +
                    '<input type="radio" name="schoolExportOpt" id="optSingleSchool" value="single_school" style="margin-top:3px;">' +
                    '<div style="flex:1;">' +
                        '<div>📄 ส่งออกเฉพาะโรงเรียนที่เลือก (ไฟล์เดี่ยว)</div>' +
                        '<div style="font-weight:normal; font-size:11.5px; color:#64748b; margin-top:2px; margin-bottom:6px;">' +
                            'เลือกโรงเรียน/ศพด. ที่ต้องการ เพื่อดาวน์โหลดไฟล์ Excel เฉพาะของโรงเรียนนั้นไปส่งมอบ' +
                        '</div>' +
                        '<select id="swalSelectSchool" style="width:100%; padding:6px 10px; border-radius:6px; border:1px solid #cbd5e1; font-family:Kanit; font-size:12.5px;" onclick="event.stopPropagation(); document.getElementById(\'optSingleSchool\').checked = true;">' +
                            schoolOptionsHtml +
                            '<option value="__unassigned__">⚠️ ยังไม่ได้ระบุโรงเรียน (' + unassignedChildren.length + ' คน)</option>' +
                        '</select>' +
                    '</div>' +
                '</label>' +
            '</div>' +
        '</div>';

    const { value: result } = await Swal.fire({
        title: '<div style="font-size:18px; font-weight:700; color:#1e293b; display:flex; align-items:center; justify-content:center; gap:8px;"><i class="fas fa-school" style="color:#2563eb;"></i> ส่งออกทะเบียนวัคซีนคอตีบ แยกรายโรงเรียน</div>',
        html: swalHtml,
        showCancelButton: true,
        confirmButtonText: '<i class="fas fa-file-download"></i> ดาวน์โหลดไฟล์ Excel',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#94a3b8',
        focusConfirm: false,
        preConfirm: () => {
            const opt = document.querySelector('input[name="schoolExportOpt"]:checked');
            const mode = opt ? opt.value : 'all_sheets';
            const singleSchool = document.getElementById('swalSelectSchool') ? document.getElementById('swalSelectSchool').value : '';
            return { mode: mode, singleSchool: singleSchool };
        }
    });

    if (!result) return;

    showLoading('กำลังจัดทำไฟล์ Excel แยกรายโรงเรียน...');

    try {
        const today = new Date();
        const thaiDateStr = today.getDate() + '/' + (today.getMonth() + 1) + '/' + (today.getFullYear() + 543);
        const wb = XLSX.utils.book_new();

        // ฟังก์ชันช่วยสร้างโครงสร้างตารางของแต่ละโรงเรียน
        function generateSchoolSheetData(schoolTitle, list) {
            const rows = [
                ['รายงานตรวจสอบและติดตามเด็กขาดวัคซีนคอตีบ (DTP Outbreak Response) — ' + schoolTitle],
                ['สำหรับสถานศึกษา / ศูนย์พัฒนาเด็กเล็ก (ศพด.) ใช้ในการติดตามร่วมกับ สสอ.เทพา และ รพ.สต. ในพื้นที่'],
                ['วันที่ออกรายงาน: ' + thaiDateStr + ' | จำนวนเด็กที่ต้องติดตามในโรงเรียนนี้: ' + list.length + ' คน'],
                [],
                [
                    'ลำดับ', 'เลขประจำตัวประชาชน (CID)', 'HN', 'ชื่อ-นามสกุลเด็ก', 'โรงเรียน / ศพด.',
                    'ว/ด/ปเกิด', 'อายุปัจจุบัน', 'บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'เบอร์โทรศัพท์ผู้ปกครอง',
                    'DTP1 (2ด.)', 'DTP2 (4ด.)', 'DTP3 (6ด.)', 'DTP4 (18ด.)', 'DTP5 (4ปี)',
                    'เข็มที่ขาด/ต้องฉีดเร่งรัด', 'วันนัดหมาย', 'สถานพยาบาลที่รับผิดชอบ', 'ผลการติดตามของโรงเรียน/ครู (บันทึกข้อมูล)'
                ]
            ];

            list.forEach((c, idx) => {
                const facName = (typeof getFacilityDisplayName === 'function') ? getFacilityDisplayName(c.hcode, c.hname) : (c.hname || c.hcode);
                const missedStr = (c.missedDoses && c.missedDoses.length > 0) ? c.missedDoses.join(', ') : 'ขาดวัคซีน';
                const apptExcelStr = c.appointDate ? ((typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(c.appointDate) : c.appointDate) : '-';
                rows.push([
                    idx + 1,
                    String(c.cid || c.id || ''),
                    c.hn || '',
                    c.fullname || '',
                    (c.school && c.school !== '-') ? c.school : 'ยังไม่ระบุ',
                    c.birthDate || '',
                    c.age || '',
                    c.houseNumber || '',
                    c.village || '',
                    c.subdistrict || '',
                    c.phone || '',
                    c.dtp1 && c.dtp1.given ? c.dtp1.date : (c.dtp1 && c.dtp1.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                    c.dtp2 && c.dtp2.given ? c.dtp2.date : (c.dtp2 && c.dtp2.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                    c.dtp3 && c.dtp3.given ? c.dtp3.date : (c.dtp3 && c.dtp3.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                    c.dtp4 && c.dtp4.given ? c.dtp4.date : (c.dtp4 && c.dtp4.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                    c.dtp5 && c.dtp5.given ? c.dtp5.date : (c.dtp5 && c.dtp5.isDue ? 'ขาด' : 'ยังไม่ถึงเกณฑ์'),
                    missedStr,
                    apptExcelStr,
                    facName,
                    '' // ช่องว่างให้คุณครูหรือเจ้าหน้าที่บันทึกผล
                ]);
            });

            const ws = XLSX.utils.aoa_to_sheet(rows);
            ws['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 19 } },
                { s: { r: 1, c: 0 }, e: { r: 1, c: 19 } },
                { s: { r: 2, c: 0 }, e: { r: 2, c: 19 } }
            ];
            ws['!cols'] = [
                { wch: 6 },   // ลำดับ
                { wch: 19 },  // CID
                { wch: 12 },  // HN
                { wch: 25 },  // ชื่อเด็ก
                { wch: 24 },  // โรงเรียน
                { wch: 13 },  // วันเกิด
                { wch: 13 },  // อายุ
                { wch: 10 },  // บ้านเลขที่
                { wch: 8 },   // หมู่
                { wch: 14 },  // ตำบล
                { wch: 16 },  // เบอร์โทร
                { wch: 12 },  // DTP1
                { wch: 12 },  // DTP2
                { wch: 12 },  // DTP3
                { wch: 12 },  // DTP4
                { wch: 12 },  // DTP5
                { wch: 20 },  // เข็มที่ขาด
                { wch: 16 },  // วันนัดหมาย
                { wch: 26 },  // สถานพยาบาล
                { wch: 30 }   // ผลการติดตามของโรงเรียน
            ];
            return ws;
        }

        function sanitizeSheetName(name, existingNames) {
            let clean = String(name || 'Sheet').replace(/[/\\?*\[\]:]/g, ' ').trim().slice(0, 31);
            if (!clean) clean = 'Sheet';
            let finalName = clean;
            let counter = 2;
            while (existingNames.has(finalName)) {
                const suffix = ' (' + counter + ')';
                finalName = clean.slice(0, 31 - suffix.length) + suffix;
                counter++;
            }
            existingNames.add(finalName);
            return finalName;
        }

        let outFileName = '';

        if (result.mode === 'single_school') {
            // โหมดส่งออกเฉพาะโรงเรียนเดียว
            const targetSchoolName = result.singleSchool;
            const targetList = (targetSchoolName === '__unassigned__')
                ? unassignedChildren
                : (schoolGroups.get(targetSchoolName) || []);

            const displayName = (targetSchoolName === '__unassigned__') ? 'ยังไม่ได้ระบุโรงเรียน' : targetSchoolName;
            const ws = generateSchoolSheetData(displayName, targetList);
            const sheetName = sanitizeSheetName(displayName, new Set());
            XLSX.utils.book_append_sheet(wb, ws, sheetName);

            const safeName = displayName.replace(/[/\\?%*:|"<>]/g, '_');
            outFileName = 'รายชื่อเด็กขาดวัคซีนคอตีบ_' + safeName + '_อ.เทพา_' + today.toISOString().slice(0, 10) + '.xlsx';
        } else {
            // โหมดรวมเล่มแยก Sheet รายโรงเรียนทั้งหมด
            const usedSheetNames = new Set();

            // 1. Sheet สรุปภาพรวมรายโรงเรียน
            const summaryRows = [
                ['สรุปภาพรวมเด็กขาดวัคซีนคอตีบ แยกตามโรงเรียนและศูนย์พัฒนาเด็กเล็ก (ศพด.)'],
                ['พื้นที่ระบาดโรคคอตีบ อำเภอเทพา จังหวัดสงขลา | ข้อมูลสำหรับ สสอ.เทพา'],
                ['วันที่ประมวลผล: ' + thaiDateStr + ' | จำนวนโรงเรียน/ศพด. ที่พบเด็ก: ' + schoolNames.length + ' แห่ง | เด็กทั้งหมด: ' + allUniqueChildren.length + ' คน'],
                [],
                ['ลำดับ', 'ชื่อโรงเรียน / ศูนย์พัฒนาเด็กเล็ก (ศพด.)', 'จำนวนเด็กที่ต้องติดตาม (คน)', 'ขาด DTP1', 'ขาด DTP2', 'ขาด DTP3', 'ขาด DTP4', 'ขาด DTP5', 'สัดส่วน (%)']
            ];

            schoolNames.forEach((sName, sIdx) => {
                const sList = schoolGroups.get(sName) || [];
                let m1 = 0, m2 = 0, m3 = 0, m4 = 0, m5 = 0;
                sList.forEach(c => {
                    if (c.missedDoses) {
                        if (c.missedDoses.includes('DTP1')) m1++;
                        if (c.missedDoses.includes('DTP2')) m2++;
                        if (c.missedDoses.includes('DTP3')) m3++;
                        if (c.missedDoses.includes('DTP4')) m4++;
                        if (c.missedDoses.includes('DTP5')) m5++;
                    }
                });
                const pct = allUniqueChildren.length > 0 ? ((sList.length / allUniqueChildren.length) * 100).toFixed(1) + '%' : '0%';
                summaryRows.push([sIdx + 1, sName, sList.length, m1, m2, m3, m4, m5, pct]);
            });

            // เพิ่มแถวยังไม่ระบุโรงเรียน
            if (unassignedChildren.length > 0) {
                let u1 = 0, u2 = 0, u3 = 0, u4 = 0, u5 = 0;
                unassignedChildren.forEach(c => {
                    if (c.missedDoses) {
                        if (c.missedDoses.includes('DTP1')) u1++;
                        if (c.missedDoses.includes('DTP2')) u2++;
                        if (c.missedDoses.includes('DTP3')) u3++;
                        if (c.missedDoses.includes('DTP4')) u4++;
                        if (c.missedDoses.includes('DTP5')) u5++;
                    }
                });
                const uPct = allUniqueChildren.length > 0 ? ((unassignedChildren.length / allUniqueChildren.length) * 100).toFixed(1) + '%' : '0%';
                summaryRows.push([schoolNames.length + 1, '⚠️ ยังไม่ได้ระบุโรงเรียน/ศพด.', unassignedChildren.length, u1, u2, u3, u4, u5, uPct]);
            }

            // แถวรวมสุทธิ
            summaryRows.push(['', 'รวมทั้งสิ้น (อำเภอเทพา)', allUniqueChildren.length, '', '', '', '', '', '100%']);

            const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
            wsSummary['!merges'] = [
                { s: { r: 0, c: 0 }, e: { r: 0, c: 8 } },
                { s: { r: 1, c: 0 }, e: { r: 1, c: 8 } },
                { s: { r: 2, c: 0 }, e: { r: 2, c: 8 } }
            ];
            wsSummary['!cols'] = [
                { wch: 8 },   // ลำดับ
                { wch: 35 },  // ชื่อโรงเรียน
                { wch: 24 },  // จำนวนเด็ก
                { wch: 10 },  // DTP1
                { wch: 10 },  // DTP2
                { wch: 10 },  // DTP3
                { wch: 10 },  // DTP4
                { wch: 10 },  // DTP5
                { wch: 14 }   // สัดส่วน
            ];
            const summarySheetName = sanitizeSheetName('ภาพรวมสรุปรายโรงเรียน', usedSheetNames);
            XLSX.utils.book_append_sheet(wb, wsSummary, summarySheetName);

            // 2. Sheet แยกรายโรงเรียนแต่ละแห่ง
            schoolNames.forEach(sName => {
                const sList = schoolGroups.get(sName) || [];
                const wsSchool = generateSchoolSheetData(sName, sList);
                const sSheetName = sanitizeSheetName(sName, usedSheetNames);
                XLSX.utils.book_append_sheet(wb, wsSchool, sSheetName);
            });

            // 3. Sheet เด็กที่ยังไม่ได้ระบุโรงเรียน
            if (unassignedChildren.length > 0) {
                const wsUnassigned = generateSchoolSheetData('ยังไม่ได้ระบุโรงเรียน/ศพด.', unassignedChildren);
                const uSheetName = sanitizeSheetName('ยังไม่ระบุโรงเรียน', usedSheetNames);
                XLSX.utils.book_append_sheet(wb, wsUnassigned, uSheetName);
            }

            outFileName = 'ทะเบียนเด็กขาดวัคซีนคอตีบ_แยกรายโรงเรียน_เทพา_' + today.toISOString().slice(0, 10) + '.xlsx';
        }

        XLSX.writeFile(wb, outFileName);
        hideLoading();

        Swal.fire({
            icon: 'success',
            title: 'ส่งออกไฟล์ Excel สำเร็จ!',
            html: '<div style="font-family:Kanit; font-size:14px; text-align:left; color:#334155;">' +
                    '<p style="margin-bottom:6px;">บันทึกไฟล์: <strong style="color:#2563eb;">' + esc(outFileName) + '</strong></p>' +
                    '<p style="margin:0; font-size:13px; color:#64748b;">' +
                        (result.mode === 'all_sheets' 
                            ? 'ประกอบด้วย ' + (schoolNames.length + 2) + ' Sheet (ภาพรวมสรุป + แยก ' + schoolNames.length + ' โรงเรียน + ยังไม่ระบุ)'
                            : 'ส่งออกเฉพาะโรงเรียน ' + esc(result.singleSchool) + ' สำเร็จ') +
                    '</p>' +
                '</div>',
            timer: 4500,
            showConfirmButton: true,
            confirmButtonText: 'ตกลง',
            confirmButtonColor: '#2563eb'
        });
    } catch (err) {
        console.error('exportDtpBySchoolExcel error:', err);
        hideLoading();
        Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
    }
}


;


    // ============================================================
    // ระบบส่งตารางสรุปผลการติดตามวัคซีนคอตีบไอกรนเข้า TELEGRAM (รูปแบบตารางใหม่)
    // เป้าหมาย / ผลงาน แยกรายเข็ม (DTP1-DTP5) และ Zero Dose แยกตามสถานพยาบาล
    // หมายเหตุ: การส่งอัตโนมัติทุกวัน 09:00 น. ทำงานผ่าน GitHub Actions (daily_dtp_telegram_alert.yml) เท่านั้น
    // ============================================================
    const DTP_TG_BOT_TOKEN = '8758808567:AAFoP_pRaWcZkWILgPTlHFYXwpwZP2OW1B4';
    const DTP_TG_CHAT_ID = '-5333140982';

    function buildDtpTelegramTableData(childrenList) {
        const makeRow = (code, name) => ({
            code: code,
            name: name,
            total: 0,
            targetEval: 0,
            complete: 0,
            missed: 0,
            refused: 0,
            notDue: 0,
            zeroDose: 0,
            doses: {
                dtp1: { t: 0, a: 0 },
                dtp2: { t: 0, a: 0 },
                dtp3: { t: 0, a: 0 },
                dtp4: { t: 0, a: 0 },
                dtp5: { t: 0, a: 0 }
            }
        });

        const facMap = new Map();
        const facDefs = (typeof HEALTH_FACILITIES !== 'undefined' && HEALTH_FACILITIES) ? HEALTH_FACILITIES : {};
        Object.keys(facDefs).forEach(code => {
            if (code === '00860' || code === '11390') return;
            facMap.set(code, makeRow(code, facDefs[code]));
        });
        const grand = makeRow('TOTAL', 'รวมทั้งหมด');

        (childrenList || []).forEach(c => {
            const fCode = String(c.hcode || '').trim().padStart(5, '0');
            if (!fCode || fCode === '00860' || fCode === '11390' || !facMap.has(fCode)) return;
            const fac = facMap.get(fCode);

            const d1Due = !!(c.dtp1 && c.dtp1.isDue);
            const d2Due = !!(c.dtp2 && c.dtp2.isDue);
            const d3Due = !!(c.dtp3 && c.dtp3.isDue);
            const d4Due = !!(c.dtp4 && c.dtp4.isDue);
            const d5Due = !!(c.dtp5 && c.dtp5.isDue);
            const g1 = !!(c.dtp1 && c.dtp1.given);
            const g2 = !!(c.dtp2 && c.dtp2.given);
            const g3 = !!(c.dtp3 && c.dtp3.given);
            const g4 = !!(c.dtp4 && c.dtp4.given);
            const g5 = !!(c.dtp5 && c.dtp5.given);
            const isZero = (typeof isDtpZeroDose === 'function')
                ? isDtpZeroDose(c)
                : (d1Due && !g1 && !g2 && !g3 && !g4 && !g5);

            [fac, grand].forEach(tgt => {
                tgt.total++;
                if (c.statusCode === 'not_due' || !d1Due) {
                    tgt.notDue++;
                } else {
                    tgt.targetEval++;
                    if (c.statusCode === 'refused') tgt.refused++;
                    else if (c.statusCode === 'complete') tgt.complete++;
                    else tgt.missed++;
                    if (isZero) tgt.zeroDose++;
                    tgt.doses.dtp1.t++; if (g1) tgt.doses.dtp1.a++;
                }
                if (d2Due) { tgt.doses.dtp2.t++; if (g2) tgt.doses.dtp2.a++; }
                if (d3Due) { tgt.doses.dtp3.t++; if (g3) tgt.doses.dtp3.a++; }
                if (d4Due) { tgt.doses.dtp4.t++; if (g4) tgt.doses.dtp4.a++; }
                if (d5Due) { tgt.doses.dtp5.t++; if (g5) tgt.doses.dtp5.a++; }
            });
        });

        const pct = (a, t) => t > 0 ? ((a / t) * 100).toFixed(1) : '0.0';
        const facList = Array.from(facMap.values()).sort((a, b) => a.code.localeCompare(b.code));

        const now = new Date();
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        const thaiDateStr = now.getDate() + ' ' + thaiMonths[now.getMonth()] + ' ' + (now.getFullYear() + 543);
        const timeStr = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        const overallCoverage = pct(grand.complete, grand.targetEval);

        const caption =
            '🚨 <b>สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP Outbreak Response) อ.เทพา</b>\n' +
            '🗓 ประจำวันที่ <b>' + thaiDateStr + '</b> เวลา ' + timeStr + ' น.\n' +
            '📊 เป้าหมายทั้งหมด: <b>' + grand.total.toLocaleString() + '</b> คน | ครบเกณฑ์: <b>' + grand.complete.toLocaleString() + '/' + grand.targetEval.toLocaleString() + '</b> (<b>' + overallCoverage + '%</b>)\n' +
            '⚠️ ขาดเร่งรัด: <b>' + grand.missed.toLocaleString() + '</b> คน | ปฏิเสธ: <b>' + grand.refused.toLocaleString() + '</b> คน | 🅾️ Zero Dose: <b>' + grand.zeroDose.toLocaleString() + '</b> คน';

        return {
            grand: grand,
            facList: facList,
            thaiDateStr: thaiDateStr,
            timeStr: timeStr,
            overallCoverage: overallCoverage,
            caption: caption,
            pct: pct
        };
    }

    // สร้างภาพตารางสรุป DTP1-DTP5 + Zero Dose (รูปแบบเดียวกับรายงานประจำวัน 09:00 น.)
    async function createDtpTableCanvasBlob(data) {
        const { grand, facList, thaiDateStr, timeStr, pct } = data;
        const pad = 20;
        const cardW = 1400;
        const width = cardW + pad * 2;
        const headerH = 82;
        const kpiAreaH = 98;
        const thH1 = 36;
        const thH2 = 26;
        const rowH = 36;
        const footerH = 42;
        const tableRows = facList.length + 1;
        const cardH = headerH + kpiAreaH + thH1 + thH2 + (tableRows * rowH) + footerH;
        const height = cardH + pad * 2;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const fontFamily = 'Kanit, "Sarabun", sans-serif';
        const drawRoundRect = (x, y, w, h, r) => {
            ctx.beginPath();
            if (ctx.roundRect) {
                ctx.roundRect(x, y, w, h, r);
            } else {
                ctx.moveTo(x + r, y);
                ctx.lineTo(x + w - r, y);
                ctx.quadraticCurveTo(x + w, y, x + w, y + r);
                ctx.lineTo(x + w, y + h - r);
                ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
                ctx.lineTo(x + r, y + h);
                ctx.quadraticCurveTo(x, y + h, x, y + h - r);
                ctx.lineTo(x, y + r);
                ctx.quadraticCurveTo(x, y, x + r, y);
                ctx.closePath();
            }
        };

        // พื้นหลังรวม
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, width, height);

        // Card หลัก
        ctx.save();
        drawRoundRect(pad, pad, cardW, cardH, 14);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.clip();

        // 1. Header Gradient (#0F4C81 -> #0D9488)
        const hGrad = ctx.createLinearGradient(pad, pad, pad + cardW, pad + headerH);
        hGrad.addColorStop(0, '#0F4C81');
        hGrad.addColorStop(1, '#0D9488');
        ctx.fillStyle = hGrad;
        ctx.fillRect(pad, pad, cardW, headerH);

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.font = 'bold 21px ' + fontFamily;
        ctx.fillText('สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP Outbreak Response) อำเภอเทพา', pad + 22, pad + 35);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '13.5px ' + fontFamily;
        ctx.fillText('เป้าหมาย / ผลงาน แยกรายเข็ม (DTP1–DTP5) และ Zero Dose แยกตามสถานพยาบาล', pad + 22, pad + 60);

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'right';
        ctx.font = 'bold 13.5px ' + fontFamily;
        ctx.fillText('ประจำวันที่ ' + thaiDateStr, pad + cardW - 22, pad + 35);
        ctx.fillText('เวลา ' + timeStr + ' น.', pad + cardW - 22, pad + 56);

        // 2. KPI Cards 6 กล่อง
        const kpiY0 = pad + headerH;
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(pad, kpiY0, cardW, kpiAreaH);

        const kpiItems = [
            { lbl: 'เป้าหมายทั้งหมด', val: grand.total.toLocaleString() + ' คน', accent: '#0284c7', bg: '#ffffff', lblCol: '#64748b', valCol: '#0f172a' },
            { lbl: 'Zero Dose (0 เข็ม)', val: grand.zeroDose.toLocaleString() + ' คน', accent: '#dc2626', bg: '#fef2f2', lblCol: '#991b1b', valCol: '#991b1b' },
            { lbl: 'ขาดวัคซีน (เร่งรัด)', val: grand.missed.toLocaleString() + ' คน', accent: '#ef4444', bg: '#ffffff', lblCol: '#64748b', valCol: '#dc2626' },
            { lbl: 'ครบตามเกณฑ์อายุ', val: grand.complete.toLocaleString() + ' คน', accent: '#10b981', bg: '#ffffff', lblCol: '#64748b', valCol: '#047857' },
            { lbl: 'ปฏิเสธวัคซีน', val: grand.refused.toLocaleString() + ' คน', accent: '#f59e0b', bg: '#ffffff', lblCol: '#64748b', valCol: '#b45309' },
            { lbl: 'ความครอบคลุมรวม', val: pct(grand.complete, grand.targetEval) + '%', accent: '#6366f1', bg: '#ffffff', lblCol: '#64748b', valCol: '#4338ca' }
        ];
        const kpiGap = 10;
        const kpiW = (cardW - 40 - kpiGap * 5) / 6;
        const kpiH = 70;
        const kpiTop = kpiY0 + 14;
        kpiItems.forEach((k, idx) => {
            const x = pad + 20 + idx * (kpiW + kpiGap);
            drawRoundRect(x, kpiTop, kpiW, kpiH, 10);
            ctx.fillStyle = k.bg;
            ctx.fill();
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = k.accent;
            ctx.fillRect(x, kpiTop + 4, 4, kpiH - 8);

            ctx.textAlign = 'left';
            ctx.fillStyle = k.lblCol;
            ctx.font = '600 12px ' + fontFamily;
            ctx.fillText(k.lbl, x + 14, kpiTop + 25);

            ctx.fillStyle = k.valCol;
            ctx.font = 'bold 21px ' + fontFamily;
            ctx.fillText(k.val, x + 14, kpiTop + 54);
        });

        // 3. โครงสร้างคอลัมน์ตาราง (รวมกว้าง 1400px)
        const cols = [
            { x: 0, w: 205 },
            { x: 205, w: 72 },
            { x: 277, w: 63 },
            { x: 340, w: 50 }, { x: 390, w: 50 }, { x: 440, w: 74 },
            { x: 514, w: 50 }, { x: 564, w: 50 }, { x: 614, w: 74 },
            { x: 688, w: 50 }, { x: 738, w: 50 }, { x: 788, w: 74 },
            { x: 862, w: 50 }, { x: 912, w: 50 }, { x: 962, w: 74 },
            { x: 1036, w: 50 }, { x: 1086, w: 50 }, { x: 1136, w: 74 },
            { x: 1210, w: 102 },
            { x: 1312, w: 88 }
        ];

        const thY1 = kpiY0 + kpiAreaH;
        const thY2 = thY1 + thH1;

        ctx.fillStyle = '#0F4C81';
        ctx.fillRect(pad, thY1, cardW, thH1 + thH2);

        ctx.fillStyle = '#991b1b';
        ctx.fillRect(pad + cols[2].x, thY1, cols[2].w, thH1 + thH2);

        const doseGroups = [
            { label: 'DTP1 (2ด.)', startCol: 3, bg: '#fef2f2', fg: '#b91c1c' },
            { label: 'DTP2 (4ด.)', startCol: 6, bg: '#fff7ed', fg: '#c2410c' },
            { label: 'DTP3 (6ด.)', startCol: 9, bg: '#fefce8', fg: '#a16207' },
            { label: 'DTP4 (18ด.)', startCol: 12, bg: '#faf5ff', fg: '#6d28d9' },
            { label: 'DTP5 (4ปี)', startCol: 15, bg: '#f0f9ff', fg: '#0369a1' }
        ];
        doseGroups.forEach(dg => {
            const gx = pad + cols[dg.startCol].x;
            const gw = cols[dg.startCol].w + cols[dg.startCol + 1].w + cols[dg.startCol + 2].w;
            ctx.fillStyle = dg.bg;
            ctx.fillRect(gx, thY1, gw, thH1);
            ctx.fillStyle = dg.fg;
            ctx.textAlign = 'center';
            ctx.font = 'bold 13px ' + fontFamily;
            ctx.fillText(dg.label, gx + gw / 2, thY1 + 23);

            ctx.fillStyle = '#1e3a5f';
            ctx.fillRect(gx, thY2, gw, thH2);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '600 11.5px ' + fontFamily;
            ['เป้า', 'ได้', '%'].forEach((subLbl, si) => {
                const c = cols[dg.startCol + si];
                ctx.fillText(subLbl, pad + c.x + c.w / 2, thY2 + 17);
            });
        });

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12.5px ' + fontFamily;
        ctx.textAlign = 'left';
        ctx.fillText('สถานพยาบาล', pad + 14, thY1 + 36);
        ctx.textAlign = 'center';
        ctx.fillText('เป้าหมาย', pad + cols[1].x + cols[1].w / 2, thY1 + 27);
        ctx.fillText('ทั้งหมด', pad + cols[1].x + cols[1].w / 2, thY1 + 45);
        ctx.fillText('Zero', pad + cols[2].x + cols[2].w / 2, thY1 + 27);
        ctx.fillText('Dose', pad + cols[2].x + cols[2].w / 2, thY1 + 45);
        ctx.fillText('ครบเกณฑ์', pad + cols[18].x + cols[18].w / 2, thY1 + 27);
        ctx.fillText('(ได้/เป้า)', pad + cols[18].x + cols[18].w / 2, thY1 + 45);
        ctx.fillText('รวม (%)', pad + cols[19].x + cols[19].w / 2, thY1 + 36);

        const drawBadge = (cx, cy, pctStr, isBig) => {
            const n = Number(pctStr);
            const bg = n >= 90 ? '#dcfce7' : (n >= 80 ? '#fef3c7' : '#fee2e2');
            const fg = n >= 90 ? '#15803d' : (n >= 80 ? '#b45309' : '#b91c1c');
            const bw = isBig ? 64 : 56;
            const bh = isBig ? 24 : 21;
            drawRoundRect(cx - bw / 2, cy - bh / 2, bw, bh, 6);
            ctx.fillStyle = bg;
            ctx.fill();
            ctx.fillStyle = fg;
            ctx.textAlign = 'center';
            ctx.font = (isBig ? 'bold 12.5px ' : 'bold 11.5px ') + fontFamily;
            ctx.fillText(pctStr + '%', cx, cy + 4.5);
        };

        const allRows = facList.concat([grand]);
        let ry = thY2 + thH2;
        allRows.forEach((r, idx) => {
            const isTotal = idx === allRows.length - 1;
            ctx.fillStyle = isTotal ? '#f1f5f9' : (idx % 2 === 0 ? '#ffffff' : '#fafcff');
            ctx.fillRect(pad, ry, cardW, rowH);

            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pad, ry);
            ctx.lineTo(pad + cardW, ry);
            ctx.stroke();

            const midY = ry + rowH / 2;
            const textY = ry + 23;
            const fw = isTotal ? 'bold ' : '500 ';

            ctx.textAlign = 'left';
            ctx.fillStyle = '#0f172a';
            ctx.font = fw + '12.5px ' + fontFamily;
            ctx.fillText(isTotal ? 'รวมทั้งหมด' : (r.code + ' : ' + r.name), pad + 14, textY);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#0f172a';
            ctx.fillText(r.total.toLocaleString(), pad + cols[1].x + cols[1].w - 10, textY);

            ctx.fillStyle = r.zeroDose > 0 ? '#991b1b' : '#64748b';
            ctx.font = 'bold 12.5px ' + fontFamily;
            ctx.fillText(r.zeroDose.toLocaleString(), pad + cols[2].x + cols[2].w - 10, textY);

            ['dtp1', 'dtp2', 'dtp3', 'dtp4', 'dtp5'].forEach((dk, di) => {
                const baseCol = 3 + di * 3;
                const d = r.doses[dk];
                const dp = pct(d.a, d.t);

                ctx.strokeStyle = '#e2e8f0';
                ctx.beginPath();
                ctx.moveTo(pad + cols[baseCol].x, ry);
                ctx.lineTo(pad + cols[baseCol].x, ry + rowH);
                ctx.stroke();

                ctx.textAlign = 'right';
                ctx.fillStyle = '#64748b';
                ctx.font = (isTotal ? 'bold ' : '400 ') + '12px ' + fontFamily;
                ctx.fillText(d.t.toLocaleString(), pad + cols[baseCol].x + cols[baseCol].w - 8, textY);

                ctx.fillStyle = '#0f172a';
                ctx.font = 'bold 12px ' + fontFamily;
                ctx.fillText(d.a.toLocaleString(), pad + cols[baseCol + 1].x + cols[baseCol + 1].w - 8, textY);

                if (d.t > 0) {
                    drawBadge(pad + cols[baseCol + 2].x + cols[baseCol + 2].w / 2, midY, dp, false);
                } else {
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#94a3b8';
                    ctx.font = '12px ' + fontFamily;
                    ctx.fillText('-', pad + cols[baseCol + 2].x + cols[baseCol + 2].w / 2, textY);
                }
            });

            ctx.strokeStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(pad + cols[18].x, ry);
            ctx.lineTo(pad + cols[18].x, ry + rowH);
            ctx.stroke();

            ctx.textAlign = 'right';
            ctx.fillStyle = '#0f172a';
            ctx.font = fw + '12.5px ' + fontFamily;
            ctx.fillText(r.complete.toLocaleString() + '/' + r.targetEval.toLocaleString(), pad + cols[18].x + cols[18].w - 10, textY);

            drawBadge(pad + cols[19].x + cols[19].w / 2, midY, pct(r.complete, r.targetEval), true);
            ry += rowH;
        });

        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(pad, ry, cardW, footerH);
        ctx.strokeStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(pad, ry);
        ctx.lineTo(pad + cardW, ry);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.font = '12px ' + fontFamily;
        ctx.textAlign = 'left';
        ctx.fillText('ระบบติดตามวัคซีนเด็ก 0–5 ปี (VCC Thepha) • เกณฑ์เป้าหมาย ≥ 90% (เขียว) | 80–89.9% (เหลือง) | < 80% (แดง)', pad + 20, ry + 26);
        ctx.textAlign = 'right';
        ctx.fillText('ข้อมูลตรงจากฐานข้อมูลกลาง', pad + cardW - 20, ry + 26);

        ctx.restore();

        return new Promise(resolve => {
            canvas.toBlob(blob => resolve(blob), 'image/png');
        });
    }

    // ส่งภาพตารางสรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP1-DTP5 + Zero Dose) เข้า Telegram ด้วยตนเอง (ระดับอำเภอ)
    async function sendDtpOutbreakToTelegram(isAuto = false) {
        if (isAuto) return { success: false, message: 'Auto send disabled on client' };
        showLoading('กำลังเตรียมข้อมูลภาพตารางสรุปวัคซีนคอตีบไอกรนทั้งอำเภอ...');
        try {
            const res = await callGAS('getDtpOutbreakReport', [{
                hcode: 'ทั้งหมด',
                type: 'in_area',
                userRole: 'admin_ampur',
                userHcode: ''
            }]);
            const children = (res && res.success && Array.isArray(res.children)) ? res.children : [];
            if (children.length === 0) {
                hideLoading();
                Swal.fire('ไม่พบข้อมูล', 'ไม่พบรายชื่อเด็กในรายงานวัคซีนคอตีบไอกรน', 'info');
                return { success: false, message: 'ไม่มีข้อมูลเด็ก' };
            }

            const summaryData = buildDtpTelegramTableData(children);
            const g = summaryData.grand;

            // รอฟอนต์พร้อมและสร้างภาพตารางตัวอย่างให้ตรวจสอบก่อนกดส่งจริง
            try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (fe) {}
            let photoBlob = null;
            let previewUrl = '';
            try {
                photoBlob = await createDtpTableCanvasBlob(summaryData);
                if (photoBlob) previewUrl = URL.createObjectURL(photoBlob);
            } catch (blobErr) {
                console.warn('DTP table canvas error:', blobErr);
            }
            hideLoading();

            const confirmRes = await Swal.fire({
                title: '<div style="display:flex; align-items:center; justify-content:center; gap:8px; font-size:17px; color:#0F4C81; font-weight:700;"><i class="fab fa-telegram-plane"></i> สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP1–DTP5 + Zero Dose แยกสถานพยาบาล)</div>',
                html: `
                    <div style="text-align:left; font-family:'Kanit',sans-serif; font-size:13px; line-height:1.55; color:#334155;">
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px; margin-bottom:10px;">
                            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #0284c7; border-radius:8px; padding:8px 10px;">
                                <div style="font-size:11px; color:#64748b;">เป้าหมายทั้งหมด</div>
                                <div style="font-size:16px; font-weight:700; color:#0f172a;">${g.total.toLocaleString()} คน</div>
                            </div>
                            <div style="background:#fef2f2; border:1px solid #fecaca; border-left:4px solid #dc2626; border-radius:8px; padding:8px 10px;">
                                <div style="font-size:11px; color:#991b1b;">Zero Dose (0 เข็ม)</div>
                                <div style="font-size:16px; font-weight:700; color:#991b1b;">${g.zeroDose.toLocaleString()} คน</div>
                            </div>
                            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #ef4444; border-radius:8px; padding:8px 10px;">
                                <div style="font-size:11px; color:#64748b;">ขาดวัคซีน (เร่งรัด)</div>
                                <div style="font-size:16px; font-weight:700; color:#dc2626;">${g.missed.toLocaleString()} คน</div>
                            </div>
                            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #10b981; border-radius:8px; padding:8px 10px;">
                                <div style="font-size:11px; color:#64748b;">ครบตามเกณฑ์อายุ</div>
                                <div style="font-size:16px; font-weight:700; color:#047857;">${g.complete.toLocaleString()}/${g.targetEval.toLocaleString()}</div>
                            </div>
                            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #f59e0b; border-radius:8px; padding:8px 10px;">
                                <div style="font-size:11px; color:#64748b;">ปฏิเสธวัคซีน</div>
                                <div style="font-size:16px; font-weight:700; color:#b45309;">${g.refused.toLocaleString()} คน</div>
                            </div>
                            <div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #6366f1; border-radius:8px; padding:8px 10px;">
                                <div style="font-size:11px; color:#64748b;">ความครอบคลุมรวม</div>
                                <div style="font-size:16px; font-weight:700; color:#4338ca;">${summaryData.overallCoverage}%</div>
                            </div>
                        </div>
                        ${previewUrl ? `
                        <div style="border:1px solid #cbd5e1; border-radius:10px; overflow:hidden; background:#f8fafc; max-height:430px; overflow-y:auto; margin-bottom:8px;">
                            <img src="${previewUrl}" alt="สรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP1–DTP5 + Zero Dose แยกสถานพยาบาล)" style="width:100%; height:auto; display:block;">
                        </div>
                        ` : ''}
                        <div style="background:#ecfdf5; border:1px solid #a7f3d0; border-radius:8px; padding:8px 12px; font-size:12px; color:#065f46; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                            <span><i class="fas fa-table" style="color:#0D9488;"></i> ตัวอย่างภาพที่จะส่งเข้ากลุ่ม Telegram ประจำวันที่ <b>${summaryData.thaiDateStr}</b> เวลา <b>${summaryData.timeStr} น.</b></span>
                            <span>หน่วยบริการ: <b>${summaryData.facList.length} แห่ง</b></span>
                        </div>
                    </div>
                `,
                width: 'min(960px, 95vw)',
                showCancelButton: true,
                confirmButtonText: '<i class="fab fa-telegram-plane"></i> ยืนยันส่ง Telegram ทันที',
                cancelButtonText: 'ยกเลิก',
                confirmButtonColor: '#0D9488',
                cancelButtonColor: '#94a3b8'
            });

            if (previewUrl) {
                try { URL.revokeObjectURL(previewUrl); } catch (re) {}
            }

            if (!confirmRes.isConfirmed) return { cancelled: true };

            showLoading('กำลังส่งภาพตารางสรุปเข้า Telegram...');

            let photoOk = false;
            let msgOk = false;
            let lastErrDesc = '';

            if (photoBlob) {
                try {
                    const formData = new FormData();
                    formData.append('chat_id', DTP_TG_CHAT_ID);
                    formData.append('photo', photoBlob, 'dtp_summary_thepha_' + Date.now() + '.png');
                    formData.append('caption', summaryData.caption);
                    formData.append('parse_mode', 'HTML');

                    const photoRes = await fetch('https://api.telegram.org/bot' + DTP_TG_BOT_TOKEN + '/sendPhoto', {
                        method: 'POST',
                        body: formData
                    });
                    const photoJson = await photoRes.json();
                    photoOk = !!(photoJson && photoJson.ok);
                    if (!photoOk) lastErrDesc = (photoJson && photoJson.description) || '';
                } catch (pe) {
                    console.warn('Telegram sendPhoto network error:', pe);
                    lastErrDesc = pe.message;
                }
            }

            if (!photoOk) {
                const textRes = await fetch('https://api.telegram.org/bot' + DTP_TG_BOT_TOKEN + '/sendMessage', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        chat_id: DTP_TG_CHAT_ID,
                        text: summaryData.caption,
                        parse_mode: 'HTML'
                    })
                });
                const textJson = await textRes.json();
                msgOk = !!(textJson && textJson.ok);
                if (!msgOk) lastErrDesc = (textJson && textJson.description) || lastErrDesc;
            }

            hideLoading();

            if (photoOk || msgOk) {
                if (typeof logActivity === 'function') {
                    logActivity('TELEGRAM', 'notify', 'ส่งภาพตารางสรุปผลการติดตามวัคซีนคอตีบไอกรน (DTP1-DTP5 + Zero Dose) เข้า Telegram');
                }
                Swal.fire({
                    icon: 'success',
                    title: 'ส่ง Telegram สำเร็จ!',
                    text: 'ส่งภาพตารางสรุปผลการติดตามวัคซีนคอตีบไอกรนประจำวันที่ ' + summaryData.thaiDateStr + ' เรียบร้อยแล้ว',
                    timer: 3000,
                    confirmButtonColor: '#0D9488'
                });
                return { success: true, photoOk: photoOk, msgOk: msgOk };
            } else {
                Swal.fire('ส่งไม่สำเร็จ', lastErrDesc || 'ไม่สามารถส่งรายงานเข้า Telegram ได้', 'error');
                return { success: false, error: lastErrDesc };
            }
        } catch (err) {
            hideLoading();
            console.error('sendDtpOutbreakToTelegram error:', err);
            Swal.fire('ส่งไม่สำเร็จ', 'เกิดข้อผิดพลาดในการเชื่อมต่อ Telegram: ' + err.message, 'error');
            return { success: false, error: err.message };
        }
    }
    window.sendDtpOutbreakToTelegram = sendDtpOutbreakToTelegram;

    // ยกเลิกการส่งอัตโนมัติจากฝั่งเบราว์เซอร์ถาวร (ให้แจ้งเตือนรายวันทำงานจาก GitHub Actions: daily_dtp_telegram_alert.yml เพียงช่องทางเดียว)
    function checkDailyDtpTelegramAlertAuto() {
        return;
    }
    window.checkDailyDtpTelegramAlertAuto = checkDailyDtpTelegramAlertAuto;

