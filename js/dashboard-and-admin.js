    // ============================================================
    // DASHBOARD PAGE
    // ============================================================

    async function loadDashboard() {
    const page = document.getElementById('dashboardPage');
    page.classList.add('active');

    // ============================================================
    // CONFIGURATION
    // ============================================================
    const today = new Date();
    const thaiMonths = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    const dateStr = 'วันที่ ' + today.getDate() + ' ' + thaiMonths[today.getMonth()] + ' พ.ศ. ' + (today.getFullYear() + 543);

    const facLabelMobile = (APP.currentUser && APP.currentUser.hcode && typeof getFacilityDisplayName === 'function')
        ? getFacilityDisplayName(APP.currentUser.hcode)
        : 'เครือข่ายสุขภาพ อ.เทพา';

    page.innerHTML = `
        <!-- Mobile App Launcher (แสดงเฉพาะหน้าจอมือถือ <= 768px) -->
        <div class="mobile-app-launcher" id="dashboardMobileLauncher">
            <div class="mobile-hero-banner">
                <div class="mobile-hero-topbar">
                    <button class="mobile-hero-icon-btn" onclick="document.getElementById('sidebar')?.classList.toggle('show')" title="เมนูทั้งหมด">
                        <i class="fas fa-bars"></i>
                    </button>
                    <button class="mobile-hero-icon-btn" onclick="openPwaPushSettingsModal()" title="แจ้งเตือน">
                        <i class="fas fa-bell"></i>
                        <span class="notif-dot"></span>
                    </button>
                </div>
                <div class="mobile-hero-emblem">
                    <div class="mobile-hero-emblem-inner">
                        <img src="icons/logo-vaccine.svg" alt="EPI 0-5 ปี" onerror="this.style.display='none'; this.parentElement.innerHTML='<i class=\\'fas fa-syringe\\' style=\\'font-size:34px; color:#fff;\\'></i>'">
                    </div>
                </div>
                <h1 class="mobile-hero-title">EPI 0-5 ปี</h1>
                <p class="mobile-hero-subtitle">${esc(facLabelMobile)}</p>
            </div>
            <div class="mobile-launcher-body">
                <div class="mobile-verify-card" style="margin-top:0;" onclick="navigateTo('oss')">
                    <div class="mobile-verify-icon"><i class="fas fa-shield-alt"></i></div>
                    <div class="mobile-verify-text">
                        <div class="mobile-verify-title">ตรวจสอบสิทธิ์และสถานะวัคซีน</div>
                        <div class="mobile-verify-sub">ค้นหาประวัติและตรวจสอบสถานะวัคซีนข้ามเขต</div>
                    </div>
                    <i class="fas fa-chevron-right mobile-verify-chevron"></i>
                </div>
            </div>
        </div>

        <div class="page-title"><i class="fas fa-chart-line"></i> ภาพรวมระบบ</div>
        <div style="text-align:right; margin-bottom:15px; color:#888; font-size:13px;">
            <i class="fas fa-calendar-day"></i> ${dateStr}
        </div>

        <div class="stats-grid">
            ${['blue', 'green', 'orange', 'red'].map(c => `
                <div class="stat-card ${c}" style="opacity:0.7;">
                    <div class="stat-info">
                        <h3 style="color:#cbd5e1;">กำลังโหลด...</h3>
                        <div class="number" style="background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%); background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 8px; height: 36px; width: 80px;"></div>
                    </div>
                    <div class="stat-icon ${c}"><i class="fas fa-spinner fa-spin"></i></div>
                </div>`).join('')}
        </div>

        <div class="charts-row" style="grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); align-items: start;">
            <div class="chart-card" style="height: 320px; display:flex; align-items:center; justify-content:center; color:#94a3b8;">
                <div style="text-align:center;">
                    <i class="fas fa-spinner fa-spin" style="font-size:28px; color:#0284c7;"></i>
                    <div style="margin-top:12px; font-size:14px; font-weight:500;">กำลังโหลดกราฟ...</div>
                </div>
            </div>
            <div class="chart-card" style="height: 320px; display:flex; align-items:center; justify-content:center; color:#94a3b8;">
                <div style="text-align:center;">
                    <i class="fas fa-spinner fa-spin" style="font-size:28px; color:#0284c7;"></i>
                    <div style="margin-top:12px; font-size:14px; font-weight:500;">กำลังโหลดกราฟ...</div>
                </div>
            </div>
        </div>

        <div class="chart-card" style="height: 340px; display:flex; align-items:center; justify-content:center; color:#94a3b8;">
            <div style="text-align:center;">
                <i class="fas fa-spinner fa-spin" style="font-size:28px; color:#0284c7;"></i>
                <div style="margin-top:12px; font-size:14px; font-weight:500;">กำลังโหลดข้อมูลหมู่บ้าน...</div>
            </div>
        </div>

        <div class="map-container">
            <h4><i class="fas fa-map-marked-alt"></i> แผนที่แสดงพิกัดบ้านเด็ก</h4>
            <div id="childMap" style="width: 100%; aspect-ratio: 1 / 1; min-height: 400px; border-radius: 8px; z-index: 10; display:flex; align-items:center; justify-content:center; background: #f1f5f9;">
                <div style="text-align:center; color:#94a3b8;">
                    <i class="fas fa-map fa-2x" style="margin-bottom:10px;"></i>
                    <div>กำลังโหลดแผนที่...</div>
                </div>
            </div>
        </div>
    `;


    // ✅ เพิ่ม shimmer animation (ถ้ายังไม่มีใน CSS)
    if (!document.getElementById('shimmer-style')) {
        const style = document.createElement('style');
        style.id = 'shimmer-style';
        style.textContent = `
            @keyframes shimmer {
                0%   { background-position: -200% 0; }
                100% { background-position: 200% 0; }
            }
        `;
        document.head.appendChild(style);
    }

    try {
        // ============================================================
    // CONFIGURATION
        // ============================================================
        const [facilityResult, villagesResult] = await Promise.all([
            callGAS('getFacilityMap', [], { maxRetries: 2, timeout: 20000 }),
            callGAS('getVillages', 
                [APP.currentUser.role, APP.currentUser.hcode, APP.currentUser.subdistrict],
                { maxRetries: 2, timeout: 20000 }
            )
        ]);

        APP.facilityMap = updateFacilityMap(facilityResult.success ? facilityResult.map : {});

        const villageColorsMap = {};
        if (villagesResult.success && villagesResult.villages) {
            villagesResult.villages.forEach(v => {
                villageColorsMap[v.name] = v.color;
            });
        }

        const isAdminAmpur = isAdminAmpurUser();
        const isSpecialOfficer = isSpecialOfficerUser();


        // สถานพยาบาลที่เลือกบน Dashboard (ถ้า Admin_Ampur หรือเจ้าหน้าที่พิเศษ ไม่ได้เลือกเฉพาะ ให้เป็น 'ทั้งหมด')
        const selectedDashboardFacility = (isAdminAmpur || isSpecialOfficer)
            ? (APP.selectedDashboardFacility || 'ทั้งหมด')
            : (APP.currentUser.hcode || 'ทั้งหมด');

        // ============================================================
        // ✅ STEP 3: โหลด Dashboard Stats (หนัก) — retry มากกว่า
        // ============================================================
        const result = await callGAS('getDashboardStats',
            [
                APP.currentUser.role,
                isAdminAmpur ? 'ทั้งหมด' : APP.currentUser.village,
                isAdminAmpur ? '' : APP.currentUser.hcode,
                isAdminAmpur ? '' : APP.currentUser.subdistrict,
                selectedDashboardFacility
            ],
            { maxRetries: 4, retryDelay: 1500, timeout: 60000 }
        );

        if (!result.success) {
            throw new Error(result.message || 'ไม่สามารถโหลดข้อมูลได้');
        }

        // ============================================================
        // ✅ STEP 4: ประมวลผลและแสดงผล
        // ============================================================
        const s = result.stats;
        const appointmentsThisMonth = s.appointmentsThisMonth || 0;
        const appointmentsToday = s.appointmentsToday || 0;

        APP.dashboardVillageData = result.villageData || [];
        APP.dashboardVillageColors = villageColorsMap;

        const statusData = result.statusData || {};
        const facilityCoverage = result.facilityCoverage || [];


        // ✅ สร้าง Dropdown ตัวกรองสถานพยาบาลสำหรับแดชบอร์ด & แผนที่ (ถ้ามีสิทธิ์)
        let dashFacilitySelectorHtml = '';
        let mapFacilityDropdownHtml = '';
        if (isAdminAmpur || isSpecialOfficer) {
            const curSelected = APP.selectedDashboardFacility || 'ทั้งหมด';
            const facilityOptions = buildFacilityDropdownOptions(curSelected, '🏥 ข้อมูลทุกแห่ง (ทั้งอำเภอเทพา)');
            
            dashFacilitySelectorHtml = `
                <div style="display:inline-flex; align-items:center; background:#fff; padding:6px 14px; border-radius:10px; border:1px solid #cbd5e1; box-shadow:0 1px 4px rgba(0,0,0,0.06);">
                    <label for="dashFacilityFilter" style="font-size:13px; font-weight:600; color:#334155; margin-right:8px; margin-bottom:0; display:flex; align-items:center; gap:6px;">
                        <i class="fas fa-hospital-alt" style="color:#0284c7; font-size:14px;"></i> สถานพยาบาล:
                    </label>
                    <select id="dashFacilityFilter" onchange="onDashboardFacilityChange(this.value)" 
                            style="border:none; outline:none; background:transparent; font-family:'Kanit',sans-serif; font-size:13px; font-weight:600; color:#1e293b; cursor:pointer;">
                        ${facilityOptions}
                    </select>
                </div>
            `;

            mapFacilityDropdownHtml = `
                <select id="mapFacilityFilter" onchange="initLeafletMap()" 
                        style="padding: 6px 12px; border-radius: 6px; border: 1px solid #cbd5e1; 
                               font-family: 'Kanit', sans-serif; outline: none; cursor: pointer; 
                               font-size: 14px; margin-right: 8px; background: #fff;">
                    ${facilityOptions}
                </select>`;
        }

        // ============================================================
        // ✅ STEP 5: แทนที่ Skeleton ด้วย UI จริง (Modern Executive Dashboard)
        // ============================================================
        const totalChildrenVal = Number(s.totalChildren || 0);
        const onTimeTotalVal = Number((s.onTime || 0) + (s.complete || 0));
        const missedVal = Number(s.missed || 0);
        const onTimePct = totalChildrenVal > 0 ? ((onTimeTotalVal / totalChildrenVal) * 100).toFixed(1) : '0.0';
        const missedPct = totalChildrenVal > 0 ? ((missedVal / totalChildrenVal) * 100).toFixed(1) : '0.0';
        const apptPctBar = totalChildrenVal > 0 ? Math.min(100, Math.round((appointmentsThisMonth / totalChildrenVal) * 100 * 3)) : 0;

        const userRoleLabel = (APP.currentUser && APP.currentUser.role) ? APP.currentUser.role : 'ผู้ใช้งาน';
        const userFacLabel = (isAdminAmpur || isSpecialOfficer)
            ? 'มุมมองผู้ดูแลระดับอำเภอ'
            : esc(getFacilityDisplayName(APP.currentUser && APP.currentUser.hcode, 'หน่วยบริการ'));

        let heroFacilityHtml = '';
        if (isAdminAmpur || isSpecialOfficer) {
            const curSelected = APP.selectedDashboardFacility || 'ทั้งหมด';
            const facilityOptions = buildFacilityDropdownOptions(curSelected, '🏥 ข้อมูลทุกแห่ง (ทั้งอำเภอเทพา)');
            heroFacilityHtml = `
                <div style="display:inline-flex; align-items:center; gap:8px; background:rgba(255,255,255,0.16); backdrop-filter:blur(6px); padding:7px 14px; border-radius:12px; border:1px solid rgba(255,255,255,0.25);">
                    <i class="fas fa-hospital-alt" style="color:#fff; font-size:14px;"></i>
                    <span style="font-size:12.5px; color:rgba(255,255,255,0.9); font-weight:500;">สถานพยาบาล:</span>
                    <select id="dashFacilityFilter" onchange="onDashboardFacilityChange(this.value)"
                            style="border:none; outline:none; background:transparent; font-family:'Kanit',sans-serif; font-size:13px; font-weight:700; color:#fff; cursor:pointer;">
                        ${facilityOptions.replace(/<option /g, '<option style="color:#0f172a; background:#ffffff;" ')}
                    </select>
                </div>`;
        }

        const renderModernKpiCard = (accent, icon, title, numVal, unit, subText, barPct, targetPage) => `
            <div onclick="navigateTo('${targetPage}')"
                 style="background:#ffffff; border-radius:16px; padding:18px 20px; border:1px solid #e2e8f0; box-shadow:0 2px 10px rgba(15,23,42,0.05); cursor:pointer; position:relative; overflow:hidden; transition:transform .2s ease, box-shadow .2s ease;"
                 onmouseover="this.style.transform='translateY(-3px)'; this.style.boxShadow='0 10px 24px rgba(15,23,42,0.09)';"
                 onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 2px 10px rgba(15,23,42,0.05)';">
                <div style="position:absolute; top:0; left:0; right:0; height:4px; background:${accent};"></div>
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
                    <div>
                        <div style="font-size:13px; font-weight:600; color:#64748b;">${title}</div>
                        <div style="display:flex; align-items:baseline; gap:6px; margin-top:6px;">
                            <span style="font-size:28px; font-weight:700; color:#0f172a; line-height:1.1;">${Number(numVal || 0).toLocaleString()}</span>
                            <span style="font-size:13px; color:#64748b; font-weight:500;">${unit}</span>
                        </div>
                    </div>
                    <div style="width:44px; height:44px; border-radius:12px; background:${accent}18; color:${accent}; display:flex; align-items:center; justify-content:center; font-size:18px; flex-shrink:0;">
                        <i class="${icon}"></i>
                    </div>
                </div>
                <div style="height:6px; background:#e2e8f0; border-radius:999px; overflow:hidden; margin:12px 0 8px 0;">
                    <div style="height:100%; width:${Math.min(100, Math.max(0, Number(barPct) || 0))}%; background:${accent}; border-radius:999px;"></div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px; color:#64748b;">
                    <span>${subText}</span>
                    <i class="fas fa-chevron-right" style="font-size:10px; color:#94a3b8;"></i>
                </div>
            </div>`;

        page.innerHTML = `
            <!-- 🌟 HERO WELCOME BANNER -->
            <div style="background:linear-gradient(135deg, #0F4C81 0%, #0D9488 100%); border-radius:20px; padding:22px 26px; color:#ffffff; margin-bottom:20px; box-shadow:0 8px 24px rgba(15,76,129,0.18);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span style="font-size:12px; padding:3px 10px; border-radius:999px; background:rgba(255,255,255,0.18); font-weight:500;">
                                <i class="fas fa-shield-virus"></i> VCC Thepha • ระบบติดตามวัคซีนเด็ก 0–5 ปี
                            </span>
                            <span style="font-size:12px; padding:3px 10px; border-radius:999px; background:rgba(16,185,129,0.28); font-weight:500;">
                                ● ออนไลน์ (${esc(userRoleLabel)})
                            </span>
                        </div>
                        <h2 style="margin:10px 0 4px 0; font-size:22px; font-weight:700; color:#ffffff; display:flex; align-items:center; gap:10px;">
                            <i class="fas fa-chart-line"></i> ภาพรวมระบบ (Dashboard)
                        </h2>
                        <div style="font-size:13px; color:rgba(255,255,255,0.88);">
                            <i class="fas fa-calendar-day"></i> ${dateStr} &nbsp;•&nbsp; ${userFacLabel}
                        </div>
                    </div>

                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:10px;">
                        ${heroFacilityHtml}
                        <div style="display:flex; flex-wrap:wrap; gap:8px; justify-content:flex-end;">
                            <button type="button" onclick="navigateTo('children')" style="padding:7px 12px; border-radius:10px; border:1px solid rgba(255,255,255,0.25); background:rgba(255,255,255,0.14); color:#fff; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:500; cursor:pointer;">
                                <i class="fas fa-search"></i> ค้นหาเด็ก
                            </button>
                            <button type="button" onclick="navigateTo('appointments')" style="padding:7px 12px; border-radius:10px; border:1px solid rgba(255,255,255,0.25); background:rgba(255,255,255,0.14); color:#fff; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:500; cursor:pointer;">
                                <i class="fas fa-calendar-check"></i> นัดหมาย
                            </button>
                            <button type="button" onclick="navigateTo('missing')" style="padding:7px 12px; border-radius:10px; border:1px solid rgba(255,255,255,0.25); background:rgba(255,255,255,0.14); color:#fff; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:500; cursor:pointer;">
                                <i class="fas fa-user-clock"></i> ติดตามขาดนัด
                            </button>
                            <button type="button" onclick="navigateTo('coverage')" style="padding:7px 14px; border-radius:10px; border:none; background:#ffffff; color:#0F4C81; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:700; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.15);">
                                <i class="fas fa-chart-bar"></i> ความครอบคลุม
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 📊 4 KPI CARDS -->
            <div class="stats-grid" style="margin-bottom:18px;">
                ${renderModernKpiCard('#0284c7', 'fas fa-child', 'เด็ก 0-5 ปีทั้งหมด', totalChildrenVal, 'คน', 'ในเขตรับผิดชอบ (Type 1, 3)', 100, 'children')}
                ${renderModernKpiCard('#10b981', 'fas fa-check-circle', 'มาตามนัดปกติ/ครบเกณฑ์', onTimeTotalVal, 'คน', `คิดเป็น ${onTimePct}% ของทั้งหมด`, onTimePct, 'children')}
                ${renderModernKpiCard('#f59e0b', 'fas fa-calendar-alt', (s && s.apptMonthLabel) || 'นัดหมายเดือนนี้', appointmentsThisMonth, 'นัด', `นัดวันนี้ ${appointmentsToday} ราย`, apptPctBar, 'appointments')}
                ${renderModernKpiCard('#ef4444', 'fas fa-exclamation-triangle', 'ขาดนัดปัจจุบัน', missedVal, 'คน', `ต้องเร่งติดตาม ${missedPct}%`, missedPct, 'missing')}
            </div>

            <!-- 🧠 SMART PUBLIC HEALTH TOOLS STRIP -->
            <div class="vcc-smart-tools-strip" style="display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:12px; margin-bottom:20px;">
                <button type="button" onclick="if(typeof openDataQualityModal==='function') openDataQualityModal()"
                        style="text-align:left; background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:14px 16px; display:flex; align-items:center; gap:12px; cursor:pointer; box-shadow:0 2px 8px rgba(15,23,42,0.04); font-family:'Kanit',sans-serif;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#eff6ff; color:#1d4ed8; display:flex; align-items:center; justify-content:center; font-size:17px; flex-shrink:0;"><i class="fas fa-stethoscope"></i></div>
                    <div>
                        <div style="font-size:13.5px; font-weight:700; color:#0f172a;">ตรวจคุณภาพข้อมูล (Data Quality)</div>
                        <div style="font-size:12px; color:#64748b;">สแกน CID ผิดรูปแบบ / ข้อมูลซ้ำข้าม รพ.สต.</div>
                    </div>
                </button>
                <button type="button" onclick="if(typeof openVaccineForecastModal==='function') openVaccineForecastModal()"
                        style="text-align:left; background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:14px 16px; display:flex; align-items:center; gap:12px; cursor:pointer; box-shadow:0 2px 8px rgba(15,23,42,0.04); font-family:'Kanit',sans-serif;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#f0fdf4; color:#0D9488; display:flex; align-items:center; justify-content:center; font-size:17px; flex-shrink:0;"><i class="fas fa-syringe"></i></div>
                    <div>
                        <div style="font-size:13.5px; font-weight:700; color:#0f172a;">คาดการณ์วัคซีนล่วงหน้า 30 วัน</div>
                        <div style="font-size:12px; color:#64748b;">คำนวณจำนวนโดสที่ต้องเตรียม + สำรอง 10%</div>
                    </div>
                </button>
                <button type="button" onclick="if(typeof openProactiveReminderModal==='function') openProactiveReminderModal()"
                        style="text-align:left; background:#fff; border:1px solid #e2e8f0; border-radius:14px; padding:14px 16px; display:flex; align-items:center; gap:12px; cursor:pointer; box-shadow:0 2px 8px rgba(15,23,42,0.04); font-family:'Kanit',sans-serif;">
                    <div style="width:40px; height:40px; border-radius:10px; background:#fffbeb; color:#d97706; display:flex; align-items:center; justify-content:center; font-size:17px; flex-shrink:0;"><i class="fas fa-bell"></i></div>
                    <div>
                        <div style="font-size:13.5px; font-weight:700; color:#0f172a;">สรุปแจ้งเตือนนัดวันพรุ่งนี้</div>
                        <div style="font-size:12px; color:#64748b;">คัดลอกรายชื่อส่ง อสม. / กลุ่ม LINE ทันที</div>
                    </div>
                </button>
            </div>

            <!-- 📈 CHARTS ROW -->
            <div class="charts-row" style="grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); align-items: stretch; gap:18px; margin-bottom:18px;">
                <div class="chart-card" style="flex: 1; border-radius:16px; border:1px solid #e2e8f0; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
                    <h4 style="display:flex; align-items:center; justify-content:space-between;">
                        <span><i class="fas fa-chart-pie" style="color:#0F4C81;"></i> สัดส่วนสถานะวัคซีน</span>
                        <span style="font-size:12px; color:#64748b; font-weight:500;">รวม ${totalChildrenVal.toLocaleString()} คน</span>
                    </h4>
                    <canvas id="statusChart"></canvas>
                </div>
                <div class="chart-card" style="flex: 2; border-radius:16px; border:1px solid #e2e8f0; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
                    <h4>
                        <i class="fas fa-hospital" style="color:#0D9488;"></i> ความครอบคลุมรายสถานพยาบาล (%)
                        <small style="color:#64748b; font-weight:normal; font-size:11.5px;">(คลิกแท่งกราฟเพื่อดูแผนที่และหมู่บ้าน)</small>
                    </h4>
                    <div style="position: relative; height: 280px; width: 100%;">
                        <canvas id="facilityCoverageChart"></canvas>
                    </div>
                </div>
            </div>

            <!-- 🏘️ VILLAGE PERFORMANCE -->
            <div class="charts-row" style="margin-bottom:18px;">
                <div class="chart-card" style="width: 100%; border-radius:16px; border:1px solid #e2e8f0; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                        <h4 style="margin: 0;">
                            <i class="fas fa-chart-bar" style="color:#0284c7;"></i> ผลงานแยกหมู่บ้าน (ร้อยละ)
                            <span id="villageChartSubtitle" style="font-size:13px; color:#0284c7; font-weight:500; margin-left: 8px;"></span>
                        </h4>
                        <button id="resetVillageFilterBtn" onclick="resetVillageChartFilter()" 
                                style="display:none; padding: 6px 12px; background: #f1f5f9; border: 1px solid #cbd5e1; 
                                       border-radius: 6px; cursor: pointer; font-family: 'Kanit'; font-size: 13px; color: #475569;">
                            <i class="fas fa-undo"></i> แสดงภาพรวมทั้งหมด
                        </button>
                    </div>
                    <div id="villageBarChartVertical" class="vertical-bar-container"></div>
                </div>
            </div>

            <!-- 🗺️ MAP SECTION (คงรูปแบบเดิม) -->
            <div class="map-container">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; flex-wrap: wrap; gap: 10px;">
                    <h4 style="margin: 0;">
                        <i class="fas fa-map-marked-alt text-blue-500"></i> แผนที่แสดงพิกัดบ้านเด็ก
                    </h4>
                    <div>
                        ${mapFacilityDropdownHtml}
                        <select id="mapStatusFilter" onchange="initLeafletMap()" 
                                style="padding: 6px 12px; border-radius: 6px; border: 1px solid #cbd5e1; 
                                       font-family: 'Kanit', sans-serif; outline: none; cursor: pointer; 
                                       font-size: 14px; background: #fff;">
                            <option value="ทั้งหมด">แสดงสถานะทั้งหมด</option>
                            <option value="ตามนัดปกติ">มาตามนัดปกติ</option>
                            <option value="ครบตามเกณฑ์">ครบตามเกณฑ์</option>
                            <option value="ขาดนัด">ขาดนัด</option>
                            <option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>
                        </select>
                    </div>
                </div>
                <div id="childMap" style="width: 100%; aspect-ratio: 1 / 1; min-height: 400px; border-radius: 8px; z-index: 10;"></div>
            </div>
        `;

        // ============================================================
        // ✅ STEP 6: วาดกราฟและแผนที่ (async หลัง render)
        // ============================================================
        setTimeout(function() {
            try {
                renderStatusChart(statusData);
                renderFacilityCoverageChart(facilityCoverage);
                renderVillageVerticalBar(APP.dashboardVillageData, APP.dashboardVillageColors);
                initLeafletMap();
            } catch (e) {
                console.warn('Chart render error:', e);
            }
        }, 100);

    } catch (err) {
        // ============================================================
        // ❌ Error Handling — แสดง UI ที่สวยงาม + ปุ่มลองใหม่
        // ============================================================
        console.error('loadDashboard error:', err);


        // ✅ เก็บข้อมูลไว้ debug
        const errorDetail = err.message || err.toString();
        const isNetworkError = /fetch|network|timeout|connection/i.test(errorDetail);

        page.innerHTML = `
            <div class="page-title"><i class="fas fa-chart-line"></i> ภาพรวมระบบ</div>
            
            <div style="background:#fff; border-radius:20px; padding:60px 30px; text-align:center; 
                        box-shadow:0 4px 20px rgba(0,0,0,.06); border:1px solid #fecaca; max-width:600px; 
                        margin:40px auto;">
                <div style="width:80px; height:80px; border-radius:50%; 
                            background:${isNetworkError ? '#fef3c7' : '#fee2e2'}; 
                            display:flex; align-items:center; justify-content:center; 
                            margin:0 auto 24px;">
                    <i class="fas ${isNetworkError ? 'fa-wifi' : 'fa-exclamation-triangle'}" 
                       style="font-size:36px; color:${isNetworkError ? '#f59e0b' : '#ef4444'};"></i>
                </div>
                
                <div style="font-size:20px; font-weight:700; color:#0f172a; margin-bottom:12px;">
                    ${isNetworkError ? 'การเชื่อมต่อล้มเหลว' : 'ไม่สามารถโหลดข้อมูลได้'}
                </div>
                
                <div style="font-size:14px; color:#64748b; line-height:1.6; margin-bottom:8px;">
                    ${esc(errorDetail)}
                </div>
                
                <div style="font-size:12px; color:#94a3b8; margin-bottom:28px;">
                    ${isNetworkError 
                        ? 'กรุณาตรวจสอบอินเทอร์เน็ต หรือรอสักครู่แล้วลองอีกครั้ง' 
                        : 'กรุณาลองใหม่อีกครั้ง หรือติดต่อผู้ดูแลระบบ'}
                </div>

                <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;">
                    <button onclick="loadDashboard()" 
                            style="padding:12px 28px; background:linear-gradient(135deg, #0284c7, #06b6d4); 
                                   color:#fff; border:none; border-radius:10px; cursor:pointer; 
                                   font-family:Kanit; font-size:14px; font-weight:600; 
                                   box-shadow:0 4px 12px rgba(102,126,234,.3);
                                   display:inline-flex; align-items:center; gap:8px;">
                    <i class="fas fa-redo"></i> \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48
                    </button>
                    <button onclick="location.reload()" 
                            style="padding:12px 24px; background:#f1f5f9; color:#475569; 
                                   border:1px solid #e2e8f0; border-radius:10px; cursor:pointer; 
                                   font-family:Kanit; font-size:14px; font-weight:500;
                                   display:inline-flex; align-items:center; gap:8px;">
                        <i class="fas fa-sync-alt"></i> รีเฟรชหน้า
                    </button>
                </div>

                ${isNetworkError ? `
                    <div style="margin-top:24px; padding:12px; background:#fef3c7; border-radius:8px; 
                                font-size:12px; color:#92400e; text-align:left;">
                        <i class="fas fa-lightbulb"></i> <strong>คำแนะนำ:</strong> 
                        Google Apps Script อาจใช้เวลา 10-30 วินาทีในการตอบกลับครั้งแรก 
                        หรืออาจมีช่วงที่ระบบหยุดชั่วคราว กรุณารอ 1-2 นาทีแล้วลองใหม่
                    </div>
                ` : ''}
            </div>
        `;
    }
}

    function renderFacilityCoverageChart(coverageData) {
        const ctx = document.getElementById('facilityCoverageChart');
        if (!ctx) return;
        if (APP.charts.facilityCoverage) {
            APP.charts.facilityCoverage.destroy();
            delete APP.charts.facilityCoverage;
        }

        const officialFacilities = window.HEALTH_FACILITIES || {
            '09491': 'รพ.สต.ตูหยง', '09492': 'รพ.สต.ตาแปด', '09493': 'รพ.สต.เกาะสะบ้า',
            '09494': 'รพ.สต.ลำไพล', '09495': 'รพ.สต.ท่าไทร', '09496': 'รพ.สต.ท่าม่วง',
            '09497': 'รพ.สต.พรุชิง', '09498': 'รพ.สต.วังใหญ่', '09499': 'รพ.สต.สะกอม',
            '09500': 'รพ.สต.ท่าแมงลัก', '11915': 'รพ.สต.ทุ่งโดน', '15107': 'PCU2', '15109': 'PCU1'
        };

        const fMap = {};
        Object.keys(officialFacilities).forEach(code => {
            fMap[code] = { code: code, name: officialFacilities[code], total: 0, onTime: 0, rate: 0 };
        });

        (coverageData || []).forEach(d => {
            if (!d) return;
            const codeRaw = String(d.code || '').trim();
            const nameRaw = String(d.name || '').trim();
            const cNoZero = codeRaw.replace(/^0+/, '');
            if (cNoZero === '860' || nameRaw.includes('สสอ') || nameRaw.includes('สาธารณสุข')) return;
            let normCode = codeRaw;
            if (/^\d+$/.test(normCode) && normCode.length < 5) normCode = normCode.padStart(5, '0');
            if (fMap[normCode]) {
                fMap[normCode].total += (Number(d.total) || 0);
                fMap[normCode].onTime += (Number(d.onTime !== undefined ? d.onTime : d.complete) || 0);
            }
        });

        const cleanCoverage = Object.values(fMap).map(f => {
            f.rate = f.total > 0 ? parseFloat(((f.onTime / f.total) * 100).toFixed(1)) : 0;
            return f;
        });
        cleanCoverage.sort((a, b) => b.rate - a.rate);

        if (cleanCoverage.length === 0) {
            ctx.parentElement.innerHTML = '<div style="text-align:center;color:#aaa;padding:40px">ยังไม่มีข้อมูลสถานพยาบาล</div>';
            return;
        }

        const labels = cleanCoverage.map(d => getFacilityDisplayName(d.code, d.name));
        const rates = cleanCoverage.map(d => d.rate);
        const onTime = cleanCoverage.map(d => d.onTime);
        const totals = cleanCoverage.map(d => d.total);

        APP.charts.facilityCoverage = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'ความครอบคลุม (%)',
                    data: rates,
                    backgroundColor: rates.map(r => r < 80 ? '#ea5455' : (r < 90 ? '#ff9f43' : '#28c76f')),
                    borderRadius: 4,
                    hoverBackgroundColor: '#0284c7'
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                onClick: function(event, elements) {
                    if (elements && elements.length > 0) {
                        const dataIndex = elements[0].index;
                        const clickedHcode = coverageData[dataIndex].code;
                        const clickedName = getFacilityDisplayName(clickedHcode, coverageData[dataIndex].name);
                        filterVillageChartByFacility(clickedHcode, clickedName);
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const idx = context.dataIndex;
                                return `ความครอบคลุม: ${rates[idx]}% (รับแล้ว ${onTime[idx]}/${totals[idx]} คน) - คลิกเพื่อดูหมู่บ้าน`;
                            }
                        }
                    }
                },
                scales: {
                    x: { max: 100, beginAtZero: true, ticks: { font: { family: 'Kanit' } } },
                    y: { ticks: { autoSkip: false, font: { family: 'Kanit', size: 12 } } }
                }
            }
        });
        
        ctx.onmousemove = function(evt) {
            const points = APP.charts.facilityCoverage.getElementsAtEventForMode(evt, 'nearest', { intersect: true }, true);
            if (points.length) {
                ctx.style.cursor = 'pointer';
            } else {
                ctx.style.cursor = 'default';
            }
        };
    }

    window.onDashboardFacilityChange = function(facilityCode) {
        APP.selectedDashboardFacility = facilityCode;
        loadDashboard();
    };

    window.filterVillageChartByFacility = function(hcode, hname) {
        const filteredData = APP.dashboardVillageData.filter(v => v.hcode === hcode);
        renderVillageVerticalBar(filteredData, APP.dashboardVillageColors);
        
        const displayName = getFacilityDisplayName(hcode, hname);
        const subTitle = document.getElementById('villageChartSubtitle');
        if(subTitle) subTitle.innerHTML = `<i class="fas fa-caret-right"></i> เฉพาะ ${esc(displayName)}`;
        
        const resetBtn = document.getElementById('resetVillageFilterBtn');
        if(resetBtn) resetBtn.style.display = 'inline-block';
        
        document.getElementById('villageBarChartVertical').scrollIntoView({ behavior: 'smooth', block: 'center' });
    };

    window.resetVillageChartFilter = function() {
        renderVillageVerticalBar(APP.dashboardVillageData, APP.dashboardVillageColors);
        
        const subTitle = document.getElementById('villageChartSubtitle');
        if(subTitle) subTitle.innerHTML = '';
        
        const resetBtn = document.getElementById('resetVillageFilterBtn');
        if(resetBtn) resetBtn.style.display = 'none';
    };

    function renderStatusChart(data) {
        const ctx = document.getElementById('statusChart');
        if (!ctx) return;
        if (APP.charts.status) { APP.charts.status.destroy(); delete APP.charts.status; }

        const total = data.total || ((data.onTime || 0) + (data.missed || 0) + (data.refused || 0));

        const vOnTime = data.onTime || 0;
        const vMissed = data.missed || 0;
        const vRefused = data.refused || 0;
        const pOnTime = total > 0 ? Math.round((vOnTime / total) * 100) : 0;
        const pMissed = total > 0 ? Math.round((vMissed / total) * 100) : 0;
        const pRefused = total > 0 ? Math.round((vRefused / total) * 100) : 0;

        APP.charts.status = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: [
                    'มาตามนัด (' + pOnTime + '%)',
                    'ขาดนัด (' + pMissed + '%)',
                    'ปฏิเสธ (' + pRefused + '%)'
                ],
                datasets: [{
                    data: [vOnTime, vMissed, vRefused],
                    backgroundColor: ['#28c76f', '#ff9f43', '#ea5455'],
                    borderWidth: 0
                }]
            },
            plugins: [{
                id: 'doughnutPercentText',
                afterDraw: function(chart) {
                    const ctx2 = chart.ctx;
                    chart.data.datasets.forEach(function(dataset, i) {
                        const meta = chart.getDatasetMeta(i);
                        meta.data.forEach(function(element, index) {
                            const val = dataset.data[index];
                            if (!val || total <= 0) return;
                            const pct = Math.round((val / total) * 100);
                            if (pct < 3) return;
                            const position = element.tooltipPosition();
                            ctx2.save();
                            ctx2.fillStyle = '#ffffff';
                            ctx2.font = 'bold 12px Kanit, sans-serif';
                            ctx2.textAlign = 'center';
                            ctx2.textBaseline = 'middle';
                            ctx2.shadowColor = 'rgba(0, 0, 0, 0.4)';
                            ctx2.shadowBlur = 4;
                            ctx2.fillText(pct + '%', position.x, position.y);
                            ctx2.restore();
                        });
                    });
                }
            }],
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: { position: 'bottom', labels: { font: { family: 'Kanit', size: 12 } } },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.raw || 0;
                                const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
                                return label + ': ' + value + ' คน (' + percentage + '%)';
                            }
                        }
                    }
                }
            }
        });
    }

    function renderVillageVerticalBar(data, villageColorsMap) {
        const container = document.getElementById('villageBarChartVertical');
        if (!container) return;

        if (!data || !Array.isArray(data) || data.length === 0) {
            container.innerHTML = '<div style="text-align:center;color:#aaa;padding:20px">ยังไม่มีข้อมูล</div>';
            return;
        }

        const sortedData = [...data].sort(function(a, b) { return (b.rate || 0) - (a.rate || 0); });

        container.innerHTML = sortedData.map(function(d) {
            const rate = d.rate || 0;
            
            // ✅ ตั้งค่าเงื่อนไขสี: 80% ขึ้นไปเป็นสีฟ้า (#0ea5e9) ต่ำกว่า 80% เป็นสีแดง (#ea5455)
            let barColor = '#ef4444';
            let textPercentColor = '#dc2626';
            if (rate >= 90) {
                barColor = '#16a34a';
                textPercentColor = '#15803d';
            } else if (rate >= 80) {
                barColor = '#eab308';
                textPercentColor = '#b45309';
            } 
            
            const barHeight = Math.max(rate, 5);
            const total = d.total || 0;
            const vaccinatedCount = d.vaccinatedCount || d.onTime || 0;
            const villageName = d.village || d.name || d.villageName || d.villname || (d.villageNo && d.villageNo !== '-' ? 'หมู่ ' + d.villageNo : 'ไม่ระบุหมู่บ้าน');

            return '<div class="bar-wrapper" title="' + esc(villageName) + ' (' + vaccinatedCount + '/' + total + ' คน - ' + rate + '%)">' +
                '<div class="bar-bg-vertical" style="height:200px">' +
                '<div class="bar-fill-vertical" style="height:' + barHeight + '%; background:' + barColor + '"></div>' +
                '</div>' +
                '<div class="bar-label" style="font-size:12px; font-weight:600; color:#1e293b; margin-top:8px; text-align:center; line-height:1.3; word-break:break-word; max-width:90px;" title="' + esc(villageName) + '">' + esc(villageName) + '</div>' +
                '<div class="bar-value" style="margin-top:4px; font-size:11px; white-space:nowrap;">' + vaccinatedCount + '/' + total + ' <span class="bar-percent" style="font-weight:700; color:' + textPercentColor + ';">(' + rate + '%)</span></div>' +
                '</div>';
        }).join('');
    }

    // ============================================================
    // MAP
    // ============================================================

    async function initLeafletMap(forceHcode) {
        if (typeof L === 'undefined') {
            setTimeout(() => initLeafletMap(forceHcode), 500);
            return;
        }

        try {
            const facilityFilterEl = document.getElementById('mapFacilityFilter');
            if (forceHcode !== undefined && facilityFilterEl) {
                facilityFilterEl.value = forceHcode;
            }
            
            const selectedFacility = facilityFilterEl ? facilityFilterEl.value : (APP.selectedDashboardFacility || 'ทั้งหมด');

            const isMapAdminAmpur = isAdminAmpurUser();
            const filters = {
                village: (!isMapAdminAmpur && APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser.village : 'ทั้งหมด',
                userRole: APP.currentUser.role,      
                userHcode: isMapAdminAmpur ? '' : APP.currentUser.hcode,    
                userSubdistrict: isMapAdminAmpur ? '' : APP.currentUser.subdistrict,
                userVillage: isMapAdminAmpur ? '' : APP.currentUser.village, 
                hcode: selectedFacility 
            };
            const childrenResult = await callGAS('getAllChildrenForMap', [filters]);

            const mapDiv = document.getElementById('childMap');
            if (!mapDiv) return;

            if (!childrenResult.success || !childrenResult.children) {
                const errorMsg = childrenResult.message ? `<br><small style="color: #dc3545;">(ข้อผิดพลาด: ${esc(childrenResult.message)})</small>` : '';
                mapDiv.innerHTML = '<div style="padding:20px;text-align:center;color:#aaa;">ไม่พบข้อมูลเด็ก' + errorMsg + '</div>';
                return;
            }

            const hasAnyCoords = childrenResult.children.some(function(child) {
                return child.lat && child.lng && !isNaN(parseFloat(child.lat)) && !isNaN(parseFloat(child.lng));
            });

            if (!hasAnyCoords) {
                if (APP.leafletMap) {
                    APP.leafletMap.remove();
                    APP.leafletMap = null;
                }
                mapDiv.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; min-height:350px; color:#64748b; font-family:Kanit,sans-serif; background:#f8fafc; border-radius:8px;"><i class="fas fa-map-marker-slash fa-3x" style="color:#cbd5e1; margin-bottom:12px;"></i><div style="font-size:15px; font-weight:600; color:#334155;">ไม่พบเด็กที่มีพิกัดในระบบ (ในสถานพยาบาลที่เลือก)</div><div style="font-size:13px; color:#94a3b8; margin-top:4px;">กรุณาตรวจสอบว่ามีข้อมูลพิกัด (GPS) ในฐานข้อมูล หรือลองเลือกสถานพยาบาลอื่น</div></div>';
                return;
            }

            if (APP.leafletMap) {
                APP.leafletMap.remove();
                APP.leafletMap = null;
            }

            APP.leafletMap = L.map('childMap').setView([13.736717, 100.523186], 10);


            // แผนที่ดาวเทียม Google Maps (Hybrid)
            L.tileLayer('https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
                attribution: 'Map data &copy; <a href="https://www.google.com/maps">Google</a>',
                maxZoom: 19,
                minZoom: 6
            }).addTo(APP.leafletMap);

            if (APP.mapMarkers && APP.mapMarkers.length) {
                APP.mapMarkers.forEach(function(m) {
                    if (APP.leafletMap && m) APP.leafletMap.removeLayer(m);
                });
            }
            APP.mapMarkers = [];

            const bounds = L.latLngBounds();
            let hasValidCoords = false;

            const statusColors = {
                'ตามนัดปกติ': '#28c76f',
                'ตามนัด': '#28c76f',
                'ปกติ': '#28c76f',
                'ขาดนัด': '#ff9f43',
                'ขาด': '#ff9f43',
                'ปฏิเสธวัคซีน': '#ea5455',
                'ปฏิเสธ': '#ea5455',
                'ครบตามเกณฑ์': '#0284c7',
                'ครบ': '#0284c7'
            };


            // นับจำนวนเด็กที่มีพิกัดแยกตามแต่ละสถานะ
            const countsByStatus = {
                'ตามนัดปกติ': 0,
                'ขาดนัด': 0,
                'ปฏิเสธวัคซีน': 0,
                'ครบตามเกณฑ์': 0
            };
            childrenResult.children.forEach(function(c) {
                if (c.lat && c.lng && !isNaN(parseFloat(c.lat)) && !isNaN(parseFloat(c.lng))) {
                    if (countsByStatus[c.status] !== undefined) {
                        countsByStatus[c.status]++;
                    }
                }
            });

            const statusFilterEl = document.getElementById('mapStatusFilter');
            const selectedStatus = statusFilterEl ? statusFilterEl.value : 'ทั้งหมด';

            let countDisplayed = 0;

            for (let i = 0; i < childrenResult.children.length; i++) {
                const child = childrenResult.children[i];
                const status = child.status || 'ไม่ระบุ';

                if (selectedStatus !== 'ทั้งหมด' && status !== selectedStatus) continue;

                const lat = child.lat;
                const lng = child.lng;

                if (lat && lng && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng))) {
                    hasValidCoords = true;
                    const color = statusColors[status] || '#6c757d';
                    const latNum = parseFloat(lat);
                    const lngNum = parseFloat(lng);

                    const popupContent = createPopupContent(child);

                    const circleMarker = L.circleMarker([latNum, lngNum], {
                        radius: 12,
                        fillColor: color,
                        color: '#ffffff',
                        weight: 3,
                        opacity: 1,
                        fillOpacity: 0.85
                    }).addTo(APP.leafletMap);

                    circleMarker.bindPopup(popupContent, { maxWidth: 350, minWidth: 260 });

                    APP.mapMarkers.push(circleMarker);
                    bounds.extend([latNum, lngNum]);
                    countDisplayed++;
                }
            }

            if (countDisplayed === 0) {
                if (APP.leafletMap) {
                    APP.leafletMap.remove();
                    APP.leafletMap = null;
                }
                mapDiv.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; min-height:350px; color:#64748b; font-family:Kanit,sans-serif; background:#f8fafc; border-radius:8px;"><i class="fas fa-filter fa-3x" style="color:#cbd5e1; margin-bottom:12px;"></i><div style="font-size:15px; font-weight:600; color:#334155;">ไม่พบเด็กที่มีพิกัดตามสถานะที่เลือก</div><div style="font-size:13px; color:#94a3b8; margin-top:4px;">ลองเปลี่ยนตัวกรองสถานะวัคซีนหรือสถานพยาบาล</div></div>';
                return;
            }

            if (hasValidCoords && countDisplayed > 0) {
                APP.leafletMap.fitBounds(bounds, { padding: [50, 50] });
                if (countDisplayed === 1) {
                    APP.leafletMap.setZoom(16);
                }
            }

            if (window.mapLegend) {
                APP.leafletMap.removeControl(window.mapLegend);
            }

            window.mapLegend = L.control({ position: 'bottomright' });
            window.mapLegend.onAdd = function(map) {
                const div = L.DomUtil.create('div', 'info legend');
                div.style.backgroundColor = 'white';
                div.style.padding = '10px 14px';
                div.style.borderRadius = '8px';
                div.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
                div.style.fontFamily = 'Kanit, sans-serif';
                div.style.fontSize = '12px';
                div.innerHTML =
                    '<strong style="display:block; margin-bottom:8px;"><i class="fas fa-map-pin"></i> สถานะวัคซีน</strong>' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:4px;"><span><span style="display:inline-block; width:12px; height:12px; background:#28c76f; border-radius:50%; margin-right:6px; vertical-align:middle;"></span>ตามนัดปกติ</span><strong style="color:#28c76f;">' + (countsByStatus['ตามนัดปกติ'] || 0) + '</strong></div>' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:4px;"><span><span style="display:inline-block; width:12px; height:12px; background:#ff9f43; border-radius:50%; margin-right:6px; vertical-align:middle;"></span>ขาดนัด</span><strong style="color:#ff9f43;">' + (countsByStatus['ขาดนัด'] || 0) + '</strong></div>' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:4px;"><span><span style="display:inline-block; width:12px; height:12px; background:#ea5455; border-radius:50%; margin-right:6px; vertical-align:middle;"></span>ปฏิเสธวัคซีน</span><strong style="color:#ea5455;">' + (countsByStatus['ปฏิเสธวัคซีน'] || 0) + '</strong></div>' +
                    '<div style="display:flex; justify-content:space-between; align-items:center; gap:12px; margin-bottom:4px;"><span><span style="display:inline-block; width:12px; height:12px; background:#0284c7; border-radius:50%; margin-right:6px; vertical-align:middle;"></span>ครบตามเกณฑ์</span><strong style="color:#0284c7;">' + (countsByStatus['ครบตามเกณฑ์'] || 0) + '</strong></div>' +
                    '<div style="margin-top:8px; border-top:1px solid #eee; padding-top:6px; text-align:center; color:#64748b; font-size:11px;">' +
                    'กำลังแสดง: <b>' + countDisplayed + '</b> ราย' +
                    '</div>';
                return div;
            };
            window.mapLegend.addTo(APP.leafletMap);
            setTimeout(function() {
                if (APP.leafletMap) {
                    APP.leafletMap.invalidateSize();
                }
            }, 300);

        } catch (e) {
            console.error('Map error:', e);
            const mapDiv2 = document.getElementById('childMap');
            if (mapDiv2) mapDiv2.innerHTML = '<div style="padding:20px;text-align:center;color:#dc3545">ไม่สามารถโหลดแผนที่ได้: ' + esc(e.message) + '</div>';
        }
    }

    function createPopupContent(child) {
        const status = child.status || 'ไม่ระบุ';
        const statusClass = getStatusClass(status);

        const phone = child.phone || child.Phone || child['โทรศัพท์'] || child['เบอร์โทร'] || '';
        const cleanPhone = phone ? phone.replace(/[^0-9+]/g, '') : '';
        const phoneHtml = cleanPhone ? '<p style="margin:0;"><strong>โทรศัพท์:</strong> <a href="tel:' + cleanPhone + '" class="btn-call-pill" title="กดเพื่อโทรออก"><i class="fas fa-phone-alt"></i> โทร ' + esc(phone) + '</a></p>' :
            '<p style="margin:0; color:#94a3b8;"><strong>โทรศัพท์:</strong> -</p>';

        const missingVaccines = child.missingVaccines || '';
        const missingVaccinesHtml = (status === 'ขาดนัด' && missingVaccines) ?
            '<p><strong><i class="fas fa-exclamation-triangle"></i> วัคซีนที่ขาด:</strong> <span style="color:#ea5455;">' +
            esc(missingVaccines) + '</span></p>' : '';

        const fullname = child.fullname || child.fullName || child['ชื่อ-สกุล'] || child['ชื่อ'] || 'ไม่ระบุชื่อ';
        const id = child.id || child.ID || child['CID'] || child['เลขบัตร'] || '-';
        const hn = child.hn || child.HN || child['HN'] || '-';
        const birthDate = child.birthDate || child['วันเกิด'] || '-';
        const age = child.age || child['อายุ'] || '-';
        const houseNumber = child.houseNumber || child['บ้านเลขที่'] || '-';
        const village = child.village || child['หมู่'] || child['หมู่บ้าน'] || '-';
        const fatherName = child.fatherName || child['บิดา'] || '-';
        const motherName = child.motherName || child['มารดา'] || '-';
        const asm = child.asm || child['อสม.'] || child['อสม'] || '-';

        const lat = child.lat || null;
        const lng = child.lng || null;
        const gpsLink = (lat && lng) ?
            '<div style="margin-top:6px;"><a href="https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng + '" target="_blank" class="btn-nav-pill" title="เปิด Google Maps นำทาง"><i class="fas fa-directions"></i> นำทาง Google Maps</a></div>' :
            '';

        const color = {
            'ตามนัดปกติ': '#28c76f',
            'ขาดนัด': '#ff9f43',
            'ปฏิเสธวัคซีน': '#ea5455',
            'ครบตามเกณฑ์': '#0284c7'
        } [status] || '#6c757d';

        return '<div style="font-family:Kanit; font-size:13px; min-width:260px; max-width:320px;">' +
            '<div style="border-bottom:2px solid ' + color + '; margin-bottom:10px; padding-bottom:8px;">' +
            '<h4 style="margin:0; color:#333;"><i class="fas fa-child"></i> ' + esc(fullname) + '</h4>' +
            '</div>' +
            '<div style="display:grid; grid-template-columns:1fr 1fr; gap:6px 12px;">' +
            '<p style="margin:0;"><strong>CID:</strong> ' + esc(id) + '</p>' +
            '<p style="margin:0;"><strong>HN:</strong> ' + esc(hn) + '</p>' +
            '<p style="margin:0; grid-column:span 2;"><strong>สถานพยาบาล:</strong> <span style="color:#4f46e5; font-weight:500;">' +
            esc(getFacilityDisplayName(child.hcode, child.hname)) + '</span></p>' +
            '<p style="margin:0;"><strong>วันเกิด:</strong> ' + esc(birthDate) + '</p>' +
            '<p style="margin:0;"><strong>อายุ:</strong> ' + esc(age) + '</p>' +
            '<p style="margin:0; grid-column:span 2;"><strong>ที่อยู่:</strong> บ้าน ' + esc(houseNumber) + ' หมู่ ' +
            esc(village) + '</p>' +
            phoneHtml +
            '<p style="margin:0;"><strong>บิดา:</strong> ' + esc(fatherName) + '</p>' +
            '<p style="margin:0;"><strong>มารดา:</strong> ' + esc(motherName) + '</p>' +
            '<p style="margin:0;"><strong>อสม.:</strong> ' + esc(asm) + '</p>' +
            '</div>' +
            '<div style="margin-top:10px; padding-top:8px; border-top:1px solid #eee;">' +
            '<p style="margin:0 0 5px 0;"><strong><i class="fas fa-chart-line"></i> สถานะ:</strong> <span class="status-badge ' +
            statusClass + '">' + esc(status) + '</span></p>' +
            missingVaccinesHtml +
            gpsLink +
            '</div>' +
            '<div style="margin-top:10px; text-align:center;">' +
            '<button onclick="viewChildFromMap(\'' + esc(id) + '\')" style="background:#0284c7; color:white; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-family:Kanit; font-size:12px; width:100%;"><i class="fas fa-eye"></i> ดูรายละเอียดเพิ่มเติม</button>' +
            '</div>' +
            '</div>';
    }

    window.viewChildFromMap = async function(childId, optName) {
        if (!childId || childId === '-' || childId === '0' || childId === 'undefined') { childId = optName || ''; }
        if (!childId || childId === '-' || childId === '0' || childId === 'undefined') { return Swal.fire('ผิดพลาด', 'ไม่พบรหัสเด็กหรือชื่อเด็กสำหรับการแสดงผล', 'error'); }



        const cached = window.CHILD_DETAIL_MAP && (window.CHILD_DETAIL_MAP[String(childId).trim()]);
        
        showLoading('กำลังโหลดข้อมูล...');
        logActivity('VIEW', 'view', 'ดูประวัติวัคซีนเด็ก: ' + childId);
        
        try {
            const result = await callGAS('getChildDetail', [childId]);
            hideLoading();
            if (!result.success) {
                if (cached) {
                    return showChildDetail(cached);
                }
                return Swal.fire('ผิดพลาด', result.message || 'ไม่พบข้อมูลเด็กในระบบ', 'error');
            }
            const c = result.child;
            showChildDetail(c);
        } catch (e) {
            hideLoading();
            if (cached) {
                return showChildDetail(cached);
            }
            Swal.fire('ผิดพลาด', e.message, 'error');
        }
    };
    window.viewChild = window.viewChildFromMap;
    window.getChildDetail = window.viewChildFromMap;

    /* ============================================================
     *  ระบบพิมพ์ประวัติการรับวัคซีนเด็ก (Certificate of Immunization)
     *  รองรับกรณีมีผู้ปกครองหรือหน่วยงานขอประวัติวัคซีน (พิมพ์ลง A4 สวยงาม)
     * ============================================================ */
    const VACCINE_INFO_DICT = {
        'BCG':          { name: 'วัคซีนป้องกันวัณโรค (BCG)', disease: 'วัณโรค (Tuberculosis)', age: 'แรกเกิด' },
        'HBV1':         { name: 'วัคซีนตับอักเสบบี เข็ม 1 (HBV1)', disease: 'โรคไวรัสตับอักเสบบี (เข็มแรกเกิด)', age: 'แรกเกิด' },
        'HBV2':         { name: 'วัคซีนตับอักเสบบี เข็ม 2 (HBV2)', disease: 'โรคไวรัสตับอักเสบบี', age: '1-2 เดือน' },
        'DTP+HB+Hib1':  { name: 'คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ 1 (DTP-HB-Hib1)', disease: 'คอตีบ, บาดทะยัก, ไอกรน, ไวรัสตับอักเสบบี, เชื้อฮิบ', age: '2 เดือน' },
        'DTP-HB-Hib1':  { name: 'คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ 1 (DTP-HB-Hib1)', disease: 'คอตีบ, บาดทะยัก, ไอกรน, ไวรัสตับอักเสบบี, เชื้อฮิบ', age: '2 เดือน' },
        'IPV1':         { name: 'วัคซีนโปลิโอชนิดฉีด เข็ม 1 (IPV1)', disease: 'โรคโปลิโอ', age: '2 เดือน' },
        'Rota1':        { name: 'วัคซีนโรต้า ครั้งที่ 1 (Rota1)', disease: 'โรคอุจจาระร่วงรุนแรงจากไวรัสโรต้า', age: '2 เดือน' },
        'PCV1':         { name: 'วัคซีนนิวโมคอคคัส เข็ม 1 (PCV1)', disease: 'โรคติดเชื้อนิวโมคอคคัส (ปอดบวม/เยื่อหุ้มสมองอักเสบ)', age: '2 เดือน' },
        'DTP+HB+Hib2':  { name: 'คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ 2 (DTP-HB-Hib2)', disease: 'คอตีบ, บาดทะยัก, ไอกรน, ไวรัสตับอักเสบบี, เชื้อฮิบ', age: '4 เดือน' },
        'DTP-HB-Hib2':  { name: 'คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ 2 (DTP-HB-Hib2)', disease: 'คอตีบ, บาดทะยัก, ไอกรน, ไวรัสตับอักเสบบี, เชื้อฮิบ', age: '4 เดือน' },
        'IPV2':         { name: 'วัคซีนโปลิโอชนิดฉีด เข็ม 2 (IPV2)', disease: 'โรคโปลิโอ', age: '4 เดือน' },
        'Rota2':        { name: 'วัคซีนโรต้า ครั้งที่ 2 (Rota2)', disease: 'โรคอุจจาระร่วงรุนแรงจากไวรัสโรต้า', age: '4 เดือน' },
        'PCV2':         { name: 'วัคซีนนิวโมคอคคัส เข็ม 2 (PCV2)', disease: 'โรคติดเชื้อนิวโมคอคคัส (ปอดบวม/เยื่อหุ้มสมองอักเสบ)', age: '4 เดือน' },
        'DTP+HB+Hib3':  { name: 'คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ 3 (DTP-HB-Hib3)', disease: 'คอตีบ, บาดทะยัก, ไอกรน, ไวรัสตับอักเสบบี, เชื้อฮิบ', age: '6 เดือน' },
        'DTP-HB-Hib3':  { name: 'คอตีบ-บาดทะยัก-ไอกรน-ตับอักเสบบี-ฮิบ 3 (DTP-HB-Hib3)', disease: 'คอตีบ, บาดทะยัก, ไอกรน, ไวรัสตับอักเสบบี, เชื้อฮิบ', age: '6 เดือน' },
        'OPV3':         { name: 'วัคซีนโปลิโอชนิดหยอด ครั้งที่ 3 (OPV3)', disease: 'โรคโปลิโอ', age: '6 เดือน' },
        'Rota3':        { name: 'วัคซีนโรต้า ครั้งที่ 3 (Rota3)', disease: 'โรคอุจจาระร่วงรุนแรงจากไวรัสโรต้า', age: '6 เดือน' },
        'MMR1':         { name: 'วัคซีนหัด-หัดเยอรมัน-คางทูม เข็ม 1 (MMR1)', disease: 'โรคหัด, โรคหัดเยอรมัน, โรคคางทูม', age: '9 เดือน' },
        'LJE1':         { name: 'วัคซีนไข้สมองอักเสบเจอี เข็ม 1 (JE1)', disease: 'โรคไข้สมองอักเสบเจอี (Japanese Encephalitis)', age: '9-12 เดือน' },
        'LAJE1':        { name: 'วัคซีนไข้สมองอักเสบเจอี เข็ม 1 (JE1)', disease: 'โรคไข้สมองอักเสบเจอี (Japanese Encephalitis)', age: '9-12 เดือน' },
        'PCV3':         { name: 'วัคซีนนิวโมคอคคัส เข็ม 3 (PCV3 Booster)', disease: 'โรคติดเชื้อนิวโมคอคคัส (กระตุ้น)', age: '12-15 เดือน' },
        'DTP4':         { name: 'วัคซีนคอตีบ-บาดทะยัก-ไอกรน กระตุ้น 1 (DTP4)', disease: 'โรคคอตีบ, โรคบาดทะยัก, โรคไอกรน', age: '18 เดือน' },
        'OPV4':         { name: 'วัคซีนโปลิโอชนิดหยอด ครั้งที่ 4 (OPV4)', disease: 'โรคโปลิโอ (กระตุ้นครั้งที่ 1)', age: '18 เดือน' },
        'MMR2':         { name: 'วัคซีนหัด-หัดเยอรมัน-คางทูม เข็ม 2 (MMR2)', disease: 'โรคหัด, โรคหัดเยอรมัน, โรคคางทูม (กระตุ้น)', age: '18 เดือน - 2.5 ปี' },
        'LJE2':         { name: 'วัคซีนไข้สมองอักเสบเจอี เข็ม 2 (JE2)', disease: 'โรคไข้สมองอักเสบเจอี (กระตุ้นครั้งที่ 2)', age: '2.5 ปี' },
        'LAJE2':        { name: 'วัคซีนไข้สมองอักเสบเจอี เข็ม 2 (JE2)', disease: 'โรคไข้สมองอักเสบเจอี (กระตุ้นครั้งที่ 2)', age: '2.5 ปี' },
        'DTP5':         { name: 'วัคซีนคอตีบ-บาดทะยัก-ไอกรน กระตุ้น 2 (DTP5)', disease: 'โรคคอตีบ, โรคบาดทะยัก, โรคไอกรน', age: '4-5 ปี' },
        'OPV5':         { name: 'วัคซีนโปลิโอชนิดหยอด ครั้งที่ 5 (OPV5)', disease: 'โรคโปลิโอ (กระตุ้นครั้งที่ 2)', age: '4-5 ปี' }
    };

    function formatCidNumber(cid) {
        if (!cid) return '-';
        const s = String(cid).replace(/\D/g, '');
        if (s.length === 13) {
            return s.substring(0, 1) + '-' + s.substring(1, 5) + '-' + s.substring(5, 10) + '-' + s.substring(10, 12) + '-' + s.substring(12, 13);
        }
        return String(cid);
    }

    function extractChildVaccineList(c) {
        if (!c) return [];
        const result = [];
        const seen = new Set();

        if (Array.isArray(c.vaccines)) {
            c.vaccines.forEach(v => {
                if (v && v.name) {
                    const norm = String(v.name).trim();
                    seen.add(norm);
                    seen.add(norm.toLowerCase());
                    result.push({
                        name: norm,
                        date: v.date || '-',
                        source: v.source || 'ข้อมูลฐาน'
                    });
                }
            });
        } else if (c.vaccines && typeof c.vaccines === 'object') {
            Object.keys(c.vaccines).forEach(k => {
                const val = c.vaccines[k];
                if (val && val !== '-' && val !== false) {
                    const norm = String(k).trim();
                    seen.add(norm);
                    seen.add(norm.toLowerCase());
                    result.push({
                        name: norm,
                        date: typeof val === 'string' ? val : '-',
                        source: 'ข้อมูลฐาน'
                    });
                }
            });
        }

        // ค้นหาเพิ่มเติมจาก rawRow
        try {
            const rowSource = c.rawRow || (typeof c === 'object' ? c : null);
            if (rowSource && window.VACCINE_EXPORT_COLUMNS && typeof window.getVaccineValue === 'function') {
                window.VACCINE_EXPORT_COLUMNS.forEach(col => {
                    const colLabel = col.label || col.code || '';
                    const isAlready = seen.has(colLabel) || (col.alts && col.alts.some(a => seen.has(a) || seen.has(String(a).toLowerCase())));
                    if (!isAlready && col.alts) {
                        const vVal = window.getVaccineValue(rowSource, col.alts);
                        if (vVal && vVal !== '-' && vVal !== '0') {
                            seen.add(colLabel);
                            result.push({
                                name: colLabel,
                                date: vVal,
                                source: 'ข้อมูลฐาน'
                            });
                        }
                    }
                });
            }
        } catch(e) {}

        return result;
    }

    function buildVaccineCertificateHtml(c) {
        if (!c) return '<div style="padding:20px; text-align:center;">ไม่พบข้อมูลเด็ก</div>';

        const vacList = extractChildVaccineList(c);
        let facName = 'สถานพยาบาลเครือข่ายสุขภาพอำเภอเทพา';
        try {
            if (typeof getFacilityDisplayName === 'function') {
                facName = getFacilityDisplayName(c.hcode, c.hname) || facName;
            } else if (c.hname) {
                facName = c.hname;
            }
        } catch(e) {}

        let dobDisplay = '-';
        try {
            if (c.birthDate) {
                if (typeof formatDate === 'function') dobDisplay = formatDate(c.birthDate);
                else dobDisplay = String(c.birthDate);
            }
        } catch(e) { dobDisplay = String(c.birthDate || '-'); }

        const formattedCid = formatCidNumber(c.cid || c.id);

        let addressParts = [];
        if (c.houseNumber && c.houseNumber !== '-') addressParts.push('บ้านเลขที่ ' + c.houseNumber);
        if (c.village && c.village !== '-') addressParts.push('หมู่ที่ ' + c.village);
        if (c.villageName && c.villageName !== '-') addressParts.push(c.villageName);
        if (c.subdistrict && c.subdistrict !== '-') addressParts.push('ต.' + c.subdistrict);
        addressParts.push('อ.เทพา จ.สงขลา');
        const fullAddress = addressParts.join(' ');

        let printDateStr = '';
        try {
            if (typeof formatThaiDate === 'function') {
                printDateStr = formatThaiDate(new Date(), true);
            } else {
                printDateStr = new Date().toLocaleDateString('th-TH');
            }
        } catch(e) { printDateStr = new Date().toLocaleDateString('th-TH'); }

        function formatVacItem(vac, idx) {
            const vName = vac.name || '-';
            const info = (typeof VACCINE_INFO_DICT !== 'undefined' && VACCINE_INFO_DICT[vName]) ? VACCINE_INFO_DICT[vName] : {
                name: vName,
                disease: 'สร้างเสริมภูมิคุ้มกันโรคตามเกณฑ์',
                age: '-'
            };
            let dateText = vac.date || '-';
            try {
                if (dateText !== '-' && typeof formatThaiDateShort === 'function') {
                    const parsed = new Date(dateText);
                    if (!isNaN(parsed.getTime())) dateText = formatThaiDateShort(parsed);
                }
            } catch(e) {}

            const srcBadge = (vac.source === 'รายงานติดตาม') ? 'ติดตาม' : 'ในระบบ';
            return {
                idx: idx + 1,
                name: info.name,
                disease: info.disease,
                age: info.age,
                dateText: dateText,
                srcBadge: srcBadge
            };
        }

        let tableContentHtml = '';
        if (!vacList || vacList.length === 0) {
            tableContentHtml = '<table style="width:100%; border-collapse:collapse; border: 1.5px solid #0f172a;">' +
                '<thead><tr style="background:#047857; color:white; font-size:11px;"><th style="padding:5px; width:35px; text-align:center;">ลำดับ</th><th style="padding:5px; text-align:left;">รายการวัคซีน</th><th style="padding:5px; width:90px; text-align:center;">วันที่ได้รับ</th></tr></thead>' +
                '<tbody><tr><td colspan="3" style="padding:12px; text-align:center; color:#64748b; font-size:11px;">ยังไม่มีประวัติการบันทึกการรับวัคซีนในระบบ</td></tr></tbody>' +
                '</table>';
        } else if (vacList.length > 10) {
            // เมื่อมีรายการวัคซีนมากกว่า 10 รายการ: จัดเป็น 2 คอลัมน์คู่ขนาน เพื่อให้อยู่ในหน้า A4 เดียวกันพอดี ไม่ล้นหน้า
            const mid = Math.ceil(vacList.length / 2);
            const leftItems = vacList.slice(0, mid);
            const rightItems = vacList.slice(mid);

            function buildMiniTable(items, startIdx) {
                let rows = '';
                items.forEach((vac, i) => {
                    const item = formatVacItem(vac, startIdx + i);
                    rows += '<tr style="border-bottom: 1px solid #cbd5e1;' + (i % 2 === 1 ? ' background:#f8fafc;' : '') + '">' +
                        '<td style="padding:2.5px 3px; text-align:center; font-size:10px; border-right:1px solid #cbd5e1; width:22px;">' + item.idx + '</td>' +
                        '<td style="padding:2.5px 5px; border-right:1px solid #cbd5e1; line-height:1.2;">' +
                            '<div style="font-weight:600; font-size:10.5px; color:#0f172a;">' + esc(item.name) + '</div>' +
                            '<div style="font-size:9px; color:#475569; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:210px;" title="' + esc(item.disease) + '">' + esc(item.disease) + '</div>' +
                        '</td>' +
                        '<td style="padding:2.5px 5px; text-align:center; font-weight:600; font-size:10.5px; color:#047857; width:78px; white-space:nowrap;">' + esc(item.dateText) + '</td>' +
                        '</tr>';
                });

                return '<table style="width:100%; border-collapse:collapse; border: 1.5px solid #0f172a;">' +
                    '<thead>' +
                        '<tr style="background:#047857; color:white; font-size:10px; line-height:1.2;">' +
                            '<th style="padding:3px 2px; width:22px; text-align:center; border:1px solid #065f46;">#</th>' +
                            '<th style="padding:3px 5px; text-align:left; border:1px solid #065f46;">วัคซีน / ป้องกันโรค</th>' +
                            '<th style="padding:3px 5px; width:78px; text-align:center; border:1px solid #065f46;">วันที่ได้รับ</th>' +
                        '</tr>' +
                    '</thead>' +
                    '<tbody>' + rows + '</tbody>' +
                '</table>';
            }

            tableContentHtml = '<div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items:start;">' +
                '<div>' + buildMiniTable(leftItems, 0) + '</div>' +
                '<div>' + buildMiniTable(rightItems, mid) + '</div>' +
            '</div>';
        } else {
            // กรณี 1-10 รายการ: แสดงตารางเดี่ยวเต็มความกว้างแถวสวยงาม
            let rows = '';
            vacList.forEach((vac, idx) => {
                const item = formatVacItem(vac, idx);
                rows += '<tr style="border-bottom: 1px solid #cbd5e1;' + (idx % 2 === 1 ? ' background:#f8fafc;' : '') + '">' +
                    '<td style="padding:4px 4px; text-align:center; font-size:11px; border-right:1px solid #cbd5e1; width:30px;">' + item.idx + '</td>' +
                    '<td style="padding:4px 8px; font-weight:600; font-size:11.5px; color:#0f172a; border-right:1px solid #cbd5e1; width:28%;">' + esc(item.name) + '</td>' +
                    '<td style="padding:4px 8px; font-size:11px; color:#334155; border-right:1px solid #cbd5e1;">' + esc(item.disease) + '<span style="color:#64748b; font-size:10px;"> (' + esc(item.age) + ')</span></td>' +
                    '<td style="padding:4px 8px; text-align:center; font-weight:600; font-size:11.5px; color:#047857; width:20%;">' + esc(item.dateText) + '</td>' +
                    '</tr>';
            });

            tableContentHtml = '<table style="width:100%; border-collapse:collapse; border: 1.5px solid #0f172a;">' +
                '<thead>' +
                    '<tr style="background:#047857; color:white; font-size:11px;">' +
                        '<th style="padding:4px 4px; width:30px; text-align:center; border:1px solid #065f46;">#</th>' +
                        '<th style="padding:4px 8px; width:28%; text-align:left; border:1px solid #065f46;">รายการวัคซีน</th>' +
                        '<th style="padding:4px 8px; text-align:left; border:1px solid #065f46;">ป้องกันโรค / ช่วงอายุตามเกณฑ์</th>' +
                        '<th style="padding:4px 8px; width:20%; text-align:center; border:1px solid #065f46;">วันที่ได้รับวัคซีน</th>' +
                    '</tr>' +
                '</thead>' +
                '<tbody>' + rows + '</tbody>' +
            '</table>';
        }

        const statusNote = c.status
            ? '<span style="font-weight:600; color:#047857;">' + esc(c.status) + '</span>'
            : '<span style="font-weight:600; color:#047857;">ตามเกณฑ์</span>';

        return '<div class="vac-cert-print-sheet" style="font-family:\'Sarabun\',\'Kanit\',sans-serif; color:#0f172a; line-height:1.25; padding: 2mm 4mm; box-sizing:border-box;">' +
            '<!-- HEADER SECTION -->' +
            '<div style="display:flex; align-items:center; justify-content:center; gap:12px; margin-bottom: 6px; border-bottom: 1.5px solid #047857; padding-bottom: 4px;">' +
                '<div style="width:38px; height:38px; flex-shrink:0;">' +
                    '<svg viewBox="0 0 100 100" width="38" height="38">' +
                        '<circle cx="50" cy="50" r="46" fill="#047857" stroke="#065f46" stroke-width="2"/>' +
                        '<circle cx="50" cy="50" r="41" fill="#ffffff"/>' +
                        '<path d="M50 15 L50 85 M15 50 L85 50" stroke="#047857" stroke-width="10" stroke-linecap="round"/>' +
                        '<circle cx="50" cy="50" r="16" fill="#047857"/>' +
                        '<circle cx="50" cy="50" r="9" fill="#ffffff"/>' +
                    '</svg>' +
                '</div>' +
                '<div style="text-align:center; flex-grow:1;">' +
                    '<div style="font-size:15.5px; font-weight:700; color:#047857; letter-spacing:0.3px; margin-bottom:1px; line-height:1.2;">เอกสารรับรองประวัติการได้รับวัคซีน</div>' +
                    '<div style="font-size:9.5px; font-weight:600; color:#475569; letter-spacing:0.8px; margin-bottom:2px; line-height:1.1;">CERTIFICATE OF IMMUNIZATION HISTORY</div>' +
                    '<div style="font-size:11.5px; font-weight:600; color:#0f172a; line-height:1.2;">' + esc(facName) + '</div>' +
                    '<div style="font-size:10px; color:#475569; line-height:1.1;">เครือข่ายบริการสุขภาพอำเภอเทพา จังหวัดสงขลา</div>' +
                '</div>' +
                '<div style="width:38px; flex-shrink:0; text-align:right;">' +
                    '<span style="font-size:9px; color:#047857; border:1px solid #047857; padding:1px 5px; border-radius:3px; display:inline-block; font-weight:600;">A4</span>' +
                '</div>' +
            '</div>' +

            '<!-- META DETAILS ROW -->' +
            '<div style="display:flex; justify-content:space-between; align-items:center; font-size:10.5px; margin-bottom: 5px; color:#334155;">' +
                '<div><strong>เลขที่ประจำตัวผู้ป่วย (HN):</strong> <span style="font-family:monospace; font-size:12px; font-weight:700; color:#0f172a;">' + esc(c.hn || '-') + '</span></div>' +
                '<div><strong>วันที่ออกเอกสาร:</strong> ' + esc(printDateStr) + '</div>' +
            '</div>' +

            '<!-- CHILD PROFILE BOX -->' +
            '<div style="border: 1px solid #047857; border-radius: 5px; background: #f8fafc; padding: 5px 10px; margin-bottom: 6px;">' +
                '<div style="display:grid; grid-template-columns: 1.2fr 1fr; gap: 2px 14px; font-size: 11px; line-height:1.25;">' +
                    '<div><strong>ชื่อ-นามสกุล:</strong> <span style="font-size:12.5px; font-weight:700; color:#047857;">' + esc(c.fullname || '-') + '</span></div>' +
                    '<div><strong>เลขประจำตัวประชาชน (CID):</strong> <span style="font-family:monospace; font-size:11.5px; font-weight:600;">' + esc(formattedCid) + '</span></div>' +
                    '<div><strong>วัน/เดือน/ปีเกิด:</strong> ' + esc(dobDisplay) + '</div>' +
                    '<div><strong>อายุ:</strong> ' + esc(c.age || '-') + '</div>' +
                    '<div><strong>ชื่อบิดา:</strong> ' + esc(c.fatherName || '-') + '</div>' +
                    '<div><strong>ชื่อมารดา:</strong> ' + esc(c.motherName || '-') + '</div>' +
                    '<div style="grid-column: span 2;"><strong>ที่อยู่:</strong> ' + esc(fullAddress) + '</div>' +
                '</div>' +
            '</div>' +

            '<!-- TABLE SECTION -->' +
            '<div style="margin-bottom: 6px;">' +
                '<div style="font-size:11px; font-weight:700; color:#047857; margin-bottom:3px; display:flex; justify-content:space-between;">' +
                    '<span><i class="fas fa-syringe"></i> รายการประวัติการได้รับวัคซีนที่บันทึกไว้ในระบบ</span>' +
                    '<span>รวมทั้งสิ้น ' + vacList.length + ' รายการ</span>' +
                '</div>' +
                tableContentHtml +
            '</div>' +

            '<!-- SUMMARY NOTE -->' +
            '<div style="background:#f1f5f9; border-left: 3px solid #047857; padding: 4px 8px; font-size: 10.5px; margin-bottom: 6px; line-height:1.2;">' +
                '<strong>สรุปผลการประเมิน:</strong> บุคคลดังกล่าวข้างต้น มีประวัติการได้รับวัคซีนสร้างเสริมภูมิคุ้มกันโรคสะสมจำนวน <strong>' + vacList.length + '</strong> รายการ (สถานะ: ' + statusNote + ')' +
            '</div>' +

            '<!-- SIGNATURE & ENDORSEMENT SECTION -->' +
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-top: 6px; padding-top: 4px; page-break-inside:avoid; break-inside:avoid;">' +
                '<!-- STAMP BOX -->' +
                '<div style="width:130px; height:70px; border:1px dashed #94a3b8; border-radius:6px; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#94a3b8; font-size:9.5px; text-align:center;">' +
                    '<i class="fas fa-stamp" style="font-size:15px; margin-bottom:2px; opacity:0.6;"></i>' +
                    '<span>( ตราประทับหน่วยบริการ )</span>' +
                '</div>' +

                '<!-- SIGNATURE BOX -->' +
                '<div style="text-align:center; width:250px; font-size:10.5px; color:#0f172a; line-height:1.35;">' +
                    '<div style="font-size:10px; margin-bottom:3px; color:#475569;">ขอรับรองว่าประวัติการได้รับวัคซีนถูกต้องตรงตามฐานข้อมูลจริง</div>' +
                    '<div style="margin-bottom:2px;">ลงชื่อ ................................................................ ผู้รับรอง</div>' +
                    '<div style="margin-bottom:2px;">( ................................................................ )</div>' +
                    '<div style="margin-bottom:2px; font-size:10px; color:#475569;">ตำแหน่ง ................................................................</div>' +
                    '<div style="font-size:10px; color:#475569;">วันที่ ............ / ............ / ................</div>' +
                '</div>' +
            '</div>' +

            '<!-- FOOTER NOTE -->' +
            '<div style="border-top: 1px solid #cbd5e1; margin-top: 5px; padding-top: 3px; font-size: 8.5px; color: #64748b; display:flex; justify-content:space-between;">' +
                '<span>* เอกสารรับรองนี้ออกโดยระบบติดตามวัคซีนเด็ก เครือข่ายสุขภาพอำเภอเทพา</span>' +
                '<span>พิมพ์เมื่อ: ' + esc(printDateStr) + '</span>' +
            '</div>' +
        '</div>';
    }

    function ensureVaccineHistoryModal() {
        if (document.getElementById('vacHistoryModal')) return;

        const modalHtml = 
            '<div id="vacHistoryModal" class="modal" style="z-index: 99999;">' +
                '<div class="modal-content" style="max-width: 880px; width: 95%; max-height: 94vh; display: flex; flex-direction: column; border-radius: 16px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.35);">' +
                    '<div class="modal-header" style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: white; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center;">' +
                        '<div style="display:flex; align-items:center; gap:10px;">' +
                            '<span style="background: rgba(255,255,255,0.2); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px;">' +
                                '<i class="fas fa-file-medical"></i>' +
                            '</span>' +
                            '<div>' +
                                '<h3 style="margin:0; font-size: 16.5px; color:#fff; font-weight: 600;">พิมพ์เอกสารรับรองประวัติการได้รับวัคซีน</h3>' +
                                '<div style="font-size: 11.5px; color: rgba(255,255,255,0.85);">สำหรับแนบสมัครเรียน, ย้ายสถานพยาบาล หรือใช้เป็นหลักฐานทางการแพทย์ (A4 หน้าเดียว)</div>' +
                            '</div>' +
                        '</div>' +
                        '<button class="modal-close" onclick="closeVaccineHistoryModal()" style="color:white; font-size:24px; cursor:pointer; background:none; border:none; line-height:1;">&times;</button>' +
                    '</div>' +

                    '<!-- ACTION TOOLBAR -->' +
                    '<div style="padding: 10px 18px; background: #ecfdf5; border-bottom: 1px solid #d1fae5; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">' +
                        '<div style="font-size: 12px; color: #065f46; display: flex; align-items: center; gap: 6px;">' +
                            '<i class="fas fa-check-circle" style="color:#059669;"></i> ตรวจสอบเอกสารตัวอย่างด้านล่าง พร้อมสั่งพิมพ์ลงบนกระดาษ A4 ได้พอดี 1 หน้า' +
                        '</div>' +
                        '<div style="display: flex; gap: 8px;">' +
                            '<button class="btn" onclick="executePrintVaccineHistory()" style="background: #059669; color: white; border: none; padding: 6px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 4px rgba(5,150,105,0.3);">' +
                                '<i class="fas fa-print"></i> สั่งพิมพ์เอกสาร (A4)' +
                            '</button>' +
                            '<button class="btn" onclick="closeVaccineHistoryModal()" style="background: #e2e8f0; color: #475569; border: none; padding: 6px 14px; border-radius: 8px; font-size: 13px; cursor: pointer;">' +
                                'ปิดหน้าต่าง' +
                            '</button>' +
                        '</div>' +
                    '</div>' +

                    '<!-- PREVIEW SHEET AREA -->' +
                    '<div class="modal-body" style="padding: 16px; overflow-y: auto; background: #475569; display: flex; justify-content: center;">' +
                        '<div id="vacHistoryPreviewSheet" style="background: white; width: 100%; max-width: 210mm; min-height: 250mm; padding: 5mm 8mm; box-shadow: 0 8px 30px rgba(0,0,0,0.4); box-sizing: border-box; border-radius: 4px;">' +
                            '<!-- Dynamic preview inserted here -->' +
                        '</div>' +
                    '</div>' +

                    '<!-- MODAL FOOTER -->' +
                    '<div style="padding: 10px 18px; background: #f8fafc; border-top: 1px solid #e2e8f0; display:flex; justify-content:flex-end; gap:8px;">' +
                        '<button class="btn" onclick="executePrintVaccineHistory()" style="background: #059669; color: white; border: none; padding: 7px 18px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">' +
                            '<i class="fas fa-print"></i> พิมพ์เอกสารนี้' +
                        '</button>' +
                        '<button class="btn" onclick="closeVaccineHistoryModal()" style="background: #e2e8f0; color: #475569; border: none; padding: 7px 14px; border-radius: 8px; font-size: 13px; cursor: pointer;">' +
                            'ปิด' +
                        '</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }
    window.openVaccineHistoryModal = async function(childIdOrHn) {
        try {
            let c = null;
            if (childIdOrHn && typeof childIdOrHn === 'object') {
                c = childIdOrHn;
            } else if (childIdOrHn) {
                const s = String(childIdOrHn).trim();
                if (window.CHILD_DETAIL_MAP && window.CHILD_DETAIL_MAP[s]) {
                    c = window.CHILD_DETAIL_MAP[s];
                } else if (window.CURRENT_CHILD_DETAIL && (
                    String(window.CURRENT_CHILD_DETAIL.id || '').trim() === s ||
                    String(window.CURRENT_CHILD_DETAIL.hn || '').trim() === s ||
                    String(window.CURRENT_CHILD_DETAIL.cid || '').trim() === s
                )) {
                    c = window.CURRENT_CHILD_DETAIL;
                }
            }

            if (!c && window.CURRENT_CHILD_DETAIL) {
                c = window.CURRENT_CHILD_DETAIL;
            }

            // ถ้ายังไม่พบ ให้ลองโหลดจาก server
            if (!c && childIdOrHn && (typeof childIdOrHn === 'string' || typeof childIdOrHn === 'number')) {
                if (typeof showLoading === 'function') showLoading('กำลังโหลดข้อมูลประวัติวัคซีน...');
                try {
                    const res = await callGAS('getChildDetail', [childIdOrHn]);
                    if (typeof hideLoading === 'function') hideLoading();
                    if (res && res.success && res.child) {
                        c = res.child;
                    }
                } catch(e) {
                    if (typeof hideLoading === 'function') hideLoading();
                }
            }

            if (!c) {
                return Swal.fire('แจ้งเตือน', 'ไม่พบข้อมูลเด็กที่ต้องการพิมพ์ประวัติวัคซีน', 'warning');
            }

            window.CURRENT_CHILD_DETAIL = c;
            if (typeof Swal !== 'undefined' && Swal.close) Swal.close();
            ensureVaccineHistoryModal();

            const previewContainer = document.getElementById('vacHistoryPreviewSheet');
            if (previewContainer) {
                previewContainer.innerHTML = buildVaccineCertificateHtml(c);
            }

            const modalEl = document.getElementById('vacHistoryModal');
            if (modalEl) {
                modalEl.classList.add('active');
                modalEl.style.display = 'flex';
                modalEl.style.opacity = '1';
                modalEl.style.visibility = 'visible';
            }
        } catch(err) {
            console.error('openVaccineHistoryModal error:', err);
            Swal.fire('ผิดพลาด', 'เกิดข้อผิดพลาดในการเปิดพิมพ์ประวัติวัคซีน: ' + err.message, 'error');
        }
    };

    window.closeVaccineHistoryModal = function() {
        const modalEl = document.getElementById('vacHistoryModal');
        if (modalEl) {
            modalEl.classList.remove('active');
            modalEl.style.display = 'none';
            modalEl.style.opacity = '0';
            modalEl.style.visibility = 'hidden';
        }
    };

    window.executePrintVaccineHistory = function() {
        try {
            const c = window.CURRENT_CHILD_DETAIL;
            if (!c) return Swal.fire('แจ้งเตือน', 'ไม่พบข้อมูลเด็ก', 'warning');

            let printArea = document.getElementById('vacHistoryPrintArea');
            if (!printArea) {
                printArea = document.createElement('div');
                printArea.id = 'vacHistoryPrintArea';
                printArea.className = 'vac-history-print-area';
                document.body.appendChild(printArea);
            }

            printArea.innerHTML = buildVaccineCertificateHtml(c);
            document.body.classList.add('printing-vac-history');

            // Audit Log
            if (typeof logActivity === 'function') {
                logActivity('PRINT', 'print', 'พิมพ์เอกสารรับรองประวัติการได้รับวัคซีน: ' + (c.fullname || c.hn || '-'));
            }

            setTimeout(function() {
                window.print();
                setTimeout(function() {
                    document.body.classList.remove('printing-vac-history');
                    printArea.innerHTML = '';
                }, 800);
            }, 150);
        } catch(e) {
            console.error('executePrintVaccineHistory error:', e);
            Swal.fire('ผิดพลาด', 'ไม่สามารถสั่งพิมพ์ได้: ' + e.message, 'error');
        }
    };

    window.printVaccineHistory = async function(childOrId) {
        openVaccineHistoryModal(childOrId);
    };

    function showChildDetail(c) {
        window.CURRENT_CHILD_DETAIL = c;
        window.CHILD_DETAIL_MAP = window.CHILD_DETAIL_MAP || {};
        if (c.id) window.CHILD_DETAIL_MAP[String(c.id).trim()] = c;
        if (c.hn) window.CHILD_DETAIL_MAP[String(c.hn).trim()] = c;
        if (c.cid) window.CHILD_DETAIL_MAP[String(c.cid).trim()] = c;
        const resolvedVaccines = (typeof extractChildVaccineList === 'function') ? extractChildVaccineList(c) : (c.vaccines || []);
        const vaccineRows = resolvedVaccines.map(function(vacData) {
            const sourceBadge = vacData.source === 'รายงานติดตาม' ?
                '<span style="font-size:10px; background:#dcfce7; color:#059669; padding:2px 6px; border-radius:4px; margin-left:8px;">ติดตาม</span>' :
                '<span style="font-size:10px; background:#e0f2fe; color:#0284c7; padding:2px 6px; border-radius:4px; margin-left:8px;">ข้อมูลฐาน</span>';

            const dateDisplay = vacData.date && vacData.date !== '-' ? formatThaiDateShort(vacData.date) : vacData.date || '-';

            return '<tr style="border-bottom: 1px solid #f1f5f9;">' +
                '<td style="padding:8px 4px; font-weight:500; color:#334155;">' + esc(vacData.name) + sourceBadge +
                '</td>' +
                '<td style="padding:8px 4px; color:#28c76f; text-align:right;">' + esc(dateDisplay) + '</td>' +
                '</tr>';
        });

        const cleanPhone = (c.phone && c.phone !== '-') ? c.phone.replace(/[^0-9+]/g, '') : '';
        const phoneHtml = cleanPhone ?
            '<a href="tel:' + cleanPhone + '" class="btn-call-pill" title="กดเพื่อโทรออก"><i class="fas fa-phone-alt"></i> โทร ' + esc(c.phone) + '</a>' : '<span style="color:#94a3b8;">-</span>';

        let gpsHtml = '<span style="color:#94a3b8;">-</span>';
        if (c.gps && c.gps.includes(',')) {
            const coords = c.gps.split(',');
            const lat = parseFloat(coords[0]);
            const lng = parseFloat(coords[1]);
            if (!isNaN(lat) && !isNaN(lng)) {
                gpsHtml = '<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">' +
                    '<a href="https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng + '" target="_blank" class="btn-nav-pill" title="เปิด Google Maps นำทาง"><i class="fas fa-directions"></i> นำทาง Google Maps</a>' +
                    '<a href="https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng + '#map=16/' + lat + '/' + lng + '" target="_blank" style="font-size:11px; color:#64748b; text-decoration:none;"><i class="fas fa-map-pin"></i> พิกัด</a>' +
                    '</div>';
            }
        }

        Swal.fire({
            title: c.fullname,
            html: '<div style="text-align:left;font-family:Kanit,sans-serif">' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;margin-bottom:16px; padding: 12px; background: #f8fafc; border-radius: 8px;">' +
                '<div><small style="color:#64748b; font-size:12px;">HN</small><div style="font-weight:500;">' + esc(c.hn || '-') + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">สถานพยาบาล</small><div style="font-weight:600; color:#4f46e5;">' + esc(getFacilityDisplayName(c.hcode, c.hname)) + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">วันเกิด</small><div style="font-weight:500;">' + formatDate(c.birthDate) + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">อายุ</small><div style="font-weight:500;">' + esc(((typeof calculateAgeString === 'function' ? calculateAgeString(c.birthDate || c.dob) : '') || c.age || '-')) + '</div></div>' +
                '<div style="grid-column:1/-1"><small style="color:#64748b; font-size:12px;">ที่อยู่</small><div style="font-weight:500;">บ้าน ' + esc(c.houseNumber) + ' หมู่ ' + esc(c.village) + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">โทรศัพท์</small><div style="font-weight:500;">' + phoneHtml + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">พิกัด GPS</small><div style="font-weight:500;">' + gpsHtml + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">อสม.ประจำ</small><div style="font-weight:500;">' + esc(c.asm || '-') + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">บิดา</small><div style="font-weight:500;">' + esc(c.fatherName || '-') + '</div></div>' +
                '<div><small style="color:#64748b; font-size:12px;">มารดา</small><div style="font-weight:500;">' + esc(c.motherName || '-') + '</div></div>' +
                '<div style="grid-column:1/-1"><small style="color:#64748b; font-size:12px;">โรงเรียน / ศูนย์พัฒนาเด็กเล็ก (ศพด.)</small><div style="font-weight:600; color:#2563eb;"><i class="fas fa-school" style="margin-right:4px;"></i>' + esc(c.school || 'ยังไม่ระบุ') + '</div></div>' +
                '</div>' +
                '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">' +
                '<strong style="font-size:15px; color:#0f172a;"><i class="fas fa-syringe" style="color:#0284c7;"></i> ประวัติการรับวัคซีนทั้งหมด</strong>' +
                '<div style="display:flex; align-items:center; gap:8px;">' +
                '<button class="action-btn" style="color:#0284c7; background:#e0f2fe; padding:4px 10px; border-radius:6px; font-size:12px; font-weight:500; cursor:pointer;" onclick="openSlipForChildFromDetail(\'' + esc(c.id || c.hn) + '\')"><i class="fas fa-print"></i> พิมพ์ใบนัด</button>' +
                '<button class="action-btn" style="color:#059669; background:#dcfce7; padding:4px 10px; border-radius:6px; font-size:12px; font-weight:500; cursor:pointer;" onclick="openVaccineHistoryModal(\'' + esc(c.id || c.hn) + '\')"><i class="fas fa-file-medical"></i> พิมพ์ประวัติวัคซีน</button>' +
                '<span style="font-size:12px; color:#64748b;">รวม ' + vaccineRows.length + ' รายการ</span>' +
                '</div>' +
                '</div>' +
                '<div style="max-height:220px;overflow-y:auto; border: 1px solid #e2e8f0; border-radius: 6px; padding: 0 12px;">' +
                (vaccineRows.length > 0 ?
                    '<table style="width:100%;border-collapse:collapse; font-size:14px;"><tbody>' + vaccineRows.join('') + '</tbody></table>' :
                    '<div style="color:#94a3b8;text-align:center;padding:20px 0;"><i class="fas fa-inbox fa-2x" style="margin-bottom:8px; opacity:0.5;"></i><br>ยังไม่มีข้อมูลการรับวัคซีน</div>'
                    ) +
                '</div></div>',
            width: 650,
            confirmButtonColor: '#0284c7',
            confirmButtonText: 'ปิด'
        });
    }

    // ============================================================
    // USERS PAGE
    // ============================================================

    async function loadUsersPage() {
        const page = document.getElementById('usersPage');
        page.classList.add('active');
        showLoading();

        try {
            const result = await callGAS('getUsers', [APP.currentUser.role, APP.currentUser.hcode]);
            hideLoading();
            const users = result.success ? result.users : [];
            APP.usersList = users;

            page.innerHTML =
                '<div class="page-title"><i class="fas fa-users-cog"></i> จัดการผู้ใช้งาน</div>' +
                '<div class="filter-bar"><button class="btn-add" id="addUserBtn"><i class="fas fa-plus"></i> เพิ่มผู้ใช้งาน</button></div>' +
                '<div class="data-table" style="width:100%; overflow-x:auto;"><table id="usersTable">' +
                '<thead><tr><th>สถานพยาบาล</th><th>ชื่อผู้ใช้</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>หมู่ที่</th><th>ตำบล</th><th>สถานะ</th><th>จัดการ</th></tr></thead>' +
                '<tbody>' + users.map(function(u) {
                    
                    let statusDisplay = '';
                    if (u.status === 'active') statusDisplay = '<span class="status-badge status-ontime">ใช้งาน</span>';
                    else if (u.status === 'register') statusDisplay = '<span class="status-badge status-missed">รออนุมัติ</span>';
                    else statusDisplay = '<span class="status-badge status-refused">ระงับ</span>';


                    // เงื่อนไขสิทธิ์การแสดงปุ่มอนุมัติ
                    let canApprove = false;
                    if (u.status === 'register') {
                        if (APP.currentUser.role === 'Admin_Ampur') canApprove = true;
                        if (APP.currentUser.role === 'Admin_HOS' && u.hcode === APP.currentUser.hcode) canApprove = true;
                    }
                    
                    let approveBtn = canApprove ? `<button class="action-btn" style="color:#28c76f;" title="อนุมัติการใช้งาน" onclick="approveUser('${esc(u.username)}', '${esc(u.id || '')}')"><i class="fas fa-user-check"></i></button>` : '';

                    return '<tr>' +
                        '<td><span style="color:#0284c7; font-weight:500;">' + esc(getFacilityDisplayName(u.hcode)) + '</span></td>' +
                        '<td>' + esc(u.username) + '</td>' +
                        '<td>' + esc(u.fullname) + '</td>' +
                        '<td><span class="role-badge ' + getRoleClass(u.role) + '">' + esc(u.role) + '</span></td>' +
                        '<td>' + esc(u.village) + '</td>' +
                        '<td><span style="color:#10b981; font-weight:500;">' + esc(u.subdistrict) + '</span></td>' +
                        '<td>' + statusDisplay + '</td>' +
                        '<td style="white-space:nowrap;">' + approveBtn +
                        '<button class="action-btn edit" title="แก้ไข" onclick="editUser(\'' + esc(u.username) + '\')"><i class="fas fa-edit"></i></button>' +
                        (u.username !== 'admin' ? '<button class="action-btn delete" title="ลบ" onclick="confirmDeleteUser(\'' + esc(u.username) + '\')"><i class="fas fa-trash"></i></button>' : '') +
                        '</td></tr>';
                }).join('') +
                '</tbody></table></div>';

            initDT('usersTable');
            ensureUserModal();
            document.getElementById('addUserBtn').addEventListener('click', openAddUserModal);

        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    function ensureUserModal() {
        if (document.getElementById('userModal')) return;
        document.body.insertAdjacentHTML('beforeend',
            '<div id="userModal" class="modal">' +
            '<div class="modal-content">' +
            '<div class="modal-header"><h3 id="userModalTitle">เพิ่มผู้ใช้งาน</h3><button class="modal-close" onclick="closeUserModal()">×</button></div>' +
            '<div class="modal-body">' +
            '<input type="hidden" id="userModalMode" value="add">' +
            '<input type="hidden" id="userModalOriginal" value=""><input type="hidden" id="userModalId" value="">' +
            '<div class="form-group"><label class="form-label-req">ชื่อผู้ใช้</label><input type="text" id="um_username" placeholder="ตัวอักษรภาษาอังกฤษ/ตัวเลข"></div>' +
            '<div class="form-group"><label class="form-label-req">รหัสผ่าน</label><input type="password" id="um_password" placeholder="อย่างน้อย 6 ตัวอักษร"></div>' +
            '<div class="form-group"><label class="form-label-req">ชื่อ-นามสกุล</label><input type="text" id="um_fullname"></div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label>รหัสสถานพยาบาล (hcode)</label>' +
            '<select id="um_hcode" onchange="updateVillageDropdowns()">' +
            '<option value="">-- เลือกรหัสสถานพยาบาล --</option>' +
            '<option value="00860">สสอ.เทพา (00860)</option><option value="09491">รพ.สต.ตูหยง (09491)</option>' +
            '<option value="09492">รพ.สต.ตาแปด (09492)</option><option value="09493">รพ.สต.เกาะสะบ้า (09493)</option>' +
            '<option value="09494">รพ.สต.ลำไพล (09494)</option><option value="09495">รพ.สต.ท่าไทร (09495)</option>' +
            '<option value="09496">รพ.สต.ท่าม่วง (09496)</option><option value="09497">รพ.สต.พรุชิง (09497)</option>' +
            '<option value="09498">รพ.สต.วังใหญ่ (09498)</option><option value="09499">รพ.สต.สะกอม (09499)</option>' +
            '<option value="09500">รพ.สต.ท่าแมงลัก (09500)</option><option value="11915">รพ.สต.ทุ่งโดน (11915)</option>' +
            '<option value="11390">รพ.เทพา (11390)</option>' +
            '<option value="15107">PCU2 (15107)</option><option value="15109">PCU1 (15109)</option>' +
            '</select></div>' +
            '<div class="form-group"><label>ตำแหน่ง</label><select id="um_role"><option value="เจ้าหน้าที่">เจ้าหน้าที่</option><option value="อสม.">อสม.</option><option value="Admin_HOS">Admin ระดับสถานพยาบาล</option><option value="Admin_Ampur">Admin ระดับอำเภอ</option></select></div>' +
            '</div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label>ตำบลที่รับผิดชอบ</label><select id="um_subdistrict" onchange="filterVillagesBySub()"><option value="">-- เลือกตำบล --</option></select></div>' +
            '<div class="form-group"><label>หมู่ที่รับผิดชอบ</label><select id="um_village"><option value="">-- เลือกหมู่ที่ --</option></select></div>' +
            '</div>' +
            '<div class="form-group" id="um_status_group" style="display:none;"><label>สถานะผู้ใช้งาน</label><select id="um_status"><option value="active">เปิดใช้งาน (Active)</option><option value="register">รออนุมัติ (Register)</option><option value="inactive">ระงับ (Inactive)</option></select></div>' +
            '</div>' +
            '<div class="modal-footer"><button class="btn-cancel" onclick="closeUserModal()">ยกเลิก</button><button class="btn-save" onclick="saveUser()">บันทึก</button></div>' +
            '</div>' +
            '</div>');
    }

    window.updateVillageDropdowns = async function() {
        const hcode = document.getElementById('um_hcode').value;
        const subSelect = document.getElementById('um_subdistrict');
        const vilSelect = document.getElementById('um_village');
        
        subSelect.innerHTML = '<option value="">-- โหลดข้อมูล... --</option>';
        vilSelect.innerHTML = '<option value="">-- โหลดข้อมูล... --</option>';
        
        if (!hcode) {
            subSelect.innerHTML = '<option value="">-- เลือกตำบล --</option>';
            vilSelect.innerHTML = '<option value="">-- เลือกหมู่ที่ --</option>';
            return;
        }
        
        try {
            // ดึงข้อมูลหมู่บ้านทั้งหมด (เก็บไว้ใน Cache เพื่อไม่ให้โหลดซ้ำบ่อย)
            if (!APP.allVillagesCache) {
                const res = await callGAS('getVillages', []);
                if (res.success) APP.allVillagesCache = res.villages;
                else APP.allVillagesCache = [];
            }
            
            // กรองหาหมู่บ้านและตำบลที่ตรงกับ hcode
            const normHc = String(hcode).replace(/^0+/, '');
            let filtered = APP.allVillagesCache.filter(v => String(v.hcode || '').replace(/^0+/, '') === normHc);
            if (typeof getOfficerVillagesForFacility === 'function' && filtered.length < 3) {
                const fb = await getOfficerVillagesForFacility(hcode);
                if (fb && fb.length > 0) {
                    const existing = new Set(filtered.map(x => String(x.village_no || x.no)));
                    fb.forEach(f => { if (!existing.has(String(f.no))) filtered.push({ village_no: f.no, no: f.no, village_name: f.rawName || f.name, name: f.name, subdistrict: f.subdistrict || '-', hcode: hcode }); });
                }
            }
            APP.currentHcodeVillages = filtered;
            
            const subs = [...new Set(filtered.map(v => v.subdistrict).filter(Boolean))];
            subSelect.innerHTML = '<option value="">-- เลือกตำบล --</option>' + 
                subs.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
            
            const vils = [...new Set(filtered.map(v => v.village_no).filter(Boolean))].sort((a,b)=>parseInt(a)-parseInt(b));
            vilSelect.innerHTML = '<option value="">-- เลือกหมู่ที่ --</option>' + 
                vils.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
                
        } catch(e) {
            console.error(e);
            subSelect.innerHTML = '<option value="">-- เลือกตำบล --</option>';
            vilSelect.innerHTML = '<option value="">-- เลือกหมู่ที่ --</option>';
        }
    };

    window.filterVillagesBySub = function() {
        const sub = document.getElementById('um_subdistrict').value;
        const vilSelect = document.getElementById('um_village');
        let filtered = APP.currentHcodeVillages || [];
        
        if (sub) {
            filtered = filtered.filter(v => v.subdistrict === sub);
        }
        
        const vils = [...new Set(filtered.map(v => v.village_no).filter(Boolean))].sort((a,b)=>parseInt(a)-parseInt(b));
        vilSelect.innerHTML = '<option value="">-- เลือกหมู่ที่ --</option>' + 
            vils.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
    };

    window.openAddUserModal = function() {
        document.getElementById('userModalTitle').textContent = 'เพิ่มผู้ใช้งาน';
        document.getElementById('userModalMode').value = 'add';
        document.getElementById('userModalOriginal').value = '';
        document.getElementById('userModalId').value = '';
        document.getElementById('um_username').value = '';
        document.getElementById('um_username').disabled = false;
        document.getElementById('um_password').value = '';
        document.getElementById('um_password').placeholder = 'อย่างน้อย 6 ตัวอักษร';
        document.getElementById('um_fullname').value = '';
        document.getElementById('um_role').value = 'เจ้าหน้าที่';
        
        document.getElementById('um_hcode').value = '';
        document.getElementById('um_subdistrict').innerHTML = '<option value="">-- เลือกตำบล --</option>';
        document.getElementById('um_village').innerHTML = '<option value="">-- เลือกหมู่ที่ --</option>';
        
        
        // หากผู้ดูแลระบบเป็นคนกดเพิ่ม จะขึ้นให้ปรับ Status ได้ (ตั้งค่าปกติเป็น active)
        if (APP.currentUser && (APP.currentUser.role === 'Admin_Ampur' || APP.currentUser.role === 'Admin_HOS')) {
            document.getElementById('um_status_group').style.display = 'block';
            document.getElementById('um_status').value = 'active'; 
        } else {
            // หากไม่ได้ล็อกอิน (กดสมัครเข้ามาเอง) จะซ่อน Status และส่งค่าไปเป็น register อัตโนมัติ
            document.getElementById('um_status_group').style.display = 'none';
        }
        
        document.getElementById('userModal').classList.add('active');
    };

    window.editUser = async function(username) {
        try {
            ensureUserModal();
            let u = (APP.usersList || []).find(function(x) { return x.username === username; });
            if (!u) {
                showLoading('กำลังโหลดข้อมูล...');
                const res = await callGAS('getUsers', [APP.currentUser ? APP.currentUser.role : '', APP.currentUser ? APP.currentUser.hcode : '']);
                hideLoading();
                if (res.success && res.users) {
                    APP.usersList = res.users;
                    u = res.users.find(function(x) { return x.username === username; });
                }
            }
            if (!u) return Swal.fire('ผิดพลาด', 'ไม่พบผู้ใช้งาน', 'error');
            
            document.getElementById('userModalTitle').textContent = 'แก้ไขผู้ใช้งาน';
            document.getElementById('userModalMode').value = 'edit';
            document.getElementById('userModalOriginal').value = username;
            document.getElementById('userModalId').value = u.id || '';
            document.getElementById('um_username').value = u.username;
            const isNonEnglish = !/^[a-zA-Z0-9_]+$/.test(u.username || '');
            document.getElementById('um_username').disabled = !isNonEnglish;
            if (isNonEnglish) { document.getElementById('um_username').style.border = '2px solid #f59e0b'; } else { document.getElementById('um_username').style.border = ''; }
            document.getElementById('um_password').value = '';
            document.getElementById('um_password').placeholder = 'เว้นว่างไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน';
            document.getElementById('um_fullname').value = u.fullname;
            document.getElementById('um_role').value = u.role;
            
            document.getElementById('um_hcode').value = u.hcode === '-' ? '' : u.hcode;
            await window.updateVillageDropdowns(); 
            
            document.getElementById('um_subdistrict').value = u.subdistrict === '-' ? '' : u.subdistrict;
            window.filterVillagesBySub();
            document.getElementById('um_village').value = u.village === '-' ? '' : u.village;
            
            // แสดงหน้าต่างตั้งค่า Status
            if (APP.currentUser && (APP.currentUser.role === 'Admin_Ampur' || APP.currentUser.role === 'Admin_HOS')) {
                document.getElementById('um_status_group').style.display = 'block';
                document.getElementById('um_status').value = u.status || 'active';
            }
            
            document.getElementById('userModal').classList.add('active');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };

    window.saveUser = async function() {
        const mode = document.getElementById('userModalMode').value;
        const orig = document.getElementById('userModalOriginal').value;
        const pwdInput = document.getElementById('um_password').value.trim();

        // Validate username: English/digits only
        const _usernameVal = document.getElementById('um_username').value.trim();
        if (_usernameVal && !/^[a-zA-Z0-9_]+$/.test(_usernameVal)) {
            return Swal.fire('แจ้งเตือน', 'ชื่อผู้ใช้ต้องเป็นภาษาอังกฤษ ตัวเลข หรือ _ เท่านั้น', 'warning');
        }
        // Validate อสม. must have village
        const _roleVal = document.getElementById('um_role').value;
        const _villageVal = (document.getElementById('um_village') || {}).value || '';
        const _subVal = (document.getElementById('um_subdistrict') || {}).value || '';
        if (_roleVal === 'อสม.' && (!_subVal.trim() || !_villageVal.trim())) {
            return Swal.fire('แจ้งเตือน', 'ผู้ใช้บทบาท อสม. ต้องเลือกตำบลและหมู่บ้านที่รับผิดชอบ', 'warning');
        }
        if (mode === 'add' && (!pwdInput || pwdInput.length < 6)) {
            return Swal.fire('แจ้งเตือน', 'กรุณาระบุรหัสผ่านอย่างน้อย 6 ตัวอักษร', 'warning');
        }
        if (mode === 'edit' && pwdInput && pwdInput.length < 6) {
            return Swal.fire('แจ้งเตือน', 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร', 'warning');
        }
        
        let userStatus = 'register';
        if (document.getElementById('um_status_group').style.display !== 'none') {
             userStatus = document.getElementById('um_status').value;
        }

        const data = {
            hcode: document.getElementById('um_hcode').value.trim(),
            username: document.getElementById('um_username').value.trim(),
            password: pwdInput,
            fullname: document.getElementById('um_fullname').value.trim(),
            role: document.getElementById('um_role').value,
            village: document.getElementById('um_village').value.trim() || '-',
            subdistrict: document.getElementById('um_subdistrict').value.trim() || '-',
            status: userStatus
        };

        showLoading('กำลังบันทึก...');
        try {
            const result = mode === 'edit' ?
                await callGAS('updateUser', [orig, data, document.getElementById('userModalId') ? document.getElementById('userModalId').value : '']) :
                await callGAS('addUser', [data]);

            hideLoading();
            if (result.success) {
                closeUserModal();
                if (APP.currentUser && (String(APP.currentUser.username||'').toLowerCase() === String(orig||'').toLowerCase() || String(APP.currentUser.username||'').toLowerCase() === String(data.username||'').toLowerCase())) {
                    APP.currentUser.fullname = data.fullname;
                    const elName = document.getElementById('userName');
                    if (elName) elName.textContent = data.fullname || APP.currentUser.username;
                    const elSub = document.getElementById('sidebarSubtitle');
                    if (elSub) elSub.textContent = data.fullname || '';
                    const elAvatar = document.getElementById('userAvatar');
                    if (elAvatar) elAvatar.textContent = (data.fullname || APP.currentUser.username || 'U')[0].toUpperCase();
                }
                if (APP.usersList) {
                    const existingIdx = APP.usersList.findIndex(x => String(x.username||'').toLowerCase() === String(orig||'').toLowerCase() || (data.id && x.id == data.id) || String(x.username||'').toLowerCase() === String(data.username||'').toLowerCase());
                    if (existingIdx !== -1) {
                        APP.usersList[existingIdx].fullname = data.fullname;
                        APP.usersList[existingIdx].role = data.role;
                        APP.usersList[existingIdx].hcode = data.hcode;
                        APP.usersList[existingIdx].hosname = getFacilityDisplayName(data.hcode);
                        APP.usersList[existingIdx].village = data.village;
                        APP.usersList[existingIdx].subdistrict = data.subdistrict;
                        APP.usersList[existingIdx].status = data.status;
                    }
                }
                if (APP.currentUser) {
                    Swal.fire({ icon: 'success', title: 'สำเร็จ', text: result.message, timer: 1500, showConfirmButton: false });
                    setTimeout(loadUsersPage, 500);
                } else {
                    Swal.fire({ icon: 'success', title: 'สมัครใช้งานสำเร็จ', text: 'กรุณารอแอดมินตรวจสอบและอนุมัติ (Active) ก่อนเข้าใช้งาน', confirmButtonText: 'ตกลง' });
                }
            } else {
                Swal.fire('ผิดพลาด', result.message, 'error');
            }
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };

    window.confirmDeleteUser = async function(username) {
        const r = await Swal.fire({
            title: 'ยืนยันการลบ',
            text: 'ลบผู้ใช้ "' + username + '" ใช่หรือไม่?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'ลบ',
            cancelButtonText: 'ยกเลิก'
        });
        if (!r.isConfirmed) return;

        showLoading('กำลังลบ...');
        try {
            const res = await callGAS('deleteUser', [username]);
            hideLoading();
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'ลบแล้ว', timer: 1200, showConfirmButton: false });
                setTimeout(loadUsersPage, 400);
            } else Swal.fire('ผิดพลาด', res.message, 'error');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };
    window.approveUser = async function(username, userId) {
        const r = await Swal.fire({
            title: 'ยืนยันการอนุมัติ',
            text: 'ต้องการเปิดใช้งาน (Active) ผู้ใช้นี้ใช่หรือไม่?',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#28c76f',
            confirmButtonText: 'อนุมัติ',
            cancelButtonText: 'ยกเลิก'
        });
        if (!r.isConfirmed) return;

        showLoading('กำลังอนุมัติ...');
        try {
            const res = await callGAS('activateUserStatus', [username, 'active', userId]);
            hideLoading();
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'อนุมัติแล้ว', timer: 1200, showConfirmButton: false });
                setTimeout(loadUsersPage, 400);
            } else Swal.fire('ผิดพลาด', res.message, 'error');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };
    function closeUserModal() {
        const m = document.getElementById('userModal');
        if (m) m.classList.remove('active');
        const u = document.getElementById('um_username');
        if (u) u.disabled = false;
        const h = document.getElementById('um_hcode');
        if (h) h.disabled = false;
    }
// ============================================================
    // ACCESS LOG PAGE (Admin Only) - กิจกรรมทั้งหมด เรียงจากล่าสุดไปหลังสุด
    // ============================================================
    function getActivityActionLabel(action, category) {
        const act = String(action || '').toUpperCase().trim();
        const cat = String(category || '').toLowerCase().trim();
        const map = {
            'LOGIN': 'เข้าสู่ระบบ',
            'LOGOUT': 'ออกจากระบบ',
            'VIEW': 'เปิดดูข้อมูล',
            'SEARCH': 'ค้นหาข้อมูล',
            'PRINT': 'พิมพ์เอกสาร / ใบนัด',
            'EXPORT': 'ส่งออกไฟล์ Excel/CSV',
            'UPLOAD': 'นำเข้าข้อมูล',
            'IMPORT': 'นำเข้าข้อมูล',
            'CREATE': 'สร้างรายการใหม่',
            'EDIT': 'แก้ไขข้อมูล',
            'UPDATE': 'อัปเดตข้อมูล',
            'DELETE': 'ลบข้อมูล',
            'DELETE_TRACKING': 'ลบรายการติดตาม',
            'SUBMIT_TRACKING': 'บันทึกผลติดตาม',
            'TELEGRAM': 'ส่งแจ้งเตือน Telegram',
            'STOCK': 'จัดการคลังวัคซีน',
            'REGISTER': 'สมัครเข้าใช้งาน'
        };
        if (map[act]) return `${map[act]} (${act})`;
        if (cat === 'auth') return `เข้าสู่ระบบ (${act || 'AUTH'})`;
        if (cat === 'view' || cat === 'search') return `เปิดดู/ค้นหาข้อมูล (${act || 'VIEW'})`;
        if (cat === 'export') return `ส่งออกข้อมูล (${act || 'EXPORT'})`;
        if (cat === 'import') return `นำเข้าข้อมูล (${act || 'IMPORT'})`;
        if (cat === 'print') return `พิมพ์เอกสาร (${act || 'PRINT'})`;
        if (cat === 'edit' || cat === 'clinic' || cat === 'appointment') return `บันทึก/แก้ไขข้อมูล (${act || 'EDIT'})`;
        if (cat === 'delete') return `ลบข้อมูล (${act || 'DELETE'})`;
        if (cat === 'notify') return `ส่งแจ้งเตือน (${act || 'NOTIFY'})`;
        return act || 'กิจกรรมทั่วไป';
    }

    async function loadAccessLogPage() {
        const page = document.getElementById('accessLogPage');
        page.classList.add('active');
        showLoading('กำลังโหลดประวัติกิจกรรม...');

        try {
            const activityRes = await callGAS('getActivityLogs', [{
                userRole: APP.currentUser.role,
                userHcode: APP.currentUser.hcode
            }]);

            hideLoading();

            const activityLogs = (activityRes && activityRes.success) ? activityRes.logs : [];

            // เรียงลำดับจากล่าสุดไปหลังสุด (Descending)
            activityLogs.sort((a, b) => (b.timeVal || 0) - (a.timeVal || 0));

            page.innerHTML = `
                <div class="page-title" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:20px;">
                    <div><i class="fas fa-history"></i> ประวัติการใช้งานระบบ <span style="font-size:12px;font-weight:500;color:#64748b;">(ดึงจากตาราง Activity_Log)</span></div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <select id="activityCatFilter" onchange="filterActivityLogCategory(this.value)" style="padding:6px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:13px;background:#fff;color:#0f172a;">
                            <option value="">-- ทุกประเภทกิจกรรม --</option>
                            <option value="auth">เข้าสู่ระบบ / ออก</option>
                            <option value="view">เปิดดู / ค้นหาข้อมูล</option>
                            <option value="edit">บันทึก / แก้ไขข้อมูล</option>
                            <option value="delete">ลบข้อมูล</option>
                            <option value="print">พิมพ์เอกสาร / ใบนัด</option>
                            <option value="export">ส่งออก Excel / CSV</option>
                            <option value="import">นำเข้าข้อมูล</option>
                            <option value="notify">แจ้งเตือน Telegram / Push</option>
                        </select>
                        <div style="font-size:14px; font-weight:500; color:#475569; background:#f8fafc; padding:6px 16px; border-radius:20px; border:1px solid #e2e8f0; display:inline-flex; align-items:center; gap:6px;">
                            <i class="fas fa-clipboard-list" style="color:#0284c7;"></i> กิจกรรมทั้งหมด <b>${activityLogs.length}</b> รายการ
                        </div>
                    </div>
                </div>

                <div class="data-table" style="width:100%; overflow-x:auto;">
                    <table id="activityLogTable" class="display nowrap" style="width:100%;">
                        <thead><tr>
                            <th>วัน-เวลา</th>
                            <th>ผู้ใช้ / ตำแหน่ง</th>
                            <th>สถานพยาบาล</th>
                            <th>Action (กิจกรรม)</th>
                            <th>Category (หมวดหมู่)</th>
                            <th>Details (รายละเอียด)</th>
                            <th>UserAgent (อุปกรณ์)</th>
                        </tr></thead>
                        <tbody>
                            ${activityLogs.map(l => {
                                const catColors = {
                                    auth: { bg: '#dbeafe', color: '#1e40af', icon: 'fa-sign-in-alt', label: 'เข้าสู่ระบบ' },
                                    export: { bg: '#d1fae5', color: '#047857', icon: 'fa-download', label: 'ส่งออกข้อมูล' },
                                    view: { bg: '#e0f2fe', color: '#0369a1', icon: 'fa-eye', label: 'เปิดดู/ค้นหา' },
                                    search: { bg: '#e0f2fe', color: '#0369a1', icon: 'fa-search', label: 'ค้นหา' },
                                    edit: { bg: '#fef3c7', color: '#b45309', icon: 'fa-edit', label: 'บันทึก/แก้ไข' },
                                    clinic: { bg: '#fef3c7', color: '#b45309', icon: 'fa-syringe', label: 'คลินิกเด็กดี' },
                                    appointment: { bg: '#fef3c7', color: '#b45309', icon: 'fa-calendar-plus', label: 'นัดหมาย' },
                                    delete: { bg: '#fee2e2', color: '#b91c1c', icon: 'fa-trash-alt', label: 'ลบข้อมูล' },
                                    print: { bg: '#ede9fe', color: '#6d28d9', icon: 'fa-print', label: 'พิมพ์เอกสาร' },
                                    import: { bg: '#dcfce7', color: '#15803d', icon: 'fa-file-import', label: 'นำเข้าข้อมูล' },
                                    notify: { bg: '#fce7f3', color: '#be185d', icon: 'fa-bell', label: 'แจ้งเตือน' },
                                    general: { bg: '#f1f5f9', color: '#475569', icon: 'fa-circle', label: 'ทั่วไป' }
                                };
                                const c = catColors[l.category] || catColors.general;
                                const actionLabel = getActivityActionLabel(l.action, l.category);
                                const uaShort = (l.userAgent && l.userAgent !== '-')
                                    ? (/Mobile|Android|iPhone|iPad/i.test(l.userAgent) ? '📱 มือถือ' : '💻 คอมพิวเตอร์')
                                    : '-';

                                return `
                                    <tr>
                                        <td data-order="${l.timeVal || 0}" style="white-space:nowrap; font-size:12px;">${esc(l.timestamp)}</td>
                                        <td>
                                             <div style="font-weight:600; color:#0f172a;">${esc(l.fullname)}</div>
                                             <div style="font-size:11px; color:#64748b;">${esc(l.username)} | ${esc(l.role)}</div>
                                        </td>
                                        <td><span style="color:#0284c7; font-weight:600; font-size:12px;">${esc(getFacilityDisplayName(l.hcode))}</span></td>
                                        <td>
                                            <span style="display:inline-flex; align-items:center; gap:5px;
                                                         padding: 4px 10px; border-radius: 6px;
                                                         background:${c.bg}; color:${c.color};
                                                         font-size:12px; font-weight:600;">
                                                <i class="fas ${c.icon}"></i> ${esc(actionLabel)}
                                            </span>
                                        </td>
                                        <td>
                                            <span style="font-size:11.5px; color:#475569; font-weight:600;">
                                                ${esc(c.label)}
                                            </span>
                                        </td>
                                        <td style="font-size:13px; color:#0f172a; min-width: 240px; max-width: 420px; white-space:normal; line-height:1.45;">
                                            <div>${esc(l.details)}</div>
                                            ${l.extraInfo ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">${esc(l.extraInfo)}</div>` : ''}
                                        </td>
                                        <td style="font-size:11.5px; color:#475569; max-width:220px; white-space:normal; word-break:break-word;" title="${esc(l.userAgent || '-')}">
                                            <div style="font-weight:600;">${uaShort}</div>
                                            ${(l.userAgent && l.userAgent !== '-') ? `<div style="font-size:10.5px;color:#64748b;">${esc(String(l.userAgent).slice(0, 60))}${String(l.userAgent).length > 60 ? '...' : ''}</div>` : ''}
                                        </td>
                                    </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;

            // กำหนดให้ DataTables เรียงคอลัมน์ 0 (วัน-เวลา) จากมากไปน้อย (ล่าสุด -> หลังสุด) เสมอ
            initDT('activityLogTable', {
                scrollX: true,
                autoWidth: false,
                order: [[0, 'desc']]
            });

            window.filterActivityLogCategory = function(catVal) {
                if ($.fn.DataTable.isDataTable('#activityLogTable')) {
                    const dt = $('#activityLogTable').DataTable();
                    const catLabelMap = {
                        auth: 'เข้าสู่ระบบ',
                        view: 'เปิดดู/ค้นหา',
                        edit: 'บันทึก/แก้ไข',
                        delete: 'ลบข้อมูล',
                        print: 'พิมพ์เอกสาร',
                        export: 'ส่งออกข้อมูล',
                        import: 'นำเข้าข้อมูล',
                        notify: 'แจ้งเตือน'
                    };
                    dt.column(4).search(catVal ? (catLabelMap[catVal] || catVal) : '').draw();
                }
            };

        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    window.switchLogTab = function() {};
// ============================================================
    // CATEGORIES PAGE (Villages)
    // ============================================================

    async function loadCategoriesPage() {
        const page = document.getElementById('categoriesPage');
        page.classList.add('active');
        showLoading();

        try {
            const result = await callGAS('getVillages', [APP.currentUser.role, APP.currentUser.hcode]);
            hideLoading();
            const villages = result.success ? result.villages : [];
            APP.villagesList = villages;

            page.innerHTML =
                '<div class="page-title"><i class="fas fa-map-marker-alt"></i> จัดการหมู่บ้าน</div>' +
                '<div class="filter-bar"><button class="btn-add" id="addVillageBtn"><i class="fas fa-plus"></i> เพิ่มหมู่บ้าน</button></div>' +
                '<div class="data-table"><table id="villageTable">' +
                '<thead><tr><th>รหัสสถานพยาบาล</th><th>หมู่ที่</th><th>ชื่อหมู่บ้าน</th><th>ตำบล</th><th>จัดการ</th></tr></thead>' +
                '<tbody>' + villages.map(function(v) {
                    return '<tr>' +
                        '<td><span style="color:#0284c7; font-weight:500;">' + esc(v.hcode) + '</span></td>' +
                        '<td>' + esc(v.village_no) + '</td>' +
                        '<td>' + esc(v.village_name) + '</td>' +
                        '<td>' + esc(v.subdistrict) + '</td>' +
                        '<td><button class="action-btn edit" onclick="editVillage(\'' + esc(v.id) +
                        '\')"><i class="fas fa-edit"></i></button>' +
                        '<button class="action-btn delete" onclick="confirmDeleteVillage(\'' + esc(v.id) +
                        '\', \'' + esc(v.village_name) + '\')"><i class="fas fa-trash"></i></button></td></tr>';
                }).join('') +
                '</tbody></table></div>';

            initDT('villageTable');
            ensureVillageModal();
            document.getElementById('addVillageBtn').addEventListener('click', openAddVillageModal);

        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    function ensureVillageModal() {
        if (document.getElementById('villageModal')) return;
        document.body.insertAdjacentHTML('beforeend',
            '<div id="villageModal" class="modal">' +
            '<div class="modal-content">' +
            '<div class="modal-header"><h3 id="villageModalTitle">เพิ่มหมู่บ้าน</h3><button class="modal-close" onclick="closeVillageModal()">×</button></div>' +
            '<div class="modal-body">' +
            '<input type="hidden" id="vm_mode" value="add">' +
            '<input type="hidden" id="vm_id" value="">' +
            '<div class="form-group"><label class="form-label-req">รหัสสถานพยาบาล</label><input type="text" id="vm_hcode" placeholder="เช่น 09491"></div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label class="form-label-req">หมู่ที่</label><input type="text" id="vm_village_no" placeholder="เช่น 1"></div>' +
            '<div class="form-group"><label class="form-label-req">ชื่อหมู่บ้าน</label><input type="text" id="vm_village_name" placeholder="เช่น ทุ่งโดน"></div>' +
            '<div class="form-group"><label class="form-label-req">ชื่อตำบล</label><input type="text" id="vm_subdistrict" placeholder="เช่น ปากบาง"></div>' +
            '</div>' +
            '<div class="form-row" style="display:none;">' + 
            '<div class="form-group"><label>สีแผนที่</label><input type="color" id="vm_color" value="#0284c7"></div>' +
            '<div class="form-group"><label>ไอคอน</label><input type="text" id="vm_icon" value="fa-home"></div>' +
            '</div>' +
            '</div>' +
            '<div class="modal-footer"><button class="btn-cancel" onclick="closeVillageModal()">ยกเลิก</button><button class="btn-save" onclick="saveVillage()">บันทึก</button></div>' +
            '</div>' +
            '</div>');
    }

    function openAddVillageModal() {
        document.getElementById('villageModalTitle').textContent = 'เพิ่มหมู่บ้าน';
        document.getElementById('vm_mode').value = 'add';
        document.getElementById('vm_id').value = '';
        document.getElementById('vm_hcode').value = (APP.currentUser && APP.currentUser.role === 'Admin_HOS') ? (APP.currentUser.hcode || '') : ''; 
        document.getElementById('vm_village_no').value = '';
        document.getElementById('vm_village_name').value = '';
        document.getElementById('vm_subdistrict').value = '';
        document.getElementById('vm_color').value = '#0284c7';
        document.getElementById('villageModal').classList.add('active');
    }

    window.editVillage = async function(id) {
        try {
            ensureVillageModal();
            let v = (APP.villagesList || []).find(function(x) { return String(x.id) === String(id); });
            if (!v) {
                showLoading('กำลังโหลดข้อมูล...');
                const result = await callGAS('getVillages', [APP.currentUser ? APP.currentUser.role : '', APP.currentUser ? APP.currentUser.hcode : '']);
                hideLoading();
                if (result.success && result.villages) {
                    APP.villagesList = result.villages;
                    v = result.villages.find(function(x) { return String(x.id) === String(id); });
                }
            }
            if (!v) return Swal.fire('ผิดพลาด', 'ไม่พบข้อมูลหมู่บ้าน', 'error');

            document.getElementById('villageModalTitle').textContent = 'แก้ไขหมู่บ้าน';
            document.getElementById('vm_mode').value = 'edit';
            document.getElementById('vm_id').value = id;
            document.getElementById('vm_hcode').value = v.hcode || ''; 
            document.getElementById('vm_village_no').value = v.village_no || '';
            document.getElementById('vm_village_name').value = v.village_name || '';
            document.getElementById('vm_subdistrict').value = v.subdistrict || '';
            document.getElementById('vm_color').value = v.color || '#0284c7';
            document.getElementById('villageModal').classList.add('active');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };

    window.saveVillage = async function() {
        const mode = document.getElementById('vm_mode').value;
        const id = document.getElementById('vm_id').value;
        const data = {
            hcode: document.getElementById('vm_hcode').value.trim(), 
            village_no: document.getElementById('vm_village_no').value.trim(),
            village_name: document.getElementById('vm_village_name').value.trim(),
            subdistrict: document.getElementById('vm_subdistrict').value.trim(),
            color: document.getElementById('vm_color').value,
            icon: document.getElementById('vm_icon').value.trim() || 'fa-home',
            name: document.getElementById('vm_village_no').value.trim() 
        };
        
        if (!data.hcode || !data.village_no || !data.village_name) {
            return Swal.fire('แจ้งเตือน', 'กรุณากรอกข้อมูลให้ครบถ้วน', 'warning');
        }

        showLoading('กำลังบันทึก...');
        try {
            const result = mode === 'edit' ?
                await callGAS('updateVillage', [id, data]) :
                await callGAS('addVillage', [data]);
            hideLoading();
            if (result.success) {
                if (typeof APP !== 'undefined') APP.allVillagesCache = null;
                Swal.fire({ icon: 'success', title: 'สำเร็จ', text: result.message, timer: 1400, showConfirmButton: false });
                closeVillageModal();
                setTimeout(loadCategoriesPage, 400);
            } else Swal.fire('ผิดพลาด', result.message, 'error');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };

    window.confirmDeleteVillage = async function(id, name) {
        const r = await Swal.fire({
            title: 'ยืนยันการลบ',
            text: 'ลบ "' + name + '" ใช่หรือไม่?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'ลบ',
            cancelButtonText: 'ยกเลิก'
        });
        if (!r.isConfirmed) return;
        showLoading();
        try {
            const res = await callGAS('deleteVillage', [id]);
            hideLoading();
            if (res.success) {
                if (typeof APP !== 'undefined') APP.allVillagesCache = null;
                Swal.fire({ icon: 'success', title: 'ลบแล้ว', timer: 1200, showConfirmButton: false });
                setTimeout(loadCategoriesPage, 400);
            } else Swal.fire('ผิดพลาด', res.message, 'error');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    };

    function closeVillageModal() {
        const m = document.getElementById('villageModal');
        if (m) m.classList.remove('active');
    }

