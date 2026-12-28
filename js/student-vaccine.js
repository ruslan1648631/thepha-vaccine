    // ============================================================
    // ระบบรายงานข้อมูลวัคซีนนักเรียนในโรงเรียน/ศพด. (STUDENT VACCINE MODULE)
    // ============================================================
    window.STUDENT_RAW_DATA = [];
    window.STUDENT_FILTERED_DATA = [];
    window.STUDENT_PAGE_SIZE = 50;
    window.STUDENT_CURRENT_PAGE = 1;

    async function loadStudentVaccinePage() {
        let page = document.getElementById('studentVaccinePage');
        if (!page) {
            page = document.createElement('div');
            page.id = 'studentVaccinePage';
            page.className = 'page';
            const cont = document.querySelector('.page-content') || document.querySelector('.main-content');
            if (cont) cont.appendChild(page);
        }

        showLoading('กำลังโหลดข้อมูลวัคซีนนักเรียน...');
        try {
            const fRes = await callGAS('getFacilityMap', []);
            const facilityMap = (fRes && fRes.success) ? (fRes.map || fRes.data || {}) : (APP.facilityMap || {});
            if (typeof updateFacilityMap === 'function') {
                APP.facilityMap = updateFacilityMap(facilityMap);
            }

            let facilityOptions = '';
            if (typeof buildFacilityDropdownOptions === 'function') {
                facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทุกสถานพยาบาล --');
            } else {
                facilityOptions = '<option value="ทั้งหมด">-- ทุกสถานพยาบาล --</option>';
                Object.keys(facilityMap || {}).sort().forEach(hc => {
                    facilityOptions += '<option value="' + esc(hc) + '">' + esc(hc) + ' : ' + esc(facilityMap[hc] || hc) + '</option>';
                });
            }

            page.innerHTML = `
                <div class="page-header" style="margin-bottom:16px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
                        <div>
                            <h2 style="font-size:22px; font-weight:700; color:#1e293b; margin:0; display:flex; align-items:center; gap:10px;">
                                <span style="background:linear-gradient(135deg, #0284c7, #0369a1); color:white; width:40px; height:40px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 3px 8px rgba(2,132,199,0.3);">
                                    <i class="fas fa-graduation-cap"></i>
                                </span>
                                รายงานข้อมูลวัคซีนนักเรียนในโรงเรียน / ศพด.
                                <span style="background:#ecfdf5; color:#059669; font-size:12px; font-weight:700; padding:3px 10px; border-radius:20px; border:1px solid #a7f3d0;">
                                    <i class="fas fa-link"></i> ผสานข้อมูล 2 ตาราง (data + data_student)
                                </span>
                            </h2>
                            <p style="color:#64748b; font-size:13px; margin:4px 0 0 50px;">
                                ระบบตรวจสอบ ติดตาม และส่งออกรายชื่อประวัติการรับวัคซีนของเด็กนักเรียนตามโรงเรียน/ศพด. อำเภอเทพา (ผสานประวัติวัคซีนเด็กนอกเขตสมบูรณ์)
                            </p>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                            <span id="studentLastUpdated" style="font-size:12px; color:#64748b; background:#f1f5f9; padding:6px 12px; border-radius:8px; display:inline-flex; align-items:center; gap:6px;">
                                <i class="fas fa-clock"></i> ยังไม่ได้ประมวลผล
                            </span>
                            <button id="studentProcessBtn" class="btn" style="background:linear-gradient(135deg, #0284c7, #0369a1); color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(2,132,199,0.25);">
                                <i class="fas fa-sync-alt"></i> ประมวลผลข้อมูล
                            </button>
                            <button id="studentExportBtn" class="btn" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(16,185,129,0.25);">
                                <i class="fas fa-file-excel"></i> ส่งออก Excel (ตามตัวกรอง)
                            </button>
                            <button id="studentExportBySchoolBtn" class="btn" style="background:#3b82f6; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(59,130,246,0.25);">
                                <i class="fas fa-school"></i> ส่งออกแยกรายโรงเรียน
                            </button>
                        </div>
                    </div>
                </div>

                <!-- STATS CARDS -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px; margin-bottom:16px;">
                    <div style="background:#ffffff; border-radius:12px; padding:16px; border:1px solid #e2e8f0; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <span style="font-size:12px; font-weight:600; color:#64748b;">นักเรียนทั้งหมด</span>
                            <span style="background:#e0f2fe; color:#0284c7; width:28px; height:28px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:13px;"><i class="fas fa-user-graduate"></i></span>
                        </div>
                        <div style="font-size:24px; font-weight:700; color:#0f172a;" id="stStatTotal">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                    <div style="background:#ffffff; border-radius:12px; padding:16px; border:1px solid #fed7aa; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <span style="font-size:12px; font-weight:600; color:#c2410c;">ขาดวัคซีน (ต้องติดตาม)</span>
                            <span style="background:#ffedd5; color:#ea580c; width:28px; height:28px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:13px;"><i class="fas fa-exclamation-triangle"></i></span>
                        </div>
                        <div style="font-size:24px; font-weight:700; color:#dc2626;" id="stStatMissed">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                    <div style="background:#ffffff; border-radius:12px; padding:16px; border:1px solid #bbf7d0; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <span style="font-size:12px; font-weight:600; color:#15803d;">ครบตามเกณฑ์อายุ</span>
                            <span style="background:#dcfce7; color:#16a34a; width:28px; height:28px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:13px;"><i class="fas fa-check-circle"></i></span>
                        </div>
                        <div style="font-size:24px; font-weight:700; color:#16a34a;" id="stStatComplete">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                    <div style="background:#ffffff; border-radius:12px; padding:16px; border:1px solid #fef08a; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <span style="font-size:12px; font-weight:600; color:#a16207;">ปฏิเสธวัคซีน</span>
                            <span style="background:#fef9c3; color:#ca8a04; width:28px; height:28px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:13px;"><i class="fas fa-hand-paper"></i></span>
                        </div>
                        <div style="font-size:24px; font-weight:700; color:#ca8a04;" id="stStatRefused">0 <span style="font-size:13px; font-weight:400; color:#64748b;">คน</span></div>
                    </div>
                    <div style="background:#ffffff; border-radius:12px; padding:16px; border:1px solid #bae6fd; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <span style="font-size:12px; font-weight:600; color:#0369a1;">ความครอบคลุมวัคซีน</span>
                            <span style="background:#e0f2fe; color:#0284c7; width:28px; height:28px; border-radius:8px; display:inline-flex; align-items:center; justify-content:center; font-size:13px;"><i class="fas fa-percentage"></i></span>
                        </div>
                        <div style="font-size:24px; font-weight:700; color:#0284c7;" id="stStatCoverage">0%</div>
                    </div>
                </div>

                <!-- TABS: รายชื่อนักเรียน vs ทะเบียนสำรวจข้อมูลนักเรียน -->
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                    <div style="display:inline-flex; background:#e2e8f0; padding:4px; border-radius:10px; gap:4px;">
                        <button id="stTabListBtn" onclick="switchStudentTab('list')" style="border:none; padding:8px 16px; border-radius:8px; font-family:'Kanit',sans-serif; font-size:13px; font-weight:600; cursor:pointer; background:#ffffff; color:#0f172a; box-shadow:0 1px 3px rgba(0,0,0,0.08); display:inline-flex; align-items:center; gap:6px;">
                            <i class="fas fa-list-ul" style="color:#0284c7;"></i> รายชื่อและประวัติวัคซีนนักเรียน
                        </button>
                        <button id="stTabSurveyBtn" onclick="switchStudentTab('survey')" style="border:none; padding:8px 16px; border-radius:8px; font-family:'Kanit',sans-serif; font-size:13px; font-weight:500; cursor:pointer; background:transparent; color:#64748b; display:inline-flex; align-items:center; gap:6px;">
                            <i class="fas fa-table" style="color:#7c3aed;"></i> ทะเบียนสำรวจข้อมูลนักเรียน (ป.1 / ป.5 / ป.6)
                        </button>
                    </div>
                </div>

                <!-- TAB 1: รายชื่อและประวัติวัคซีนนักเรียน -->
                <div id="stListTabWrap">
                <!-- FILTER BAR -->
                <div style="background:#ffffff; border-radius:12px; padding:16px; border:1px solid #e2e8f0; margin-bottom:16px; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px; align-items:end;">
                        <div>
                            <label style="font-size:12px; font-weight:600; color:#475569; display:block; margin-bottom:4px;">สถานพยาบาล</label>
                            <select id="stFacilityFilter" style="width:100%; padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px;">
                                ${facilityOptions}
                            </select>
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:600; color:#475569; display:block; margin-bottom:4px;">โรงเรียน / ศูนย์พัฒนาเด็กเล็ก</label>
                            <select id="stSchoolFilter" style="width:100%; padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px;">
                                <option value="ทั้งหมด">-- ทุกโรงเรียน / ศพด. --</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:600; color:#475569; display:block; margin-bottom:4px;">กลุ่มเป้าหมายนักเรียน</label>
                            <select id="stGroupFilter" style="width:100%; padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px;">
                                <option value="ทั้งหมด">-- ทุกกลุ่มเป้าหมาย --</option>
                                <option value="early_p1">ศพด. / อนุบาล / ป.1</option>
                                <option value="p5_female">นักเรียนหญิง ป.5 (HPV)</option>
                                <option value="p6">นักเรียน ป.6 (dT)</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:600; color:#475569; display:block; margin-bottom:4px;">ชั้นเรียน</label>
                            <select id="stClassFilter" style="width:100%; padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px;">
                                <option value="ทั้งหมด">-- ทุกชั้นเรียน --</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:600; color:#475569; display:block; margin-bottom:4px;">สถานะประเมินวัคซีน</label>
                            <select id="stStatusFilter" style="width:100%; padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px;">
                                <option value="ทั้งหมด">-- ทุกสถานะ --</option>
                                <option value="missed">❌ ขาดวัคซีน (ต้องติดตาม)</option>
                                <option value="complete">✅ ครบตามเกณฑ์อายุ</option>
                                <option value="refused">⚠️ ปฏิเสธวัคซีน</option>
                            </select>
                        </div>
                        <div>
                            <label style="font-size:12px; font-weight:600; color:#475569; display:block; margin-bottom:4px;">ค้นหา (เลขบัตร / HN / ชื่อ-สกุล)</label>
                            <div style="position:relative;">
                                <input type="text" id="stSearchInput" placeholder="พิมพ์เพื่อค้นหา..." style="width:100%; padding:8px 12px 8px 32px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13px;">
                                <i class="fas fa-search" style="position:absolute; left:10px; top:11px; color:#94a3b8; font-size:12px;"></i>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- TABLE CONTAINER -->
                <div style="background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                    <div style="padding:12px 16px; border-bottom:1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; background:#f8fafc;">
                        <span style="font-weight:600; font-size:14px; color:#1e293b;" id="stTableInfoBadge">แสดง 0 รายการ</span>
                        <div style="display:flex; gap:8px; align-items:center;">
                            <button id="stPrevPageBtn" class="btn" style="background:#fff; border:1px solid #cbd5e1; padding:4px 10px; border-radius:6px; font-size:12px; cursor:pointer;" disabled><i class="fas fa-chevron-left"></i> ก่อนหน้า</button>
                            <span id="stPageIndicator" style="font-size:12px; color:#64748b;">หน้า 1 / 1</span>
                            <button id="stNextPageBtn" class="btn" style="background:#fff; border:1px solid #cbd5e1; padding:4px 10px; border-radius:6px; font-size:12px; cursor:pointer;" disabled>ถัดไป <i class="fas fa-chevron-right"></i></button>
                        </div>
                    </div>
                    <div style="overflow-x:auto;">
                        <table style="width:100%; border-collapse:collapse; font-size:12px; text-align:left;">
                            <thead>
                                <tr style="background:#f1f5f9; color:#475569; font-weight:700; border-bottom:2px solid #e2e8f0; white-space:nowrap;">
                                    <th style="padding:10px 8px; text-align:center; width:40px;">#</th>
                                    <th style="padding:10px 10px;">เลขประจำตัวประชาชน / HN</th>
                                    <th style="padding:10px 10px;">ชื่อ - สกุล</th>
                                    <th style="padding:10px 8px;">ว/ด/ป เกิด (อายุ)</th>
                                    <th style="padding:10px 10px;">โรงเรียน / ศูนย์พัฒนาเด็กเล็ก</th>
                                    <th style="padding:10px 8px; text-align:center;">ชั้นเรียน</th>
                                    <th style="padding:10px 8px;">สถานพยาบาล</th>
                                    <th style="padding:10px 8px; text-align:center;">วัคซีน ป.5/ป.6 (HPV / dT)</th>
                                    <th style="padding:10px 8px; text-align:center;">สถานะวัคซีน</th>
                                    <th style="padding:10px 8px; text-align:center;">วัคซีนที่ขาด</th>
                                </tr>
                            </thead>
                            <tbody id="stTableBody">
                                <tr>
                                    <td colspan="10" style="text-align:center; padding:40px; color:#94a3b8;">
                                        <i class="fas fa-spinner fa-spin" style="font-size:24px; margin-bottom:8px; display:block;"></i>
                                        กำลังโหลดข้อมูล...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                </div> <!-- /#stListTabWrap -->

                <!-- TAB 2: ทะเบียนสำรวจข้อมูลนักเรียน (ป.1 / ป.5 / ป.6) -->
                <div id="stSurveyTabWrap" style="display:none;"></div>
            `;

            // Bind Events
            document.getElementById('studentProcessBtn').addEventListener('click', () => fetchAndRenderStudentData(true));
            document.getElementById('studentExportBtn').addEventListener('click', exportStudentVaccineExcel);
            document.getElementById('studentExportBySchoolBtn').addEventListener('click', exportStudentBySchoolExcel);

            document.getElementById('stFacilityFilter').addEventListener('change', () => fetchAndRenderStudentData(true));
            document.getElementById('stSchoolFilter').addEventListener('change', filterAndDisplayStudentTable);
            const stGrpEl = document.getElementById('stGroupFilter');
            if (stGrpEl) stGrpEl.addEventListener('change', filterAndDisplayStudentTable);
            document.getElementById('stClassFilter').addEventListener('change', filterAndDisplayStudentTable);
            document.getElementById('stStatusFilter').addEventListener('change', filterAndDisplayStudentTable);
            document.getElementById('stSearchInput').addEventListener('input', debounce(filterAndDisplayStudentTable, 300));

            document.getElementById('stPrevPageBtn').addEventListener('click', () => {
                if (window.STUDENT_CURRENT_PAGE > 1) {
                    window.STUDENT_CURRENT_PAGE--;
                    renderStudentTableRows();
                }
            });

            document.getElementById('stNextPageBtn').addEventListener('click', () => {
                const totalPages = Math.ceil(window.STUDENT_FILTERED_DATA.length / window.STUDENT_PAGE_SIZE) || 1;
                if (window.STUDENT_CURRENT_PAGE < totalPages) {
                    window.STUDENT_CURRENT_PAGE++;
                    renderStudentTableRows();
                }
            });

            // Initial Fetch
            fetchAndRenderStudentData(false);

        } catch (err) {
            console.error('loadStudentVaccinePage error:', err);
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาดในการโหลดข้อมูล: ' + esc(err.message) + '</div>';
        } finally {
            hideLoading();
        }
    }
    window.loadStudentVaccinePage = loadStudentVaccinePage;

    // ดึงข้อมูลนักเรียนจาก Backend
    async function fetchAndRenderStudentData(forceRefresh = false) {
        showLoading('กำลังประมวลผลข้อมูลนักเรียนจากฐานข้อมูล...');
        try {
            const facEl = document.getElementById('stFacilityFilter');
            const hcode = facEl ? facEl.value : 'ทั้งหมด';

            const res = await callGAS('getStudentVaccineReport', [{
                hcode: hcode,
                userRole: APP.currentUser ? APP.currentUser.role : '',
                userHcode: APP.currentUser ? APP.currentUser.hcode : ''
            }]);

            const students = (res && res.success && res.students) ? res.students : [];
            window.STUDENT_RAW_DATA = students;

            // อัปเดต dropdown โรงเรียนและชั้นเรียน
            populateStudentFilterDropdowns(students);

            // แสดงเวลาอัปเดต
            const now = new Date();
            const timeStr = now.toLocaleTimeString('th-TH');
            const dateStr = now.toLocaleDateString('th-TH');
            const el = document.getElementById('studentLastUpdated');
            if (el) el.innerHTML = '<i class="fas fa-check-circle" style="color:#10b981;"></i> อัปเดตล่าสุด: ' + dateStr + ' ' + timeStr;

            filterAndDisplayStudentTable();
            const surveyWrap = document.getElementById('stSurveyTabWrap');
            if (surveyWrap && surveyWrap.style.display !== 'none' && typeof renderStudentSurveyTab === 'function') {
                renderStudentSurveyTab(true);
            }
        } catch (e) {
            console.error('fetchAndRenderStudentData error:', e);
            window.STUDENT_RAW_DATA = [];
            filterAndDisplayStudentTable();
        } finally {
            hideLoading();
        }
    }

    function populateStudentFilterDropdowns(students) {
        const schEl = document.getElementById('stSchoolFilter');
        const clsEl = document.getElementById('stClassFilter');
        if (!schEl || !clsEl) return;

        const currentSch = schEl.value;
        const currentCls = clsEl.value;

        const schoolSet = new Set();
        const classSet = new Set();

        (students || []).forEach(s => {
            const sch = String(s.school || '').trim();
            const cls = String(s.class || '').trim();
            if (sch && sch !== '-' && sch !== '0') schoolSet.add(sch);
            if (cls && cls !== '-' && cls !== '0') classSet.add(cls);
        });

        const schools = Array.from(schoolSet).sort((a, b) => a.localeCompare(b, 'th'));
        const classes = Array.from(classSet).sort((a, b) => a.localeCompare(b, 'th'));

        let schOpts = '<option value="ทั้งหมด">-- ทุกโรงเรียน / ศพด. --</option>';
        schools.forEach(s => {
            schOpts += '<option value="' + esc(s) + '" ' + (currentSch === s ? 'selected' : '') + '>' + esc(s) + '</option>';
        });
        schEl.innerHTML = schOpts;

        let clsOpts = '<option value="ทั้งหมด">-- ทุกชั้นเรียน --</option>';
        classes.forEach(c => {
            clsOpts += '<option value="' + esc(c) + '" ' + (currentCls === c ? 'selected' : '') + '>' + esc(c) + '</option>';
        });
        clsEl.innerHTML = clsOpts;
    }

    function filterAndDisplayStudentTable() {
        const schEl = document.getElementById('stSchoolFilter');
        const grpEl = document.getElementById('stGroupFilter');
        const clsEl = document.getElementById('stClassFilter');
        const stsEl = document.getElementById('stStatusFilter');
        const srcEl = document.getElementById('stSearchInput');

        const selectedSchool = schEl ? schEl.value : 'ทั้งหมด';
        const selectedGroup = grpEl ? grpEl.value : 'ทั้งหมด';
        const selectedClass = clsEl ? clsEl.value : 'ทั้งหมด';
        const selectedStatus = stsEl ? stsEl.value : 'ทั้งหมด';
        const searchKeyword = (srcEl ? srcEl.value : '').toLowerCase().trim();

        let filtered = (window.STUDENT_RAW_DATA || []).filter(s => {
            if (selectedSchool !== 'ทั้งหมด' && s.school !== selectedSchool) return false;
            if (selectedGroup !== 'ทั้งหมด' && s.studentGroup !== selectedGroup) return false;
            if (selectedClass !== 'ทั้งหมด' && s.class !== selectedClass) return false;

            if (selectedStatus === 'missed' && s.status !== 'ขาดวัคซีน' && !s.status.includes('ขาด')) return false;
            if (selectedStatus === 'complete' && !s.status.includes('ครบ')) return false;
            if (selectedStatus === 'refused' && !s.status.includes('ปฏิเสธ')) return false;

            if (searchKeyword) {
                const matchCid = String(s.cid || '').toLowerCase().includes(searchKeyword);
                const matchHn = String(s.hn || '').toLowerCase().includes(searchKeyword);
                const matchName = String(s.fullname || '').toLowerCase().includes(searchKeyword);
                const matchSch = String(s.school || '').toLowerCase().includes(searchKeyword);
                if (!matchCid && !matchHn && !matchName && !matchSch) return false;
            }

            return true;
        });

        window.STUDENT_FILTERED_DATA = filtered;
        window.STUDENT_CURRENT_PAGE = 1;

        // อัปเดตสถิติ
        updateStudentStats(filtered);

        // แสดงผลตาราง
        renderStudentTableRows();
    }

    function updateStudentStats(students) {
        let total = (students || []).length;
        let complete = 0;
        let missed = 0;
        let refused = 0;

        (students || []).forEach(s => {
            if (s.status.includes('ครบ')) complete++;
            else if (s.status.includes('ปฏิเสธ')) refused++;
            else missed++;
        });

        const cov = total > 0 ? Math.round((complete / total) * 100) : 0;

        const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setTxt('stStatTotal', total.toLocaleString() + ' คน');
        setTxt('stStatComplete', complete.toLocaleString() + ' คน');
        setTxt('stStatMissed', missed.toLocaleString() + ' คน');
        setTxt('stStatRefused', refused.toLocaleString() + ' คน');
        setTxt('stStatCoverage', cov + '%');
    }

    function renderStudentTableRows() {
        const tbody = document.getElementById('stTableBody');
        const badge = document.getElementById('stTableInfoBadge');
        const prevBtn = document.getElementById('stPrevPageBtn');
        const nextBtn = document.getElementById('stNextPageBtn');
        const ind = document.getElementById('stPageIndicator');
        if (!tbody) return;

        const data = window.STUDENT_FILTERED_DATA || [];
        const total = data.length;
        const pageSize = window.STUDENT_PAGE_SIZE;
        const totalPages = Math.ceil(total / pageSize) || 1;
        const currPage = window.STUDENT_CURRENT_PAGE;

        if (badge) badge.textContent = 'แสดง ' + total.toLocaleString() + ' รายการ';
        if (ind) ind.textContent = 'หน้า ' + currPage + ' / ' + totalPages;
        if (prevBtn) prevBtn.disabled = (currPage <= 1);
        if (nextBtn) nextBtn.disabled = (currPage >= totalPages);

        if (total === 0) {
            tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding:40px; color:#94a3b8;"><i class="fas fa-folder-open" style="font-size:24px; margin-bottom:8px; display:block;"></i>ไม่พบข้อมูลนักเรียนตามเงื่อนไขตัวกรอง</td></tr>';
            return;
        }

        const startIdx = (currPage - 1) * pageSize;
        const endIdx = Math.min(startIdx + pageSize, total);
        const pageItems = data.slice(startIdx, endIdx);

        let rowsHtml = '';
        pageItems.forEach((s, idx) => {
            const seq = startIdx + idx + 1;
            const isMissed = !s.status.includes('ครบ') && !s.status.includes('ปฏิเสธ');
            const isRefused = s.status.includes('ปฏิเสธ');

            let statusBadge = '';
            if (isRefused) {
                statusBadge = '<span style="background:#fef9c3; color:#a16207; padding:3px 8px; border-radius:12px; font-weight:600; font-size:11px; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-hand-paper"></i> ปฏิเสธ</span>';
            } else if (isMissed) {
                statusBadge = '<span style="background:#fee2e2; color:#dc2626; padding:3px 8px; border-radius:12px; font-weight:600; font-size:11px; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-times-circle"></i> ขาดวัคซีน</span>';
            } else {
                statusBadge = '<span style="background:#dcfce7; color:#16a34a; padding:3px 8px; border-radius:12px; font-weight:600; font-size:11px; display:inline-flex; align-items:center; gap:4px;"><i class="fas fa-check-circle"></i> ครบตามเกณฑ์</span>';
            }

            const missingText = s.missingVaccines ? '<span style="color:#dc2626; font-weight:600;">' + esc(s.missingVaccines) + '</span>' : '<span style="color:#10b981;">ครบทุกเข็ม</span>';
            const fmtVac = (v) => v ? ((typeof window.formatThaiDateShort === 'function') ? window.formatThaiDateShort(v) : v) : '';
            let schoolVacHtml = '<span style="color:#cbd5e1;">-</span>';
            if (s.studentGroup === 'p5_female') {
                const h1 = fmtVac(s.hpv1);
                const h2 = fmtVac(s.hpv2);
                schoolVacHtml = '<div style="font-size:11px; line-height:1.5;">' +
                    '<div><b>HPV1:</b> ' + (h1 ? '<span style="color:#059669; font-weight:600;">' + esc(h1) + '</span>' : '<span style="color:#dc2626;">ยังไม่ได้รับ</span>') + '</div>' +
                    '<div><b>HPV2:</b> ' + (h2 ? '<span style="color:#059669; font-weight:600;">' + esc(h2) + '</span>' : '<span style="color:#dc2626;">ยังไม่ได้รับ</span>') + '</div>' +
                    '</div>';
            } else if (s.studentGroup === 'p6') {
                const dtS = fmtVac(s.dt);
                schoolVacHtml = '<div style="font-size:11px;"><b>dT:</b> ' + (dtS ? '<span style="color:#059669; font-weight:600;">' + esc(dtS) + '</span>' : '<span style="color:#dc2626;">ยังไม่ได้รับ</span>') + '</div>';
            } else if (s.hpv1 || s.hpv2 || s.dt) {
                const parts = [];
                if (s.hpv1) parts.push('HPV1: ' + esc(fmtVac(s.hpv1)));
                if (s.hpv2) parts.push('HPV2: ' + esc(fmtVac(s.hpv2)));
                if (s.dt) parts.push('dT: ' + esc(fmtVac(s.dt)));
                schoolVacHtml = '<div style="font-size:11px; color:#059669;">' + parts.join('<br>') + '</div>';
            }

            rowsHtml += `
                <tr style="border-bottom:1px solid #f1f5f9; background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}; transition:background 0.15s;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='${idx % 2 === 0 ? '#ffffff' : '#f8fafc'}';">
                    <td style="padding:10px 8px; text-align:center; color:#64748b; font-weight:600;">${seq}</td>
                    <td style="padding:10px 10px; font-family:'Consolas',monospace; font-size:12px;">
                        <div style="font-weight:600; color:#0f172a;">${esc(s.cid || '-')}</div>
                        <div style="color:#64748b; font-size:11px;">HN: ${esc(s.hn || '-')}</div>
                    </td>
                    <td style="padding:10px 10px; font-weight:600; color:#0f172a;">
                        <div>${esc(s.fullname)} ${s.sex && s.sex !== '-' ? `<span style="font-size:10px; font-weight:600; padding:1px 5px; border-radius:4px; margin-left:4px; background:${s.sex === 'หญิง' ? '#fce7f3' : '#e0f2fe'}; color:${s.sex === 'หญิง' ? '#be185d' : '#0369a1'};">${esc(s.sex)}</span>` : ''}</div>
                        ${(s.house || s.moo || s.phone) ? `<div style="font-size:11px; color:#64748b; font-weight:normal; margin-top:2px;"><i class="fas fa-home" style="margin-right:2px; color:#94a3b8;"></i> ${esc(s.house ? 'บ.' + s.house : '')} ${esc(s.moo ? 'ม.' + s.moo : '')} ${esc(s.subdistname || '')} ${s.phone ? '<span style="color:#0284c7; margin-left:4px;">📞 ' + esc(s.phone) + '</span>' : ''}</div>` : ''}
                    </td>
                    <td style="padding:10px 8px; color:#475569;">
                        <div>${esc(formatDate(s.birthDate || s.dob))}</div>
                        <div style="font-size:11px; color:#64748b;">${esc(s.age || '-')}</div>
                    </td>
                    <td style="padding:10px 10px; color:#0369a1; font-weight:600;">
                        <i class="fas fa-school" style="margin-right:4px; font-size:11px;"></i> ${esc(s.school || '-')}
                    </td>
                    <td style="padding:10px 8px; text-align:center;">
                        <span style="background:${s.studentGroup === 'p5_female' ? '#fce7f3' : (s.studentGroup === 'p6' ? '#ede9fe' : '#f1f5f9')}; padding:2px 8px; border-radius:6px; font-weight:600; font-size:11px; color:${s.studentGroup === 'p5_female' ? '#be185d' : (s.studentGroup === 'p6' ? '#6d28d9' : '#475569')};">${esc(s.class || '-')}</span>
                    </td>
                    <td style="padding:10px 8px; color:#475569; font-size:11px;">
                        <div><i class="fas fa-hospital" style="color:#0284c7; margin-right:2px;"></i> ${esc(s.hname || s.hcode || '-')}</div>
                        ${(s.homeHcode && s.homeHcode !== s.hcode) ? `<div style="font-size:10px; color:#ea580c; margin-top:2px;" title="เด็กนอกเขต/ภูมิลำเนาต่างสถานพยาบาล"><i class="fas fa-map-marker-alt"></i> ภูมิลำเนา: ${esc(s.homeHname || s.homeHcode)}</div>` : ''}
                    </td>
                    <td style="padding:10px 8px; text-align:center;">
                        ${schoolVacHtml}
                    </td>
                    <td style="padding:10px 8px; text-align:center;">
                        ${statusBadge}
                    </td>
                    <td style="padding:10px 8px; text-align:center; font-size:11px;">
                        ${missingText}
                    </td>
                </tr>
            `;
        });

        tbody.innerHTML = rowsHtml;
    }

    // ============================================================
    // ส่งออก Excel ข้อมูลนักเรียน (Export Excel)
    // ============================================================
    function exportStudentVaccineExcel() {
        if (!window.STUDENT_FILTERED_DATA || window.STUDENT_FILTERED_DATA.length === 0) {
            Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลนักเรียนสำหรับส่งออก Excel ตามเงื่อนไขตัวกรอง', 'info');
            return;
        }

        try {
            showLoading('กำลังสร้างไฟล์ Excel ข้อมูลวัคซีนนักเรียน...');
            const data = window.STUDENT_FILTERED_DATA;
            const wb = XLSX.utils.book_new();
            const today = new Date();
            const dateStr = today.getDate() + '/' + (today.getMonth() + 1) + '/' + (today.getFullYear() + 543);

            const rows = [
                ['รายงานข้อมูลการรับวัคซีนของเด็กนักเรียน (ศูนย์พัฒนาเด็กเล็กและโรงเรียนประถม)'],
                ['พื้นที่อำเภอเทพา จังหวัดสงขลา | ผสานข้อมูลประวัติวัคซีนครบถ้วนจาก 2 ตาราง (data + data_student)'],
                ['วันที่ออกรายงาน: ' + dateStr + ' | จำนวนนักเรียนทั้งหมด: ' + data.length + ' คน'],
                [],
                [
                    '#', 'รหัสสถานพยาบาล (โรงเรียน)', 'สถานพยาบาล (โรงเรียน)', 'เลขประจำตัวประชาชน (CID)', 'HN', 'ชื่อ - สกุล', 'เพศ', 'วันเกิด', 'อายุ',
                    'โรงเรียน / ศพด.', 'ชั้นเรียน', 'ประเภทเด็ก (TypeArea)',
                    'บ้านเลขที่', 'หมู่ที่', 'ชื่อหมู่บ้าน', 'ตำบล', 'เบอร์โทรศัพท์', 'ชื่อบิดา', 'ชื่อมารดา', 'อสม.',
                    'รหัสสถานพยาบาลภูมิลำเนา', 'สถานพยาบาลภูมิลำเนา', 'สถานะประเมินวัคซีน', 'วัคซีนที่ขาด (ต้องติดตาม)',
                    'BCG', 'HBV1', 'DTP-HB-Hib1', 'Rota1', 'IPV1', 'DTP-HB-Hib2', 'Rota2', 'IPV2',
                    'DTP-HB-Hib3', 'OPV3', 'Rota3', 'MMR1', 'LJE1', 'DTP4', 'OPV4', 'MMR2', 'LJE2', 'DTP5', 'OPV5',
                    'PCV1', 'PCV2', 'PCV3', 'HPV1', 'HPV2', 'dT'
                ]
            ];

            data.forEach((s, idx) => {
                rows.push([
                    idx + 1,
                    s.hcode || '',
                    s.hname || '',
                    s.cid || '',
                    s.hn || '',
                    s.fullname || '',
                    s.sex || '',
                    s.birthDate || '',
                    s.age || '',
                    s.school || '',
                    s.class || '',
                    s.typearea || '1',
                    s.house || '',
                    s.moo || '',
                    s.villname || '',
                    s.subdistname || '',
                    s.phone || '',
                    s.father || '',
                    s.mother || '',
                    s.vhv || '',
                    s.homeHcode || '',
                    s.homeHname || '',
                    s.status || '',
                    s.missingVaccines || '',
                    s.bcg || '',
                    s.hbv1 || '',
                    s.dtp1 || '',
                    s.rota1 || '',
                    s.ipv1 || '',
                    s.dtp2 || '',
                    s.rota2 || '',
                    s.ipv2 || '',
                    s.dtp3 || '',
                    s.opv3 || '',
                    s.rota3 || '',
                    s.mmr1 || '',
                    s.lje1 || '',
                    s.dtp4 || '',
                    s.opv4 || '',
                    s.mmr2 || '',
                    s.lje2 || '',
                    s.dtp5 || '',
                    s.opv5 || '',
                    s.pcv1 || '',
                    s.pcv2 || '',
                    s.pcv3 || '',
                    s.hpv1 || '',
                    s.hpv2 || '',
                    s.dt || ''
                ]);
            });

            const ws = XLSX.utils.aoa_to_sheet(rows);
            XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อนักเรียน');
            XLSX.writeFile(wb, 'รายงานวัคซีนนักเรียน_อ_เทพา_' + today.toISOString().slice(0, 10) + '.xlsx');
            hideLoading();
            Swal.fire('สำเร็จ', 'ส่งออกไฟล์ Excel ข้อมูลวัคซีนนักเรียนเรียบร้อยแล้ว (' + data.length + ' คน)', 'success');
        } catch (err) {
            console.error('exportStudentVaccineExcel error:', err);
            hideLoading();
            Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
        }
    }
    window.exportStudentVaccineExcel = exportStudentVaccineExcel;

    // ============================================================
    // ทะเบียนสำรวจข้อมูลจำนวนนักเรียน (ป.1 / ป.5 / ป.6)
    // ============================================================
    window.switchStudentTab = function(tab) {
        const listBtn = document.getElementById('stTabListBtn');
        const surveyBtn = document.getElementById('stTabSurveyBtn');
        const listWrap = document.getElementById('stListTabWrap');
        const surveyWrap = document.getElementById('stSurveyTabWrap');
        if (!listWrap || !surveyWrap) return;

        if (tab === 'survey') {
            if (listBtn) { listBtn.style.background = 'transparent'; listBtn.style.color = '#64748b'; listBtn.style.boxShadow = 'none'; listBtn.style.fontWeight = '500'; }
            if (surveyBtn) { surveyBtn.style.background = '#ffffff'; surveyBtn.style.color = '#0f172a'; surveyBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)'; surveyBtn.style.fontWeight = '600'; }
            listWrap.style.display = 'none';
            surveyWrap.style.display = 'block';
            renderStudentSurveyTab(false);
        } else {
            if (surveyBtn) { surveyBtn.style.background = 'transparent'; surveyBtn.style.color = '#64748b'; surveyBtn.style.boxShadow = 'none'; surveyBtn.style.fontWeight = '500'; }
            if (listBtn) { listBtn.style.background = '#ffffff'; listBtn.style.color = '#0f172a'; listBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)'; listBtn.style.fontWeight = '600'; }
            surveyWrap.style.display = 'none';
            listWrap.style.display = 'block';
        }
    };

    const SURVEY_KEYS = ['p1_count', 'p1_mmr', 'p1_je', 'p1_dt', 'p1_opv', 'p1_ipv', 'p1_bcg', 'p1_hb', 'p5_count', 'p5_hpv', 'p6_count', 'p6_dt'];

    function buildStudentSurveyDataFromRaw() {
        const raw = window.STUDENT_RAW_DATA || [];
        const hasVal = (v) => Boolean(v && String(v).trim() !== '' && String(v).trim() !== '-' && String(v).trim() !== '0');
        const facMap = new Map();

        raw.forEach(s => {
            const cls = String(s.class || '').trim();
            const isP1 = /ป\.?\s*1|ประถม.*1|^4$|^04$/.test(cls);
            const isP5F = s.studentGroup === 'p5_female';
            const isP6 = s.studentGroup === 'p6';
            if (!isP1 && !isP5F && !isP6) return;

            const hcode = String(s.hcode || 'ไม่ระบุ').trim();
            const facName = String(s.hname || (typeof getFacilityDisplayName === 'function' ? getFacilityDisplayName(hcode) : hcode) || hcode).replace(/^รพ\.สต\./, '').trim();
            const school = String(s.school || 'ยังไม่ระบุโรงเรียน').trim() || 'ยังไม่ระบุโรงเรียน';

            if (!facMap.has(hcode)) {
                facMap.set(hcode, { hcode, facName, schools: new Map() });
            }
            const facObj = facMap.get(hcode);
            if (!facObj.schools.has(school)) {
                const row = { school };
                SURVEY_KEYS.forEach(k => { row[k] = 0; });
                facObj.schools.set(school, row);
            }
            const r = facObj.schools.get(school);

            if (isP1) {
                r.p1_count += 1;
                if (!hasVal(s.mmr2)) r.p1_mmr += 1;
                if (!hasVal(s.lje2)) r.p1_je += 1;
                if (!hasVal(s.dtp5) && !hasVal(s.dt)) r.p1_dt += 1;
                if (!hasVal(s.opv5)) r.p1_opv += 1;
                if (!hasVal(s.ipv1) || !hasVal(s.ipv2)) r.p1_ipv += 1;
                if (!hasVal(s.bcg)) r.p1_bcg += 1;
                if (!hasVal(s.hbv1)) r.p1_hb += 1;
            } else if (isP5F) {
                r.p5_count += 1;
                if (!hasVal(s.hpv1) || !hasVal(s.hpv2)) r.p5_hpv += 1;
            } else if (isP6) {
                r.p6_count += 1;
                if (!hasVal(s.dt)) r.p6_dt += 1;
            }
        });

        return Array.from(facMap.values())
            .sort((a, b) => a.hcode.localeCompare(b.hcode))
            .map(f => ({
                hcode: f.hcode,
                facName: f.facName,
                schools: Array.from(f.schools.values()).sort((a, b) => a.school.localeCompare(b.school, 'th'))
            }));
    }

    window.renderStudentSurveyTab = function(forceRebuild = false) {
        const wrap = document.getElementById('stSurveyTabWrap');
        if (!wrap) return;

        if (forceRebuild || !window.STUDENT_SURVEY_GROUPS) {
            window.STUDENT_SURVEY_GROUPS = buildStudentSurveyDataFromRaw();
        }
        const groups = window.STUDENT_SURVEY_GROUPS || [];

        const btnStyle = "border:none; padding:8px 14px; border-radius:8px; font-family:'Kanit',sans-serif; font-size:12.5px; font-weight:600; cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px;";
        const inpBase = "width:54px; padding:4px 4px; border:1px solid rgba(15,23,42,0.18); border-radius:4px; text-align:center; font-family:'Kanit',sans-serif; font-size:12px; font-weight:600; background:rgba(255,255,255,0.75); color:#0f172a;";

        let tbodyHtml = '';
        const grand = {};
        SURVEY_KEYS.forEach(k => { grand[k] = 0; });

        if (groups.length === 0) {
            tbodyHtml = `<tr><td colspan="13" style="text-align:center; padding:40px; color:#64748b; background:#fff;">
                <i class="fas fa-school" style="font-size:28px; color:#cbd5e1; margin-bottom:8px; display:block;"></i>
                ยังไม่มีข้อมูลนักเรียน ป.1 / ป.5 (หญิง) / ป.6 ในระบบ — กดปุ่ม <b>"ประมวลผลข้อมูล"</b> หรือ <b>"เพิ่มโรงเรียน"</b>
            </td></tr>`;
        } else {
            groups.forEach((g, gIdx) => {
                const sub = {};
                SURVEY_KEYS.forEach(k => { sub[k] = 0; });

                // แถวหัวสถานบริการ (สีเหลืองตามแบบฟอร์ม)
                tbodyHtml += `
                    <tr style="background:#ffff00; color:#000000; font-weight:700; border:1px solid #000;">
                        <td style="padding:7px 10px; border:1px solid #334155; text-align:left; white-space:nowrap;">${esc(g.facName)}</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;"></td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">MMR</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">JE</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">dT</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">OPV</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">IPV</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">BCG</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">HB</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;"></td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">HPV</td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;"></td>
                        <td style="padding:7px 6px; border:1px solid #334155; text-align:center;">dT</td>
                    </tr>
                `;

                g.schools.forEach((s, sIdx) => {
                    SURVEY_KEYS.forEach(k => {
                        const val = Number(s[k]) || 0;
                        sub[k] += val;
                        grand[k] += val;
                    });
                    const cell = (k, bg) => `<td style="padding:4px; border:1px solid #334155; text-align:center; background:${bg};">
                        <input type="number" min="0" step="1" value="${Number(s[k]) || 0}" style="${inpBase}" oninput="onStudentSurveyInput(${gIdx}, ${sIdx}, '${k}', this.value)">
                    </td>`;
                    tbodyHtml += `
                        <tr style="background:#ffffff;">
                            <td style="padding:6px 10px; border:1px solid #334155; font-weight:500; color:#0f172a; white-space:nowrap;">${esc(s.school)}</td>
                            ${cell('p1_count', '#d9d2e9')}
                            ${cell('p1_mmr', '#d9d2e9')}
                            ${cell('p1_je', '#d9d2e9')}
                            ${cell('p1_dt', '#d9d2e9')}
                            ${cell('p1_opv', '#d9d2e9')}
                            ${cell('p1_ipv', '#d9d2e9')}
                            ${cell('p1_bcg', '#d9d2e9')}
                            ${cell('p1_hb', '#d9d2e9')}
                            ${cell('p5_count', '#b6d7a8')}
                            ${cell('p5_hpv', '#b6d7a8')}
                            ${cell('p6_count', '#f9cb9c')}
                            ${cell('p6_dt', '#f9cb9c')}
                        </tr>
                    `;
                });

                // แถวรวมรายสถานบริการ
                tbodyHtml += `
                    <tr style="font-weight:700; color:#0f172a;">
                        <td style="padding:6px 10px; border:1px solid #334155; background:#f8fafc;">รวม</td>
                        ${SURVEY_KEYS.map(k => {
                            const bg = k.startsWith('p1_') ? '#cfc5e3' : (k.startsWith('p5_') ? '#a4cc93' : '#f6b97a');
                            return `<td id="stSrvSub_${gIdx}_${k}" style="padding:6px; border:1px solid #334155; text-align:center; background:${bg};">${sub[k].toLocaleString()}</td>`;
                        }).join('')}
                    </tr>
                `;
            });

            // แถวรวมทั้งหมดทั้งอำเภอ
            tbodyHtml += `
                <tr style="font-weight:700; color:#0f172a; font-size:13px;">
                    <td style="padding:8px 10px; border:1px solid #334155; background:#e2e8f0;">รวมทั้งหมด (${groups.length} สถานบริการ)</td>
                    ${SURVEY_KEYS.map(k => {
                        const bg = k.startsWith('p1_') ? '#b4a7d6' : (k.startsWith('p5_') ? '#93c47d' : '#f6b26b');
                        return `<td id="stSrvGrand_${k}" style="padding:8px 6px; border:1px solid #334155; text-align:center; background:${bg};">${grand[k].toLocaleString()}</td>`;
                    }).join('')}
                </tr>
            `;
        }

        wrap.innerHTML = `
            <div style="background:#ffffff; border-radius:12px; border:1px solid #e2e8f0; padding:16px; box-shadow:0 1px 3px rgba(0,0,0,0.05);">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
                    <div>
                        <div style="font-size:16px; font-weight:700; color:#0f172a;">
                            <i class="fas fa-clipboard-check" style="color:#7c3aed;"></i> สำรวจข้อมูลจำนวนนักเรียน (คน) และยอดเบิกวัคซีนนักเรียน (Dose)
                        </div>
                        <div style="font-size:12px; color:#64748b; margin-top:2px;">
                            สรุปอัตโนมัติจากฐานข้อมูลนักเรียน แยกรายสถานบริการและโรงเรียน (สามารถแก้ไขตัวเลขในแต่ละช่องได้ทันที)
                        </div>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button style="${btnStyle} background:#0284c7;" onclick="renderStudentSurveyTab(true)">
                            <i class="fas fa-sync-alt"></i> คำนวณใหม่จากฐานข้อมูล
                        </button>
                        <button style="${btnStyle} background:#7c3aed;" onclick="addStudentSurveySchool()">
                            <i class="fas fa-plus"></i> เพิ่มโรงเรียน
                        </button>
                        <button style="${btnStyle} background:#10b981;" onclick="exportStudentSurveyExcel()">
                            <i class="fas fa-file-excel"></i> ส่งออก Excel ทะเบียนสำรวจ
                        </button>
                        <button style="${btnStyle} background:#475569;" onclick="printStudentSurvey()">
                            <i class="fas fa-print"></i> พิมพ์ทะเบียนสำรวจ
                        </button>
                    </div>
                </div>

                <div style="overflow-x:auto;">
                    <table style="width:100%; border-collapse:collapse; font-size:12.5px;">
                        <thead>
                            <tr>
                                <th colspan="13" style="padding:8px; text-align:center; font-size:14px; font-weight:700; color:#0f172a; background:#ffffff; border:1px solid #334155;">
                                    สำรวจข้อมูลจำนวนนักเรียน (คน)
                                </th>
                            </tr>
                            <tr style="font-weight:700; color:#0f172a; white-space:nowrap;">
                                <th style="padding:8px 10px; border:1px solid #334155; background:#ffffff; min-width:190px; text-align:center;">สถานบริการ</th>
                                <th style="padding:8px 6px; border:1px solid #334155; background:#d9d2e9; text-align:center;">จำนวน นร. ป1</th>
                                <th colspan="7" style="padding:8px 6px; border:1px solid #334155; background:#d9d2e9; text-align:center;">เบิกวัคซีนนักเรียน ป.1 (Dose)</th>
                                <th style="padding:8px 6px; border:1px solid #334155; background:#b6d7a8; text-align:center;">จำนวน นร. ป.5</th>
                                <th style="padding:8px 6px; border:1px solid #334155; background:#b6d7a8; text-align:center;">เบิกวัคซีนนักเรียน ป.5 (Dose)</th>
                                <th style="padding:8px 6px; border:1px solid #334155; background:#f9cb9c; text-align:center;">จำนวน นร. ป6</th>
                                <th style="padding:8px 6px; border:1px solid #334155; background:#f9cb9c; text-align:center;">เบิกวัคซีนนักเรียน ป.6 (Dose)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tbodyHtml}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    };

    window.onStudentSurveyInput = function(gIdx, sIdx, key, val) {
        const groups = window.STUDENT_SURVEY_GROUPS || [];
        if (!groups[gIdx] || !groups[gIdx].schools[sIdx]) return;
        groups[gIdx].schools[sIdx][key] = Math.max(0, Number(val) || 0);

        // คำนวณยอดรวมรายสถานบริการ และรวมทั้งหมดใหม่ทันที
        let subVal = 0;
        groups[gIdx].schools.forEach(s => { subVal += Number(s[key]) || 0; });
        const subEl = document.getElementById(`stSrvSub_${gIdx}_${key}`);
        if (subEl) subEl.textContent = subVal.toLocaleString();

        let grandVal = 0;
        groups.forEach(g => g.schools.forEach(s => { grandVal += Number(s[key]) || 0; }));
        const grandEl = document.getElementById(`stSrvGrand_${key}`);
        if (grandEl) grandEl.textContent = grandVal.toLocaleString();
    };

    window.addStudentSurveySchool = async function() {
        const { value: formVal } = await Swal.fire({
            title: 'เพิ่มโรงเรียนในทะเบียนสำรวจ',
            html: `
                <div style="text-align:left; font-family:'Kanit',sans-serif; font-size:13px;">
                    <label style="font-weight:600; display:block; margin-bottom:4px;">ชื่อสถานบริการ (เช่น ตูหยง, ตาแปด)</label>
                    <input id="swalSrvFac" class="swal2-input" style="margin:0 0 12px 0; width:100%;" placeholder="ระบุชื่อสถานบริการ">
                    <label style="font-weight:600; display:block; margin-bottom:4px;">ชื่อโรงเรียน (เช่น รร.บ้านบ่อเตย)</label>
                    <input id="swalSrvSch" class="swal2-input" style="margin:0; width:100%;" placeholder="ระบุชื่อโรงเรียน">
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'เพิ่ม',
            cancelButtonText: 'ยกเลิก',
            preConfirm: () => {
                const fac = (document.getElementById('swalSrvFac') || {}).value.trim();
                const sch = (document.getElementById('swalSrvSch') || {}).value.trim();
                if (!fac || !sch) { Swal.showValidationMessage('กรุณากรอกชื่อสถานบริการและชื่อโรงเรียน'); return false; }
                return { fac, sch };
            }
        });
        if (!formVal) return;

        window.STUDENT_SURVEY_GROUPS = window.STUDENT_SURVEY_GROUPS || [];
        let grp = window.STUDENT_SURVEY_GROUPS.find(g => g.facName === formVal.fac);
        if (!grp) {
            grp = { hcode: formVal.fac, facName: formVal.fac, schools: [] };
            window.STUDENT_SURVEY_GROUPS.push(grp);
        }
        const newRow = { school: formVal.sch };
        SURVEY_KEYS.forEach(k => { newRow[k] = 0; });
        grp.schools.push(newRow);
        renderStudentSurveyTab(false);
    };

    window.exportStudentSurveyExcel = function() {
        const groups = window.STUDENT_SURVEY_GROUPS || [];
        if (groups.length === 0) {
            return Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลในทะเบียนสำรวจสำหรับส่งออก', 'info');
        }
        if (typeof XLSX === 'undefined') {
            return Swal.fire('ผิดพลาด', 'ไม่พบไลบรารี Excel', 'error');
        }

        const aoa = [
            ['สำรวจข้อมูลจำนวนนักเรียน (คน)'],
            ['สถานบริการ', 'จำนวน นร. ป1', 'เบิกวัคซีนนักเรียน ป.1 (Dose)', '', '', '', '', '', '', 'จำนวน นร. ป.5', 'เบิกวัคซีนนักเรียน ป.5 (Dose)', 'จำนวน นร. ป6', 'เบิกวัคซีนนักเรียน ป.6 (Dose)']
        ];
        const grand = {};
        SURVEY_KEYS.forEach(k => { grand[k] = 0; });

        groups.forEach(g => {
            aoa.push([g.facName, '', 'MMR', 'JE', 'dT', 'OPV', 'IPV', 'BCG', 'HB', '', 'HPV', '', 'dT']);
            const sub = {};
            SURVEY_KEYS.forEach(k => { sub[k] = 0; });
            g.schools.forEach(s => {
                const vals = SURVEY_KEYS.map(k => {
                    const v = Number(s[k]) || 0;
                    sub[k] += v;
                    grand[k] += v;
                    return v;
                });
                aoa.push([s.school, ...vals]);
            });
            aoa.push(['รวม', ...SURVEY_KEYS.map(k => sub[k])]);
        });
        aoa.push(['รวมทั้งหมด', ...SURVEY_KEYS.map(k => grand[k])]);

        const ws = XLSX.utils.aoa_to_sheet(aoa);
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 12 } },
            { s: { r: 1, c: 2 }, e: { r: 1, c: 8 } }
        ];
        ws['!cols'] = [
            { wch: 30 }, { wch: 13 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 9 },
            { wch: 13 }, { wch: 24 }, { wch: 13 }, { wch: 24 }
        ];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'สำรวจข้อมูลนักเรียน');
        XLSX.writeFile(wb, 'ทะเบียนสำรวจข้อมูลนักเรียน_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    };

    window.printStudentSurvey = function() {
        const groups = window.STUDENT_SURVEY_GROUPS || [];
        if (groups.length === 0) {
            return Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลในทะเบียนสำรวจสำหรับพิมพ์', 'info');
        }
        const grand = {};
        SURVEY_KEYS.forEach(k => { grand[k] = 0; });
        let body = '';
        groups.forEach(g => {
            const sub = {};
            SURVEY_KEYS.forEach(k => { sub[k] = 0; });
            body += `<tr class="fac"><td class="l">${esc(g.facName)}</td><td></td><td>MMR</td><td>JE</td><td>dT</td><td>OPV</td><td>IPV</td><td>BCG</td><td>HB</td><td></td><td>HPV</td><td></td><td>dT</td></tr>`;
            g.schools.forEach(s => {
                SURVEY_KEYS.forEach(k => { const v = Number(s[k]) || 0; sub[k] += v; grand[k] += v; });
                body += `<tr><td class="l">${esc(s.school)}</td>` +
                    SURVEY_KEYS.map(k => {
                        const cls = k.startsWith('p1_') ? 'p1' : (k.startsWith('p5_') ? 'p5' : 'p6');
                        return `<td class="${cls}">${Number(s[k]) || 0}</td>`;
                    }).join('') + `</tr>`;
            });
            body += `<tr class="b"><td class="l">รวม</td>` +
                SURVEY_KEYS.map(k => {
                    const cls = k.startsWith('p1_') ? 'p1' : (k.startsWith('p5_') ? 'p5' : 'p6');
                    return `<td class="${cls}">${sub[k]}</td>`;
                }).join('') + `</tr>`;
        });
        body += `<tr class="b"><td class="l">รวมทั้งหมด</td>` +
            SURVEY_KEYS.map(k => {
                const cls = k.startsWith('p1_') ? 'p1' : (k.startsWith('p5_') ? 'p5' : 'p6');
                return `<td class="${cls}">${grand[k]}</td>`;
            }).join('') + `</tr>`;

        const w = window.open('', '_blank');
        if (!w) return Swal.fire('แจ้งเตือน', 'กรุณาอนุญาตป๊อปอัป (Popup) เพื่อเปิดหน้าพิมพ์เอกสาร', 'warning');
        w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>สำรวจข้อมูลจำนวนนักเรียน (คน)</title>
            <style>
                @page { size: A4 landscape; margin: 10mm; }
                body { font-family: 'Sarabun','TH Sarabun New',sans-serif; font-size: 11pt; color:#000; }
                table { width:100%; border-collapse:collapse; }
                th, td { border:1px solid #000; padding:4px 5px; text-align:center; }
                .l { text-align:left; }
                .b { font-weight:bold; }
                .fac td { background:#ffff00; font-weight:bold; }
                .p1 { background:#d9d2e9; }
                .p5 { background:#b6d7a8; }
                .p6 { background:#f9cb9c; }
            </style></head>
            <body onload="window.print()">
                <table>
                    <thead>
                        <tr><th colspan="13" style="font-size:14pt; background:#fff;">สำรวจข้อมูลจำนวนนักเรียน (คน)</th></tr>
                        <tr>
                            <th style="background:#fff; width:22%;">สถานบริการ</th>
                            <th class="p1">จำนวน นร. ป1</th>
                            <th colspan="7" class="p1">เบิกวัคซีนนักเรียน ป.1 (Dose)</th>
                            <th class="p5">จำนวน นร. ป.5</th>
                            <th class="p5">เบิกวัคซีนนักเรียน ป.5 (Dose)</th>
                            <th class="p6">จำนวน นร. ป6</th>
                            <th class="p6">เบิกวัคซีนนักเรียน ป.6 (Dose)</th>
                        </tr>
                    </thead>
                    <tbody>${body}</tbody>
                </table>
            </body></html>`);
        w.document.close();
    };

    // ส่งออกแยกรายโรงเรียน
    async function exportStudentBySchoolExcel() {
        if (!window.STUDENT_RAW_DATA || window.STUDENT_RAW_DATA.length === 0) {
            Swal.fire('แจ้งเตือน', 'กรุณากดปุ่ม "ประมวลผลข้อมูล" ก่อนทำการส่งออก', 'info');
            return;
        }

        const allStudents = window.STUDENT_RAW_DATA;
        const schoolGroups = new Map();
        const unassigned = [];

        allStudents.forEach(s => {
            const sch = String(s.school || '').trim();
            if (sch && sch !== '-' && sch !== '0') {
                if (!schoolGroups.has(sch)) schoolGroups.set(sch, []);
                schoolGroups.get(sch).push(s);
            } else {
                unassigned.push(s);
            }
        });

        const schoolNames = Array.from(schoolGroups.keys()).sort((a, b) => a.localeCompare(b, 'th'));

        let optsHtml = '<option value="ALL">📑 ส่งออกทุกโรงเรียน (รวมทุกโรงเรียน)</option>';
        optsHtml += '<option value="ALL_SHEETS">📑 ส่งออกทุกโรงเรียน (แยก Sheet ละ 1 โรงเรียน)</option>';
        schoolNames.forEach(s => {
            const count = schoolGroups.get(s).length;
            optsHtml += '<option value="' + esc(s) + '">🏫 ' + esc(s) + ' (' + count + ' คน)</option>';
        });
        if (unassigned.length > 0) {
            optsHtml += '<option value="__UNASSIGNED__">⚠️ ยังไม่ระบุโรงเรียน (' + unassigned.length + ' คน)</option>';
        }

        const { value: selectedChoice } = await Swal.fire({
            title: '🏫 ส่งออกรายชื่อนักเรียนแยกรายโรงเรียน',
            html: `
                <div style="text-align:left; font-size:13px; color:#475569; margin-bottom:12px;">
                    เลือกโรงเรียนที่ต้องการส่งออกข้อมูลวัคซีน เพื่อนำส่งให้ครูประจำชั้นหรือผู้บริหารโรงเรียนติดตาม:
                </div>
                <select id="swalExportSchoolSelect" style="width:100%; padding:10px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px;">
                    ${optsHtml}
                </select>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: '<i class="fas fa-file-download"></i> ส่งออก Excel',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#3b82f6',
            cancelButtonColor: '#64748b',
            preConfirm: () => {
                const el = document.getElementById('swalExportSchoolSelect');
                return el ? el.value : 'ALL';
            }
        });

        if (!selectedChoice) return;

        showLoading('กำลังสร้างไฟล์ Excel ข้อมูลนักเรียนตามโรงเรียน...');
        try {
            const wb = XLSX.utils.book_new();
            const today = new Date();
            const dateStr = today.getDate() + '/' + (today.getMonth() + 1) + '/' + (today.getFullYear() + 543);

            const makeHeaderRows = (schName, studentCount) => [
                ['รายงานข้อมูลการรับวัคซีนของเด็กนักเรียน (Student Vaccine Coverage)'],
                ['โรงเรียน/ศพด.: ' + schName + ' | อำเภอเทพา จังหวัดสงขลา | ผสานข้อมูลประวัติวัคซีนจาก 2 ตาราง (data + data_student)'],
                ['วันที่ออกรายงาน: ' + dateStr + ' | จำนวนนักเรียน: ' + studentCount + ' คน'],
                [],
                [
                    '#', 'เลขประจำตัวประชาชน (CID)', 'HN', 'ชื่อ - สกุล', 'เพศ', 'วันเกิด', 'อายุ', 'ชั้นเรียน',
                    'ประเภทเด็ก (TypeArea)', 'บ้านเลขที่', 'หมู่ที่', 'ตำบล', 'เบอร์โทรศัพท์', 'ชื่อบิดา/มารดา',
                    'สถานะประเมินวัคซีน', 'วัคซีนที่ขาด (ต้องติดตาม)',
                    'BCG', 'HBV1', 'DTP1', 'Rota1', 'IPV1', 'DTP2', 'Rota2', 'IPV2',
                    'DTP3', 'OPV3', 'Rota3', 'MMR1', 'LJE1', 'DTP4', 'OPV4', 'MMR2', 'LJE2', 'DTP5', 'OPV5',
                    'PCV1', 'PCV2', 'PCV3', 'HPV1', 'HPV2', 'dT', 'สถานพยาบาล (โรงเรียน)', 'สถานพยาบาล (ภูมิลำเนา)'
                ]
            ];

            const formatStudentRow = (s, idx) => [
                idx + 1,
                s.cid || '',
                s.hn || '',
                s.fullname || '',
                s.sex || '',
                s.birthDate || '',
                s.age || '',
                s.class || '',
                s.typearea || '1',
                s.house || '',
                s.moo || '',
                s.subdistname || '',
                s.phone || '',
                s.father || s.mother || '',
                s.status || '',
                s.missingVaccines || '',
                s.bcg || '', s.hbv1 || '', s.dtp1 || '', s.rota1 || '', s.ipv1 || '',
                s.dtp2 || '', s.rota2 || '', s.ipv2 || '', s.dtp3 || '', s.opv3 || '',
                s.rota3 || '', s.mmr1 || '', s.lje1 || '', s.dtp4 || '', s.opv4 || '',
                s.mmr2 || '', s.lje2 || '', s.dtp5 || '', s.opv5 || '',
                s.pcv1 || '', s.pcv2 || '', s.pcv3 || '',
                s.hpv1 || '', s.hpv2 || '', s.dt || '',
                s.hname || s.hcode || '',
                s.homeHname || s.homeHcode || ''
            ];

            if (selectedChoice === 'ALL_SHEETS') {
                schoolNames.forEach(sch => {
                    const list = schoolGroups.get(sch) || [];
                    const rows = makeHeaderRows(sch, list.length);
                    list.forEach((s, idx) => rows.push(formatStudentRow(s, idx)));
                    const ws = XLSX.utils.aoa_to_sheet(rows);
                    const sheetName = sch.replace(/[:\\\/?*\[\]]/g, '').slice(0, 30);
                    XLSX.utils.book_append_sheet(wb, ws, sheetName);
                });
                XLSX.writeFile(wb, 'รายงานวัคซีนนักเรียน_แยกรายโรงเรียน_' + today.toISOString().slice(0, 10) + '.xlsx');
            } else if (selectedChoice === 'ALL') {
                const rows = makeHeaderRows('ทุกโรงเรียน/ศพด.', allStudents.length);
                allStudents.forEach((s, idx) => rows.push(formatStudentRow(s, idx)));
                const ws = XLSX.utils.aoa_to_sheet(rows);
                XLSX.utils.book_append_sheet(wb, ws, 'นักเรียนทั้งหมด');
                XLSX.writeFile(wb, 'รายงานวัคซีนนักเรียน_ทุกโรงเรียน_' + today.toISOString().slice(0, 10) + '.xlsx');
            } else {
                const targetList = (selectedChoice === '__UNASSIGNED__') ? unassigned : (schoolGroups.get(selectedChoice) || []);
                const titleName = (selectedChoice === '__UNASSIGNED__') ? 'ยังไม่ระบุโรงเรียน' : selectedChoice;
                const rows = makeHeaderRows(titleName, targetList.length);
                targetList.forEach((s, idx) => rows.push(formatStudentRow(s, idx)));
                const ws = XLSX.utils.aoa_to_sheet(rows);
                const safeName = titleName.replace(/[:\\\/?*\[\]]/g, '').slice(0, 30);
                XLSX.utils.book_append_sheet(wb, ws, safeName);
                XLSX.writeFile(wb, 'รายงานวัคซีนนักเรียน_' + safeName + '_' + today.toISOString().slice(0, 10) + '.xlsx');
            }

            hideLoading();
            Swal.fire('สำเร็จ', 'ส่งออกไฟล์ Excel เรียบร้อยแล้ว', 'success');
        } catch (err) {
            console.error('exportStudentBySchoolExcel error:', err);
            hideLoading();
            Swal.fire('ผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
        }
    }
    window.exportStudentBySchoolExcel = exportStudentBySchoolExcel;


