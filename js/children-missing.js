// ============================================================
    // CHILDREN PAGE
    // ============================================================

    async function loadChildrenPage() {
        let page = document.getElementById('childrenPage');
        if (!page) {
            page = document.createElement('div');
            page.id = 'childrenPage';
            page.className = 'page';
            document.getElementById('contentArea').appendChild(page);
        }
        page.classList.add('active');
        showLoading('กำลังโหลดข้อมูล...');

        try {
            const [fRes, vRes] = await Promise.all([
                callGAS('getFacilityMap', []),
                callGAS('getVillages', [APP.currentUser.role, APP.currentUser.hcode])
            ]);
            
            APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});
            APP.villagesCache = vRes.success ? (vRes.villages || []) : [];

            const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทั้งหมด --');

            const isSpecialOfficer = isSpecialOfficerUser();
            let facilityFilterHtml = ''; 
            if (isAdminAmpurUser() || isSpecialOfficer) {
                facilityFilterHtml = `<div class="filter-group"><label>สถานพยาบาล</label><select id="cFacility" onchange="cascadeVillageOptions(this.value, 'cVillage')">${facilityOptions}</select></div>`;
            }

            const villageOptions = '<option value="ทั้งหมด">ทั้งหมด</option>' + APP.villagesCache.map(function(v) {
                return '<option value="' + esc(v.village_name || v.name) + '">' + esc(v.village_name || v.name) + '</option>';
            }).join('');

            page.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
                    <div>
                        <div class="page-title" style="margin-bottom:2px;"><i class="fas fa-child"></i> รายชื่อเด็ก 0-5 ปี</div>
                        <div style="color:#64748b; font-size:12.5px;">รายชื่อเด็กในเขตรับผิดชอบ (Type 1, 3) พร้อมระบบติดตามสถานะวัคซีนและการนำทาง</div>
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button id="cExportExcelBtn" class="btn" style="background:#10b981; color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 4px rgba(16,185,129,0.2);" onclick="exportChildrenExcel()">
                            <i class="fas fa-file-excel"></i> ส่งออก Excel
                        </button>
                    </div>
                </div>
                <div class="filter-bar">
                    ${facilityFilterHtml}
                    <div class="filter-group"><label>ค้นหา (เลขบัตร/ชื่อ-สกุล)</label><input type="text" id="cSearch" placeholder="พิมพ์เพื่อค้นหา..."></div>
                    <div class="filter-group"><label>ช่วงอายุ</label><select id="cAge">
                        <option value="all">ทุกช่วงอายุ (0-5 ปี)</option>
                        <option value="under1">แรกเกิด - ต่ำกว่า 1 ปี (&lt; 12 เดือน)</option>
                        <option value="1to2">1 - ต่ำกว่า 2 ปี (12 - 23 เดือน)</option>
                        <option value="2to3">2 - ต่ำกว่า 3 ปี (24 - 35 เดือน)</option>
                        <option value="3to4">3 - ต่ำกว่า 4 ปี (36 - 47 เดือน)</option>
                        <option value="4to5">4 - ต่ำกว่า 5 ปี (48 - 59 เดือน)</option>
                        <option value="5to6">5 - 5 ปี 11 เดือน (60 - 71 เดือน)</option>
                    </select></div>
                    <div class="filter-group"><label>สถานะ</label><select id="cStatus">
                        <option value="ทั้งหมด">ทั้งหมด</option>
                        <option value="ตามนัดปกติ">ตามนัดปกติ</option>
                        <option value="ขาดนัด">ขาดนัด</option>
                        <option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>
                        <option value="ครบตามเกณฑ์">ครบตามเกณฑ์</option>
                    </select></div>
                    <div class="filter-group"><label>หมู่บ้าน</label><select id="cVillage">
                        ${villageOptions}
                    </select></div>
                    <div class="filter-actions">
                        <button class="btn-filter" id="cSearchBtn"><i class="fas fa-search"></i> ค้นหา</button>
                        <button class="btn-reset" id="cResetBtn"><i class="fas fa-undo"></i> รีเซ็ต</button>
                        <button class="btn" id="cExportExcelBtn2" style="background:#10b981; color:white; border:none; padding:7px 14px; border-radius:6px; font-weight:500; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 4px rgba(16,185,129,0.2);" onclick="exportChildrenExcel()">
                            <i class="fas fa-file-excel"></i> ส่งออก Excel
                        </button>
                    </div>
                </div>
                <div class="data-table" style="width:100%; overflow-x:auto;">
                    <table id="childrenTable" class="display nowrap" style="width:100%;">
                        <thead>
                            <tr>
                                <th>สถานพยาบาล</th>
                                <th>HN</th>
                                <th>ชื่อ-สกุล</th>
                                <th>อายุ</th>
                                <th>บ้านเลขที่</th>
                                <th>หมู่ที่</th>
                                <th>ชื่อหมู่บ้าน</th>
                                <th>ตำบล</th>
                                <th>สถานะ</th>
                                <th>จัดการ</th>
                            </tr>
                        </thead>
                        <tbody id="childrenTbody">
                            <tr><td colspan="10" class="no-data" style="text-align:center; padding:40px;"><i class="fas fa-spinner fa-pulse"></i> กำลังโหลดข้อมูล...</td></tr>
                        </tbody>
                    </table>
                </div>
            `;

            document.getElementById('cSearchBtn').addEventListener('click', doChildSearch);
            document.getElementById('cResetBtn').addEventListener('click', function() {
                const cFac = document.getElementById('cFacility');
                if (cFac) {
                    cFac.value = 'ทั้งหมด';
                    cascadeVillageOptions('ทั้งหมด', 'cVillage'); // รีเซ็ต Dropdown หมู่บ้านกลับ
                }
                document.getElementById('cSearch').value = '';
                document.getElementById('cStatus').value = 'ทั้งหมด';
                if (document.getElementById('cAge')) document.getElementById('cAge').value = 'all';
                document.getElementById('cVillage').value = 'ทั้งหมด';
                doChildSearch();
            });
            if (document.getElementById('cAge')) {
                document.getElementById('cAge').addEventListener('change', doChildSearch);
            }
            document.getElementById('cSearch').addEventListener('keydown', function(e) {
                if (e.key === 'Enter') doChildSearch();
            });

            await doChildSearch();
            hideLoading();

        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    async function doChildSearch() {
    showLoading('กำลังค้นหา...');
    
    
    // ✅ Audit Log — ดูรายชื่อเด็ก
    const searchValue = document.getElementById('cSearch') ? document.getElementById('cSearch').value.trim() : '';
    const statusValue = document.getElementById('cStatus') ? document.getElementById('cStatus').value : 'ทั้งหมด';
    
    
    // ✅ Log เฉพาะเมื่อผู้ใช้กดค้นหา (ไม่ใช่ refresh อัตโนมัติ)
    if (searchValue || statusValue !== 'ทั้งหมด') {
        logActivity('VIEW', 'view', 
            'ค้นหารายชื่อเด็ก — คำค้น: "' + (searchValue || '-') + '", สถานะ: ' + statusValue);
    }
    
    const facilityEl = document.getElementById('cFacility');
    const isAdminAmpur = isAdminAmpurUser();
    const isSpecialOfficer = isSpecialOfficerUser();
    const canSelectAll = isAdminAmpur || isSpecialOfficer;
    const effectiveHcode = canSelectAll 
        ? (facilityEl ? facilityEl.value : 'ทั้งหมด')
        : (APP.currentUser && APP.currentUser.hcode ? APP.currentUser.hcode : '');

    const filters = {
            hcode: effectiveHcode || 'ทั้งหมด',
            search: document.getElementById('cSearch') ? document.getElementById('cSearch').value.trim() : '',
            status: document.getElementById('cStatus') ? document.getElementById('cStatus').value : 'ทั้งหมด',
            village: document.getElementById('cVillage') ? document.getElementById('cVillage').value : 'ทั้งหมด',
            userRole: APP.currentUser ? APP.currentUser.role : '',
            userHcode: APP.currentUser ? APP.currentUser.hcode : '',
            userSubdistrict: APP.currentUser ? APP.currentUser.subdistrict : '',
            userVillage: APP.currentUser ? APP.currentUser.village : ''         
        };

        try {
            const result = await callGAS('getChildren', [filters]);
            hideLoading();
            const tbody = document.getElementById('childrenTbody');
            if (!tbody) return;

            destroyDT('childrenTable');

            const ageFilter = document.getElementById('cAge') ? document.getElementById('cAge').value : 'all';
            let childrenList = (result.success && result.children) ? result.children : [];

            // ✅ Client-side Guard: กรองสถานพยาบาลของตัวเองอย่างเด็ดขาดสำหรับเจ้าหน้าที่
            if (!canSelectAll && APP.currentUser && APP.currentUser.hcode && !searchValue) {
                const myHcNorm = String(APP.currentUser.hcode).replace(/^0+/, '');
                childrenList = childrenList.filter(function(c) {
                    const cHcNorm = String(c.hcode || '').replace(/^0+/, '');
                    return cHcNorm === myHcNorm;
                });
            }

            // ✅ Client-side Guard: กรองหมู่บ้านสำหรับ อสม. — เห็นเฉพาะหมู่บ้านตัวเอง
            if (APP.currentUser && APP.currentUser.role === 'อสม.' &&
                APP.currentUser.village && String(APP.currentUser.village).trim() !== '-' && String(APP.currentUser.village).trim() !== '') {
                const myVill = String(APP.currentUser.village).trim().toLowerCase();
                childrenList = childrenList.filter(function(c) {
                    const cv = String(c.villageName || c.village_name || '').trim().toLowerCase();
                    const cm = String(c.village || c.moo || '').trim().toLowerCase();
                    return cv.includes(myVill) || myVill.includes(cv) || cm === myVill || cm.includes(myVill);
                });
            }

            // 🌟 Dynamic Village Extractor สำหรับรายชื่อเด็ก (cVillage):
            // หาก dropdown cVillage มีตัวเลือกเพียงแค่ "ทั้งหมด" (ไม่มีหมู่ให้เลือก) 
            // ให้รวบรวมหมู่บ้านทั้งหมดที่มีจริงในข้อมูลเด็กของสถานพยาบาลนี้แล้วเติมเข้า dropdown อัตโนมัติ
            const cVilSelect = document.getElementById('cVillage');
            const isChildrenUserVHV = APP.currentUser && APP.currentUser.role === 'อสม.';
            if (cVilSelect && !isChildrenUserVHV && cVilSelect.options.length <= 1 && childrenList.length > 0) {
                const vMap = new Map();
                childrenList.forEach(function(c) {
                    const m = String(c.village || '').trim();
                    const vn = String(c.villageName || '').trim();
                    if (m && m !== '-' && m !== '0') {
                        const displayName = (vn && vn !== '-' && vn !== '0' && !vn.includes('หมู่'))
                            ? ('หมู่ที่ ' + m + ' ' + vn)
                            : (vn && vn !== '-' ? vn : ('หมู่ที่ ' + m));
                        const val = vn && vn !== '-' ? vn : displayName;
                        if (!vMap.has(m)) {
                            vMap.set(m, { val: val, label: displayName, no: Number(m) || 999 });
                        }
                    } else if (vn && vn !== '-' && vn !== '0') {
                        if (!vMap.has(vn)) {
                            vMap.set(vn, { val: vn, label: vn, no: 999 });
                        }
                    }
                });
                if (vMap.size > 0) {
                    const sorted = Array.from(vMap.values()).sort((a, b) => a.no - b.no);
                    const curVal = cVilSelect.value;
                    let optsHtml = '<option value="ทั้งหมด">ทั้งหมด</option>';
                    sorted.forEach(function(item) {
                        optsHtml += '<option value="' + esc(item.val) + '">' + esc(item.label) + '</option>';
                    });
                    cVilSelect.innerHTML = optsHtml;
                    if (curVal && curVal !== 'ทั้งหมด') cVilSelect.value = curVal;
                }
            }

            // ✅ Client-side Village filter: กรองตาม dropdown cVillage
            const selVillage = document.getElementById('cVillage') ? document.getElementById('cVillage').value : 'ทั้งหมด';
            if (selVillage && selVillage !== 'ทั้งหมด') {
                const selVNorm = selVillage.trim().toLowerCase();
                childrenList = childrenList.filter(function(c) {
                    const cv = String(c.villageName || c.village_name || '').trim().toLowerCase();
                    const cm = String(c.village || c.moo || '').trim().toLowerCase();
                    return cv === selVNorm || cm === selVNorm || cv.includes(selVNorm) || selVNorm.includes(cv) ||
                           ('หมู่ที่ ' + cm) === selVNorm || ('หมู่ ' + cm) === selVNorm ||
                           selVNorm.includes('หมู่ที่ ' + cm) || selVNorm.includes('หมู่ ' + cm);
                });
            }

            // filter age
            childrenList = childrenList.filter(function(c) {
                const m = parseAgeToMonths(c.age);
                if (m < 0) return true;
            // filter age
                if (ageFilter === 'under1') return m < 12;
                if (ageFilter === '1to2') return m >= 12 && m < 24;
                if (ageFilter === '2to3') return m >= 24 && m < 36;
                if (ageFilter === '3to4') return m >= 36 && m < 48;
                if (ageFilter === '4to5') return m >= 48 && m < 60;
                if (ageFilter === '5to6') return m >= 60 && m < 72;
                return true;
            });

            // ✅ บันทึกลงตัวแปร Global เพื่อให้ exportChildrenExcel() ใช้งานได้ทันที
            window.CURRENT_CHILDREN_LIST = childrenList;
            APP.childrenList = childrenList;

            tbody.innerHTML = '';

            const tableRows = childrenList.map(function(c) {
                const statusOpts = ['\u0E15\u0E32\u0E21\u0E19\u0E31\u0E14\u0E1B\u0E01\u0E15\u0E34', '\u0E02\u0E32\u0E14\u0E19\u0E31\u0E14', '\u0E1B\u0E0F\u0E34\u0E40\u0E2A\u0E18\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19', '\u0E04\u0E23\u0E1A\u0E15\u0E32\u0E21\u0E40\u0E01\u0E13\u0E11\u0E4C'].map(function(s) {
                    return `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`;
                }).join('');

                const targetChildId = (c.id && c.id !== '-' && c.id !== '0') ? c.id : (c.hn && c.hn !== '-' ? c.hn : (c.cid || ''));
                if (window.CHILD_DETAIL_MAP) {
                    if (targetChildId) window.CHILD_DETAIL_MAP[String(targetChildId).trim()] = c;
                    if (c.hn) window.CHILD_DETAIL_MAP[String(c.hn).trim()] = c;
                    if (c.cid) window.CHILD_DETAIL_MAP[String(c.cid).trim()] = c;
                }
                const dynamicAge = (typeof calculateAgeString === 'function') ? calculateAgeString(c.birthDate || c.dob) : '';
                const displayAge = (dynamicAge && dynamicAge !== '-') ? dynamicAge : (c.age || '-');
                const ageSortVal = parseAgeToMonths(displayAge);
                let statusDisplay = '<span class="status-badge ' + getStatusClass(c.status) + '">' + esc(c.status) + '</span>';
                if (c.status === '\u0E02\u0E32\u0E14\u0E19\u0E31\u0E14' && c.missingVaccines) {
                    statusDisplay += '<div style="font-size: 11px; color: #ef4444; margin-top: 4px; line-height: 1.3; max-width: 200px; white-space: normal;">\u0E02\u0E32\u0E14: ' + esc(c.missingVaccines) + '</div>';
                }

                const displayName = getFacilityDisplayName(c.hcode, c.hname);
                const cleanPhone = (c.phone && c.phone !== '-') ? c.phone.replace(/[^0-9+]/g, '') : '';
                const quickCallBtn = cleanPhone ? '<a href="tel:' + cleanPhone + '" class="action-btn" style="color:#10b981;" title="\u0E42\u0E17\u0E23 ' + esc(c.phone) + '"><i class="fas fa-phone-alt"></i></a> ' : '';
                const quickNavBtn = (c.gps && c.gps.includes(',')) ? '<a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(c.gps.trim()) + '" target="_blank" class="action-btn" style="color:#2563eb;" title="\u0E19\u0E33\u0E17\u0E32\u0E07 Google Maps"><i class="fas fa-directions"></i></a> ' : '';

                const actionCol = '<div style="white-space:nowrap;">' +
                    quickCallBtn +
                    quickNavBtn +
                    '<button class="action-btn view" title="\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14" onclick="viewChildFromMap(\'' + esc(targetChildId) + '\')"><i class="fas fa-eye"></i></button> ' +
                    '<select class="status-select" title="\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30" onchange="changeStatus(\'' + esc(c.fullname) + '\',this)" data-childid="' + esc(targetChildId) + '">' +
                    '<option value="">\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30</option>' + statusOpts +
                    '</select>' +
                    '</div>';

                return [
                    '<span style="color:#0284c7; font-weight:500;">' + esc(displayName) + '</span>',
                    '<span style="font-family:monospace; font-size:13px;">' + esc(c.hn) + '</span>',
                    '<span style="font-weight:500;">' + esc(c.fullname) + '</span>',
                    '<span data-order="' + ageSortVal + '">' + esc(displayAge) + '</span>',
                    esc(c.houseNumber),
                    esc(c.village),
                    esc(c.villageName || '-'),
                    esc(c.subdistrict || '-'),
                    statusDisplay,
                    actionCol
                ];
            });

            initDT('childrenTable', {
                data: tableRows,
                deferRender: true,
                scrollX: true,
                autoWidth: false,
                order: [[3, 'asc']],
                columnDefs: [
                    { orderable: false, targets: [9] },
                    { type: 'num', targets: [3] }
                ]
            });
        } catch (err) {
            hideLoading();
            document.getElementById('childrenTbody').innerHTML = '<tr><td colspan="10" class="no-data" style="color:#dc3545">เกิดข้อผิดพลาด: ' + esc(err.message) + '</td></tr>';
        }
    }

    // ============================================================
    // VACCINE EXPORT CONSTANTS & HELPERS
    // ============================================================
    window.VACCINE_EXPORT_COLUMNS = [
        { label: 'BCG', alts: ['BCG', 'bcg'] },
        { label: 'HBV1', alts: ['HBV1', 'hbv1', 'hb1', 'hepb1', 'hb'] },
        { label: 'DTP-HB-Hib1', alts: ['DTP+HB+Hib1', 'DTP-HB-Hib1', 'dtphbhib1', 'dtp-hb1', 'dtphb1', 'dtp1'] },
        { label: 'IPV1', alts: ['IPV1', 'ipv1', 'ipv'] },
        { label: 'Rota1', alts: ['Rota1', 'rota1', 'rotarix1', 'rotateq1', 'r11', 'r1'] },
        { label: 'DTP-HB-Hib2', alts: ['DTP+HB+Hib2', 'DTP-HB-Hib2', 'dtphbhib2', 'dtp-hb2', 'dtphb2', 'dtp2'] },
        { label: 'IPV2', alts: ['IPV2', 'ipv2'] },
        { label: 'Rota2', alts: ['Rota2', 'rota2', 'rotarix2', 'rotateq2', 'r12', 'r2'] },
        { label: 'DTP-HB-Hib3', alts: ['DTP+HB+Hib3', 'DTP-HB-Hib3', 'dtphbhib3', 'dtp-hb3', 'dtphb3', 'dtp3'] },
        { label: 'OPV3', alts: ['OPV3', 'opv3', 'opv'] },
        { label: 'Rota3', alts: ['Rota3', 'rota3', 'rotarix3', 'rotateq3', 'r23', 'r22', 'r3'] },
        { label: 'MMR1', alts: ['MMR1', 'mmr1', 'mmr'] },
        { label: 'LAJE1', alts: ['LAJE1', 'laje1', 'LJE1', 'lje1', 'je1', 'laje', 'je'] },
        { label: 'DTP4', alts: ['DTP4', 'dtp4', 'dtphb4'] },
        { label: 'OPV4', alts: ['OPV4', 'opv4'] },
        { label: 'MMR2', alts: ['MMR2', 'mmr2'] },
        { label: 'LAJE2', alts: ['LAJE2', 'laje2', 'LJE2', 'lje2', 'je2'] },
        { label: 'DTP5', alts: ['DTP5', 'dtp5'] },
        { label: 'OPV5', alts: ['OPV5', 'opv5'] },
        { label: 'PCV1', alts: ['PCV1', 'pcv1', 'pcv_1'] },
        { label: 'PCV2', alts: ['PCV2', 'pcv2', 'pcv_2'] },
        { label: 'PCV3', alts: ['PCV3', 'pcv3', 'pcv_3'] }
    ];

    window.formatVaccineDateForExport = function(val) {
        if (val === null || val === undefined) return '-';
        if (val instanceof Date) {
            if (isNaN(val.getTime())) return '-';
            return (typeof formatThaiDate === 'function') ? formatThaiDate(val, false) : val.toLocaleDateString('th-TH');
        }
        const s = String(val).trim();
        if (!s || s === '-' || s === '0' || s.toLowerCase() === 'null' || s.toLowerCase() === 'false' || s.toLowerCase() === 'undefined') {
            return '-';
        }
        if (/[ก-๙]/.test(s)) {
            return s;
        }
        if (typeof parseBirthDateSafe === 'function') {
            const d = parseBirthDateSafe(s);
            if (d && !isNaN(d.getTime())) {
                const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
                const day = String(d.getDate()).padStart(2, '0');
                const month = thaiMonths[d.getMonth()];
                let y = d.getFullYear();
                if (y < 2400) y += 543;
                return day + ' ' + month + ' ' + y;
            }
        }
        const d = new Date(s);
        if (!isNaN(d.getTime())) {
            const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
            const day = String(d.getDate()).padStart(2, '0');
            const month = thaiMonths[d.getMonth()];
            let y = d.getFullYear();
            if (y < 2400) y += 543;
            return day + ' ' + month + ' ' + y;
        }
        return s;
    };

    window.getVaccineValue = function(row, targetCodes) {
        if (!row || typeof row !== 'object') return '-';
        const r = row.rawRow || row;
        if (!Array.isArray(targetCodes)) targetCodes = [targetCodes];

        // 1. Direct property lookup
        for (let target of targetCodes) {
            if (r[target] !== undefined && r[target] !== null && String(r[target]).trim() !== '' && String(r[target]).trim() !== '-') {
                return window.formatVaccineDateForExport(r[target]);
            }
        }

        // 2. Normalized key match
        const keys = Object.keys(r);
        for (let target of targetCodes) {
            const clnTarget = target.toLowerCase().replace(/[-\s_.+]/g, '');
            for (let k of keys) {
                const clnK = k.toLowerCase().replace(/[-\s_.+]/g, '');
                if (clnK === clnTarget) {
                    const val = r[k];
                    if (val !== null && val !== undefined) {
                        const str = String(val).trim();
                        if (str !== '' && str !== '-' && str !== '0' && str.toLowerCase() !== 'null' && str.toLowerCase() !== 'false') {
                            return window.formatVaccineDateForExport(val);
                        }
                    }
                }
            }
        }

        // 3. Partial match (for longer strings >= 4 chars)
        for (let target of targetCodes) {
            const clnTarget = target.toLowerCase().replace(/[-\s_.+]/g, '');
            for (let k of keys) {
                const clnK = k.toLowerCase().replace(/[-\s_.+]/g, '');
                if ((clnTarget.length >= 4 && clnK.includes(clnTarget)) || (clnK.length >= 4 && clnTarget.includes(clnK))) {
                    const val = r[k];
                    if (val !== null && val !== undefined) {
                        const str = String(val).trim();
                        if (str !== '' && str !== '-' && str !== '0' && str.toLowerCase() !== 'null' && str.toLowerCase() !== 'false') {
                            return window.formatVaccineDateForExport(val);
                        }
                    }
                }
            }
        }

        // 4. Vaccines array match (if exists)
        if (Array.isArray(r.vaccines)) {
            for (let target of targetCodes) {
                const clnTarget = target.toLowerCase().replace(/[-\s_.+]/g, '');
                const vObj = r.vaccines.find(v => {
                    const vName = String(v.name || v.code || '').toLowerCase().replace(/[-\s_.+]/g, '');
                    return vName === clnTarget;
                });
                if (vObj && vObj.date && vObj.date !== '-') {
                    return window.formatVaccineDateForExport(vObj.date);
                }
            }
        }

        return '-';
    };

    window.getChildTypeArea = function(d) {
        if (!d) return '-';
        const raw = d.rawRow || d || {};
        const val = (d.typeArea !== undefined && d.typeArea !== null && String(d.typeArea).trim() !== '' && String(d.typeArea).trim() !== '-') ? d.typeArea
            : (d.typearea !== undefined && d.typearea !== null && String(d.typearea).trim() !== '' && String(d.typearea).trim() !== '-') ? d.typearea
            : (d.type !== undefined && d.type !== null && String(d.type).trim() !== '' && String(d.type).trim() !== '-') ? d.type
            : (raw.typearea !== undefined && raw.typearea !== null && String(raw.typearea).trim() !== '') ? raw.typearea
            : (raw.typeArea !== undefined && raw.typeArea !== null && String(raw.typeArea).trim() !== '') ? raw.typeArea
            : (raw.type !== undefined && raw.type !== null && String(raw.type).trim() !== '') ? raw.type
            : (raw['ประเภท'] !== undefined && raw['ประเภท'] !== null && String(raw['ประเภท']).trim() !== '') ? raw['ประเภท']
            : (raw['ประเภทที่อยู่อาศัย'] !== undefined && raw['ประเภทที่อยู่อาศัย'] !== null && String(raw['ประเภทที่อยู่อาศัย']).trim() !== '') ? raw['ประเภทที่อยู่อาศัย']
            : (raw['ประเภทการอยู่อาศัย'] !== undefined && raw['ประเภทการอยู่อาศัย'] !== null && String(raw['ประเภทการอยู่อาศัย']).trim() !== '') ? raw['ประเภทการอยู่อาศัย']
            : '-';
        return (val !== undefined && val !== null && String(val).trim() !== '') ? String(val).trim() : '-';
    };

    window.dedupCoverageList = function(list) {
        if (!list || !list.length) return [];
        const seen = new Set();
        const result = [];
        list.forEach(d => {
            const raw = d.rawRow || d || {};
            const cid = String(d.cid || raw.CID || raw.cid || raw.id || raw.ID || '').replace(/\D/g, '').trim();
            const hn = String(d.hn || raw.HN || raw.hn || '').trim();
            const hcode = String(d.hcode || raw.hcode || '').trim();
            const name = String(d.name || raw.fullname || raw.childname || '').trim();
            const dob = String(d.dob || raw.DOB || raw.dob || '').trim();
            const key = (cid && cid.length >= 13)
                ? cid
                : ((hcode && hn && hn !== '-') ? (hcode + '_' + hn) : ((name && dob) ? (name + '_' + dob) : (name || Math.random().toString())));
            if (!seen.has(key)) {
                seen.add(key);
                result.push(d);
            }
        });
        return result;
    };

    window.ensureCoverageRawRows = async function(details) {
        if (!details || !details.length) return;
        const needsFetch = details.some(d => !d.rawRow);
        if (!needsFetch) return;

        const fallbackList = window.CURRENT_CHILDREN_LIST || APP.childrenList || [];
        const localMap = new Map();
        fallbackList.forEach(c => {
            const cleanCid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
            if (cleanCid.length >= 13) localMap.set(cleanCid, c.rawRow || c);
        });

        const stillNeed = details.filter(d => {
            if (d.rawRow) return false;
            const cleanCid = String(d.cid || '').replace(/\D/g, '').trim();
            if (localMap.has(cleanCid)) {
                d.rawRow = localMap.get(cleanCid);
                return false;
            }
            return true;
        });

        if (stillNeed.length > 0 && typeof fetchAllFromTable === 'function') {
            try {
                const allData = await fetchAllFromTable('data', '*');
                if (allData && allData.length > 0) {
                    const dbCidMap = new Map();
                    const dbNameMap = new Map();
                    allData.forEach(r => {
                        const cid = String(r.CID || r.cid || r.id || r['เลขบัตร'] || '').replace(/\D/g, '').trim();
                        if (cid.length >= 13) dbCidMap.set(cid, r);
                        const name = String(r.fullname || r['ชื่อ-สกุล'] || r.childname || r['ชื่อ'] || '').trim();
                        if (name) dbNameMap.set(name, r);
                    });
                    stillNeed.forEach(d => {
                        const cleanCid = String(d.cid || '').replace(/\D/g, '').trim();
                        d.rawRow = dbCidMap.get(cleanCid) || dbNameMap.get(String(d.name || '').trim()) || d;
                    });
                }
            } catch (fetchErr) {
                console.warn('ensureCoverageRawRows error:', fetchErr);
            }
        }
    };

    window.ensureChildrenRawRows = async function(children) {
        if (!children || !children.length) return;
        const needsFetch = children.some(c => !c.rawRow);
        if (!needsFetch) return;

        if (typeof fetchAllFromTable === 'function') {
            try {
                const allData = await fetchAllFromTable('data', '*');
                if (allData && allData.length > 0) {
                    const dbCidMap = new Map();
                    const dbNameMap = new Map();
                    allData.forEach(r => {
                        const cid = String(r.CID || r.cid || r.id || r['เลขบัตร'] || '').replace(/\D/g, '').trim();
                        if (cid.length >= 13) dbCidMap.set(cid, r);
                        const name = String(r.fullname || r['ชื่อ-สกุล'] || r.childname || r['ชื่อ'] || '').trim();
                        if (name) dbNameMap.set(name, r);
                    });
                    children.forEach(c => {
                        if (!c.rawRow) {
                            const cleanCid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
                            c.rawRow = dbCidMap.get(cleanCid) || dbNameMap.get(String(c.fullname || '').trim()) || c;
                        }
                    });
                }
            } catch (fetchErr) {
                console.warn('ensureChildrenRawRows error:', fetchErr);
            }
        }
    };

    // ============================================================
    // ส่งออก Excel หน้ารายชื่อเด็ก 0-5 ปี
    // ============================================================
    window.exportChildrenExcel = async function() {
        const list = window.CURRENT_CHILDREN_LIST || APP.childrenList || [];
        if (!list || list.length === 0) {
            Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลรายชื่อเด็กสำหรับส่งออก Excel', 'info');
            return;
        }

        try {
            showLoading('กำลังสร้างไฟล์ Excel...');

            // ตัดข้อมูลซ้ำ (Deduplicate)
            const seen = new Set();
            const uniqueChildren = [];
            list.forEach(c => {
                const hcode = String(c.hcode || '').trim();
                const cid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
                const hn = String(c.hn || '').trim();
                const key = cid.length >= 13 ? cid : (hcode && hn ? (hcode + '_' + hn) : (c.fullname || Math.random()));
                if (!seen.has(key)) {
                    seen.add(key);
                    uniqueChildren.push(c);
                }
            });

            // ตรวจสอบความสมบูรณ์ของข้อมูลประวัติวัคซีน (ดึงเพิ่มหากขาด)
            if (typeof window.ensureChildrenRawRows === 'function') {
                await window.ensureChildrenRawRows(uniqueChildren);
            }

            // Audit Log
            if (typeof logActivity === 'function') {
                logActivity('EXPORT', 'export', 'ส่งออก Excel รายชื่อเด็ก 0-5 ปี (' + uniqueChildren.length + ' คน)');
            }

            const wb = XLSX.utils.book_new();
            const today = new Date();
            const thaiDateStr = today.getDate() + '/' + (today.getMonth() + 1) + '/' + (today.getFullYear() + 543);

            const headerRow = [
                '#',
                'รหัสสถานพยาบาล',
                'สถานพยาบาล',
                'เลขประจำตัวประชาชน (CID)',
                'HN',
                'ชื่อ-สกุล',
                'วันเกิด (ว/ด/ป)',
                'อายุ',
                'ประเภท (Type)',
                'บ้านเลขที่',
                'หมู่ที่',
                'ชื่อหมู่บ้าน',
                'ตำบล',
                'เบอร์โทรศัพท์',
                'พิกัด GPS',
                'อสม. ผู้รับผิดชอบ',
                'สถานะวัคซีน',
                'วัคซีนที่ขาด'
            ];
            window.VACCINE_EXPORT_COLUMNS.forEach(v => headerRow.push(v.label));

            const rows = [
                ['รายงานรายชื่อเด็ก 0-5 ปี (ในเขตรับผิดชอบ Type 1, 3)'],
                ['เครือข่ายสุขภาพอำเภอเทพา จังหวัดสงขลา'],
                ['วันที่ออกรายงาน: ' + thaiDateStr + ' | จำนวนเด็กทั้งหมด: ' + uniqueChildren.length + ' คน'],
                [],
                headerRow
            ];

            uniqueChildren.forEach((c, idx) => {
                const facName = getFacilityDisplayName(c.hcode, c.hname);
                const dobStr = (typeof formatThaiDateShort === 'function') ? formatThaiDateShort(c.birthDate) : (c.birthDate || '-');
                const rowData = [
                    idx + 1,
                    c.hcode || '-',
                    facName || '-',
                    c.cid || '-',
                    c.hn || '-',
                    c.fullname || '-',
                    dobStr,
                    c.age || '-',
                    c.type ? ('Type ' + c.type) : 'Type 1',
                    c.houseNumber || '-',
                    c.village || '-',
                    c.villageName || '-',
                    c.subdistrict || '-',
                    c.phone || '-',
                    c.gps || '-',
                    c.asm || '-',
                    c.status || '-',
                    c.missingVaccines || '-'
                ];
                window.VACCINE_EXPORT_COLUMNS.forEach(v => {
                    rowData.push(window.getVaccineValue(c.rawRow || c, v.alts));
                });
                rows.push(rowData);
            });

            const ws = XLSX.utils.aoa_to_sheet(rows);

            // ความกว้างคอลัมน์
            const colWidths = [
                { wch: 6 },   // #
                { wch: 15 },  // รหัสสถานพยาบาล
                { wch: 22 },  // สถานพยาบาล
                { wch: 18 },  // CID
                { wch: 12 },  // HN
                { wch: 24 },  // ชื่อ-สกุล
                { wch: 14 },  // วันเกิด
                { wch: 14 },  // อายุ
                { wch: 12 },  // ประเภท
                { wch: 12 },  // บ้านเลขที่
                { wch: 8 },   // หมู่ที่
                { wch: 20 },  // ชื่อหมู่บ้าน
                { wch: 16 },  // ตำบล
                { wch: 14 },  // เบอร์โทรศัพท์
                { wch: 20 },  // พิกัด GPS
                { wch: 20 },  // อสม.
                { wch: 14 },  // สถานะวัคซีน
                { wch: 30 }   // วัคซีนที่ขาด
            ];
            window.VACCINE_EXPORT_COLUMNS.forEach(() => colWidths.push({ wch: 14 }));
            ws['!cols'] = colWidths;

            XLSX.utils.book_append_sheet(wb, ws, 'รายชื่อเด็ก_0-5ปี');
            const fileName = 'รายงานรายชื่อเด็ก_0-5ปี_' + today.toISOString().slice(0, 10) + '.xlsx';
            XLSX.writeFile(wb, fileName);

            hideLoading();
            Swal.fire({
                icon: 'success',
                title: 'ส่งออกไฟล์สำเร็จ!',
                html: '<div style="font-family:Kanit; font-size:14px;"><p>ไฟล์: <strong>' + esc(fileName) + '</strong></p><p style="color:#64748b; font-size:13px; margin-top:8px;">จำนวนเด็กทั้งหมด ' + uniqueChildren.length + ' คน พร้อมประวัติวัคซีนครบถ้วน</p></div>',
                timer: 3000,
                showConfirmButton: false
            });
        } catch (err) {
            hideLoading();
            console.error('exportChildrenExcel error:', err);
            Swal.fire('ข้อผิดพลาด', 'ไม่สามารถส่งออกไฟล์ Excel ได้: ' + err.message, 'error');
        }
    };

    // ============================================================
    // MISSING PAGE
    // ============================================================

    // State สำหรับการเลือกเด็กขาดนัด
    window.MISSING_SELECTED_MAP = new Map();

    async function loadMissingPage() {
        let page = document.getElementById('missingPage');
        if (!page) {
            page = document.createElement('div');
            page.id = 'missingPage';
            page.className = 'page';
            document.getElementById('contentArea').appendChild(page);
        }
        page.classList.add('active');
        showLoading('กำลังโหลดข้อมูล...');

        try {
            const [fRes, vRes] = await Promise.all([
                callGAS('getFacilityMap', []),
                callGAS('getVillages', [APP.currentUser.role, APP.currentUser.hcode])
            ]);
            
            APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});
            let villages = vRes.success ? (vRes.villages || []) : [];
            if ((!villages || villages.length === 0) && APP.currentUser && APP.currentUser.hcode && typeof getOfficerVillagesForFacility === 'function') {
                const fbList = await getOfficerVillagesForFacility(APP.currentUser.hcode);
                if (fbList && fbList.length > 0) {
                    villages = fbList.map(v => ({
                        name: v.name,
                        village_name: v.name,
                        village_no: v.no,
                        hcode: APP.currentUser.hcode
                    }));
                }
            }
            APP.villagesCache = villages;
            hideLoading();

            const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทั้งหมด --');

            const isSpecialOfficer = isSpecialOfficerUser();
            let facilityFilterHtml = ''; 
            if (isAdminAmpurUser() || isSpecialOfficer) {
                facilityFilterHtml = `<div class="filter-group"><label>สถานพยาบาล</label><select id="mFacility" onchange="cascadeVillageOptions(this.value, 'mVillage')">${facilityOptions}</select></div>`;
            }

            const villageOptions = '<option value="ทั้งหมด">ทั้งหมด</option>' + villages.map(function(v) {
                return '<option value="' + esc(v.village_name || v.name) + '">' + esc(v.village_name || v.name) + '</option>';
            }).join('');

            // รีเซ็ต Map เลือกเด็กเมื่อโหลดหน้าใหม่
            window.MISSING_SELECTED_MAP.clear();

            page.innerHTML =
                '<div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">' +
                '<div>' +
                '<div class="page-title" style="margin-bottom:2px;"><i class="fas fa-user-times" style="color:#ef4444;"></i> รายชื่อเด็กขาดนัด</div>' +
                '<div style="color:#64748b; font-size:12.5px;">ติดตามเด็กที่ขาดรับวัคซีนตามเกณฑ์อายุ พร้อมระบบเลือกเด็กเพื่อออกวันนัดใหม่และพิมพ์ใบนัด</div>' +
                '</div>' +
                '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
                '<button class="btn" id="mNewApptBatchBtn" style="background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:white; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:8px; box-shadow:0 2px 6px rgba(2,132,199,0.3);" onclick="openNewAppointmentModalForMissing()">' +
                '<i class="far fa-calendar-plus" style="font-size:15px;"></i> ออกวันนัดใหม่ & พิมพ์ใบนัด <span id="mSelectedBadge" style="background:rgba(255,255,255,0.25); padding:2px 8px; border-radius:12px; font-size:11.5px; font-weight:700;">0</span>' +
                '</button>' +
                '</div>' +
                '</div>' +
                '<div class="filter-bar">' +
                facilityFilterHtml +
                '<div class="filter-group"><label>ค้นหา (เลขบัตร/ชื่อ-สกุล)</label><input type="text" id="mSearch" placeholder="พิมพ์เพื่อค้นหา..."></div>' +
                '<div class="filter-group"><label>หมู่บ้าน</label><select id="mVillage">' + villageOptions + '</select></div>' +
                '<div class="filter-actions">' +
                '<button class="btn-filter" id="mSearchBtn"><i class="fas fa-search"></i> ค้นหา</button>' +
                '<button class="btn-reset" id="mResetBtn"><i class="fas fa-undo"></i> รีเซ็ต</button>' +
                '<button class="btn" id="mNewApptBatchBtn2" style="background:linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:white; border:none; padding:7px 14px; border-radius:6px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 4px rgba(2,132,199,0.25);" onclick="openNewAppointmentModalForMissing()"><i class="far fa-calendar-plus"></i> ออกวันนัดใหม่ & พิมพ์ใบนัด (<span class="mSelectedBadgeClass">0</span>)</button>' +
                '<button class="btn-rpt-csv" onclick="exportMissingCsv()"><i class="fas fa-file-export"></i> ส่งออกไฟล์ CSV</button>' +
                '</div>' +
                '</div>' +
                '<div class="data-table" style="width:100%; overflow:hidden;"><table id="missingTable" class="display nowrap" style="width:100%;">' +
                '<thead><tr>' +
                '<th style="width:36px; text-align:center;"><input type="checkbox" id="mCheckAllBox" onchange="toggleMissingCheckAll(this.checked)" title="เลือกทั้งหมด" style="width:16px; height:16px; cursor:pointer; accent-color:#0284c7;"></th>' +
                '<th>สถานพยาบาล</th><th>HN</th><th>ชื่อ-สกุล</th><th>อายุ</th><th>หมู่ที่</th><th>ชื่อหมู่บ้าน</th><th>อสม. รับผิดชอบ</th><th>สถานะ / วัคซีนที่ขาด</th><th>ติดต่อ / นำทาง</th><th style="text-align:center; width:90px;">จัดการ</th></tr></thead>' +
                '<tbody id="missingTbody"></tbody>' +
                '</table></div>';

            // 🔒 Lock village สำหรับ อสม. — เห็นเฉพาะหมู่บ้านตัวเอง
            const mVillageEl = document.getElementById('mVillage');
            const isVHV = APP.currentUser && APP.currentUser.role === 'อสม.';
            const myVillageName = APP.currentUser && APP.currentUser.village ? String(APP.currentUser.village).trim() : '';
            if (isVHV && myVillageName && myVillageName !== '-' && mVillageEl) {
                // หา option ที่ตรงกับหมู่บ้านของ อสม.
                let matched = false;
                Array.from(mVillageEl.options).forEach(function(opt) {
                    if (opt.value !== 'ทั้งหมด' && opt.value.includes(myVillageName)) {
                        mVillageEl.value = opt.value;
                        matched = true;
                    }
                });
                if (!matched && myVillageName) {
                    // เพิ่ม option ที่ตรงกันหากยังไม่มี
                    const newOpt = document.createElement('option');
                    newOpt.value = myVillageName;
                    newOpt.textContent = myVillageName;
                    mVillageEl.appendChild(newOpt);
                    mVillageEl.value = myVillageName;
                }
                mVillageEl.disabled = true;
                mVillageEl.title = 'แสดงเฉพาะหมู่บ้านที่รับผิดชอบ';
                // เพิ่ม badge แจ้งเตือน
                const mVillageGroup = mVillageEl.closest('.filter-group');
                if (mVillageGroup && !mVillageGroup.querySelector('.village-lock-badge')) {
                    const badge = document.createElement('span');
                    badge.className = 'village-lock-badge';
                    badge.style.cssText = 'display:inline-block; background:#fef3c7; color:#92400e; border:1px solid #fcd34d; border-radius:4px; font-size:10px; padding:2px 6px; margin-top:3px;';
                    badge.textContent = '🔒 เฉพาะหมู่บ้านของท่าน';
                    mVillageGroup.appendChild(badge);
                }
            }

            // 🔒 Lock สถานพยาบาล: เจ้าหน้าที่ทั่วไป ต้องไม่เห็นหมู่บ้านข้าม รพ.สต.
            if (!isAdminAmpurUser() && !isSpecialOfficerUser()) {
                // ไม่มี facility dropdown สำหรับ เจ้าหน้าที่ทั่วไป → hcode ถูก lock ที่ doMissingSearch แล้ว
                // เพิ่ม badge แจ้งเตือนที่ชื่อหน้า
                const pageTitle = page.querySelector('.page-title');
                if (pageTitle && !page.querySelector('.hcode-lock-badge')) {
                    const hBadge = document.createElement('span');
                    hBadge.className = 'hcode-lock-badge';
                    hBadge.style.cssText = 'display:inline-block; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; border-radius:5px; font-size:11px; font-weight:600; padding:2px 8px; margin-left:8px; vertical-align:middle;';
                    hBadge.textContent = '🏥 เฉพาะ ' + getFacilityDisplayName(APP.currentUser.hcode);
                    pageTitle.appendChild(hBadge);
                }
            }

            if (mVillageEl && !isVHV) {
                mVillageEl.addEventListener('change', doMissingSearch);
            }
            const mFacEl = document.getElementById('mFacility');
            if (mFacEl) {
                mFacEl.addEventListener('change', function() {
                    cascadeVillageOptions(this.value, 'mVillage');
                    doMissingSearch();
                });
            }

            document.getElementById('mSearchBtn').addEventListener('click', doMissingSearch);
            document.getElementById('mResetBtn').addEventListener('click', function() {
                const mFac = document.getElementById('mFacility');
                if (mFac) {
                    mFac.value = 'ทั้งหมด';
                    cascadeVillageOptions('ทั้งหมด', 'mVillage');
                }
                document.getElementById('mSearch').value = '';
                // รีเซ็ต village แต่ถ้า อสม. ให้คงค่าหมู่บ้านตัวเองไว้
                if (!isVHV) {
                    document.getElementById('mVillage').value = 'ทั้งหมด';
                }
                window.MISSING_SELECTED_MAP.clear();
                updateMissingSelectedCount();
                doMissingSearch();
            });
            document.getElementById('mSearch').addEventListener('keydown', function(e) {
                if (e.key === 'Enter') doMissingSearch();
            });

            doMissingSearch();
        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    async function doMissingSearch() {
        showLoading('กำลังค้นหา...');
        
        const searchValue = document.getElementById('mSearch') ? document.getElementById('mSearch').value.trim() : '';
        const facilityValue = document.getElementById('mFacility') ? document.getElementById('mFacility').value : 'ทั้งหมด';
        
        if (searchValue || facilityValue !== 'ทั้งหมด') {
            logActivity('VIEW', 'view', 
                'ดูรายชื่อเด็กขาดนัด — คำค้น: "' + (searchValue || '-') + '", สถานพยาบาล: ' + facilityValue);
        }
        
        const facilityEl = document.getElementById('mFacility');
        const isAdminAmpur = isAdminAmpurUser();
        const isSpecialOfficer = isSpecialOfficerUser();
        const canSelectAll = isAdminAmpur || isSpecialOfficer;
        const effectiveHcode = canSelectAll 
            ? (facilityEl ? facilityEl.value : 'ทั้งหมด')
            : (APP.currentUser && APP.currentUser.hcode ? APP.currentUser.hcode : '');

        const filters = {
            hcode: effectiveHcode || 'ทั้งหมด',
            search: document.getElementById('mSearch') ? document.getElementById('mSearch').value.trim() : '',
            status: 'ขาดนัด',
            village: document.getElementById('mVillage') ? document.getElementById('mVillage').value : 'ทั้งหมด',
            userRole: APP.currentUser ? APP.currentUser.role : '',
            userHcode: APP.currentUser ? APP.currentUser.hcode : '',
            userSubdistrict: APP.currentUser ? APP.currentUser.subdistrict : '',
            userVillage: APP.currentUser ? APP.currentUser.village : ''
        };

        try {
            const result = await callGAS('getChildren', [filters]);
            hideLoading();
            const tbody = document.getElementById('missingTbody');
            if (!tbody) return;

            destroyDT('missingTable');
            tbody.innerHTML = '';

            let childrenList = (result.success && result.children) ? result.children : [];

            // ✅ Client-side Guard: กรองสถานพยาบาลของตัวเองอย่างเด็ดขาดสำหรับเจ้าหน้าที่
            if (!canSelectAll && APP.currentUser && APP.currentUser.hcode) {
                const myHcNorm = String(APP.currentUser.hcode).replace(/^0+/, '');
                childrenList = childrenList.filter(function(c) {
                    const cHcNorm = String(c.hcode || '').replace(/^0+/, '');
                    return cHcNorm === myHcNorm;
                });
            }

            // ✅ Client-side Guard: กรองหมู่บ้านสำหรับ อสม. — เห็นเฉพาะหมู่บ้านตัวเอง
            if (APP.currentUser && APP.currentUser.role === 'อสม.' &&
                APP.currentUser.village && String(APP.currentUser.village).trim() !== '-' && String(APP.currentUser.village).trim() !== '') {
                const myVill = String(APP.currentUser.village).trim().toLowerCase();
                childrenList = childrenList.filter(function(c) {
                    const cv = String(c.villageName || c.village_name || '').trim().toLowerCase();
                    const cm = String(c.village || c.moo || '').trim().toLowerCase();
                    return cv.includes(myVill) || myVill.includes(cv) || cm === myVill || cm.includes(myVill);
                });
            }

            // 🌟 Dynamic Village Extractor สำหรับเด็กขาดนัด (mVillage):
            // หาก dropdown mVillage มีตัวเลือกเพียงแค่ "ทั้งหมด" (ไม่มีหมู่ให้เลือก) 
            // ให้รวบรวมหมู่บ้านทั้งหมดที่มีจริงในข้อมูลเด็กขาดนัดของสถานพยาบาลนี้แล้วเติมเข้า dropdown อัตโนมัติ
            const mVilSelect = document.getElementById('mVillage');
            const isMissingUserVHV = APP.currentUser && APP.currentUser.role === 'อสม.';
            if (mVilSelect && !isMissingUserVHV && mVilSelect.options.length <= 1 && childrenList.length > 0) {
                const vMap = new Map();
                childrenList.forEach(function(c) {
                    const m = String(c.village || '').trim();
                    const vn = String(c.villageName || '').trim();
                    if (m && m !== '-' && m !== '0') {
                        const displayName = (vn && vn !== '-' && vn !== '0' && !vn.includes('หมู่'))
                            ? ('หมู่ที่ ' + m + ' ' + vn)
                            : (vn && vn !== '-' ? vn : ('หมู่ที่ ' + m));
                        const val = vn && vn !== '-' ? vn : displayName;
                        if (!vMap.has(m)) {
                            vMap.set(m, { val: val, label: displayName, no: Number(m) || 999 });
                        }
                    } else if (vn && vn !== '-' && vn !== '0') {
                        if (!vMap.has(vn)) {
                            vMap.set(vn, { val: vn, label: vn, no: 999 });
                        }
                    }
                });
                if (vMap.size > 0) {
                    const sorted = Array.from(vMap.values()).sort((a, b) => a.no - b.no);
                    const curVal = mVilSelect.value;
                    let optsHtml = '<option value="ทั้งหมด">ทั้งหมด</option>';
                    sorted.forEach(function(item) {
                        optsHtml += '<option value="' + esc(item.val) + '">' + esc(item.label) + '</option>';
                    });
                    mVilSelect.innerHTML = optsHtml;
                    if (curVal && curVal !== 'ทั้งหมด') mVilSelect.value = curVal;
                }
            }

            // ✅ Client-side Village filter: กรองตาม dropdown mVillage
            const selVillage = document.getElementById('mVillage') ? document.getElementById('mVillage').value : 'ทั้งหมด';
            if (selVillage && selVillage !== 'ทั้งหมด') {
                const selVNorm = selVillage.trim().toLowerCase();
                childrenList = childrenList.filter(function(c) {
                    const cv = String(c.villageName || c.village_name || '').trim().toLowerCase();
                    const cm = String(c.village || c.moo || '').trim().toLowerCase();
                    return cv === selVNorm || cm === selVNorm || cv.includes(selVNorm) || selVNorm.includes(cv) ||
                           ('หมู่ที่ ' + cm) === selVNorm || ('หมู่ ' + cm) === selVNorm ||
                           selVNorm.includes('หมู่ที่ ' + cm) || selVNorm.includes('หมู่ ' + cm);
                });
            }

            if (childrenList.length === 0) {
                APP.missingAllRecords = [];
                initDT('missingTable', {
                    data: [],
                    deferRender: true,
                    scrollX: true,
                    autoWidth: false,
                    order: [[4, 'asc']],
                    columnDefs: [{ orderable: false, targets: [0, 10] }]
                });
            } else {
                APP.missingAllRecords = childrenList;
                const mTableRows = childrenList.map(function(c) {
                    const statusOpts = ['\u0E15\u0E32\u0E21\u0E19\u0E31\u0E14\u0E1B\u0E01\u0E15\u0E34', '\u0E02\u0E32\u0E14\u0E19\u0E31\u0E14', '\u0E1B\u0E0F\u0E34\u0E40\u0E2A\u0E18\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19'].map(function(s) {
                        return '<option value="' + s + '">' + s + '</option>';
                    });

                    const ageSortVal = parseAgeToMonths(c.age);
                    let statusDisplay = '<span class="status-badge ' + getStatusClass(c.status) + '">' + esc(c.status) + '</span>';
                    if (c.status === '\u0E02\u0E32\u0E14\u0E19\u0E31\u0E14' && c.missingVaccines) {
                        statusDisplay += '<div style="font-size: 11px; color: #ef4444; margin-top: 4px; line-height: 1.3; max-width: 170px; white-space: normal; font-weight: 500;">\u0E02\u0E32\u0E14: ' + esc(c.missingVaccines) + '</div>';
                    }

                    const displayName = getFacilityDisplayName(c.hcode, c.hname);

                    const cleanPhone = (c.phone && c.phone !== '-') ? c.phone.replace(/[^0-9+]/g, '') : '';
                    let contactPill = cleanPhone ? '<a href="tel:' + cleanPhone + '" class="btn-call-pill" title="\u0E42\u0E17\u0E23\u0E2B\u0E32\u0E1C\u0E39\u0E49\u0E1B\u0E01\u0E04\u0E23\u0E2D\u0E07 (' + esc(c.phone) + ')"><i class="fas fa-phone-alt"></i> ' + esc(c.phone) + '</a>' : '<span style="color:#94a3b8; font-size:12px;">-</span>';
                    
                    let navPill = '';
                    if (c.gps && c.gps.includes(',')) {
                        navPill = '<a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(c.gps.trim()) + '" target="_blank" class="btn-nav-pill" title="\u0E19\u0E33\u0E17\u0E32\u0E07 Google Maps \u0E44\u0E1B\u0E22\u0E31\u0E07\u0E1A\u0E49\u0E32\u0E19\u0E40\u0E14\u0E47\u0E01"><i class="fas fa-directions"></i> \u0E19\u0E33\u0E17\u0E32\u0E07</a>';
                    }
                    let contactCol = '<div style="display:flex; flex-direction:column; gap:4px; align-items:flex-start;">' + contactPill + (navPill ? navPill : '') + '</div>';

                    const childKey = String(c.hn || c.cid || c.id || c.fullname).trim();
                    const isChecked = window.MISSING_SELECTED_MAP && window.MISSING_SELECTED_MAP.has(childKey);

                    const chkBoxHtml = '<div style="text-align:center;"><input type="checkbox" class="m-child-checkbox" data-key="' + esc(childKey) + '" ' + (isChecked ? 'checked' : '') + ' onchange="onMissingChildCheckChange(this)" style="width:16px; height:16px; cursor:pointer; accent-color:#0284c7;"></div>';

                    const actCol = '<div style="white-space:nowrap; display:flex; align-items:center; gap:4px;">' +
                        '<button class="action-btn" style="background:#e0f2fe; color:#0284c7; border:none; width:30px; height:30px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; justify-content:center;" title="ออกวันนัดใหม่ & พิมพ์ใบนัดสำหรับเด็กคนนี้" onclick="openNewAppointmentModalForMissing([\'' + esc(childKey) + '\'])"><i class="far fa-calendar-plus"></i></button> ' +
                        '<button class="action-btn view" title="\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14" onclick="viewChild(\'' + esc((c.id && c.id !== '-' && c.id !== '0') ? c.id : (c.hn && c.hn !== '-' ? c.hn : (c.cid || ''))) + '\')"><i class="fas fa-eye"></i></button> ' +
                        '<select class="status-select" title="\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30" onchange="changeStatus(\'' + esc(c.fullname) + '\',this)">' +
                        '<option value="">\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19\u0E2A\u0E16\u0E32\u0E19\u0E30</option>' + statusOpts +
                        '</select>' +
                        '</div>';

                    return [
                        chkBoxHtml,
                        '<span style="color:#0284c7; font-weight:500;">' + esc(displayName) + '</span>',
                        '<span style="font-family:monospace">' + esc(c.hn) + '</span>',
                        esc(c.fullname),
                        '<span data-order="' + ageSortVal + '">' + esc(c.age) + '</span>',
                        esc(c.village),
                        esc(c.villageName || '-'),
                        '<span class="text-blue-600 font-medium">' + esc(c.asm) + '</span>',
                        statusDisplay,
                        contactCol,
                        actCol
                    ];
                });

                initDT('missingTable', {
                    data: mTableRows,
                    deferRender: true,
                    scrollX: true,
                    autoWidth: false,
                    order: [[4, 'asc']],
                    columnDefs: [
                        { orderable: false, targets: [0, 10] },
                        { type: 'num', targets: [4] }
                    ]
                });
            }
            updateMissingSelectedCount();
        } catch (err) {
            hideLoading();
            document.getElementById('missingTbody').innerHTML = '<tr><td colspan="11" class="no-data" style="color:#dc3545">เกิดข้อผิดพลาด: ' + esc(err.message) + '</td></tr>';
        }
    }

    window.toggleMissingCheckAll = function(isChecked) {
        const checkboxes = document.querySelectorAll('.m-child-checkbox');
        checkboxes.forEach(cb => {
            cb.checked = isChecked;
            const key = cb.getAttribute('data-key');
            const child = (APP.missingAllRecords || []).find(c => String(c.hn || c.cid || c.id || c.fullname).trim() === key);
            if (child) {
                if (isChecked) {
                    window.MISSING_SELECTED_MAP.set(key, child);
                } else {
                    window.MISSING_SELECTED_MAP.delete(key);
                }
            }
        });
        updateMissingSelectedCount();
    };

    window.onMissingChildCheckChange = function(cb) {
        const key = cb.getAttribute('data-key');
        const child = (APP.missingAllRecords || []).find(c => String(c.hn || c.cid || c.id || c.fullname).trim() === key);
        if (child) {
            if (cb.checked) {
                window.MISSING_SELECTED_MAP.set(key, child);
            } else {
                window.MISSING_SELECTED_MAP.delete(key);
            }
        }
        updateMissingSelectedCount();
    };

    window.updateMissingSelectedCount = function() {
        const count = window.MISSING_SELECTED_MAP ? window.MISSING_SELECTED_MAP.size : 0;
        const badge = document.getElementById('mSelectedBadge');
        if (badge) badge.textContent = count;
        document.querySelectorAll('.mSelectedBadgeClass').forEach(el => el.textContent = count);
        
        const allBox = document.getElementById('mCheckAllBox');
        const checkboxes = document.querySelectorAll('.m-child-checkbox');
        if (allBox && checkboxes.length > 0) {
            const checkedCount = document.querySelectorAll('.m-child-checkbox:checked').length;
            allBox.checked = (checkedCount === checkboxes.length);
            allBox.indeterminate = (checkedCount > 0 && checkedCount < checkboxes.length);
        }
    };

    // ============================================================
    // MODAL: ออกวันนัดหมายใหม่ & พิมพ์ใบนัดสำหรับเด็กขาดนัด
    // ============================================================
    function ensureMissingApptModal() {
        if (document.getElementById('missingApptModal')) return;

        const defaultPhone = (APP.currentUser && APP.currentUser.phone && APP.currentUser.phone !== '-') ? APP.currentUser.phone : '';

        const modalHtml = `
            <div id="missingApptModal" class="modal" style="z-index: 9999;">
                <div class="modal-content" style="max-width: 920px; width: 95%; max-height: 90vh; display: flex; flex-direction: column;">
                    <!-- Header -->
                    <div class="modal-header" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: white; border-top-left-radius: 16px; border-top-right-radius: 16px; padding: 14px 20px;">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <span style="background: rgba(255,255,255,0.2); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px;">
                                <i class="far fa-calendar-check"></i>
                            </span>
                            <div>
                                <h3 style="margin:0; font-size: 17px; color:#fff; font-weight: 600;">ออกวันนัดหมายใหม่ & พิมพ์ใบนัด (สำหรับเด็กขาดนัด)</h3>
                                <div style="font-size: 11.5px; color: rgba(255,255,255,0.85); font-weight: 400;">บันทึกการนัดหมายลงระบบ และสั่งพิมพ์ใบนัดขนาดพกพา (Well Baby Clinic)</div>
                            </div>
                        </div>
                        <button class="modal-close" style="color:white; font-size:24px; opacity: 0.9;" onclick="closeMissingApptModal()">×</button>
                    </div>

                    <!-- Body -->
                    <div class="modal-body" style="padding: 16px 20px; overflow-y: auto; flex: 1;">
                        <div style="display: grid; grid-template-columns: 1fr 1.25fr; gap: 16px;">
                            <!-- Left: ตั้งค่าวันนัดหมาย & รายละเอียด -->
                            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px;">
                                <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 12px; color: #1e293b; display: flex; align-items: center; gap: 6px;">
                                    <i class="fas fa-calendar-alt" style="color: #0284c7;"></i> ข้อมูลวันนัดหมายใหม่
                                </div>

                                <div class="form-group" style="margin-bottom: 12px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">วันนัดหมายใหม่ <span style="color:#ef4444;">*</span></label>
                                    <input type="date" id="mNewApptDate" style="width: 100%; padding: 7px 10px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 13px;" onchange="onMissingApptDateChange()">
                                    
                                    <!-- Quick Pick Buttons -->
                                    <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
                                        <button type="button" class="btn" style="padding:3px 8px; font-size:11px; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; border-radius:4px; cursor:pointer;" onclick="setMissingQuickDate(7)">+7 วัน</button>
                                        <button type="button" class="btn" style="padding:3px 8px; font-size:11px; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; border-radius:4px; cursor:pointer;" onclick="setMissingQuickDate(14)">+14 วัน</button>
                                        <button type="button" class="btn" style="padding:3px 8px; font-size:11px; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; border-radius:4px; cursor:pointer;" onclick="setMissingNextWeekday(3)">วันพุธหน้า</button>
                                        <button type="button" class="btn" style="padding:3px 8px; font-size:11px; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; border-radius:4px; cursor:pointer;" onclick="setMissingNextWeekday(5)">วันศุกร์หน้า</button>
                                    </div>
                                    <div id="mApptDateThaiText" style="font-size: 11.5px; color: #0284c7; font-weight: 500; margin-top: 5px;"></div>
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">ช่วงเวลานัดหมาย</label>
                                    <select id="mApptTimeSlot" style="width: 100%; padding: 7px 10px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12.5px;">
                                        <option value="08:30 - 11:30 น. (ช่วงเช้า)" selected>08:30 - 11:30 น. (ช่วงเช้า)</option>
                                        <option value="08:30 - 10:00 น. (คิวเช้า 1)">08:30 - 10:00 น. (คิวเช้า 1)</option>
                                        <option value="10:00 - 11:30 น. (คิวเช้า 2)">10:00 - 11:30 น. (คิวเช้า 2)</option>
                                        <option value="13:00 - 15:30 น. (ช่วงบ่าย)">13:00 - 15:30 น. (ช่วงบ่าย)</option>
                                    </select>
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">สถานที่นัดหมาย</label>
                                    <input type="text" id="mApptVenue" value="คลินิกเด็กดี (Well Baby Clinic)" style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">เบอร์ติดต่อสถานพยาบาล / เลื่อนนัด</label>
                                    <input type="text" id="mApptPhone" value="${esc(defaultPhone)}" placeholder="เบอร์โทร รพ.สต. หรือ คลินิก" style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">หมายเหตุ / คำแนะนำพิเศษในใบนัด</label>
                                    <input type="text" id="mApptNote" placeholder="เช่น นำสมุดสีชมพูมาด้วย / หากมีไข้ให้เลื่อนนัด" style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                </div>

                                <div class="form-group" style="margin-bottom: 6px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">รูปแบบกระดาษพิมพ์ใบนัด</label>
                                    <div style="display:flex; flex-direction:column; gap:6px; margin-top:4px;">
                                        <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
                                            <input type="radio" name="mApptLayoutChoice" value="a4" checked style="accent-color:#0284c7;">
                                            กระดาษ A4 (6 คน/หน้า พร้อมเส้นตัด ✂)
                                        </label>
                                        <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
                                            <input type="radio" name="mApptLayoutChoice" value="thermal" style="accent-color:#0284c7;">
                                            สลิปความร้อน (Thermal 80mm)
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <!-- Right: รายชื่อเด็กที่จะออกวันนัด & รายการวัคซีน -->
                            <div style="display:flex; flex-direction:column; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background: #fff;">
                                <div style="padding: 10px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center;">
                                    <span style="font-weight: 600; font-size: 13px; color: #1e293b;">
                                        <i class="fas fa-users" style="color: #0284c7; margin-right: 4px;"></i> รายชื่อเด็กที่เลือก (<span id="mModalChildCount">0</span> คน)
                                    </span>
                                    <span style="font-size: 11px; color: #64748b;">(ปรับเปลี่ยนวัคซีนที่นัดรับได้)</span>
                                </div>

                                <div id="mModalChildList" style="flex: 1; max-height: 440px; overflow-y: auto; padding: 10px 12px;">
                                    <!-- Populated dynamically -->
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Footer -->
                    <div class="modal-footer" style="padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #e2e8f0; background: #f8fafc; border-bottom-left-radius: 16px; border-bottom-right-radius: 16px; flex-wrap: wrap; gap: 8px;">
                        <button class="btn-cancel" onclick="closeMissingApptModal()">ยกเลิก</button>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn" style="background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; padding:8px 14px; border-radius:8px; font-weight:500; cursor:pointer;" onclick="saveAndPrintMissingAppointments(false, true)">
                                <i class="far fa-save"></i> บันทึกนัดหมายอย่างเดียว
                            </button>
                            <button class="btn" style="background:#f8fafc; color:#0284c7; border:1px solid #bae6fd; padding:8px 14px; border-radius:8px; font-weight:500; cursor:pointer;" onclick="saveAndPrintMissingAppointments(true, false)">
                                <i class="fas fa-print"></i> พิมพ์ใบนัดโดยไม่บันทึก
                            </button>
                            <button class="btn" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color:white; border:none; padding:8px 18px; border-radius:8px; font-weight:600; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow: 0 2px 4px rgba(16,185,129,0.25);" onclick="saveAndPrintMissingAppointments(true, true)">
                                <i class="fas fa-calendar-check"></i> บันทึก & สั่งพิมพ์ใบนัดทันที
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    window.openNewAppointmentModalForMissing = function(specificKeys) {
        ensureMissingApptModal();
        let targetChildren = [];

        if (specificKeys && specificKeys.length > 0) {
            specificKeys.forEach(k => {
                const c = (APP.missingAllRecords || []).find(item => String(item.hn || item.cid || item.id || item.fullname).trim() === String(k).trim());
                if (c) targetChildren.push(c);
            });
        } else {
            targetChildren = Array.from(window.MISSING_SELECTED_MAP.values());
        }

        if (targetChildren.length === 0) {
            return Swal.fire('แจ้งเตือน', 'กรุณาเลือกเด็กขาดนัดอย่างน้อย 1 คน (ติ๊กเลือกในตาราง) เพื่อออกวันนัดใหม่', 'warning');
        }

        window.CURRENT_MODAL_MISSING_CHILDREN = targetChildren;

        // กำหนดวันนัดหมายเริ่มต้นเป็น +7 วันนับจากวันนี้
        const defaultApptDate = new Date();
        defaultApptDate.setDate(defaultApptDate.getDate() + 7);
        const yyyy = defaultApptDate.getFullYear();
        const mm = String(defaultApptDate.getMonth() + 1).padStart(2, '0');
        const dd = String(defaultApptDate.getDate()).padStart(2, '0');
        const dateInput = document.getElementById('mNewApptDate');
        if (dateInput) {
            dateInput.value = `${yyyy}-${mm}-${dd}`;
            onMissingApptDateChange();
        }

        renderMissingModalChildrenList();
        document.getElementById('missingApptModal').classList.add('active');
    };

    window.closeMissingApptModal = function() {
        const m = document.getElementById('missingApptModal');
        if (m) m.classList.remove('active');
    };

    window.onMissingApptDateChange = function() {
        const dateInput = document.getElementById('mNewApptDate');
        const textEl = document.getElementById('mApptDateThaiText');
        if (!dateInput || !textEl) return;
        if (!dateInput.value) {
            textEl.textContent = 'กรุณาเลือกวันที่';
            return;
        }
        const d = new Date(dateInput.value);
        if (isNaN(d.getTime())) return;
        const thaiDays = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัสบดี', 'วันศุกร์', 'วันเสาร์'];
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        textEl.innerHTML = `<i class="far fa-calendar-check"></i> ตรงกับ: <strong>${thaiDays[d.getDay()]}ที่ ${d.getDate()} ${thaiMonths[d.getMonth()]} ${d.getFullYear() + 543}</strong>`;
    };

    window.setMissingQuickDate = function(addDays) {
        const d = new Date();
        d.setDate(d.getDate() + addDays);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateInput = document.getElementById('mNewApptDate');
        if (dateInput) {
            dateInput.value = `${yyyy}-${mm}-${dd}`;
            onMissingApptDateChange();
        }
    };

    window.setMissingNextWeekday = function(targetDay) {
        const d = new Date();
        let daysUntil = (targetDay - d.getDay() + 7) % 7;
        if (daysUntil === 0) daysUntil = 7; // เลื่อนไปสัปดาห์หน้าถ้าเป็นวันเดียวกัน
        d.setDate(d.getDate() + daysUntil);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        const dateInput = document.getElementById('mNewApptDate');
        if (dateInput) {
            dateInput.value = `${yyyy}-${mm}-${dd}`;
            onMissingApptDateChange();
        }
    };

    function renderMissingModalChildrenList() {
        const container = document.getElementById('mModalChildList');
        const countBadge = document.getElementById('mModalChildCount');
        if (!container) return;

        const list = window.CURRENT_MODAL_MISSING_CHILDREN || [];
        if (countBadge) countBadge.textContent = list.length;

        if (list.length === 0) {
            container.innerHTML = '<div style="text-align:center; padding:30px; color:#94a3b8;">ไม่มีเด็กที่เลือก</div>';
            return;
        }

        container.innerHTML = list.map((c, idx) => {
            const childKey = String(c.hn || c.cid || c.id || c.fullname).trim();
            const missedVac = c.missingVaccines || 'วัคซีนตามเกณฑ์';
            return `
                <div class="m-modal-child-row" data-key="${esc(childKey)}" style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; background: #fafafa; transition: background 0.15s;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 4px;">
                        <div>
                            <span style="font-weight: 600; font-size: 13px; color: #0f172a;">${idx + 1}. ${esc(c.fullname)}</span>
                            <span style="font-size: 11.5px; color: #64748b; margin-left: 6px;">HN: ${esc(c.hn || '-')}</span>
                            <span style="font-size: 11.5px; color: #0284c7; margin-left: 6px; font-weight:500;">อายุ: ${esc(c.age)}</span>
                        </div>
                        <button type="button" style="background:none; border:none; color:#ef4444; cursor:pointer; font-size:13px; padding:0 4px;" title="ลบออกจากชุดนี้" onclick="removeMissingChildFromModal('${esc(childKey)}')">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">
                        <span>บ้านเลขที่ ${esc(c.houseNumber || '-')} ม.${esc(c.village || '-')} (${esc(c.villageName || '-')})</span>
                        ${c.phone && c.phone !== '-' ? `<span style="margin-left:8px; color:#0284c7;"><i class="fas fa-phone-alt" style="font-size:9px;"></i> ${esc(c.phone)}</span>` : ''}
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <label style="font-size: 11px; font-weight: 600; color: #b91c1c; white-space: nowrap;"><i class="fas fa-syringe"></i> วัคซีนที่นัดรับ:</label>
                        <input type="text" class="m-child-vac-input" data-key="${esc(childKey)}" value="${esc(missedVac)}" placeholder="ระบุวัคซีน" style="flex: 1; padding: 5px 8px; border-radius: 4px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 11.5px; color: #0f172a;">
                    </div>
                </div>
            `;
        }).join('');
    }

    window.removeMissingChildFromModal = function(childKey) {
        window.CURRENT_MODAL_MISSING_CHILDREN = (window.CURRENT_MODAL_MISSING_CHILDREN || []).filter(c => {
            return String(c.hn || c.cid || c.id || c.fullname).trim() !== String(childKey).trim();
        });
        renderMissingModalChildrenList();
    };

    window.saveAndPrintMissingAppointments = async function(shouldPrint = true, shouldSave = true) {
        const list = window.CURRENT_MODAL_MISSING_CHILDREN || [];
        if (list.length === 0) {
            return Swal.fire('แจ้งเตือน', 'ไม่มีรายชื่อเด็กในรายการ', 'warning');
        }

        const dateInput = document.getElementById('mNewApptDate');
        if (!dateInput || !dateInput.value) {
            return Swal.fire('แจ้งเตือน', 'กรุณาระบุวันนัดหมายใหม่', 'warning');
        }

        const apptDateIso = dateInput.value;
        const apptDateObj = new Date(apptDateIso);
        const thaiMonths = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
        const thaiDateStr = `${apptDateObj.getDate()} ${thaiMonths[apptDateObj.getMonth()]} ${apptDateObj.getFullYear() + 543}`;

        const timeSlot = document.getElementById('mApptTimeSlot') ? document.getElementById('mApptTimeSlot').value : '08:30 - 11:30 น. (ช่วงเช้า)';
        const venue = document.getElementById('mApptVenue') ? document.getElementById('mApptVenue').value.trim() : 'คลินิกเด็กดี (Well Baby Clinic)';
        const phone = document.getElementById('mApptPhone') ? document.getElementById('mApptPhone').value.trim() : '';
        const note = document.getElementById('mApptNote') ? document.getElementById('mApptNote').value.trim() : '';
        const layoutChoice = document.querySelector('input[name="mApptLayoutChoice"]:checked');
        const layout = layoutChoice ? layoutChoice.value : 'a4';

        // ดึงรายการวัคซีนของเด็กแต่ละคนจาก input
        const preparedRecords = list.map(c => {
            const childKey = String(c.hn || c.cid || c.id || c.fullname).trim();
            const vacInput = document.querySelector(`.m-child-vac-input[data-key="${childKey}"]`);
            const vacVal = vacInput ? vacInput.value.trim() : (c.missingVaccines || 'วัคซีนตามเกณฑ์');

            return {
                hcode: c.hcode || (APP.currentUser ? APP.currentUser.hcode : ''),
                fullname: c.fullname,
                hn: c.hn,
                cid: c.cid || c.id,
                dob: c.birthDate,
                age: c.age,
                houseNumber: c.houseNumber,
                village: c.village,
                villageName: c.villageName,
                phone: c.phone || phone,
                date: apptDateIso,
                appointdate: apptDateIso,
                thaiDate: thaiDateStr,
                vaccine: vacVal,
                vaccinecode: vacVal,
                vaccinename: vacVal
            };
        });

        if (shouldSave) {
            showLoading('กำลังบันทึกวันนัดหมายใหม่ ' + preparedRecords.length + ' รายการ...');
            try {
                const res = await callGAS('addAppointmentRecord', [preparedRecords]);
                hideLoading();
                if (!res.success) {
                    return Swal.fire('ผิดพลาด', res.message || 'บันทึกวันนัดหมายไม่สำเร็จ', 'error');
                }

                // บันทึก Activity Log
                logActivity('CREATE', 'appointment', `ออกวันนัดใหม่สำหรับเด็กขาดนัด ${preparedRecords.length} คน (วันนัด: ${thaiDateStr})`);

            } catch (err) {
                hideLoading();
                return Swal.fire('ผิดพลาด', 'เกิดข้อผิดพลาดในการบันทึก: ' + err.message, 'error');
            }
        }

        if (shouldPrint) {
            // สร้าง Slip Html สำหรับเด็กทุกคน
            const slipsHtml = preparedRecords.map(item => {
                const slipData = {
                    hcode: item.hcode,
                    facilityName: getFacilityDisplayName(item.hcode, APP.currentUser ? APP.currentUser.hospital : 'คลินิกเด็กดี'),
                    hn: item.hn,
                    cid: item.cid,
                    fullname: item.fullname,
                    dob: item.dob,
                    age: item.age,
                    houseNumber: item.houseNumber,
                    village: item.village,
                    phone: item.phone,
                    apptDate: item.thaiDate,
                    vacCode: item.vaccine
                };
                return renderMiniSlipHtml(slipData, {
                    timeSlot: timeSlot,
                    venue: venue,
                    phone: phone,
                    note: note,
                    layout: layout
                });
            });

            closeMissingApptModal();
            triggerPrintSlips(slipsHtml, layout);

            Swal.fire({
                icon: 'success',
                title: 'สำเร็จ',
                text: `ออกวันนัดหมายใหม่และเตรียมพิมพ์ใบนัดจำนวน ${preparedRecords.length} รายการเรียบร้อยแล้ว`,
                timer: 2000,
                showConfirmButton: false
            });
        } else {
            closeMissingApptModal();
            Swal.fire({
                icon: 'success',
                title: 'บันทึกสำเร็จ',
                text: `บันทึกวันนัดหมายใหม่จำนวน ${preparedRecords.length} รายการเรียบร้อยแล้ว`,
                timer: 2000,
                showConfirmButton: false
            });
        }

        // รีเฟรชข้อมูลหน้าเด็กขาดนัด
        window.MISSING_SELECTED_MAP.clear();
        updateMissingSelectedCount();
        doMissingSearch();
    };

    function exportMissingCsv() {
        if (!APP.missingAllRecords || APP.missingAllRecords.length === 0) {
            return Swal.fire('\u0E41\u0E08\u0E49\u0E07\u0E40\u0E15\u0E37\u0E2D\u0E19', '\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A\u0E2A\u0E48\u0E07\u0E2D\u0E2D\u0E01', 'info');
        }
        
        // \u0E01\u0E23\u0E2D\u0E07\u0E15\u0E31\u0E14\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E0levels\u0E0B\u0E49\u0E33\u0E01\u0E48\u0E2D\u0E19\u0E2A\u0E48\u0E07\u0E2D\u0E2D\u0E01 (Deduplicate)
        const seen = new Set();
        const uniqueRecords = [];
        APP.missingAllRecords.forEach(c => {
            const cleanCid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
            const cleanHn = String(c.hn || '').trim();
            const cleanName = String(c.fullname || '').trim();
            const key = cleanCid.length >= 13 ? cleanCid : (cleanHn && c.hcode ? (c.hcode + '_' + cleanHn) : cleanName);
            if (!seen.has(key)) {
                seen.add(key);
                uniqueRecords.push(c);
            }
        });

        // Audit Log
        logActivity('EXPORT', 'export',
            `\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E40\u0E14\u0E47\u0E01\u0E02\u0E32\u0E14\u0E19\u0E31\u0E14 (${uniqueRecords.length} \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23)`);

        const rows = [];
        const mHeader = ['HN', '\u0E0A\u0E37\u0E48\u0E2D-\u0E2A\u0E01\u0E38\u0E25', '\u0E27\u0E31\u0E19\u0E40\u0E01\u0E34\u0E14', '\u0E2D\u0E32\u0E22\u0E38', '\u0E1A\u0E49\u0E32\u0E19\u0E40\u0E25\u0E02\u0E17\u0E35\u0E48', '\u0E2B\u0E21\u0E39\u0E48\u0E17\u0E35\u0E48', '\u0E42\u0E17\u0E28\u0E31\u0E1E\u0E17\u0E4C', '\u0E1E\u0E34\u0E01\u0E31\u0E14 GPS', '\u0E2D\u0E2A\u0E21. \u0E1C\u0E39\u0E49\u0E23\u0E31\u0E1A\u0E1C\u0E34\u0E14\u0E0A\u0E2D\u0E1A', '\u0E2A\u0E16\u0E32\u0E19\u0E30', '\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19\u0E17\u0E35\u0E48\u0E02\u0E32\u0E14'];
        if (window.VACCINE_EXPORT_COLUMNS) {
            window.VACCINE_EXPORT_COLUMNS.forEach(v => mHeader.push(v.label));
        }
        rows.push(mHeader);

        uniqueRecords.forEach(function(c) {
            const rowData = [
                c.hn || '',
                c.fullname || '',
                formatDate(c.birthDate) || '',
                c.age || '',
                c.houseNumber || '',
                c.village || '',
                c.phone || '',
                c.gps || '',
                c.asm || '',
                c.status || '',
                c.missingVaccines || ''
            ];
            if (window.VACCINE_EXPORT_COLUMNS) {
                window.VACCINE_EXPORT_COLUMNS.forEach(v => {
                    rowData.push(window.getVaccineValue(c.rawRow || c, v.alts));
                });
            }
            rows.push(rowData);
        });

        const csv = rows.map(function(row) {
            return row.map(function(cell) {
                const s = String(cell || '').replace(/"/g, '""');
                return (s.includes(',') || s.includes('"') || s.includes('\n')) ? '"' + s + '"' : s;
            }).join(',');
        }).join('\r\n');

        const bom = '\uFEFF';
        const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'Missing_Children_' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

