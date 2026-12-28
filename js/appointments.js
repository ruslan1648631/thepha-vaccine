    // ============================================================
    // APPOINTMENTS PAGE
    // ============================================================

    async function loadAppointmentsPage() {
        const page = document.getElementById('appointmentsPage');
        page.classList.add('active');
        showLoading('กำลังโหลดข้อมูล...');

        try {
            const fRes = await callGAS('getFacilityMap', []);
            APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});

            const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทั้งหมด --');

            let facilityFilterHtml = '';
            const isSpecialOfficer = isSpecialOfficerUser();
            if (isAdminAmpurUser() || isSpecialOfficer) {
                facilityFilterHtml = `<div class="filter-group"><label>สถานพยาบาล</label><select id="apptFacilityFilter">${facilityOptions}</select></div>`;
            }

            const canClinic = (isAdminAmpurUser() || isAdminHOSUser() || APP.currentUser.role === 'เจ้าหน้าที่');
            const clinicBtnHtml = canClinic ? 
                '<button class="btn-clinic-mode" onclick="openClinicBatchModal()"><i class="fas fa-syringe"></i> โหมดคลินิกเด็กดี (บันทึกรับวัคซีน)</button>' : '';

            page.innerHTML =
                '<div class="page-title" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">' +
                '<div><i class="fas fa-calendar-alt"></i> รายชื่อนัดวัคซีน</div>' +
                clinicBtnHtml +
                '</div>' +
                '<div class="filter-bar">' +
                facilityFilterHtml +
                '<div class="filter-group" style="max-width:180px;"><label><i class="fas fa-calendar-day"></i> ค้นหาตามวันที่นัด</label><input type="date" id="apptDateFilter"></div>' +
                '<div class="filter-group" style="max-width:220px;"><label><i class="fas fa-filter"></i> สถานะการมาฉีด</label>' +
                '<select id="apptStatusFilter" onchange="doLoadAppointments()">' +
                '<option value="ทั้งหมด">-- ทั้งหมด --</option>' +
                '<option value="ขาดนัด">❌ ยังไม่ได้มาฉีด (ขาดนัด)</option>' +
                '<option value="ฉีดแล้ว">✔️ ฉีดแล้ว</option>' +
                '</select></div>' +
                '<div class="filter-actions">' +
                '<button class="btn-filter" onclick="doLoadAppointments()"><i class="fas fa-search"></i> ค้นหา</button>' +
                '<button class="btn-reset" onclick="if(document.getElementById(\'apptFacilityFilter\')) document.getElementById(\'apptFacilityFilter\').value=\'ทั้งหมด\'; document.getElementById(\'apptDateFilter\').value=\'\'; if(document.getElementById(\'apptStatusFilter\')) document.getElementById(\'apptStatusFilter\').value=\'ทั้งหมด\'; doLoadAppointments();"><i class="fas fa-undo"></i> แสดงทั้งหมด</button>' +
                '<button class="btn-rpt-csv" onclick="exportApptCsv()"><i class="fas fa-file-csv"></i> ส่งออกไฟล์ CSV</button>' +
                '<button class="btn-print-batch-slip" onclick="openBatchPrintMiniSlipsModal()"><i class="fas fa-print"></i> พิมพ์ใบนัดตามตัวกรอง</button>' +
                '</div>' +
                '</div>' +
                '<div id="apptsTableWrap" style="width: 100%;"></div>';

            hideLoading();
            doLoadAppointments();
        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    async function doLoadAppointments() {
        showLoading('กำลังโหลดข้อมูลนัดหมาย...');

        const filterDate = document.getElementById('apptDateFilter') ? document.getElementById('apptDateFilter').value : '';
        const facilityFilter = document.getElementById('apptFacilityFilter') ? document.getElementById('apptFacilityFilter').value : 'ทั้งหมด';
        const statusFilter = document.getElementById('apptStatusFilter') ? document.getElementById('apptStatusFilter').value : 'ทั้งหมด';

        // Audit Log
        if (filterDate || facilityFilter !== 'ทั้งหมด' || statusFilter !== 'ทั้งหมด') {
            logActivity('VIEW', 'view', 
                'ดูรายชื่อนัดวัคซีน — วันที่: ' + (filterDate || '-') + ', สถานพยาบาล: ' + facilityFilter + ', สถานะ: ' + statusFilter);
        }

        let thaiFilterDate = '';
        if (filterDate) {
            const d = new Date(filterDate);
            if (!isNaN(d.getTime())) {
                const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
                thaiFilterDate = d.getDate() + ' ' + thaiMonths[d.getMonth()] + ' ' + (d.getFullYear() + 543);
            }
        }

        const filters = { 
            userRole: APP.currentUser.role, 
            userHcode: APP.currentUser.hcode, 
            userSubdistrict: APP.currentUser.subdistrict, 
            userVillage: APP.currentUser.village 
        };

        try {
            // โหลดข้อมูลนัดหมาย และข้อมูลประวัติวัคซีนของเด็กควบคู่กันเพื่อตรวจสอบสถานะการฉีดจริง
            const [result, childrenRes] = await Promise.all([
                callGAS('getAppointments', [filters]),
                callGAS('getChildren', [{
                    userRole: APP.currentUser.role,
                    userHcode: APP.currentUser.hcode,
                    userSubdistrict: APP.currentUser.subdistrict,
                    userVillage: APP.currentUser.village
                }])
            ]);

            hideLoading();

            let headers = result.success && result.headers ? result.headers : [];
            let appts = result.success ? result.appointments : [];

            const hcodeIdx = findColumnIndex(headers, ['hcode', 'รหัสสถานพยาบาล', 'สถานพยาบาล'], 0);
            const cidIdx = findColumnIndex(headers, ['CID', 'เลขบัตร', 'ID', 'id'], 1);
            const hnIdx = findColumnIndex(headers, ['HN', 'รหัส', 'hn'], 2);
            const nameIdx = findColumnIndex(headers, ['ชื่อ-สกุล', 'ชื่อ', 'ChildName', 'fullname'], 3);
            const dateColIdx = findColumnIndex(headers, ['วันที่นัด', 'วันนัด', 'วันที่', 'นัดครั้งต่อไป'], 9);
            const vacColIdx = findColumnIndex(headers, ['รหัสวัคซีน', 'วัคซีน', 'vaccine'], 10);
            const isoDateIdx = findColumnIndex(headers, ['appointdate', 'appoint_date'], 12);

            const isHiddenCol = (idx, hName) => {
                const hStr = hName ? hName.toString().trim().toUpperCase() : '';
                return hStr === 'ID' || hStr === 'CID' || hStr.includes('APPOINTDATE') || hStr.includes('APPOINT_DATE') || hStr.includes('ชื่อวัคซีน');
            };

            const isSpecialOfficer = (APP.currentUser.role === 'เจ้าหน้าที่' && 
                                      (APP.currentUser.hcode === '00860' || APP.currentUser.hcode === '11390'));

            // กรองสถานพยาบาลตามสิทธิ์ผู้ใช้งาน
            if (APP.currentUser.role !== 'Admin_Ampur' && !isSpecialOfficer && hcodeIdx >= 0) {
                const userHc = String(APP.currentUser.hcode || '').replace(/^0+/, '');
                appts = appts.filter(function(a) { 
                    const rowHc = String(a[hcodeIdx] || '').replace(/^0+/, '');
                    return rowHc === userHc; 
                });
            }

            // กรองสถานพยาบาลตาม Dropdown
            if (facilityFilter && facilityFilter !== 'ทั้งหมด' && hcodeIdx >= 0) {
                const filterMatch = String(facilityFilter).match(/\d+/);
                const filterHc = filterMatch ? filterMatch[0].replace(/^0+/, '') : String(facilityFilter).replace(/^0+/, '');
                appts = appts.filter(function(a) {
                    const rowHc = String(a[hcodeIdx] || '').replace(/^0+/, '');
                    return rowHc === filterHc; 
                });
            }

            // กรองวันที่นัด
            if (filterDate) {
                const cleanFilterDate = String(filterDate).trim();
                const filterIso = (typeof parseThaiDateToISO === 'function' ? parseThaiDateToISO(cleanFilterDate) : null) || cleanFilterDate;
                appts = appts.filter(function(a) {
                    const rawIso = (isoDateIdx >= 0 && a[isoDateIdx]) ? String(a[isoDateIdx]).trim().slice(0, 10) : '';
                    const rawDateStr = (dateColIdx >= 0 && a[dateColIdx]) ? String(a[dateColIdx]).trim() : '';
                    const rowIso = rawIso || (typeof parseThaiDateToISO === 'function' ? parseThaiDateToISO(rawDateStr) : '') || '';
                    if (filterIso && rowIso === filterIso) return true;
                    if (cleanFilterDate && (rawIso.startsWith(cleanFilterDate) || rawDateStr.includes(cleanFilterDate))) return true;
                    if (thaiFilterDate && rawDateStr.includes(thaiFilterDate)) return true;
                    return false;
                });
            }

            // สร้าง Lookup Map สำหรับประวัติการรับวัคซีนและ อสม. รับผิดชอบของเด็ก
            const childVaccineMap = new Map();
            const childAsmMap = new Map();
            if (childrenRes && childrenRes.success && childrenRes.children) {
                childrenRes.children.forEach(c => {
                    const raw = c.rawRow || c;
                    const cleanCid = String(c.cid || c.id || '').replace(/\D/g, '').trim();
                    const cleanHn = String(c.hn || '').trim();
                    const cleanName = String(c.fullname || '').trim();
                    const asmVal = String(c.asm || (raw && (raw.VHV || raw.vhv || raw.asm || raw['อสม.'] || raw['อสม'])) || '-').trim();
                    const validAsm = (asmVal && asmVal !== '-' && asmVal !== '0') ? asmVal : '';

                    if (cleanCid.length >= 5) {
                        childVaccineMap.set('CID_' + cleanCid, raw);
                        if (validAsm) childAsmMap.set('CID_' + cleanCid, validAsm);
                    }
                    if (cleanHn && cleanHn !== '-') {
                        childVaccineMap.set('HN_' + cleanHn, raw);
                        if (validAsm) childAsmMap.set('HN_' + cleanHn, validAsm);
                    }
                    if (cleanName && cleanName !== '-') {
                        childVaccineMap.set('NAME_' + cleanName, raw);
                        if (validAsm) childAsmMap.set('NAME_' + cleanName, validAsm);
                    }
                });
            }

            // ประเมินสถานะการมาฉีดวัคซีนของแต่ละนัดหมาย
            const today = new Date();
            const todayIso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');

            let countTotal = appts.length;
            let countMissed = 0;
            let countDone = 0;
            let countWaiting = 0;

            appts.forEach(a => {
                const cCid = (cidIdx >= 0 && a[cidIdx]) ? String(a[cidIdx]).replace(/\D/g, '').trim() : '';
                const cHn = (hnIdx >= 0 && a[hnIdx]) ? String(a[hnIdx]).trim() : '';
                const cName = (nameIdx >= 0 && a[nameIdx]) ? String(a[nameIdx]).trim() : '';

                let childRow = null;
                if (cCid && childVaccineMap.has('CID_' + cCid)) childRow = childVaccineMap.get('CID_' + cCid);
                else if (cHn && childVaccineMap.has('HN_' + cHn)) childRow = childVaccineMap.get('HN_' + cHn);
                else if (cName && childVaccineMap.has('NAME_' + cName)) childRow = childVaccineMap.get('NAME_' + cName);

                let vhvVal = '-';
                if (cCid && childAsmMap.has('CID_' + cCid)) vhvVal = childAsmMap.get('CID_' + cCid);
                else if (cHn && childAsmMap.has('HN_' + cHn)) vhvVal = childAsmMap.get('HN_' + cHn);
                else if (cName && childAsmMap.has('NAME_' + cName)) vhvVal = childAsmMap.get('NAME_' + cName);
                a._vhvName = vhvVal || '-';

                const vacStr = (vacColIdx >= 0 && a[vacColIdx]) ? String(a[vacColIdx]).trim() : '';
                const vacList = vacStr.split(',').map(s => s.trim()).filter(Boolean);

                let isVaccinated = false;
                if (childRow && vacList.length > 0 && typeof checkChildVaccineGiven === 'function') {
                    isVaccinated = vacList.every(vCode => checkChildVaccineGiven(childRow, vCode));
                }

                const rawIso = (isoDateIdx >= 0 && a[isoDateIdx]) ? String(a[isoDateIdx]).trim().slice(0, 10) : '';
                const rawDateStr = (dateColIdx >= 0 && a[dateColIdx]) ? String(a[dateColIdx]).trim() : '';
                const rowIso = rawIso || (typeof parseThaiDateToISO === 'function' ? parseThaiDateToISO(rawDateStr) : '') || '';

                if (isVaccinated) {
                    a._apptStatus = 'ฉีดแล้ว';
                    countDone++;
                } else if (rowIso && rowIso < todayIso) {
                    // วันนัดในอดีต (ผ่านมาแล้ว) แต่ยังไม่ได้รับวัคซีน
                    a._apptStatus = 'ขาดนัด';
                    countMissed++;
                } else {
                    a._apptStatus = 'รอมารับบริการ';
                    countWaiting++;
                }
            });

            // กรองสถานะการมาฉีดตาม Dropdown
            let filteredAppts = appts;
            if (statusFilter && statusFilter !== 'ทั้งหมด') {
                if (statusFilter === 'ขาดนัด') {
                    filteredAppts = appts.filter(a => a._apptStatus === 'ขาดนัด');
                } else if (statusFilter === 'ฉีดแล้ว') {
                    filteredAppts = appts.filter(a => a._apptStatus === 'ฉีดแล้ว');
                }
            }

            APP.apptHeaders = headers;
            APP.apptAllRecords = appts;
            APP.apptCurrentRendered = filteredAppts;

            // หัวตาราง
            const theadHTML = '<tr>' + headers.map(function(h, idx) { 
                if (isHiddenCol(idx, h)) return ''; 
                let displayH = h.toString().trim();
                if (displayH === 'hcode' || displayH === 'รหัสสถานพยาบาล') displayH = 'สถานพยาบาล';
                if (displayH === 'รหัสวัคซีน') displayH = 'วัคซีนที่นัด';
                return '<th style="white-space: nowrap;">' + esc(displayH) + '</th>'; 
            }).join('') + 
            '<th style="white-space: nowrap;">อสม. รับผิดชอบ</th>' +
            '<th style="white-space: nowrap; text-align:center;">สถานะการมาฉีด</th>' +
            '<th style="white-space: nowrap; text-align:center;">จัดการ / พิมพ์ใบนัด</th></tr>';

            // แถวตาราง
            const tbodyHTML = filteredAppts.map(function(row, rIdx) {
                let trHtml = '<tr>';
                for (let idx = 0; idx < headers.length; idx++) {
                    if (isHiddenCol(idx, headers[idx])) continue; 
                    const cell = row[idx] !== undefined ? row[idx] : '';
                    if (idx === hcodeIdx) {
                        const displayName = getFacilityDisplayName(cell);
                        trHtml += '<td><span style="color:#0284c7; font-weight:500;">' + esc(displayName) + '</span></td>';
                    } else if (idx === vacColIdx && cell) {
                        const nameColIdx = findColumnIndex(headers, ['ชื่อวัคซีน', 'vaccinename', 'vaccine_name'], 11);
                        const nameCell = (nameColIdx !== -1 && row[nameColIdx] && row[nameColIdx] !== '-') ? String(row[nameColIdx]) : '';
                        const nameList = nameCell ? nameCell.split(',').map(s => s.trim()).filter(Boolean) : [];
                        const codeList = cell.toString().split(',').map(function(v) { return v.trim(); }).filter(Boolean);

                        const vacTags = codeList.map(function(v, vIdx) {
                            const vName = (nameList[vIdx] && nameList[vIdx] !== '-' && nameList[vIdx].toLowerCase() !== v.toLowerCase()) 
                                ? nameList[vIdx] 
                                : ((typeof lookupThaiVaccineName === 'function') ? lookupThaiVaccineName(v) : v);
                            const tagText = (vName && vName.toLowerCase() !== v.toLowerCase()) ? `${vName} (${v})` : v;
                            return '<span class="status-badge" style="background:#e3f2fd; color:#0284c7; margin-right:4px; margin-bottom:2px; display:inline-block; border: 1px solid #bae6fd;" title="' + esc(vName || v) + '">' + esc(tagText) + '</span>';
                        }).join('');
                        trHtml += '<td>' + vacTags + '</td>';
                    } else if (headers[idx] && (headers[idx].toString().includes('โทร') || headers[idx].toString().toLowerCase().includes('phone')) && cell && cell !== '-') {
                        const cleanPhone = cell.toString().replace(/[^0-9+]/g, '');
                        trHtml += '<td><a href="tel:' + cleanPhone + '" class="btn-call-pill" title="กดเพื่อโทรออก"><i class="fas fa-phone-alt"></i> ' + esc(cell) + '</a></td>';
                    } else {
                        trHtml += '<td>' + esc(cell) + '</td>';
                    }
                }

                // คอลัมน์ อสม. รับผิดชอบ
                const vhvCellHtml = (row._vhvName && row._vhvName !== '-')
                    ? '<span style="color:#0f766e; font-weight:500;"><i class="fas fa-user-nurse" style="font-size:11px; margin-right:4px;"></i>' + esc(row._vhvName) + '</span>'
                    : '<span style="color:#94a3b8;">-</span>';
                trHtml += '<td style="white-space:nowrap;">' + vhvCellHtml + '</td>';

                // คอลัมน์สถานะการมาฉีด
                let statusBadge = '';
                if (row._apptStatus === 'ฉีดแล้ว') {
                    statusBadge = '<span class="status-badge" style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-weight:600;"><i class="fas fa-check-circle"></i> ฉีดแล้ว</span>';
                } else if (row._apptStatus === 'ขาดนัด') {
                    statusBadge = '<span class="status-badge" style="background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; font-weight:600;"><i class="fas fa-exclamation-triangle"></i> ยังไม่ได้มาฉีด (ขาดนัด)</span>';
                } else {
                    statusBadge = '<span class="status-badge" style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-weight:500;"><i class="far fa-clock"></i> รอมารับบริการ</span>';
                }
                trHtml += '<td style="text-align:center; white-space:nowrap;">' + statusBadge + '</td>';

                // คอลัมน์ปุ่มดำเนินการ
                const btnSlipText = (row._apptStatus === 'ขาดนัด') ? '<i class="fas fa-print"></i> พิมพ์ใบนัดติดตาม' : '<i class="fas fa-print"></i> ใบนัด';
                const btnSlipStyle = (row._apptStatus === 'ขาดนัด') 
                    ? 'color:#b91c1c; background:#fee2e2; border:1px solid #fca5a5; padding:4px 9px; border-radius:6px; font-weight:600; cursor:pointer;'
                    : 'color:#0284c7; background:#e0f2fe; padding:4px 9px; border-radius:6px; font-weight:500; cursor:pointer;';

                trHtml += '<td style="text-align:center; white-space:nowrap;">' +
                          '<button class="action-btn" style="' + btnSlipStyle + '" title="พิมพ์ใบนัดขนาดพกพา" onclick="openMiniSlipModalByRowIndex(' + rIdx + ')">' + btnSlipText + '</button>' +
                          '</td>';
                trHtml += '</tr>';
                return trHtml;
            }).join('');

            // แบนเนอร์สรุปสถิตินัดหมายด้านบนตาราง
            const summaryBannerHtml = 
                '<div style="display:flex; gap:10px; margin-bottom:12px; flex-wrap:wrap; align-items:center;">' +
                    '<span class="status-badge" style="background:#f1f5f9; color:#334155; font-size:12.5px; padding:4px 10px; border-radius:6px;">' +
                        '<i class="fas fa-users"></i> นัดหมายทั้งหมด: <strong>' + countTotal + '</strong> คน' +
                    '</span>' +
                    '<span class="status-badge" style="background:#fee2e2; color:#b91c1c; font-size:12.5px; padding:4px 10px; border-radius:6px; border:1px solid #fca5a5;">' +
                        '<i class="fas fa-exclamation-triangle"></i> ยังไม่ได้มาฉีด (ขาดนัด): <strong>' + countMissed + '</strong> คน' +
                    '</span>' +
                    '<span class="status-badge" style="background:#dcfce7; color:#15803d; font-size:12.5px; padding:4px 10px; border-radius:6px; border:1px solid #86efac;">' +
                        '<i class="fas fa-check-circle"></i> ฉีดแล้ว: <strong>' + countDone + '</strong> คน' +
                    '</span>' +
                    (countWaiting > 0 ? 
                        '<span class="status-badge" style="background:#e0f2fe; color:#0369a1; font-size:12.5px; padding:4px 10px; border-radius:6px; border:1px solid #bae6fd;">' +
                            '<i class="far fa-clock"></i> รอมารับบริการ: <strong>' + countWaiting + '</strong> คน' +
                        '</span>' : '') +
                '</div>';

            document.getElementById('apptsTableWrap').innerHTML = 
                summaryBannerHtml +
                '<div class="data-table" style="width:100%; overflow:hidden;"><table id="apptsTable" class="display nowrap" style="width:100%;">' +
                '<thead>' + theadHTML + '</thead><tbody>' + tbodyHTML + '</tbody></table></div>';

            initDT('apptsTable', { scrollX: true, autoWidth: false });
        } catch (err) {
            hideLoading();
            console.error('doLoadAppointments error:', err);
            document.getElementById('apptsTableWrap').innerHTML = 
                '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }
    function exportApptCsv() {
        // ฟังก์ชันซ่อนคอลัมน์ (ประกาศในขอบเขตนี้ เพราะตัวเดิมเป็น local ในฟังก์ชันแสดงผลหน้านัดหมาย)
        const isHiddenCol = (idx, hName) => {
            const hStr = hName ? hName.toString().trim().toUpperCase() : '';
            return hStr === 'ID' || hStr === 'CID' || hStr.includes('APPOINTDATE') || hStr.includes('APPOINT_DATE') || hStr.includes('ชื่อวัคซีน');
        };
        if (!APP.apptHeaders || !APP.apptHeaders.length) {
            return Swal.fire('แจ้งเตือน', 'กรุณากดค้นหาเพื่อโหลดรายการนัดก่อนส่งออก', 'info');
        }
        if (!APP.apptAllRecords || APP.apptAllRecords.length === 0) {
            return Swal.fire('\u0E41\u0E08\u0E49\u0E07\u0E40\u0E15\u0E37\u0E2D\u0E19', '\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A export', 'info');
        }
        
        // Deduplicate rows by primary key = hcode, CID
        const seen = new Set();
        const uniqueAppts = [];
        APP.apptAllRecords.forEach(r => {
            const hcode = String(r[0] || '').trim();
            const cid = String(r[1] || '').replace(/\D/g, '').trim();
            const hn = String(r[2] || '').trim();
            const key = cid.length >= 5 ? `${hcode}_${cid}` : `${hcode}_${hn}`;
            if (!seen.has(key)) {
                seen.add(key);
                uniqueAppts.push(r);
            }
        });

        // Audit Log (ไม่ให้ error ของ log ขัดขวางการส่งออก)
        try {
            if (typeof logActivity === 'function') {
                logActivity('EXPORT', 'export',
                    `\u0E14\u0E32\u0E27\u0E19\u0E4C\u0E42\u0E2B\u0E25\u0E14\u0E23\u0E32\u0E22\u0E0A\u0E37\u0E48\u0E2D\u0E19\u0E31\u0E14\u0E27\u0E31\u0E04\u0E0B\u0E35\u0E19 (${uniqueAppts.length} \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23)`);
            }
        } catch (logErr) { console.warn('logActivity error:', logErr); }

        const rows = [];
        
        // ข้ามการนำ Header ของคอลัมน์ที่ต้องการซ่อน ออกมาแสดงผล
        const exportHeaders = APP.apptHeaders.filter((h, idx) => !isHiddenCol(idx, h));
        // เพิ่มคอลัมน์ อสม. รับผิดชอบ และสถานะการมาฉีดในหัวตาราง export
        exportHeaders.push('อสม. รับผิดชอบ', 'สถานะการมาฉีด');
        rows.push(exportHeaders.map(function(h) { 
            let hName = h ? h.toString().trim() : '';
            if (hName === 'รหัสวัคซีน') hName = 'วัคซีน';
            return hName; 
        }));

        const exportList = (APP.apptCurrentRendered && APP.apptCurrentRendered.length > 0) ? APP.apptCurrentRendered : uniqueAppts;
        exportList.forEach(function(r) {
            const rowData = [];
            for (let i = 0; i < APP.apptHeaders.length; i++) {
                if (isHiddenCol(i, APP.apptHeaders[i])) continue; 
                rowData.push(r[i] !== undefined ? r[i].toString() : '');
            }
            rowData.push(r._vhvName || '-');
            rowData.push(r._apptStatus || 'รอมารับบริการ');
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
        a.download = 'Appointments_' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ============================================================
    // MINI APPOINTMENT SLIP (ใบนัดวัคซีนขนาดพกพา) ENGINE
    // ============================================================
    const THAI_VACCINE_CATALOG_FALLBACK = {
        'BCG': 'วัณโรค',
        'HBV1': 'ตับอักเสบบี 1',
        'HBV2': 'ตับอักเสบบี 2',
        'HBV3': 'ตับอักเสบบี 3',
        'DTP+HB1': 'ดีทีพีตับอักเสบบี 1',
        'DTP+HB+Hib1': 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 1',
        'DTP-HB-Hib1': 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 1',
        'DTP1': 'คอตีบไอกรนบาดทะยัก 1',
        'OPV1': 'โอพีวี 1',
        'Rotarix1': 'โรต้า 2-1',
        'Rotateq1': 'โรต้า 3-1',
        'IPV1': 'โปลิโอ แบบฉีด 1',
        'DTP+Hib1': 'DTP+Hib1',
        'DTP+IPV1': 'DTP+IPV1',
        'DTP+IPV+Hib1': 'DTP+IPV+Hib1',
        'DTP+IPV+HB+Hib1': 'DTP+IPV+HB+Hib1',
        'DTP+Hib2': 'DTP+Hib2',
        'DTP+IPV2': 'DTP+IPV2',
        'DTP+IPV+Hib2': 'DTP+IPV+Hib2',
        'DTP+IPV+HB+Hib2': 'DTP+IPV+HB+Hib2',
        'Rotarix2': 'โรต้า 2-2',
        'Rotateq2': 'โรต้า 3-2',
        'IPV2': 'โปลิโอ แบบฉีด 2',
        'DTP+HB+Hib2': 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 2',
        'DTP-HB-Hib2': 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 2',
        'OPV2': 'โปลิโอ 2',
        'IPV-P': 'โปลิโอ แบบฉีด-พี',
        'DTP2': 'คอตีบไอกรนบาดทะยัก 2',
        'DTP+HB2': 'ดีทีพีตับอักเสบบี 2',
        'DTP+HB3': 'ดีทีพีตับอักเสบบี 3',
        'DTP3': 'คอตีบไอกรนบาดทะยัก 3',
        'DTP+HB+Hib3': 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 3',
        'DTP-HB-Hib3': 'คอตีบไอกรนบาดทะยักตับอักเสบบีฮิบ 3',
        'OPV3': 'โปลิโอ 3',
        'DTP+Hib3': 'DTP+Hib3',
        'DTP+IPV3': 'DTP+IPV3',
        'DTP+IPV+Hib3': 'DTP+IPV+Hib3',
        'DTP+IPV+HB+Hib3': 'DTP+IPV+HB+Hib3',
        'Rotateq3': 'โรต้า 3-3',
        'MMR1': 'หัด คางทูม หัดเยอรมัน เข็ม 1',
        'LJE1': 'ไข้สมองอักเสบเจอีเชื้อเป็น 1',
        'JE1': 'ไข้สมองอักเสบเจอี เข็มที่ 1',
        'MMR2': 'หัด คางทูม หัดเยอรมัน เข็ม 2',
        'DTP4': 'คอตีบไอกรนบาดทะยัก กระตุ้น 1',
        'OPV4': 'โปลิโอ กระตุ้น 1',
        'DTP+HB+Hib4': 'DTP+HB+Hib4',
        'DTP+Hib4': 'DTP+Hib4',
        'DTP+IPV4': 'DTP+IPV4',
        'DTP+IPV+Hib4': 'DTP+IPV+Hib4',
        'DTP+IPV+HB+Hib4': 'DTP+IPV+HB+Hib4',
        'LJE2': 'ไข้สมองอักเสบเจอีเชื้อเป็น 2',
        'JE2': 'ไข้สมองอักเสบเจอี เข็มที่ 2',
        'DTP5': 'คอตีบไอกรนบาดทะยัก กระตุ้น 2',
        'DTP+IPV5': 'DTP+IPV5',
        'DTP+IPV+Hib5': 'DTP+IPV+Hib5',
        'DTP+IPV+HB+Hib5': 'DTP+IPV+HB+Hib5',
        'OPV5': 'โปลิโอ กระตุ้น 2',
        'PCV': 'วัคซีนนิวโมค็อกคัส (PCV)',
        'PCV1': 'วัคซีนนิวโมค็อกคัส เข็ม 1 (PCV1)',
        'PCV2': 'วัคซีนนิวโมค็อกคัส เข็ม 2 (PCV2)',
        'PCV3': 'วัคซีนนิวโมค็อกคัส เข็ม 3 (PCV3)',
        'FLU': 'วัคซีนไข้หวัดใหญ่ตามฤดูกาล'
    };

    function lookupThaiVaccineName(code) {
        if (!code) return '';
        const c = String(code).trim();
        const cUpper = c.toUpperCase();
        const cNorm = cUpper.replace(/[\s\-_+]/g, '');

        // 1. ค้นหาจาก APP.vaccineCatalog (ดึงจากฟิลด์ name ตามตาราง vaccine_catalog)
        if (APP.vaccineCatalog && Array.isArray(APP.vaccineCatalog)) {
            let found = APP.vaccineCatalog.find(v => v.code && v.code.toUpperCase() === cUpper);
            if (found && found.name) return found.name;
            found = APP.vaccineCatalog.find(v => v.code && v.code.toUpperCase().replace(/[\s\-_+]/g, '') === cNorm);
            if (found && found.name) return found.name;
        }

        // 2. ค้นหาจาก DEFAULT_VACCINE_CATALOG
        if (typeof DEFAULT_VACCINE_CATALOG !== 'undefined' && Array.isArray(DEFAULT_VACCINE_CATALOG)) {
            let found = DEFAULT_VACCINE_CATALOG.find(v => v.code && v.code.toUpperCase() === cUpper);
            if (found && found.name) return found.name;
            found = DEFAULT_VACCINE_CATALOG.find(v => v.code && v.code.toUpperCase().replace(/[\s\-_+]/g, '') === cNorm);
            if (found && found.name) return found.name;
        }

        // 3. Fallback Dictionary ตามมาตรฐาน สธ.
        return THAI_VACCINE_CATALOG_FALLBACK[c] || 
               THAI_VACCINE_CATALOG_FALLBACK[cUpper] || 
               THAI_VACCINE_CATALOG_FALLBACK[cNorm] || 
               c;
    }

    function formatThaiCID(cid) {
        if (!cid || cid === '-') return '-';
        const clean = String(cid).replace(/\D/g, '');
        if (clean.length === 13) {
            return clean.charAt(0) + '-' + clean.slice(1, 5) + '-' + clean.slice(5, 10) + '-' + clean.slice(10, 12) + '-' + clean.charAt(12);
        }
        return cid;
    }

    function convertToIsoDate(dStr) {
        if (!dStr || dStr === '-') return '';
        dStr = String(dStr).trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(dStr)) return dStr;

        if (typeof parseThaiDateToISO === 'function') {
            const iso = parseThaiDateToISO(dStr);
            if (iso) return iso;
        }

        const m = dStr.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (m) {
            let day = String(m[1]).padStart(2, '0');
            let mon = String(m[2]).padStart(2, '0');
            let yr = parseInt(m[3], 10);
            if (yr > 2400) yr -= 543;
            return yr + '-' + mon + '-' + day;
        }

        const thaiMonths = {
            'ม.ค.': '01', 'ก.พ.': '02', 'มี.ค.': '03', 'เม.ย.': '04',
            'พ.ค.': '05', 'มิ.ย.': '06', 'ก.ค.': '07', 'ส.ค.': '08',
            'ก.ย.': '09', 'ต.ค.': '10', 'พ.ย.': '11', 'ธ.ค.': '12'
        };
        for (let t in thaiMonths) {
            if (dStr.includes(t)) {
                const parts = dStr.match(/(\d{1,2})\s+[^\d]+\s+(\d{4})/);
                if (parts) {
                    let day = String(parts[1]).padStart(2, '0');
                    let yr = parseInt(parts[2], 10);
                    if (yr > 2400) yr -= 543;
                    return yr + '-' + thaiMonths[t] + '-' + day;
                }
            }
        }
        return '';
    }

    function formatIsoDateToThai(isoStr) {
        if (!isoStr) return '';
        const parts = String(isoStr).split('-');
        if (parts.length !== 3) return isoStr;
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        const dt = new Date(y, m, d);
        if (isNaN(dt.getTime())) return isoStr;
        if (typeof formatThaiDate === 'function') {
            return formatThaiDate(dt, false);
        }
        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
        return d + ' ' + thaiMonths[m] + ' ' + (y + 543);
    }

    function parseApptRowToSlipData(row, headers) {
        headers = headers || APP.apptHeaders || [];
        const getVal = (cols, defaultVal) => {
            const idx = findColumnIndex(headers, cols);
            return (idx !== -1 && row[idx] !== undefined && row[idx] !== null && String(row[idx]).trim() !== '') ? String(row[idx]).trim() : (defaultVal || '-');
        };

        const hcode = getVal(['hcode', 'รหัสสถานพยาบาล', 'สถานพยาบาล'], APP.currentUser ? APP.currentUser.hcode : '');
        const facName = getFacilityDisplayName(hcode, 'หน่วยบริการสาธารณสุข');
        const rawDate = getVal(['วันที่นัด', 'วันนัด', 'วันที่', 'นัดครั้งต่อไป']);

        let isPastDate = false;
        try {
            const iso = convertToIsoDate(rawDate);
            const todayIso = new Date().toISOString().split('T')[0];
            if (iso && iso < todayIso) isPastDate = true;
        } catch(e) {}

        const isMissed = (row._apptStatus === 'ขาดนัด') || isPastDate;

        return {
            hcode: hcode,
            facilityName: facName,
            hn: getVal(['HN', 'รหัส', 'hn']),
            fullname: getVal(['ชื่อ-สกุล', 'ชื่อ', 'ChildName', 'fullname']),
            dob: getVal(['ว/ด/ปเกิด', 'วันเกิด', 'dob', 'DOB']),
            age: getVal(['อายุ', 'age']),
            houseNumber: getVal(['บ้านเลขที่', 'บ้าน']),
            village: getVal(['หมู่ที่', 'หมู่', 'village']),
            phone: getVal(['โทรศัพท์', 'เบอร์โทร', 'phone', 'tel']),
            apptDate: rawDate,
            vacCode: getVal(['รหัสวัคซีน', 'วัคซีน', 'vaccine', 'vaccinecode']),
            vacName: getVal(['ชื่อวัคซีน', 'vaccinename', 'vaccine_name'], ''),
            cid: getVal(['CID', 'เลขบัตร', 'ID', 'id']),
            apptStatus: row._apptStatus || '',
            isMissed: isMissed,
            rawRow: row
        };
    }

    function renderMiniSlipHtml(slipData, options) {
        options = options || {};
        const timeSlot = options.timeSlot || '08:30 - 11:30 น. (ช่วงเช้า)';
        const venue = options.venue || 'คลินิกเด็กดี (Well Baby Clinic)';
        const contactPhone = options.phone || (slipData.phone && slipData.phone !== '-' ? slipData.phone : (APP.currentUser && APP.currentUser.phone ? APP.currentUser.phone : '-'));
        const customNote = options.note || '';
        const isFollowUp = !!(options.isFollowUp || slipData.isMissed);
        const displayApptDate = options.newApptDate || slipData.apptDate || '-';

        // แยกรายการวัคซีน (รองรับการเลือกวัคซีนจากหน้าต่างตั้งค่า)
        const effectiveVacCode = (options.selectedVacCodes && options.selectedVacCodes.length > 0)
            ? options.selectedVacCodes.join(', ')
            : (slipData.vacCode || '');
        const vacCodes = effectiveVacCode ? String(effectiveVacCode).split(',').map(v => v.trim()).filter(Boolean) : [];
        const vacNames = (options.selectedVacCodes && options.selectedVacCodes.length > 0)
            ? []
            : (slipData.vacName ? String(slipData.vacName).split(',').map(v => v.trim()).filter(Boolean) : []);
        let vacItemsHtml = '';
        if (vacCodes.length > 0) {
            vacItemsHtml = vacCodes.map((code, idx) => {
                // ดึงชื่อวัคซีนจากฟิลด์ vaccinename ของตาราง appoint เป็นอันดับแรก
                let thaiName = (vacNames[idx] && vacNames[idx] !== '-' && vacNames[idx].toLowerCase() !== code.toLowerCase()) 
                    ? vacNames[idx] 
                    : '';
                if (!thaiName) {
                    thaiName = (typeof lookupThaiVaccineName === 'function') ? lookupThaiVaccineName(code) : '';
                }
                if (!thaiName || thaiName.toLowerCase() === code.toLowerCase()) {
                    if (vacNames[idx] && vacNames[idx] !== '-') thaiName = vacNames[idx];
                }
                return `
                    <div class="mini-slip-vac-item">
                        <span class="mini-slip-vac-code">${esc(code)}</span>
                        <span class="mini-slip-vac-name">${esc(thaiName || code)}</span>
                    </div>
                `;
            }).join('');
        } else if (vacNames.length > 0) {
            vacItemsHtml = vacNames.map(name => `
                <div class="mini-slip-vac-item">
                    <span class="mini-slip-vac-code"><i class="fas fa-syringe"></i></span>
                    <span class="mini-slip-vac-name">${esc(name)}</span>
                </div>
            `).join('');
        } else {
            vacItemsHtml = `<div class="mini-slip-vac-item"><span class="mini-slip-vac-name" style="color:#64748b;">(ตามที่เจ้าหน้าที่ระบุในสมุดสีชมพู)</span></div>`;
        }

        // แปลงวันเดือนปีเกิดเป็นปี พ.ศ.
        const formattedDob = (slipData.dob && slipData.dob !== '-' && typeof formatDate === 'function')
            ? formatDate(slipData.dob)
            : (slipData.dob || '-');

        const issuerName = (APP.currentUser && (APP.currentUser.fullname || APP.currentUser.username)) ? APP.currentUser.fullname || APP.currentUser.username : 'เจ้าหน้าที่คลินิก';
        const barcodeCode = slipData.hn && slipData.hn !== '-' ? slipData.hn : (slipData.cid && slipData.cid !== '-' ? slipData.cid : 'APPT');

        const addressStr = (slipData.houseNumber && slipData.houseNumber !== '-') 
            ? ('บ้านเลขที่ ' + slipData.houseNumber + (slipData.village && slipData.village !== '-' ? ' หมู่ ' + slipData.village : ''))
            : (slipData.village && slipData.village !== '-' ? 'หมู่ ' + slipData.village : '-');

        const customNoteHtml = customNote ? `
            <div class="mini-slip-reminder-item">
                <i class="fas fa-info-circle"></i> <strong>หมายเหตุ:</strong> ${esc(customNote)}
            </div>
        ` : '';

        return `
            <div class="mini-slip-card">
                <div class="mini-slip-cut-line">
                    <i class="fas fa-cut"></i> ----------------------------------------------------
                </div>
                
                <div class="mini-slip-header">
                    <div class="mini-slip-logo" style="${isFollowUp ? 'background:#fee2e2; color:#b91c1c;' : ''}">
                        <i class="${isFollowUp ? 'fas fa-calendar-times' : 'fas fa-notes-medical'}"></i>
                    </div>
                    <div class="mini-slip-header-text">
                        <div class="mini-slip-hospital">${esc(slipData.facilityName || 'คลินิกสร้างเสริมภูมิคุ้มกัน')}</div>
                        <div class="mini-slip-title" style="${isFollowUp ? 'color:#b91c1c;' : ''}">${isFollowUp ? 'ใบนัดติดตามรับวัคซีน (เด็กไม่มาตามนัด)' : 'ใบนัดรับวัคซีนเด็กดี (Well Baby Clinic)'}</div>
                    </div>
                </div>

                <div class="mini-slip-child-box">
                    <div class="mini-slip-child-name">
                        <i class="fas fa-child" style="color:#0284c7; margin-right:4px;"></i>${esc(slipData.fullname || 'ไม่ระบุชื่อ')}
                    </div>
                    <div class="mini-slip-meta-grid">
                        <div><strong>HN:</strong> ${esc(slipData.hn || '-')}</div>
                        <div><strong>อายุ:</strong> ${esc(slipData.age || '-')}</div>
                        <div class="full-row"><strong>วันเกิด:</strong> ${esc(formattedDob)}</div>
                        <div class="full-row"><strong>ที่อยู่:</strong> ${esc(addressStr)}</div>
                        <div class="full-row"><strong>โทรศัพท์:</strong> ${esc(slipData.phone || '-')}</div>
                    </div>
                </div>

                <div class="mini-slip-appt-box" style="${isFollowUp ? 'border-color:#fca5a5; background:#fff7ed;' : ''}">
                    <div class="mini-slip-appt-badge" style="${isFollowUp ? 'background: linear-gradient(135deg, #ef4444 0%, #b91c1c 100%);' : ''}">${isFollowUp ? 'กำหนดวันนัดหมายใหม่ (ติดตาม)' : 'กำหนดเวลานัดหมาย'}</div>
                    <div class="mini-slip-appt-date" style="${isFollowUp ? 'color:#b91c1c;' : ''}">
                        <i class="far fa-calendar-check" style="margin-right:4px;"></i>${esc(displayApptDate)}
                    </div>
                    ${(isFollowUp && slipData.apptDate && slipData.apptDate !== displayApptDate && slipData.apptDate !== '-') ? `<div style="font-size:11px; color:#94a3b8; margin-top:2px; font-weight:normal;">(นัดเดิมที่ขาด: ${esc(slipData.apptDate)})</div>` : ''}
                    <div class="mini-slip-appt-sub">
                        <span><i class="far fa-clock" style="color:#0284c7;"></i> ${esc(timeSlot)}</span>
                        <span><i class="fas fa-map-marker-alt" style="color:#ef4444;"></i> ${esc(venue)}</span>
                    </div>
                </div>

                <div class="mini-slip-vac-section">
                    <div class="mini-slip-section-title">
                        <i class="fas fa-syringe" style="color:#0284c7;"></i> รายการวัคซีนที่นัดรับในครั้งนี้:
                    </div>
                    <div class="mini-slip-vac-list">
                        ${vacItemsHtml}
                    </div>
                </div>

                <div class="mini-slip-reminders">
                    <div class="mini-slip-reminder-item">
                        <i class="fas fa-book-medical"></i> <strong>กรุณานำ "สมุดสีชมพู" มาด้วยทุกครั้ง</strong>
                    </div>
                    <div class="mini-slip-reminder-item">
                        <i class="fas fa-temperature-high"></i> หากเด็กมีไข้หรือไม่สบาย ให้เลื่อนการฉีดและแจ้งเจ้าหน้าที่
                    </div>
                    <div class="mini-slip-reminder-item">
                        <i class="fas fa-baby"></i> ควรให้นมหรืออาหารเด็กก่อนมารับวัคซีน
                    </div>
                    ${customNoteHtml}
                </div>

                <div class="mini-slip-footer">
                    <div class="mini-slip-contact">
                        <i class="fas fa-phone-alt" style="color:#0284c7; margin-right:4px;"></i>สอบถาม / แจ้งเลื่อนนัด: <strong>${esc(contactPhone)}</strong>
                    </div>
                    <div class="mini-slip-issued">
                        <span>ผู้นัด: ${esc(issuerName)}</span>
                    </div>
                </div>

                <div class="mini-slip-cut-line-bottom">
                    ---------------------------------------------------- <i class="fas fa-cut"></i>
                </div>
            </div>
        `;
    }

    function ensureMiniSlipModal() {
        if (document.getElementById('miniSlipModal')) return;

        const defaultPhone = (APP.currentUser && APP.currentUser.phone && APP.currentUser.phone !== '-') ? APP.currentUser.phone : '';

        const modalHtml = `
            <div id="miniSlipModal" class="modal" style="z-index: 9999;">
                <div class="modal-content" style="max-width: 860px; width: 95%; max-height: 90vh; display: flex; flex-direction: column;">
                    <div class="modal-header" id="miniSlipModalHeader" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: white; border-top-left-radius: 16px; border-top-right-radius: 16px; padding: 14px 20px;">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <span id="miniSlipHeaderIcon" style="background: rgba(255,255,255,0.2); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px;">
                                <i class="fas fa-print"></i>
                            </span>
                            <div>
                                <h3 id="miniSlipModalTitle" style="margin:0; font-size: 17px; color:#fff; font-weight: 600;">พิมพ์ใบนัดวัคซีนขนาดพกพา (Printable Mini Slip)</h3>
                                <div id="miniSlipModalSubtitle" style="font-size: 11.5px; color: rgba(255,255,255,0.85); font-weight: 400;">สำหรับแนบในสมุดสีชมพู หรือพิมพ์ด้วยเครื่องพิมพ์สลิป/A4</div>
                            </div>
                        </div>
                        <button class="modal-close" style="color:white; font-size:24px; opacity: 0.9;" onclick="closeMiniSlipModal()">×</button>
                    </div>

                    <div class="modal-body" style="padding: 18px 20px; overflow-y: auto; flex: 1;">
                        <div class="mini-slip-modal-grid">
                            <!-- Controls Column -->
                            <div class="mini-slip-controls" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px;">
                                <div style="font-weight: 600; font-size: 13.5px; margin-bottom: 12px; color: #1e293b; display: flex; align-items: center; gap: 6px;">
                                    <i class="fas fa-sliders-h" style="color: #0284c7;"></i> ตั้งค่าก่อนสั่งพิมพ์
                                </div>

                                <!-- วันนัดหมาย (สามารถระบุวันนัดใหม่สำหรับเคสขาดนัด/เลื่อนนัด) -->
                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569; display: flex; justify-content: space-between; align-items: center;">
                                        <span id="slipApptDateLabel"><i class="far fa-calendar-alt" style="color: #0284c7; margin-right: 4px;"></i>วันนัดหมาย</span>
                                        <span id="slipMissedTag" style="display: none; font-size: 10.5px; background: #fee2e2; color: #b91c1c; border: 1px solid #fca5a5; padding: 1px 6px; border-radius: 4px; font-weight: 600;">ขาดนัดเดิม</span>
                                    </label>
                                    <input type="date" id="slipNewApptDate" onchange="onSlipSettingChange()" style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12.5px;">
                                    <div id="slipOldDateNote" style="font-size: 11px; color: #b91c1c; margin-top: 3px; display: none; line-height: 1.3;"></div>
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">ช่วงเวลานัดหมาย</label>
                                    <select id="slipTimeSlot" onchange="onSlipSettingChange()" style="width: 100%; padding: 7px 10px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12.5px;">
                                        <option value="08:30 - 11:30 น. (ช่วงเช้า)" selected>08:30 - 11:30 น. (ช่วงเช้า)</option>
                                        <option value="08:30 - 10:00 น. (คิวเช้า 1)">08:30 - 10:00 น. (คิวเช้า 1)</option>
                                        <option value="10:00 - 11:30 น. (คิวเช้า 2)">10:00 - 11:30 น. (คิวเช้า 2)</option>
                                        <option value="13:00 - 15:30 น. (ช่วงบ่าย)">13:00 - 15:30 น. (ช่วงบ่าย)</option>
                                        <option value="custom">ระบุเวลาเอง...</option>
                                    </select>
                                    <input type="text" id="slipTimeSlotCustom" placeholder="เช่น 09:00 - 10:30 น." style="display: none; margin-top: 5px; width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;" oninput="onSlipSettingChange()">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">สถานที่นัดหมาย</label>
                                    <select id="slipVenue" onchange="onSlipSettingChange()" style="width: 100%; padding: 7px 10px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12.5px;">
                                        <option value="คลินิกเด็กดี (Well Baby Clinic)" selected>คลินิกเด็กดี (Well Baby Clinic)</option>
                                        <option value="ห้องสร้างเสริมภูมิคุ้มกันโรค">ห้องสร้างเสริมภูมิคุ้มกันโรค</option>
                                        <option value="จุดบริการวัคซีน รพ.สต.">จุดบริการวัคซีน รพ.สต.</option>
                                        <option value="custom">ระบุสถานที่เอง...</option>
                                    </select>
                                    <input type="text" id="slipVenueCustom" placeholder="เช่น อาคารบริการปฐมภูมิ ชั้น 1" style="display: none; margin-top: 5px; width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;" oninput="onSlipSettingChange()">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">เบอร์ติดต่อสถานพยาบาล / เลื่อนนัด</label>
                                    <input type="text" id="slipPhone" value="${esc(defaultPhone)}" placeholder="เช่น 074-371111 หรือ เบอร์ รพ.สต." style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12.5px;" oninput="onSlipSettingChange()">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">คำแนะนำพิเศษเพิ่มเติม (ถ้ามี)</label>
                                    <input type="text" id="slipCustomNote" placeholder="เช่น งดไข่ก่อนฉีด 1 วัน / รับที่อาคารใหม่" style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;" oninput="onSlipSettingChange()">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px; background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 10px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #0369a1; display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                                        <span><i class="fas fa-syringe" style="margin-right: 4px;"></i>เลือกวัคซีนที่จะนัดฉีด</span>
                                        <span onclick="clearSlipVaccineChoices()" style="font-size: 10.5px; color: #64748b; cursor: pointer; text-decoration: underline; font-weight: 400;">ล้าง</span>
                                    </label>
                                    <div id="slipVaccineCheckboxes" style="display: flex; flex-wrap: wrap; gap: 4px;">
                                        ${['DTP1','DTP2','DTP3','DTP4','DTP5','OPV3','OPV4','OPV5','MMR1','MMR2','LJE1','LJE2','BCG','HBV1','IPV1','IPV2','Rota1','Rota2','Rota3','PCV1','PCV2','PCV3'].map(v => `
                                            <label style="display: inline-flex; align-items: center; gap: 3px; font-size: 11px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 5px; padding: 2px 6px; cursor: pointer; user-select: none;">
                                                <input type="checkbox" class="slip-vac-chk" value="${v}" onchange="onSlipSettingChange()" style="accent-color: #0284c7; cursor: pointer;">
                                                <span>${v}</span>
                                            </label>
                                        `).join('')}
                                    </div>
                                    <input type="text" id="slipCustomVaccine" placeholder="หรือระบุวัคซีนอื่นเพิ่มเติม (คั่นด้วย ,)" style="margin-top: 6px; width: 100%; padding: 5px 8px; border-radius: 5px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 11.5px;" oninput="onSlipSettingChange()">
                                </div>

                                <div class="form-group" style="margin-bottom: 11px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 8px 10px;">
                                    <label style="display: flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 600; color: #065f46; cursor: pointer; margin: 0;">
                                        <input type="checkbox" id="slipSaveToApptChk" checked style="width: 15px; height: 15px; accent-color: #10b981; cursor: pointer;">
                                        <span>บันทึกเคสนัดหมายนี้ลงเมนู "รายชื่อนัดวัคซีน" ด้วย</span>
                                    </label>
                                </div>

                                <div class="form-group" style="margin-bottom: 6px;">
                                    <label style="font-size: 12px; font-weight: 600; color: #475569;">รูปแบบกระดาษที่จะพิมพ์</label>
                                    <div style="display: flex; flex-direction: column; gap: 6px; margin-top: 4px;">
                                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 11.5px; cursor: pointer; background: #fff; padding: 7px 9px; border-radius: 6px; border: 1px solid #cbd5e1;">
                                            <input type="radio" name="slipLayoutChoice" value="a4" checked onchange="onSlipSettingChange()" style="margin-top: 2px; accent-color: #0284c7;">
                                            <div>
                                                <strong>กระดาษ A4 (6 คน/หน้า พร้อมเส้นตัด ✂)</strong>
                                                <div style="font-size: 10.5px; color: #64748b;">พิมพ์ลงกระดาษ A4 พับ/ตัดแนบในสมุดสีชมพู</div>
                                            </div>
                                        </label>
                                        <label style="display: flex; align-items: flex-start; gap: 8px; font-size: 11.5px; cursor: pointer; background: #fff; padding: 7px 9px; border-radius: 6px; border: 1px solid #cbd5e1;">
                                            <input type="radio" name="slipLayoutChoice" value="thermal" onchange="onSlipSettingChange()" style="margin-top: 2px; accent-color: #0284c7;">
                                            <div>
                                                <strong>สลิปความร้อน (Thermal 80mm)</strong>
                                                <div style="font-size: 10.5px; color: #64748b;">เครื่องพิมพ์ใบเสร็จความร้อนขนาดพกพา</div>
                                            </div>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <!-- Live Preview Column -->
                            <div class="mini-slip-preview-col" style="background: #f1f5f9; border-radius: 10px; padding: 14px; display: flex; flex-direction: column; align-items: center;">
                                <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 12px; color: #64748b; font-weight: 600;">
                                    <span><i class="far fa-eye" style="margin-right: 4px;"></i> ตัวอย่างก่อนพิมพ์ (Live Preview)</span>
                                    <span style="background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 12px; font-size: 11px;">ขนาดพกพา</span>
                                </div>
                                <div id="miniSlipPreviewArea" style="width: 100%; display: flex; justify-content: center; overflow-y: auto; max-height: 480px; padding: 4px 0;">
                                    <!-- Rendered Card -->
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="modal-footer" style="padding: 12px 20px; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #e2e8f0; background: #f8fafc; border-bottom-left-radius: 16px; border-bottom-right-radius: 16px;">
                        <button class="btn-cancel" onclick="closeMiniSlipModal()">ปิด</button>
                        <button class="btn-print-batch-slip" onclick="doPrintSingleSlip()" style="padding: 8px 18px; font-size: 13.5px;">
                            <i class="fas fa-print"></i> พิมพ์ใบนัดนี้
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    function onSlipSettingChange() {
        const timeSelect = document.getElementById('slipTimeSlot');
        const timeCustom = document.getElementById('slipTimeSlotCustom');
        if (timeSelect && timeCustom) {
            timeCustom.style.display = timeSelect.value === 'custom' ? 'block' : 'none';
        }

        const venueSelect = document.getElementById('slipVenue');
        const venueCustom = document.getElementById('slipVenueCustom');
        if (venueSelect && venueCustom) {
            venueCustom.style.display = venueSelect.value === 'custom' ? 'block' : 'none';
        }

        if (!window.CURRENT_MINI_SLIP_DATA) return;

        const options = getSlipModalOptions();
        const previewArea = document.getElementById('miniSlipPreviewArea');
        if (previewArea) {
            previewArea.innerHTML = renderMiniSlipHtml(window.CURRENT_MINI_SLIP_DATA, options);
        }
    }

    function getSlipModalOptions() {
        const timeSelect = document.getElementById('slipTimeSlot');
        const timeCustom = document.getElementById('slipTimeSlotCustom');
        const timeSlot = (timeSelect && timeSelect.value === 'custom' && timeCustom) 
            ? (timeCustom.value.trim() || '08:30 - 11:30 น.')
            : (timeSelect ? timeSelect.value : '08:30 - 11:30 น. (ช่วงเช้า)');

        const venueSelect = document.getElementById('slipVenue');
        const venueCustom = document.getElementById('slipVenueCustom');
        const venue = (venueSelect && venueSelect.value === 'custom' && venueCustom)
            ? (venueCustom.value.trim() || 'คลินิกเด็กดี')
            : (venueSelect ? venueSelect.value : 'คลินิกเด็กดี (Well Baby Clinic)');

        const phoneInput = document.getElementById('slipPhone');
        const phone = phoneInput ? phoneInput.value.trim() : '';

        const noteInput = document.getElementById('slipCustomNote');
        const note = noteInput ? noteInput.value.trim() : '';

        const layoutRadio = document.querySelector('input[name="slipLayoutChoice"]:checked');
        const layout = layoutRadio ? layoutRadio.value : 'a4';

        // วันนัดหมายใหม่ที่ระบุจากช่อง input date
        const dateInput = document.getElementById('slipNewApptDate');
        let newApptDate = '';
        if (dateInput && dateInput.value) {
            newApptDate = formatIsoDateToThai(dateInput.value);
        }

        const isFollowUp = !!(window.CURRENT_MINI_SLIP_DATA && window.CURRENT_MINI_SLIP_DATA.isMissed);

        // รวบรวมวัคซีนที่เลือกจาก Checkboxes + ช่องระบุเพิ่ม
        const selectedVacCodes = [];
        document.querySelectorAll('.slip-vac-chk:checked').forEach(chk => {
            if (chk.value) selectedVacCodes.push(chk.value.trim());
        });
        const customVacInp = document.getElementById('slipCustomVaccine');
        if (customVacInp && customVacInp.value.trim()) {
            customVacInp.value.split(',').map(s => s.trim()).filter(Boolean).forEach(v => {
                if (!selectedVacCodes.includes(v)) selectedVacCodes.push(v);
            });
        }

        const rawApptDateISO = (dateInput && dateInput.value) ? dateInput.value : '';

        return {
            timeSlot: timeSlot,
            venue: venue,
            phone: phone,
            note: note,
            layout: layout,
            newApptDate: newApptDate,
            rawApptDateISO: rawApptDateISO,
            selectedVacCodes: selectedVacCodes,
            isFollowUp: isFollowUp
        };
    }

    window.clearSlipVaccineChoices = function() {
        document.querySelectorAll('.slip-vac-chk').forEach(chk => { chk.checked = false; });
        const customVacInp = document.getElementById('slipCustomVaccine');
        if (customVacInp) customVacInp.value = '';
        onSlipSettingChange();
    };

    window.syncSlipVaccineCheckboxes = function(vacCodeStr) {
        const codes = String(vacCodeStr || '').split(',').map(s => s.trim()).filter(Boolean);
        const normSet = new Set(codes.map(c => c.toLowerCase().replace(/[-\s_.+]/g, '')));
        const matchedNorms = new Set();
        document.querySelectorAll('.slip-vac-chk').forEach(chk => {
            const valNorm = String(chk.value || '').toLowerCase().replace(/[-\s_.+]/g, '');
            const isMatch = normSet.has(valNorm) ||
                (valNorm === 'dtp1' && normSet.has('dtphbhib1')) ||
                (valNorm === 'dtp2' && normSet.has('dtphbhib2')) ||
                (valNorm === 'dtp3' && normSet.has('dtphbhib3'));
            chk.checked = isMatch;
            if (isMatch) matchedNorms.add(valNorm);
        });
        const leftovers = codes.filter(c => {
            const nc = c.toLowerCase().replace(/[-\s_.+]/g, '');
            if (matchedNorms.has(nc)) return false;
            if (nc === 'dtphbhib1' && matchedNorms.has('dtp1')) return false;
            if (nc === 'dtphbhib2' && matchedNorms.has('dtp2')) return false;
            if (nc === 'dtphbhib3' && matchedNorms.has('dtp3')) return false;
            return true;
        });
        const customVacInp = document.getElementById('slipCustomVaccine');
        if (customVacInp) customVacInp.value = leftovers.join(', ');
    };

    window.saveSlipsToAppointments = async function(slipsList, isoApptDate, overrideVacCodes) {
        if (!slipsList || slipsList.length === 0 || !isoApptDate) return;
        try {
            const apptsPayload = slipsList.map(slip => {
                const vCodes = (overrideVacCodes && overrideVacCodes.length > 0)
                    ? overrideVacCodes
                    : (slip.vacCode ? String(slip.vacCode).split(',').map(s => s.trim()).filter(Boolean) : []);
                const vCodeStr = vCodes.length > 0 ? vCodes.join(', ') : '-';
                const vNameStr = vCodes.length > 0
                    ? vCodes.map(c => (typeof lookupThaiVaccineName === 'function' ? lookupThaiVaccineName(c) : '') || c).join(', ')
                    : (slip.vacName || '-');
                return {
                    hcode: slip.hcode || (APP.currentUser ? APP.currentUser.hcode : '-'),
                    cid: slip.cid && slip.cid !== '-' ? slip.cid : '',
                    hn: slip.hn && slip.hn !== '-' ? slip.hn : '',
                    fullname: slip.fullname || '-',
                    dob: slip.dob && slip.dob !== '-' ? slip.dob : '',
                    house: slip.houseNumber && slip.houseNumber !== '-' ? slip.houseNumber : '-',
                    moo: slip.village && slip.village !== '-' ? slip.village : '0',
                    phone: slip.phone && slip.phone !== '-' ? slip.phone : '',
                    appointdate: isoApptDate,
                    vaccinecode: vCodeStr,
                    vaccinename: vNameStr
                };
            });
            const res = await callGAS('addAppointmentRecord', [apptsPayload]);
            if (res && res.success) {
                APP.apptAllRecords = null;
                APP.calendarRawAppts = null;
                if (typeof Swal !== 'undefined') {
                    Swal.fire({
                        toast: true,
                        position: 'top-end',
                        icon: 'success',
                        title: `บันทึกนัดหมายใหม่ลงเมนู "รายชื่อนัดวัคซีน" แล้ว (${apptsPayload.length} รายการ)`,
                        showConfirmButton: false,
                        timer: 3000
                    });
                }
            }
        } catch (err) {
            console.warn('saveSlipsToAppointments error:', err);
        }
    };

    window.openMiniSlipModalByRowIndex = function(rIdx) {
        ensureMiniSlipModal();
        const appts = APP.apptCurrentRendered || APP.apptAllRecords || [];
        const row = appts[rIdx];
        if (!row) {
            return Swal.fire('ผิดพลาด', 'ไม่พบข้อมูลนัดหมายแถวที่เลือก', 'error');
        }

        const slipData = parseApptRowToSlipData(row, APP.apptHeaders);
        window.CURRENT_MINI_SLIP_DATA = slipData;

        // ถ้ามีเบอร์โทรใน record แต่ slipPhone ว่าง ให้เติมอัตโนมัติ
        const phoneInput = document.getElementById('slipPhone');
        if (phoneInput && !phoneInput.value && slipData.phone && slipData.phone !== '-') {
            phoneInput.value = slipData.phone;
        }

        // จัดการฟิลด์วันนัดหมายใหม่
        const dateInput = document.getElementById('slipNewApptDate');
        const dateLabel = document.getElementById('slipApptDateLabel');
        const missedTag = document.getElementById('slipMissedTag');
        const oldDateNote = document.getElementById('slipOldDateNote');
        const modalHeader = document.getElementById('miniSlipModalHeader');
        const modalTitle = document.getElementById('miniSlipModalTitle');
        const modalSub = document.getElementById('miniSlipModalSubtitle');

        if (slipData.isMissed) {
            if (modalHeader) modalHeader.style.background = 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)';
            if (modalTitle) modalTitle.textContent = 'พิมพ์ใบนัดติดตามวัคซีน (เคสขาดนัด)';
            if (modalSub) modalSub.textContent = 'สำหรับเคสที่ไม่มาฉีดตามนัด สามารถระบุวันนัดใหม่ได้ด้านล่างก่อนสั่งพิมพ์';
            if (dateLabel) dateLabel.innerHTML = '<i class="far fa-calendar-alt" style="color: #dc2626; margin-right: 4px;"></i>วันนัดหมายใหม่ (เลื่อนนัดติดตาม)';
            if (missedTag) missedTag.style.display = 'inline-block';
            if (oldDateNote) {
                oldDateNote.style.display = 'block';
                oldDateNote.innerHTML = '<i class="fas fa-exclamation-triangle"></i> วันนัดเดิมที่ขาด: <strong>' + esc(slipData.apptDate) + '</strong> (โปรดระบุวันนัดใหม่ด้านบน)';
            }
            if (dateInput) {
                // สำหรับเคสขาดนัด ตั้งค่าเริ่มต้นเป็นวันพรุ่งนี้ (หรือวันนี้ถ้ายังต้องการ)
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                dateInput.value = tomorrow.toISOString().split('T')[0];
            }
        } else {
            if (modalHeader) modalHeader.style.background = 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)';
            if (modalTitle) modalTitle.textContent = 'พิมพ์ใบนัดวัคซีนขนาดพกพา (Printable Mini Slip)';
            if (modalSub) modalSub.textContent = 'สำหรับแนบในสมุดสีชมพู หรือพิมพ์ด้วยเครื่องพิมพ์สลิป/A4';
            if (dateLabel) dateLabel.innerHTML = '<i class="far fa-calendar-alt" style="color: #0284c7; margin-right: 4px;"></i>วันนัดหมาย';
            if (missedTag) missedTag.style.display = 'none';
            if (oldDateNote) oldDateNote.style.display = 'none';
            if (dateInput) {
                const iso = convertToIsoDate(slipData.apptDate);
                dateInput.value = iso || new Date().toISOString().split('T')[0];
            }
        }

        onSlipSettingChange();
        document.getElementById('miniSlipModal').classList.add('active');
    };

    window.openSlipForChildFromDetail = function(idOrHn) {
        Swal.close();
        ensureMiniSlipModal();

        // ค้นหาใน APP.apptAllRecords ก่อนว่ามีนัดหมายอยู่แล้วหรือไม่
        const appts = APP.apptAllRecords || [];
        const headers = APP.apptHeaders || [];
        const hnIdx = findColumnIndex(headers, ['HN', 'รหัส', 'hn']);
        const cidIdx = findColumnIndex(headers, ['CID', 'เลขบัตร', 'ID', 'id']);

        let foundRow = null;
        for (let i = 0; i < appts.length; i++) {
            const r = appts[i];
            const rHn = hnIdx !== -1 ? String(r[hnIdx]).trim() : '';
            const rCid = cidIdx !== -1 ? String(r[cidIdx]).trim() : '';
            if ((rHn && rHn === String(idOrHn).trim()) || (rCid && rCid === String(idOrHn).trim())) {
                foundRow = r;
                break;
            }
        }

        if (foundRow) {
            const slipData = parseApptRowToSlipData(foundRow, headers);
            window.CURRENT_MINI_SLIP_DATA = slipData;
        } else {
            // สร้าง Slip Data เบื้องต้นจาก child detail
            const facName = getFacilityDisplayName(APP.currentUser.hcode, 'คลินิกเด็กดี');
            window.CURRENT_MINI_SLIP_DATA = {
                hcode: APP.currentUser.hcode || '',
                facilityName: facName,
                hn: idOrHn,
                fullname: 'เด็ก (HN: ' + idOrHn + ')',
                dob: '-',
                age: '-',
                houseNumber: '-',
                village: '-',
                phone: '-',
                apptDate: 'ตามนัดหมายครั้งต่อไป',
                vacCode: 'วัคซีนตามเกณฑ์',
                vacName: '',
                cid: idOrHn
            };
        }

        if (typeof syncSlipVaccineCheckboxes === 'function' && window.CURRENT_MINI_SLIP_DATA) {
            syncSlipVaccineCheckboxes(window.CURRENT_MINI_SLIP_DATA.vacCode);
        }
        onSlipSettingChange();
        document.getElementById('miniSlipModal').classList.add('active');
    };

    window.closeMiniSlipModal = function() {
        const m = document.getElementById('miniSlipModal');
        if (m) m.classList.remove('active');
    };

    window.doPrintSingleSlip = async function() {
        if (!window.CURRENT_MINI_SLIP_DATA) return;
        const options = getSlipModalOptions();
        const saveChk = document.getElementById('slipSaveToApptChk');
        if (saveChk && saveChk.checked && options.rawApptDateISO) {
            await saveSlipsToAppointments([window.CURRENT_MINI_SLIP_DATA], options.rawApptDateISO, options.selectedVacCodes);
        }
        const slipHtml = renderMiniSlipHtml(window.CURRENT_MINI_SLIP_DATA, options);
        triggerPrintSlips([slipHtml], options.layout);
    };

    // ============================================================
    // BATCH PRINT MINI SLIPS (พิมพ์ใบนัดชุด)
    // ============================================================
    function ensureMiniBatchSlipModal() {
        if (document.getElementById('miniBatchSlipModal')) return;

        const defaultPhone = (APP.currentUser && APP.currentUser.phone && APP.currentUser.phone !== '-') ? APP.currentUser.phone : '';

        const modalHtml = `
            <div id="miniBatchSlipModal" class="modal" style="z-index: 9999;">
                <div class="modal-content" style="max-width: 900px; width: 95%; max-height: 90vh; display: flex; flex-direction: column;">
                    <div class="modal-header" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: white; border-top-left-radius: 16px; border-top-right-radius: 16px; padding: 14px 20px;">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <span style="background: rgba(255,255,255,0.2); width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 16px;">
                                <i class="fas fa-print"></i>
                            </span>
                            <div>
                                <h3 style="margin:0; font-size: 17px; color:#fff; font-weight: 600;">พิมพ์ใบนัดวัคซีนเป็นชุด (Batch Print Mini Slips)</h3>
                                <div style="font-size: 11.5px; color: rgba(255,255,255,0.85); font-weight: 400;">จัดพิมพ์ใบนัดขนาดพกพาพร้อมกันหลายรายการ (4 ใบต่อแผ่น A4 หรือสลิปความร้อน)</div>
                            </div>
                        </div>
                        <button class="modal-close" style="color:white; font-size:24px; opacity: 0.9;" onclick="closeMiniBatchSlipModal()">×</button>
                    </div>

                    <div class="modal-body" style="padding: 16px 20px; overflow-y: auto; flex: 1;">
                        <!-- Batch Settings Bar -->
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; margin-bottom: 14px;">
                            <div style="font-weight: 600; font-size: 13px; color: #1e293b; margin-bottom: 8px; display: flex; align-items: center; gap: 6px;">
                                <i class="fas fa-cog" style="color: #0284c7;"></i> ตั้งค่าที่ใช้ร่วมกันสำหรับใบนัดทั้งหมด
                            </div>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px;">
                                <!-- 1. เลือกวันนัด (กรองตามวันนัดเดิม) -->
                                <div>
                                    <label style="font-size: 11.5px; font-weight: 600; color: #0284c7; display: flex; align-items: center; gap: 4px;">
                                        <i class="far fa-calendar-alt"></i> เลือกวันนัด
                                    </label>
                                    <select id="batchDateFilterSelect" onchange="onBatchDateFilterChange()" style="width: 100%; padding: 6px 8px; border-radius: 6px; border: 1.5px solid #0284c7; font-family: 'Kanit'; font-size: 12px; font-weight: 500; background: #fff; color: #0369a1;">
                                        <option value="all">-- ทุกวันนัด --</option>
                                    </select>
                                </div>

                                <!-- 2. ระบุวันนัดใหม่ (พิมพ์ลงในใบนัด) -->
                                <div>
                                    <label style="font-size: 11.5px; font-weight: 600; color: #b91c1c; display: flex; align-items: center; justify-content: space-between;">
                                        <span><i class="fas fa-calendar-plus" style="color:#ef4444; margin-right:3px;"></i>ระบุวันนัดใหม่</span>
                                        <span id="batchNewDateClearBtn" onclick="clearBatchNewDate()" style="display:none; font-size:10px; color:#64748b; cursor:pointer; font-weight:normal; text-decoration:underline;">ล้าง</span>
                                    </label>
                                    <input type="date" id="batchNewApptDate" onchange="onBatchNewDateChange()" style="width: 100%; padding: 5px 8px; border-radius: 6px; border: 1.5px solid #ef4444; font-family: 'Kanit'; font-size: 12px; background: #fff;">
                                    <div id="batchNewDateHint" style="font-size: 10px; color: #64748b; margin-top: 2px;">(เว้นว่างไว้หากต้องการใช้วันนัดเดิม)</div>
                                </div>

                                <!-- 3. ช่วงเวลานัด -->
                                <div>
                                    <label style="font-size: 11.5px; font-weight: 600; color: #475569;">ช่วงเวลานัด</label>
                                    <select id="batchSlipTime" style="width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                        <option value="08:30 - 11:30 น. (ช่วงเช้า)">08:30 - 11:30 น. (ช่วงเช้า)</option>
                                        <option value="08:30 - 10:00 น. (คิวเช้า 1)">08:30 - 10:00 น. (คิวเช้า 1)</option>
                                        <option value="10:00 - 11:30 น. (คิวเช้า 2)">10:00 - 11:30 น. (คิวเช้า 2)</option>
                                        <option value="13:00 - 15:30 น. (ช่วงบ่าย)">13:00 - 15:30 น. (ช่วงบ่าย)</option>
                                    </select>
                                </div>

                                <!-- 4. สถานที่นัด -->
                                <div>
                                    <label style="font-size: 11.5px; font-weight: 600; color: #475569;">สถานที่นัด</label>
                                    <input type="text" id="batchSlipVenue" value="คลินิกเด็กดี (Well Baby Clinic)" style="width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                </div>

                                <!-- 5. เบอร์ติดต่อสถานพยาบาล -->
                                <div>
                                    <label style="font-size: 11.5px; font-weight: 600; color: #475569;">เบอร์ติดต่อสถานพยาบาล</label>
                                    <input type="text" id="batchSlipPhone" value="${esc(defaultPhone)}" placeholder="เบอร์โทรติดต่อเลื่อนนัด" style="width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                </div>

                                <!-- 6. รูปแบบกระดาษ -->
                                <div>
                                    <label style="font-size: 11.5px; font-weight: 600; color: #475569;">รูปแบบกระดาษ</label>
                                    <select id="batchSlipLayout" onchange="updateBatchSummary()" style="width: 100%; padding: 6px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: 'Kanit'; font-size: 12px;">
                                        <option value="a4" selected>กระดาษ A4 (6 คน/หน้า พร้อมเส้นตัด ✂)</option>
                                        <option value="thermal">สลิปความร้อน 80mm ต่อเนื่อง (Thermal Roll)</option>
                                    </select>
                                </div>
                            </div>

                            <!-- 7. เลือกวัคซีนที่จะนัดฉีด (สำหรับชุด) และบันทึกเข้าเมนูรายชื่อนัดวัคซีน -->
                            <div style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #cbd5e1; display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-start; justify-content: space-between;">
                                <div style="flex: 1; min-width: 260px;">
                                    <div style="font-size: 11.5px; font-weight: 600; color: #0369a1; margin-bottom: 4px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                        <span><i class="fas fa-syringe"></i> วัคซีนที่จะนัดฉีด:</span>
                                        <label style="font-weight: 500; color: #334155; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                                            <input type="radio" name="batchVacMode" value="auto" checked onchange="toggleBatchVacMode()" style="accent-color: #0284c7;"> ตามเข็มที่เด็กแต่ละคนขาด
                                        </label>
                                        <label style="font-weight: 500; color: #334155; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                                            <input type="radio" name="batchVacMode" value="custom" onchange="toggleBatchVacMode()" style="accent-color: #0284c7;"> เลือกกำหนดเองเหมือนกันทุกคน
                                        </label>
                                    </div>
                                    <div id="batchCustomVacBox" style="display: none; flex-wrap: wrap; gap: 4px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px;">
                                        ${['DTP1','DTP2','DTP3','DTP4','DTP5','OPV3','OPV4','OPV5','MMR1','MMR2','LJE1','LJE2','BCG','HBV1'].map(v => `
                                            <label style="display: inline-flex; align-items: center; gap: 3px; font-size: 11px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 2px 6px; cursor: pointer;">
                                                <input type="checkbox" class="batch-vac-chk" value="${v}" style="accent-color: #0284c7;"> ${v}
                                            </label>
                                        `).join('')}
                                    </div>
                                </div>
                                <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 7px 10px;">
                                    <label style="display: flex; align-items: center; gap: 6px; font-size: 11.5px; font-weight: 600; color: #065f46; cursor: pointer; margin: 0;">
                                        <input type="checkbox" id="batchSaveToApptChk" checked style="width: 15px; height: 15px; accent-color: #10b981; cursor: pointer;">
                                        <span>บันทึกเคสนัดหมายใหม่ลงเมนู "รายชื่อนัดวัคซีน" ด้วย</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <!-- Selection Header Bar -->
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <label style="display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 12.5px; cursor: pointer;">
                                    <input type="checkbox" id="batchSelectAll" checked onchange="toggleBatchSelectAll(this.checked)" style="width: 16px; height: 16px; accent-color: #0284c7;">
                                    เลือกทั้งหมด
                                </label>
                                <span id="batchSelectedCountBadge" style="background: #e0f2fe; color: #0369a1; padding: 2px 8px; border-radius: 12px; font-size: 11.5px; font-weight: 600;">
                                    เลือก 0 / 0 รายการ
                                </span>
                            </div>
                            <div id="batchPaperEstBadge" style="font-size: 12px; color: #475569; font-weight: 500;">
                                ใช้กระดาษ A4 ประมาณ 0 แผ่น
                            </div>
                        </div>

                        <!-- Selection Table -->
                        <div style="max-height: 360px; overflow-y: auto; border: 1px solid #e2e8f0; border-radius: 8px;">
                            <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;" id="batchSlipsTable">
                                <thead style="background: #f8fafc; position: sticky; top: 0; z-index: 1; border-bottom: 1px solid #e2e8f0;">
                                    <tr>
                                        <th style="padding: 7px 10px; width: 40px; text-align: center;">เลือก</th>
                                        <th style="padding: 7px 10px; text-align: left;">วันนัด</th>
                                        <th style="padding: 7px 10px; text-align: left;">HN</th>
                                        <th style="padding: 7px 10px; text-align: left;">ชื่อ-สกุล</th>
                                        <th style="padding: 7px 10px; text-align: left;">อายุ</th>
                                        <th style="padding: 7px 10px; text-align: left;">วัคซีน</th>
                                        <th style="padding: 7px 10px; text-align: left;">สถานพยาบาล</th>
                                    </tr>
                                </thead>
                                <tbody id="batchSlipsTbody">
                                    <!-- Rows populated dynamically -->
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="modal-footer" style="padding: 12px 20px; display: flex; justify-content: flex-end; gap: 10px; border-top: 1px solid #e2e8f0; background: #f8fafc; border-bottom-left-radius: 16px; border-bottom-right-radius: 16px;">
                        <button class="btn-cancel" onclick="closeMiniBatchSlipModal()">ปิด</button>
                        <button class="btn-print-batch-slip" id="batchPrintConfirmBtn" onclick="doPrintBatchSlips()" style="padding: 8px 18px; font-size: 13.5px;">
                            <i class="fas fa-print"></i> พิมพ์ใบนัดที่เลือก
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }

    window.openBatchPrintMiniSlipsModal = function(customList) {
        ensureMiniBatchSlipModal();
        let list = customList;
        if (!list) {
            list = (APP.apptCurrentRendered && APP.apptCurrentRendered.length > 0) ? APP.apptCurrentRendered : (APP.apptAllRecords || []);
        }

        if (!list || list.length === 0) {
            return Swal.fire('แจ้งเตือน', 'ไม่พบรายการนัดหมายสำหรับสั่งพิมพ์ใบนัด', 'info');
        }

        window.CURRENT_BATCH_SLIPS_DATA = list.map(item => {
            if (Array.isArray(item)) {
                return parseApptRowToSlipData(item, APP.apptHeaders);
            }
            return item;
        });

        // รวบรวมรายการวันนัดทั้งหมดและนับจำนวน
        const dateCountMap = {};
        window.CURRENT_BATCH_SLIPS_DATA.forEach(slip => {
            const d = (slip.apptDate && slip.apptDate !== '-') ? String(slip.apptDate).trim() : 'ไม่ระบุวันนัด';
            dateCountMap[d] = (dateCountMap[d] || 0) + 1;
        });

        // เติมตัวเลือกใน Dropdown "เลือกวันนัด"
        const dateSelect = document.getElementById('batchDateFilterSelect');
        if (dateSelect) {
            let optHtml = `<option value="all" selected>-- ทุกวันนัด (ทั้งหมด ${window.CURRENT_BATCH_SLIPS_DATA.length} คน) --</option>`;
            Object.keys(dateCountMap).forEach(d => {
                optHtml += `<option value="${esc(d)}">${esc(d)} (${dateCountMap[d]} คน)</option>`;
            });
            dateSelect.innerHTML = optHtml;
        }

        // รีเซ็ตช่อง "ระบุวันนัดใหม่"
        const newDateInp = document.getElementById('batchNewApptDate');
        if (newDateInp) newDateInp.value = '';
        const newDateClearBtn = document.getElementById('batchNewDateClearBtn');
        if (newDateClearBtn) newDateClearBtn.style.display = 'none';
        const newDateHint = document.getElementById('batchNewDateHint');
        if (newDateHint) newDateHint.textContent = '(เว้นว่างไว้หากต้องการใช้วันนัดเดิม)';

        const tbody = document.getElementById('batchSlipsTbody');
        if (!tbody) return;

        tbody.innerHTML = window.CURRENT_BATCH_SLIPS_DATA.map((slip, idx) => {
            const slipDate = (slip.apptDate && slip.apptDate !== '-') ? String(slip.apptDate).trim() : 'ไม่ระบุวันนัด';
            return `
                <tr style="border-bottom: 1px solid #f1f5f9; cursor: pointer;" data-date="${esc(slipDate)}" onclick="toggleBatchRowCheckbox(event, ${idx})">
                    <td style="padding: 6px 10px; text-align: center;" onclick="event.stopPropagation()">
                        <input type="checkbox" class="batch-slip-check" data-idx="${idx}" checked onchange="updateBatchSummary()" style="width: 15px; height: 15px; accent-color: #0284c7; cursor: pointer;">
                    </td>
                    <td class="batch-date-cell" style="padding: 6px 10px; white-space: nowrap;">
                        <span style="color: #0284c7; font-weight: 500;">${esc(slip.apptDate || '-')}</span>
                    </td>
                    <td style="padding: 6px 10px; font-family: monospace; font-weight: 600;">${esc(slip.hn || '-')}</td>
                    <td style="padding: 6px 10px; font-weight: 500; color: #0f172a;">${esc(slip.fullname || '-')}</td>
                    <td style="padding: 6px 10px; color: #64748b;">${esc(slip.age || '-')}</td>
                    <td style="padding: 6px 10px;"><span class="status-badge" style="background:#e0f2fe; color:#0284c7;">${esc(slip.vacCode || '-')}</span></td>
                    <td style="padding: 6px 10px; color: #475569; font-size: 11.5px;">${esc(slip.facilityName || '-')}</td>
                </tr>
            `;
        }).join('');

        const selectAllBox = document.getElementById('batchSelectAll');
        if (selectAllBox) selectAllBox.checked = true;

        updateBatchSummary();
        document.getElementById('miniBatchSlipModal').classList.add('active');
    };

    window.onBatchDateFilterChange = function() {
        const select = document.getElementById('batchDateFilterSelect');
        if (!select) return;

        const val = select.value;
        const rows = document.querySelectorAll('#batchSlipsTbody tr');
        rows.forEach(tr => {
            const rowDate = tr.getAttribute('data-date') || '';
            const chk = tr.querySelector('.batch-slip-check');
            if (val === 'all' || rowDate === val) {
                tr.style.display = '';
                if (chk) chk.checked = true;
            } else {
                tr.style.display = 'none';
                if (chk) chk.checked = false;
            }
        });

        const selectAllBox = document.getElementById('batchSelectAll');
        if (selectAllBox) selectAllBox.checked = true;
        updateBatchSummary();
    };

    window.clearBatchNewDate = function() {
        const inp = document.getElementById('batchNewApptDate');
        if (inp) inp.value = '';
        window.onBatchNewDateChange();
    };

    window.onBatchNewDateChange = function() {
        const inp = document.getElementById('batchNewApptDate');
        const clearBtn = document.getElementById('batchNewDateClearBtn');
        const hint = document.getElementById('batchNewDateHint');
        const val = inp ? inp.value : '';

        let thaiDate = '';
        if (val) {
            thaiDate = formatIsoDateToThai(val);
            if (clearBtn) clearBtn.style.display = 'inline';
            if (hint) hint.innerHTML = `<span style="color:#b91c1c; font-weight:600;"><i class="fas fa-check-circle"></i> จะพิมพ์วันนัดใหม่: ${esc(thaiDate)}</span>`;
        } else {
            if (clearBtn) clearBtn.style.display = 'none';
            if (hint) hint.textContent = '(เว้นว่างไว้หากต้องการใช้วันนัดเดิม)';
        }

        // อัปเดตคอลัมน์วันนัดในตารางตัวอย่างให้เห็นทันที
        const rows = document.querySelectorAll('#batchSlipsTbody tr');
        rows.forEach(tr => {
            const origDate = tr.getAttribute('data-date') || '-';
            const dateCell = tr.querySelector('.batch-date-cell');
            if (dateCell) {
                if (thaiDate) {
                    dateCell.innerHTML = `<span style="color:#b91c1c; font-weight:600;"><i class="fas fa-calendar-alt"></i> ${esc(thaiDate)}</span><div style="font-size:10px; color:#94a3b8;">(เดิม: ${esc(origDate)})</div>`;
                } else {
                    dateCell.innerHTML = `<span style="color:#0284c7; font-weight:500;">${esc(origDate)}</span>`;
                }
            }
        });

        updateBatchSummary();
    };

    window.toggleBatchRowCheckbox = function(e, idx) {
        if (e.target.tagName === 'INPUT') return;
        const chk = document.querySelector(`.batch-slip-check[data-idx="${idx}"]`);
        if (chk) {
            chk.checked = !chk.checked;
            updateBatchSummary();
        }
    };

    window.toggleBatchSelectAll = function(isChecked) {
        const checkboxes = document.querySelectorAll('.batch-slip-check');
        checkboxes.forEach(c => {
            const tr = c.closest('tr');
            if (!tr || tr.style.display !== 'none') {
                c.checked = isChecked;
            }
        });
        updateBatchSummary();
    };

    window.updateBatchSummary = function() {
        const checkboxes = Array.from(document.querySelectorAll('.batch-slip-check'));
        const visibleCheckboxes = checkboxes.filter(c => {
            const tr = c.closest('tr');
            return !tr || tr.style.display !== 'none';
        });

        let selectedCount = 0;
        visibleCheckboxes.forEach(c => { if (c.checked) selectedCount++; });

        const countBadge = document.getElementById('batchSelectedCountBadge');
        if (countBadge) {
            countBadge.textContent = 'เลือก ' + selectedCount + ' / ' + visibleCheckboxes.length + ' รายการ';
        }

        const layoutSelect = document.getElementById('batchSlipLayout');
        const layout = layoutSelect ? layoutSelect.value : 'a4';

        const estBadge = document.getElementById('batchPaperEstBadge');
        if (estBadge) {
            if (layout === 'a4') {
                const sheets = Math.ceil(selectedCount / 6);
                estBadge.innerHTML = `<i class="far fa-file-alt"></i> ใช้กระดาษ A4 ประมาณ <strong>${sheets}</strong> แผ่น (6 คน/หน้า)`;
            } else {
                estBadge.innerHTML = `<i class="fas fa-receipt"></i> ความยาวสลิปความร้อนประมาณ <strong>${selectedCount * 12}</strong> ซม.`;
            }
        }

        const confirmBtn = document.getElementById('batchPrintConfirmBtn');
        if (confirmBtn) {
            confirmBtn.disabled = (selectedCount === 0);
            confirmBtn.style.opacity = selectedCount === 0 ? '0.5' : '1';
        }
    };

    window.closeMiniBatchSlipModal = function() {
        const m = document.getElementById('miniBatchSlipModal');
        if (m) m.classList.remove('active');
    };

    window.toggleBatchVacMode = function() {
        const mode = document.querySelector('input[name="batchVacMode"]:checked');
        const box = document.getElementById('batchCustomVacBox');
        if (box) box.style.display = (mode && mode.value === 'custom') ? 'flex' : 'none';
    };

    window.doPrintBatchSlips = async function() {
        if (!window.CURRENT_BATCH_SLIPS_DATA || window.CURRENT_BATCH_SLIPS_DATA.length === 0) return;

        const checkboxes = document.querySelectorAll('.batch-slip-check');
        const selectedSlips = [];
        checkboxes.forEach(chk => {
            const tr = chk.closest('tr');
            if (chk.checked && (!tr || tr.style.display !== 'none')) {
                const idx = parseInt(chk.getAttribute('data-idx'));
                if (window.CURRENT_BATCH_SLIPS_DATA[idx]) {
                    selectedSlips.push(window.CURRENT_BATCH_SLIPS_DATA[idx]);
                }
            }
        });

        if (selectedSlips.length === 0) {
            return Swal.fire('แจ้งเตือน', 'กรุณาเลือกอย่างน้อย 1 รายการเพื่อพิมพ์', 'warning');
        }

        const timeSlot = document.getElementById('batchSlipTime') ? document.getElementById('batchSlipTime').value : '08:30 - 11:30 น. (ช่วงเช้า)';
        const venue = document.getElementById('batchSlipVenue') ? document.getElementById('batchSlipVenue').value.trim() : 'คลินิกเด็กดี';
        const phone = document.getElementById('batchSlipPhone') ? document.getElementById('batchSlipPhone').value.trim() : '';
        const layout = document.getElementById('batchSlipLayout') ? document.getElementById('batchSlipLayout').value : 'a4';

        const newDateInp = document.getElementById('batchNewApptDate');
        const rawNewDateISO = (newDateInp && newDateInp.value) ? newDateInp.value : '';
        let overrideDate = '';
        if (rawNewDateISO) {
            overrideDate = formatIsoDateToThai(rawNewDateISO);
        }

        // ตรวจสอบวัคซีนที่เลือกแบบกำหนดเอง
        const vacMode = document.querySelector('input[name="batchVacMode"]:checked');
        const selectedBatchVacs = [];
        if (vacMode && vacMode.value === 'custom') {
            document.querySelectorAll('.batch-vac-chk:checked').forEach(c => {
                if (c.value) selectedBatchVacs.push(c.value.trim());
            });
        }

        const saveChk = document.getElementById('batchSaveToApptChk');
        if (saveChk && saveChk.checked && rawNewDateISO) {
            await saveSlipsToAppointments(selectedSlips, rawNewDateISO, selectedBatchVacs);
        }

        const options = {
            timeSlot: timeSlot,
            venue: venue,
            phone: phone,
            note: '',
            layout: layout,
            newApptDate: overrideDate || '',
            selectedVacCodes: selectedBatchVacs,
            isFollowUp: !!overrideDate
        };

        const slipsHtmlArray = selectedSlips.map(slip => renderMiniSlipHtml(slip, options));
        closeMiniBatchSlipModal();
        triggerPrintSlips(slipsHtmlArray, layout);
    };

    function triggerPrintSlips(slipsHtmlArray, layoutMode) {
        let printArea = document.getElementById('miniSlipPrintArea');
        if (!printArea) {
            printArea = document.createElement('div');
            printArea.id = 'miniSlipPrintArea';
            printArea.className = 'mini-slip-print-area';
            document.body.appendChild(printArea);
        }

        let finalHtml = '';
        if (layoutMode === 'thermal') {
            finalHtml = '<div class="mini-slip-thermal-container">' + slipsHtmlArray.join('') + '</div>';
        } else {
            // A4 Multi-slip mode: 6 per page (2 columns x 3 rows)
            const pages = [];
            for (let i = 0; i < slipsHtmlArray.length; i += 6) {
                const pageSlips = slipsHtmlArray.slice(i, i + 6);
                const isLast = (i + 6 >= slipsHtmlArray.length);
                pages.push('<div class="mini-slip-a4-page ' + (isLast ? 'last-page' : '') + '">' + pageSlips.join('') + '</div>');
            }
            finalHtml = '<div class="mini-slip-a4-container">' + pages.join('') + '</div>';
        }

        printArea.innerHTML = finalHtml;
        document.body.classList.add('printing-slip');

        // Audit Log การพิมพ์ใบนัด
        logActivity('PRINT', 'print', `พิมพ์ใบนัดวัคซีนขนาดพกพา จำนวน ${slipsHtmlArray.length} ใบ (รูปแบบ: ${layoutMode})`);

        setTimeout(function() {
            window.print();
            setTimeout(function() {
                document.body.classList.remove('printing-slip');
                printArea.innerHTML = '';
            }, 800);
        }, 150);
    }

    // Calendar Hook-in Functions
    window.openSingleSlipFromCalendar = function(eventIndex, childIdx) {
        const events = APP.calendarRenderedEvents || [];
        const ev = events[eventIndex];
        if (!ev || !ev.extendedProps || !ev.extendedProps.childrenList) return;

        const c = ev.extendedProps.childrenList[childIdx];
        if (!c) return;

        Swal.close();
        ensureMiniSlipModal();

        let slipData = null;
        if (c.rawRow) {
            slipData = parseApptRowToSlipData(c.rawRow, APP.calendarHeaders);
        } else {
            slipData = {
                hcode: c.hcode || '',
                facilityName: ev.extendedProps.facilityName || 'คลินิกเด็กดี',
                hn: c.hn || '-',
                fullname: c.name || '-',
                dob: '-',
                age: '-',
                houseNumber: '-',
                village: '-',
                phone: '-',
                apptDate: ev.extendedProps.dateStr || '-',
                vacCode: c.vaccines ? c.vaccines.join(', ') : '',
                vacName: '',
                cid: '-'
            };
        }

        slipData.apptDate = ev.extendedProps.dateStr || slipData.apptDate;
        window.CURRENT_MINI_SLIP_DATA = slipData;

        onSlipSettingChange();
        document.getElementById('miniSlipModal').classList.add('active');
    };

    window.openBatchPrintFromCalendar = function(eventIndex) {
        const events = APP.calendarRenderedEvents || [];
        const ev = events[eventIndex];
        if (!ev || !ev.extendedProps || !ev.extendedProps.childrenList) return;

        Swal.close();

        const slipList = ev.extendedProps.childrenList.map(c => {
            if (c.rawRow) {
                const s = parseApptRowToSlipData(c.rawRow, APP.calendarHeaders);
                s.apptDate = ev.extendedProps.dateStr || s.apptDate;
                return s;
            }
            return {
                hcode: c.hcode || '',
                facilityName: ev.extendedProps.facilityName || 'คลินิกเด็กดี',
                hn: c.hn || '-',
                fullname: c.name || '-',
                dob: '-',
                age: '-',
                houseNumber: '-',
                village: '-',
                phone: '-',
                apptDate: ev.extendedProps.dateStr || '-',
                vacCode: c.vaccines ? c.vaccines.join(', ') : '',
                vacName: '',
                cid: '-'
            };
        });

        openBatchPrintMiniSlipsModal(slipList);
    };

    // ============================================================
    // DAILY WELL-BABY CLINIC MODE (BATCH VACCINATION)
    // ============================================================
    window.APP_CLINIC = {
        filtered: [],
        selectedSet: new Set()
    };

    function ensureClinicBatchModal() {
        if (document.getElementById('clinicBatchModal')) return;

        const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทุกสถานพยาบาล --');

        const isSpecialOfficer = (APP.currentUser.role === 'เจ้าหน้าที่' && (APP.currentUser.hcode === '00860' || APP.currentUser.hcode === '11390'));
        const showFacilityFilter = (APP.currentUser.role === 'Admin_Ampur' || isSpecialOfficer);

        document.body.insertAdjacentHTML('beforeend', `
            <div id="clinicBatchModal" class="modal" style="z-index: 9999;">
                <div class="modal-content" style="max-width: 950px; width: 95%; max-height: 90vh; display: flex; flex-direction: column;">
                    <div class="modal-header" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border-top-left-radius: 16px; border-top-right-radius: 16px; padding: 16px 22px;">
                        <div style="display:flex; align-items:center; gap:10px;">
                            <span style="background: rgba(255,255,255,0.2); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px;">
                                <i class="fas fa-syringe"></i>
                            </span>
                            <div>
                                <h3 style="margin:0; font-size: 18px; color:#fff; font-weight: 600;">โหมดคลินิกเด็กดีประจำวัน</h3>
                                <div style="font-size: 12px; color: rgba(255,255,255,0.85); font-weight: 400;">บันทึกการรับวัคซีนสำหรับเด็กที่มารับบริการพร้อมกันในรอบคลินิก</div>
                            </div>
                        </div>
                        <button class="modal-close" style="color:white; font-size:24px; opacity: 0.9;" onclick="closeClinicBatchModal()">×</button>
                    </div>

                    <div class="modal-body" style="padding: 20px; overflow-y: auto; flex: 1;">
                        <!-- Filter Bar inside Modal -->
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 18px; display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end;">
                            <div class="form-group" style="margin-bottom:0; min-width: 170px;">
                                <label style="font-size: 12px; font-weight: 600; color: #475569;"><i class="fas fa-calendar-check" style="color:#10b981;"></i> วันที่ฉีดวัคซีนจริง</label>
                                <input type="date" id="cb_vac_date" style="padding: 7px 10px; font-size: 13px;">
                            </div>

                            <div class="form-group" style="margin-bottom:0; min-width: 170px;">
                                <label style="font-size: 12px; font-weight: 600; color: #475569;"><i class="fas fa-calendar-day" style="color:#0284c7;"></i> กรองตามวันนัด</label>
                                <input type="date" id="cb_appt_date" onchange="filterClinicChildren()" style="padding: 7px 10px; font-size: 13px;">
                            </div>

                            ${showFacilityFilter ? `
                            <div class="form-group" style="margin-bottom:0; min-width: 180px;">
                                <label style="font-size: 12px; font-weight: 600; color: #475569;"><i class="fas fa-hospital" style="color:#0284c7;"></i> สถานพยาบาล</label>
                                <select id="cb_facility" onchange="filterClinicChildren()" style="padding: 7px 10px; font-size: 13px;">
                                    ${facilityOptions}
                                </select>
                            </div>` : ''}

                            <div class="form-group" style="margin-bottom:0; flex: 1; min-width: 200px;">
                                <label style="font-size: 12px; font-weight: 600; color: #475569;"><i class="fas fa-search"></i> ค้นหาด่วน (HN / ชื่อเด็ก)</label>
                                <input type="text" id="cb_search" placeholder="พิมพ์ชื่อหรือ HN..." oninput="filterClinicChildren()" style="padding: 7px 10px; font-size: 13px;">
                            </div>

                            <button type="button" class="btn-reset" onclick="resetClinicFilters()" style="padding: 8px 12px; font-size: 13px; height: 38px;">
                                <i class="fas fa-undo"></i> แสดงทั้งหมด
                            </button>
                        </div>

                        <!-- Summary selection strip -->
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding: 0 4px; flex-wrap: wrap; gap: 8px;">
                            <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; font-weight: 600; color: #1e293b;">
                                <input type="checkbox" id="cb_select_all" onchange="toggleSelectAllClinic(this.checked)" style="width: 18px; height: 18px; cursor: pointer; accent-color: #10b981;">
                                <span>เลือกทั้งหมด (<span id="cb_visible_count">0</span> คน)</span>
                            </label>

                            <div style="font-size: 13px; color: #475569;">
                                เลือกแล้ว: <span id="cb_selected_badge" style="background:#ecfdf5; color:#047857; font-weight:700; padding:3px 10px; border-radius:12px; border:1px solid #a7f3d0; font-size:14px;">0</span> คน
                            </div>
                        </div>

                        <!-- Table of Children -->
                        <div style="border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; max-height: 380px; overflow-y: auto; background: #fff;">
                            <table class="clinic-table">
                                <thead>
                                    <tr>
                                        <th style="width: 45px; text-align: center;">เลือก</th>
                                        <th>HN</th>
                                        <th>ชื่อ-สกุล</th>
                                        <th>อายุ</th>
                                        <th>หมู่ที่</th>
                                        <th>วันที่นัด</th>
                                        <th>วัคซีนที่นัด</th>
                                        <th>เบอร์โทร</th>
                                    </tr>
                                </thead>
                                <tbody id="cb_tbody">
                                    <tr><td colspan="8" style="text-align:center; padding: 40px; color:#94a3b8;"><i class="fas fa-spinner fa-spin"></i> กำลังโหลดข้อมูล...</td></tr>
                                </tbody>
                            </table>
                        </div>

                        <!-- Provider and Remarks -->
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px;">
                            <div class="form-group" style="margin-bottom:0;">
                                <label style="font-size: 12px; font-weight: 600; color: #475569;">ผู้บันทึก / เจ้าหน้าที่ผู้ให้บริการ</label>
                                <input type="text" id="cb_provider" value="${esc(APP.currentUser.fullname || APP.currentUser.username)}" style="padding: 8px 12px; font-size: 13px;">
                            </div>
                            <div class="form-group" style="margin-bottom:0;">
                                <label style="font-size: 12px; font-weight: 600; color: #475569;">หมายเหตุ (ถ้ามี)</label>
                                <input type="text" id="cb_remarks" placeholder="เช่น รอบคลินิกเด็กดีประจำสัปดาห์" style="padding: 8px 12px; font-size: 13px;">
                            </div>
                        </div>
                    </div>

                    <div class="modal-footer" style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 14px 22px; display: flex; justify-content: space-between; align-items: center; border-bottom-left-radius: 16px; border-bottom-right-radius: 16px;">
                        <button class="btn-cancel" onclick="closeClinicBatchModal()" style="padding: 9px 18px; font-size: 13px;">ปิด</button>
                        <button class="btn-clinic-mode" id="cb_btn_submit" onclick="submitClinicBatch()" style="padding: 10px 24px; font-size: 14px;">
                            <i class="fas fa-check-double"></i> บันทึกการฉีดวัคซีน (<span id="cb_btn_count">0</span> คน)
                        </button>
                    </div>
                </div>
            </div>
        `);
    }

    async function openClinicBatchModal() {
        ensureClinicBatchModal();

        const todayIso = new Date().toISOString().slice(0, 10);
        document.getElementById('cb_vac_date').value = todayIso;
        document.getElementById('cb_appt_date').value = todayIso;
        document.getElementById('cb_search').value = '';
        if (document.getElementById('cb_facility')) {
            document.getElementById('cb_facility').value = 'ทั้งหมด';
        }
        document.getElementById('cb_provider').value = APP.currentUser.fullname || APP.currentUser.username;
        document.getElementById('cb_remarks').value = '';

        window.APP_CLINIC.selectedSet.clear();

        document.getElementById('clinicBatchModal').classList.add('active');

        // Check if appointments data is loaded
        if (!APP.apptAllRecords || APP.apptAllRecords.length === 0) {
            document.getElementById('cb_tbody').innerHTML = '<tr><td colspan="8" style="text-align:center; padding: 40px; color:#94a3b8;"><i class="fas fa-spinner fa-spin"></i> กำลังดึงรายชื่อนัดหมาย...</td></tr>';
            const filters = {
                userRole: APP.currentUser.role,
                userHcode: APP.currentUser.hcode,
                userSubdistrict: APP.currentUser.subdistrict,
                userVillage: APP.currentUser.village
            };
            try {
                const res = await callGAS('getAppointments', [filters]);
                if (res.success) {
                    APP.apptHeaders = res.headers || [];
                    APP.apptAllRecords = res.appointments || [];
                }
            } catch (e) {
                console.error(e);
            }
        }

        filterClinicChildren();
    }

    function closeClinicBatchModal() {
        const m = document.getElementById('clinicBatchModal');
        if (m) m.classList.remove('active');
    }

    function resetClinicFilters() {
        document.getElementById('cb_appt_date').value = '';
        document.getElementById('cb_search').value = '';
        if (document.getElementById('cb_facility')) {
            document.getElementById('cb_facility').value = 'ทั้งหมด';
        }
        filterClinicChildren();
    }

    function filterClinicChildren() {
        const headers = APP.apptHeaders || [];
        const rawAppts = APP.apptAllRecords || [];

        const hcodeIdx = findColumnIndex(headers, ['hcode', 'รหัสสถานพยาบาล', 'สถานพยาบาล'], 0);
        const idIdx = findColumnIndex(headers, ['ID', 'id', 'CID', 'cid']);
        const hnIdx = findColumnIndex(headers, ['HN', 'รหัส', 'hn'], 2);
        const nameIdx = findColumnIndex(headers, ['ชื่อ-สกุล', 'ชื่อ', 'ChildName', 'fullname'], 3);
        const dobIdx = findColumnIndex(headers, ['ว/ด/ปเกิด', 'วันเกิด', 'DOB'], 4);
        const ageIdx = findColumnIndex(headers, ['อายุ', 'Age'], 5);
        const vilIdx = findColumnIndex(headers, ['หมู่ที่', 'หมู่'], 7);
        const phoneIdx = findColumnIndex(headers, ['โทรศัพท์', 'เบอร์โทร', 'phone'], 8);
        const dateIdx = findColumnIndex(headers, ['วันที่นัด', 'วันนัด', 'วันที่', 'นัดครั้งต่อไป'], 9);
        const vacIdx = findColumnIndex(headers, ['รหัสวัคซีน', 'วัคซีน', 'vaccine'], 10);

        const filterApptDate = document.getElementById('cb_appt_date') ? document.getElementById('cb_appt_date').value : '';
        const filterFac = document.getElementById('cb_facility') ? document.getElementById('cb_facility').value : 'ทั้งหมด';
        const filterSearch = document.getElementById('cb_search') ? document.getElementById('cb_search').value.trim().toLowerCase() : '';

        let thaiApptDate = '';
        if (filterApptDate) {
            const d = new Date(filterApptDate);
            if (!isNaN(d.getTime())) {
                const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
                thaiApptDate = d.getDate() + ' ' + thaiMonths[d.getMonth()] + ' ' + (d.getFullYear() + 543);
            }
        }

        const isSpecialOfficer = (APP.currentUser.role === 'เจ้าหน้าที่' && (APP.currentUser.hcode === '00860' || APP.currentUser.hcode === '11390'));

        let filtered = rawAppts.filter(function(row) {
            const rowHcode = hcodeIdx !== -1 ? row[hcodeIdx] : '';
            if (APP.currentUser.role !== 'Admin_Ampur' && !isSpecialOfficer && hcodeIdx >= 0) {
                if (rowHcode !== APP.currentUser.hcode) return false;
            }
            if (filterFac !== 'ทั้งหมด' && hcodeIdx >= 0 && rowHcode !== filterFac) {
                return false;
            }

            if (thaiApptDate && dateIdx >= 0) {
                const rDate = row[dateIdx] ? row[dateIdx].toString().trim() : '';
                if (!rDate.includes(thaiApptDate)) return false;
            }

            if (filterSearch) {
                const rHn = (hnIdx !== -1 && row[hnIdx]) ? row[hnIdx].toString().toLowerCase() : '';
                const rName = (nameIdx !== -1 && row[nameIdx]) ? row[nameIdx].toString().toLowerCase() : '';
                if (!rHn.includes(filterSearch) && !rName.includes(filterSearch)) return false;
            }

            return true;
        });

        window.APP_CLINIC.filtered = filtered.map(function(row, idx) {
            const hn = (hnIdx !== -1 && row[hnIdx]) ? row[hnIdx].toString().trim() : '';
            const id = (idIdx !== -1 && row[idIdx]) ? row[idIdx].toString().trim() : '';
            const fullname = (nameIdx !== -1 && row[nameIdx]) ? row[nameIdx].toString().trim() : '';
            const age = (ageIdx !== -1 && row[ageIdx]) ? row[ageIdx].toString().trim() : '-';
            const village = (vilIdx !== -1 && row[vilIdx]) ? row[vilIdx].toString().trim() : '-';
            const dateStr = (dateIdx !== -1 && row[dateIdx]) ? row[dateIdx].toString().trim() : '-';
            const vacRaw = (vacIdx !== -1 && row[vacIdx]) ? row[vacIdx].toString().trim() : '';
            const phone = (phoneIdx !== -1 && row[phoneIdx]) ? row[phoneIdx].toString().trim() : '';
            const hcode = (hcodeIdx !== -1 && row[hcodeIdx]) ? row[hcodeIdx].toString().trim() : '';
            
            const vacList = vacRaw ? vacRaw.split(',').map(v => v.trim()).filter(Boolean) : [];
            const uid = hn ? ('hn_' + hn) : (id ? ('id_' + id) : ('row_' + idx));

            return {
                uid: uid,
                hn: hn,
                id: id,
                fullname: fullname,
                age: age,
                village: village,
                dateStr: dateStr,
                vaccines: vacList,
                phone: phone,
                hcode: hcode
            };
        });

        renderClinicTable();
    }

    function renderClinicTable() {
        const list = window.APP_CLINIC.filtered || [];
        const tbody = document.getElementById('cb_tbody');
        if (!tbody) return;

        document.getElementById('cb_visible_count').textContent = list.length;

        if (list.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:35px; color:#94a3b8;"><i class="fas fa-inbox fa-2x" style="margin-bottom:8px; opacity:0.5;"></i><br>ไม่พบนัดหมายตามเงื่อนไขที่เลือก (ลองกดปุ่ม "แสดงทั้งหมด" หรือเลือกวันนัดอื่น)</td></tr>';
            updateClinicSelectedCount();
            return;
        }

        tbody.innerHTML = list.map(function(item) {
            const isChecked = window.APP_CLINIC.selectedSet.has(item.uid) ? 'checked' : '';
            const cleanPhone = (item.phone && item.phone !== '-') ? item.phone.replace(/[^0-9+]/g, '') : '';
            const phoneBtn = cleanPhone ? `<a href="tel:${cleanPhone}" class="btn-call-pill" title="โทร ${esc(item.phone)}"><i class="fas fa-phone-alt"></i> ${esc(item.phone)}</a>` : '-';
            
            const vacBadges = item.vaccines.length > 0 ? 
                item.vaccines.map(v => `<span class="clinic-vac-badge">${esc(v)}</span>`).join('') : '<span style="color:#94a3b8;">-</span>';

            return `
                <tr style="cursor:pointer;" onclick="toggleClinicRow(event, '${esc(item.uid)}')">
                    <td style="text-align:center;" onclick="event.stopPropagation()">
                        <input type="checkbox" class="cb-row-check" data-uid="${esc(item.uid)}" ${isChecked} onchange="onClinicCheckChange('${esc(item.uid)}', this.checked)" style="width:17px; height:17px; cursor:pointer; accent-color:#10b981;">
                    </td>
                    <td style="font-family:monospace; font-weight:600; color:#334155;">${esc(item.hn || '-')}</td>
                    <td style="font-weight:500; color:#0f172a;">${esc(item.fullname)}</td>
                    <td>${esc(item.age)}</td>
                    <td>${esc(item.village)}</td>
                    <td style="white-space:nowrap; color:#64748b; font-size:12px;">${esc(item.dateStr)}</td>
                    <td>${vacBadges}</td>
                    <td onclick="event.stopPropagation()">${phoneBtn}</td>
                </tr>
            `;
        }).join('');

        updateClinicSelectedCount();
    }

    function toggleClinicRow(e, uid) {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'A' || e.target.tagName === 'I') return;
        const isSelected = window.APP_CLINIC.selectedSet.has(uid);
        onClinicCheckChange(uid, !isSelected);
        const chk = document.querySelector(`.cb-row-check[data-uid="${uid}"]`);
        if (chk) chk.checked = !isSelected;
    }

    function onClinicCheckChange(uid, isChecked) {
        if (isChecked) {
            window.APP_CLINIC.selectedSet.add(uid);
        } else {
            window.APP_CLINIC.selectedSet.delete(uid);
        }
        updateClinicSelectedCount();
    }

    function toggleSelectAllClinic(checked) {
        const list = window.APP_CLINIC.filtered || [];
        list.forEach(function(item) {
            if (checked) window.APP_CLINIC.selectedSet.add(item.uid);
            else window.APP_CLINIC.selectedSet.delete(item.uid);
        });
        document.querySelectorAll('.cb-row-check').forEach(function(cb) {
            cb.checked = checked;
        });
        updateClinicSelectedCount();
    }

    function updateClinicSelectedCount() {
        const count = window.APP_CLINIC.selectedSet.size;
        const visibleTotal = (window.APP_CLINIC.filtered || []).length;
        
        const badge = document.getElementById('cb_selected_badge');
        if (badge) badge.textContent = count;
        
        const btnCount = document.getElementById('cb_btn_count');
        if (btnCount) btnCount.textContent = count;

        const selectAllCb = document.getElementById('cb_select_all');
        if (selectAllCb) {
            selectAllCb.checked = (visibleTotal > 0 && count >= visibleTotal);
        }
    }

    async function submitClinicBatch() {
        const selectedUids = window.APP_CLINIC.selectedSet;
        if (selectedUids.size === 0) {
            return Swal.fire('แจ้งเตือน', 'กรุณาเลือกเด็กอย่างน้อย 1 คนที่มารับวัคซีน', 'warning');
        }

        const allList = window.APP_CLINIC.filtered || [];
        const selectedRecords = allList.filter(item => selectedUids.has(item.uid));

        const vacDateVal = document.getElementById('cb_vac_date').value || new Date().toISOString().slice(0, 10);
        const provider = (document.getElementById('cb_provider') ? document.getElementById('cb_provider').value.trim() : '') || APP.currentUser.fullname || APP.currentUser.username;
        const remarks = document.getElementById('cb_remarks') ? document.getElementById('cb_remarks').value.trim() : '';

        const dObj = new Date(vacDateVal + 'T00:00:00');
        const thaiDateStr = !isNaN(dObj.getTime()) ? formatThaiDate(dObj, false) : vacDateVal;

        const confirm = await Swal.fire({
            title: 'ยืนยันบันทึกการฉีดวัคซีน',
            html: `
                <div style="text-align:left; font-family:Kanit; font-size:14px; line-height:1.6;">
                    <p>คุณต้องการบันทึกการรับวัคซีนสำหรับเด็กที่เลือกจำนวน <strong style="color:#059669; font-size:16px;">${selectedRecords.length}</strong> คน</p>
                    <p><strong>วันที่ฉีด:</strong> <span style="color:#2563eb;">${thaiDateStr}</span></p>
                    <p><strong>ผู้บันทึก:</strong> ${esc(provider)}</p>
                    <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px; margin-top:12px; font-size:12px; color:#166534;">
                        <i class="fas fa-info-circle"></i> ระบบจะอัปเดตประวัติวัคซีนในฐานข้อมูล และปรับสถานะนัดหมายให้อัตโนมัติ
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#10b981',
            confirmButtonText: '<i class="fas fa-check"></i> ยืนยันบันทึก',
            cancelButtonText: 'ยกเลิก'
        });

        if (!confirm.isConfirmed) return;

        showLoading('กำลังบันทึกข้อมูลคลินิกเด็กดี...');
        try {
            const payload = {
                records: selectedRecords,
                vaccineDate: vacDateVal,
                reporter: provider,
                remarks: remarks,
                userRole: APP.currentUser.role,
                userHcode: APP.currentUser.hcode
            };

            const res = await callGAS('batchRecordVaccination', [payload]);
            hideLoading();

            if (res.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: res.message,
                    timer: 2000,
                    showConfirmButton: false
                });

                closeClinicBatchModal();
                doLoadAppointments();
                logActivity('EDIT', 'clinic', `บันทึกรับวัคซีนคลินิกเด็กดี (${selectedRecords.length} คน) วันที่ ${vacDateVal}`);
            } else {
                Swal.fire('ผิดพลาด', res.message, 'error');
            }
        } catch (e) {
            hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error');
        }
    }

    // ============================================================
    // CALENDAR PAGE
    // ============================================================

    async function loadCalendarPage() {
        let page = document.getElementById('calendarPage');
        page.classList.add('active');
        showLoading('กำลังโหลดปฏิทิน...');

        try {
            const filters = {
                userRole: APP.currentUser.role,
                userHcode: APP.currentUser.hcode,
                userSubdistrict: APP.currentUser.subdistrict,
                userVillage: APP.currentUser.village
            };
            
            
            // [แก้ไขแล้ว] เรียกข้อมูลทีละขั้นตอน (Sequential)
            const fRes = await callGAS('getFacilityMap', []);
            const apptRes = await callGAS('getAppointments', [filters]); 
            
            APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});
            hideLoading();

            const canManage = (isAdminAmpurUser() || isAdminHOSUser() || APP.currentUser.role === 'เจ้าหน้าที่');
            
            const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทั้งหมด --');

            let facilityFilterHtml = '';
            const isSpecialOfficer = isSpecialOfficerUser();
            if (isAdminAmpurUser() || isSpecialOfficer) {
                facilityFilterHtml = `<div class="filter-group" style="max-width: 250px;"><label>สถานพยาบาล</label><select id="calFacilityFilter" onchange="renderCalendarEvents()">${facilityOptions}</select></div>`;
            }
            
            let html = '<div class="page-title"><i class="fas fa-calendar-check"></i> ปฏิทินนัดวัคซีน</div>';
            
            html += '<div class="filter-bar">';
            if (facilityFilterHtml) html += facilityFilterHtml;
            if (canManage) {
                let tgBtnHtml = '';
                if (isAdminAmpurUser()) {
                    tgBtnHtml = '<button class="btn-telegram-notify" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color:#fff; border:none; padding:8px 16px; border-radius:8px; font-weight:500; font-family:\'Kanit\',sans-serif; cursor:pointer; display:inline-flex; align-items:center; gap:8px; margin-right:8px; box-shadow:0 2px 4px rgba(2,132,199,0.25);" onclick="sendTomorrowApptsToTelegram()"><i class="fab fa-telegram-plane" style="font-size:16px;"></i> ส่ง Telegram นัดหมายพรุ่งนี้</button>';
                }
                html += '<div class="filter-actions" style="margin-left: auto;">' + tgBtnHtml + '<button class="btn-add" onclick="openAddApptModal()"><i class="fas fa-plus"></i> เพิ่มนัดหมายใหม่</button></div>';
            }
            html += '</div>';
            
            html += '<div class="chart-card" style="padding: 20px;"><div id="calendarContainer"></div></div>';
            page.innerHTML = html;

            APP.calendarRawAppts = apptRes.success ? apptRes.appointments : [];
            APP.calendarHeaders = apptRes.success ? apptRes.headers : [];
            
            renderCalendarEvents();
            ensureApptManageModal();

        } catch (e) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(e.message) + '</div>';
        }
    }

    function renderCalendarEvents() {
        const appts = APP.calendarRawAppts || [];
        const headers = APP.calendarHeaders || [];
        
        const hcodeIdx = headers.findIndex(h => h && (h.toString().toLowerCase() === 'hcode' || h.toString().includes('รหัสสถานพยาบาล')));
        const dateIdx = headers.findIndex(h => h && h.toString().includes('วัน'));
        const nameIdx = headers.findIndex(h => h && h.toString().includes('ชื่อ'));
        const hnIdx = headers.findIndex(h => h && (h.toString().toUpperCase().includes('HN') || h.toString().includes('รหัส')));
        const vacCodeIdx = headers.findIndex(h => h && (h.toString().includes('รหัสวัคซีน') || h.toString().toLowerCase().includes('vaccinecode') || h.toString().toLowerCase().includes('vaccode') || h.toString().includes('รหัสวัคชีน')));
        const vacNameIdx = headers.findIndex(h => h && h.toString().includes('ชื่อวัคชีน'));
        const anyVacIdx  = headers.findIndex(h => h && h.toString().includes('วัคชีน'));
        const apptDateIdx = headers.findIndex(h => h && (h.toString().toLowerCase() === 'appointdate' || h.toString().toLowerCase() === 'date'));

        const facilityFilterEl = document.getElementById('calFacilityFilter');
        const selectedFacility = facilityFilterEl ? facilityFilterEl.value : 'ทั้งหมด';

        let mergedEvents = {};
        let totalMatchedChildren = 0;

        appts.forEach(function(a) {
            let hcode = hcodeIdx !== -1 ? a[hcodeIdx] : '';

            const isSpecialOfficer = isSpecialOfficerUser();
            if (!isAdminAmpurUser() && !isSpecialOfficer && hcodeIdx !== -1) {
                if (hcode !== APP.currentUser.hcode) return;
            }

            if (selectedFacility !== 'ทั้งหมด' && hcodeIdx !== -1) {
                const normHcode = String(hcode).replace(/^0+/, '');
                const normSel = String(selectedFacility).replace(/^0+/, '');
                if (normHcode !== normSel) return;
            }

            let dStr = (dateIdx !== -1 && a[dateIdx]) ? a[dateIdx].toString().trim() : '';

            // [ISO format YYYY-MM-DD or fallback]
            let isoDate = '';
            if (apptDateIdx !== -1 && a[apptDateIdx]) {
                const rawIso = String(a[apptDateIdx]).trim();
                if (/^\d{4}-\d{2}-\d{2}/.test(rawIso)) {
                    isoDate = rawIso.slice(0, 10);
                }
            }
            if (!isoDate && dStr && dStr !== '-') {
                isoDate = parseThaiDateToISO(dStr);
            }
            if (!isoDate) return;

            let name = (nameIdx !== -1 && a[nameIdx]) ? a[nameIdx].toString().trim() : '';
            let hn = (hnIdx !== -1 && a[hnIdx]) ? a[hnIdx].toString().trim() : '';

            // [Extract vaccine name or code]
            let vac = '';
            if (vacCodeIdx !== -1 && a[vacCodeIdx] && String(a[vacCodeIdx]).trim() !== '-' && !String(a[vacCodeIdx]).includes('ไม่ระบุ')) {
                vac = String(a[vacCodeIdx]).trim();
            }
            if ((!vac || vac === '-') && vacNameIdx !== -1 && a[vacNameIdx] && String(a[vacNameIdx]).trim() !== '-' && !String(a[vacNameIdx]).includes('ไม่ระบุ')) {
                vac = String(a[vacNameIdx]).trim();
            }
            if ((!vac || vac === '-') && anyVacIdx !== -1 && a[anyVacIdx] && String(a[anyVacIdx]).trim() !== '-' && !String(a[anyVacIdx]).includes('ไม่ระบุ')) {
                vac = String(a[anyVacIdx]).trim();
            }
            if ((!vac || vac === '-') && typeof a === 'object' && a !== null) {
                vac = String(a.vaccinecode || a.vaccine_code || a.vaccode || a.vaccine || a.vaccinename || '').trim();
            }
            if (vac === '-' || vac === 'ไม่ระบุวัคซีน' || vac === 'ไม่ระบุ' || vac === 'null' || vac === 'undefined') vac = '';
            if (!vac && Array.isArray(a)) {
                for (let cell of a) {
                    if (typeof cell === 'string') {
                        const cs = cell.trim();
                        if (cs && cs !== '-' && cs !== 'ไม่ระบุวัคซีน' && cs !== 'ไม่ระบุ' &&
                            /^(BCG|HBV|DTP|OPV|IPV|JE|J12|MMR|Rota|LAJE|WPV|HPV|dT|Flu|COVID)/i.test(cs)) {
                            vac = cs;
                            break;
                        }
                    }
                }
            }

            let key = isoDate + '_' + hcode;

            if (!mergedEvents[key]) {
                mergedEvents[key] = {
                    isoDate: isoDate,
                    dateStr: dStr || (window.formatThaiDate ? window.formatThaiDate(isoDate) : isoDate),
                    hcode: hcode,
                    vaccines: [],
                    children: {} 
                };
            }
            if (vac && !mergedEvents[key].vaccines.includes(vac)) {
                mergedEvents[key].vaccines.push(vac);
            }
            
            let childKey = (hn || '') + '_' + (name || '');
            if (childKey !== '_') {
                if (!mergedEvents[key].children[childKey]) {
                    mergedEvents[key].children[childKey] = {
                        hn: hn,
                        name: name,
                        vaccines: [],
                        rawRow: a,
                        hcode: hcode,
                        dateStr: dStr || (window.formatThaiDate ? window.formatThaiDate(isoDate) : isoDate)
                    };
                    totalMatchedChildren++;
                }
                if (vac && !mergedEvents[key].children[childKey].vaccines.includes(vac)) {
                    mergedEvents[key].children[childKey].vaccines.push(vac);
                }
            }
        });

        const colors = ['#0284c7', '#28c76f', '#ff9f43', '#ea5455', '#17a2b8', '#9c27b0', '#e83e8c', '#fd7e14'];

        let events = Object.values(mergedEvents).map(function(item, index) {
            let facilityName = getFacilityDisplayName(item.hcode, 'ไม่ระบุสถานพยาบาล');
            let count = Object.keys(item.children).length;
            let childrenList = Object.values(item.children);
            let vacList = item.vaccines && item.vaccines.length > 0 ? item.vaccines : [];
            let vacSummary = vacList.length > 0 ? ': ' + vacList.join(', ') : '';

            // [Title: Facility (X persons: Vaccines)]
            let eventTitle = facilityName + ' (' + count + ' คน' + vacSummary + ')';

            return {
                title: eventTitle,
                start: item.isoDate,
                allDay: true,
                extendedProps: {
                    eventIndex: index,
                    facilityName: facilityName,
                    dateStr: item.dateStr,
                    count: count,
                    vaccinesSummary: vacList.join(', '),
                    childrenList: childrenList
                },
                backgroundColor: colors[index % colors.length], 
                borderColor: 'transparent'
            };
        });

        APP.calendarRenderedEvents = events;

        const calendarEl = document.getElementById('calendarContainer');
        if (!calendarEl) return;
        
        calendarEl.innerHTML = ''; 

        // [Group months for Quick-Jump and stats]
        const monthsWithEvents = {};
        events.forEach(ev => {
            const ym = ev.start.slice(0, 7); // "YYYY-MM"
            if (!monthsWithEvents[ym]) {
                monthsWithEvents[ym] = { ym: ym, count: 0, firstDate: ev.start };
            }
            monthsWithEvents[ym].count += (ev.extendedProps ? ev.extendedProps.count : 1);
        });
        const sortedYm = Object.keys(monthsWithEvents).sort();

        // [Calculate initialDate]
        const todayIso = new Date().toISOString().slice(0, 10);
        const currentYm = todayIso.slice(0, 7);
        let initialCalendarDate = todayIso;
        if (!monthsWithEvents[currentYm] && sortedYm.length > 0) {
            const nextUpcoming = sortedYm.find(ym => ym >= currentYm);
            initialCalendarDate = nextUpcoming ? (nextUpcoming + '-01') : (sortedYm[0] + '-01');
        }

        calendarEl.innerHTML = '';
        const canManage = (APP.currentUser.role === 'Admin_Ampur' || APP.currentUser.role === 'Admin_HOS' || APP.currentUser.role === 'เจ้าหน้าที่');
        const calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            initialDate: initialCalendarDate,
            locale: 'th',
            buttonText: { today: 'วันนี้', month: 'เดือน', week: 'สัปดาห์', day: 'วัน' },
            events: events,
            height: 'auto',
            eventClick: function(info) {
                showCalendarEventDetail(info.event.extendedProps, canManage);
            },
            eventDidMount: function(info) {
                let children = info.event.extendedProps.childrenList;
                
                let tooltipText = "รายชื่อนัดหมาย:\n";

                children.forEach(c => {
                    const vList = (c.vaccines || []).filter(v => v && v !== 'ไม่ระบุวัคซีน' && v !== 'ไม่ระบุ' && v !== '-');
                    let vac = vList.length > 0 ? vList.join(', ') : '';
                    let vacPart = vac ? ' (' + vac + ')' : '';
                    tooltipText += `\u2022 ${c.name}${vacPart}\n`;
                });
                
                info.el.setAttribute('title', tooltipText);
                info.el.style.cursor = 'pointer';
            }
        });
        calendar.render();
        APP.calendarInstance = calendar;
    }

    window.jumpCalendarTo = function(isoDate) {
        if (APP && APP.calendarInstance) {
            APP.calendarInstance.gotoDate(isoDate);
        }
    };

    function showCalendarEventDetail(props, canManage) {
        let childRows = props.childrenList.map((c, cIdx) => {
            const vList = (c.vaccines || []).filter(v => v && v !== 'ไม่ระบุวัคซีน' && v !== 'ไม่ระบุ' && v !== '-');
            let vacStr = vList.length > 0 ? vList.join(', ') : '-';
            return '<div style="font-size:13px; padding: 10px 0; border-bottom: 1px solid #e2e8f0; display:flex; justify-content:space-between; align-items:center; gap:10px;">' +
                    '<div style="flex:1;">' +
                    '<div style="font-weight:600; color:#1e293b; font-size:14px;">' +
                    '<i class="fas fa-child" style="color:#6366f1; margin-right:6px;"></i>' + esc(c.name) + 
                    ' <span style="font-weight:normal; font-size:12px; color:#64748b;">(HN: ' + esc(c.hn || '-') + ')</span>' +
                    '</div>' +
                    '<div style="margin-top:5px; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">' +
                    '<span style="font-size:12px; color:#475569; font-weight:600;">วัคชีนที่นัด:</span> ' +
                    '<span style="color:#0369a1; background:#e0f2fe; border:1px solid #bae6fd; padding:2px 8px; border-radius:6px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:4px;">' +
                    '<i class="fas fa-syringe" style="font-size:11px;"></i> ' + esc(vacStr) + '</span>' +
                    '</div>' +
                    '</div>' +
                    '<button class="action-btn" style="color:#0284c7; background:#e0f2fe; padding:6px 12px; border-radius:6px; font-size:12px; white-space:nowrap; border:none; cursor:pointer;" title="พิมพ์ใบนัดเด็กคนนี้" onclick="openSingleSlipFromCalendar(' + props.eventIndex + ', ' + cIdx + ')"><i class="fas fa-print"></i> พิมพ์ใบนัด</button>' +
                    '</div>';
        }).join('');

        let vacSummaryHtml = props.vaccinesSummary ? '<p style="margin:4px 0 0 0; font-size: 13px; color:#0369a1;"><i class="fas fa-syringe"></i> <strong>วัคชีนทั้งหมดในวันนี้:</strong> ' + esc(props.vaccinesSummary) + '</p>' : '';

        let html = '<div style="text-align:left; font-family: Kanit;">' +
                    '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: 12px; flex-wrap:wrap; gap:8px;">' +
                    '<div>' +
                    '<p style="margin:0; font-size: 15px; color:#1e293b;"><strong>วันที่นัด:</strong> ' + esc(props.dateStr) + '</p>' +
                    vacSummaryHtml +
                    '</div>' +
                    '<button class="btn-print-batch-slip" style="padding:6px 14px; font-size:12px;" onclick="openBatchPrintFromCalendar(' + props.eventIndex + ')"><i class="fas fa-print"></i> พิมพ์ทุกคน (' + props.count + ' คน)</button>' +
                    '</div>' +
                    '<div style="background: #f8fafc; padding: 12px 16px; border-radius: 8px; border: 1px solid #e2e8f0; max-height: 280px; overflow-y: auto;">' +
                    childRows +
                    '</div>' +
                    '<p style="font-size: 12px; color: #888; margin-top: 15px;">* หากต้องการลบหรือแก้ไขนัดหมาย กรุณาทำที่หน้า "รายชื่อนัดวัคชีน"</p>' +
                    '</div>';
        
        Swal.fire({
            title: props.facilityName + ' (รวม ' + props.count + ' คน)',
            html: html,
            icon: 'info',
            showConfirmButton: true,
            confirmButtonText: 'ปิด',
            confirmButtonColor: '#0284c7',
            width: 540
        });
    }
    // ============================================================
    // ส่งแจ้งเตือนนัดหมายวันพรุ่งนี้เข้า Telegram (Admin_Ampur เท่านั้น)
    // ============================================================
    async function sendTomorrowApptsToTelegram() {
        if (!isAdminAmpurUser()) {
            return Swal.fire('ไม่มีสิทธิ์', 'ฟังก์ชันนี้อนุญาตเฉพาะผู้ดูแลระบบอำเภอ (Admin_Ampur)', 'warning');
        }

        const now = new Date();
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const y = tomorrow.getFullYear();
        const m = String(tomorrow.getMonth() + 1).padStart(2, '0');
        const d = String(tomorrow.getDate()).padStart(2, '0');
        const defaultDateIso = `${y}-${m}-${d}`;

        const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

        showLoading('กำลังโหลดข้อมูลนัดหมาย...');
        let rawList = [];
        try {
            if (typeof fetchAllFromTable === 'function' && supabaseClient) {
                rawList = await fetchAllFromTable('appoint', '*');
            } else {
                const res = await callGAS('getAppointments', [{}]);
                rawList = (res && res.appointments) ? res.appointments : [];
            }
        } catch (e) {
            console.warn('Fallback to calendarRawAppts:', e);
            rawList = APP.calendarRawAppts || [];
        }
        hideLoading();

        const generateSummary = (isoDate) => {
            const parts = isoDate.split('-');
            const dt = new Date(+parts[0], +parts[1] - 1, +parts[2]);
            const thaiDate = `${dt.getDate()} ${thaiMonths[dt.getMonth()]} ${dt.getFullYear() + 543}`;

            const facilityGroups = {};
            let totalCount = 0;

            rawList.forEach(a => {
                let rowHcode = '';
                let rowIso = '';
                let childKey = '';

                if (Array.isArray(a)) {
                    rowHcode = String(a[0] || '').trim();
                    const dStr = a[9] ? String(a[9]).trim() : '';
                    const isoCol = a[12] ? String(a[12]).trim().slice(0, 10) : '';
                    rowIso = isoCol || (typeof parseThaiDateToISO === 'function' ? parseThaiDateToISO(dStr) : '');
                    childKey = String(a[2] || a[1] || a[3] || Math.random()).trim();
                } else if (typeof a === 'object' && a !== null) {
                    rowHcode = String(a.hcode || '').trim();
                    const rawD = String(a.appointdate || a.date || a['วันนัด'] || '').trim();
                    rowIso = rawD.slice(0, 10);
                    if (!/^\d{4}-\d{2}-\d{2}/.test(rowIso) && typeof parseThaiDateToISO === 'function') {
                        rowIso = parseThaiDateToISO(rawD);
                    }
                    childKey = String(a.HN || a.hn || a.CID || a.cid || a.fullname || Math.random()).trim();
                }

                if (rowIso === isoDate && rowHcode) {
                    const normHc = rowHcode.replace(/^0+/, '');
                    if (!facilityGroups[normHc]) facilityGroups[normHc] = new Set();
                    facilityGroups[normHc].add(childKey);
                }
            });

            const sortedHcodes = Object.keys(facilityGroups).sort((a,b) => a.localeCompare(b, undefined, {numeric:true}));
            let msg = '';
            if (sortedHcodes.length === 0) {
                msg = `🔔 <b>แจ้งเตือนนัดหมายวัคซีน</b>\n📅 วันพรุ่งนี้: <b>${thaiDate}</b>\n✅ <b>ไม่มีคิวนัดหมายรับวัคซีนในระบบ</b>\n🔗 https://ruslan1648631.github.io/vccthepha/`;
            } else {
                msg = `🔔 <b>แจ้งเตือนเตรียมความพร้อมรับวัคซีน</b>\n📅 สำหรับ: <b>${thaiDate}</b>\n\n<b>📌 ยอดผู้รับบริการแบ่งตาม รพ.สต.</b>\n`;
                sortedHcodes.forEach(hc => {
                    const count = facilityGroups[hc].size;
                    totalCount += count;
                    const facName = getFacilityDisplayName(hc);
                    msg += `🏥 ${facName}: <b>${count}</b> ราย\n`;
                });
                msg += `\n📊 <b>รวมทั้งสิ้น: ${totalCount} ราย</b>\n🔗 https://ruslan1648631.github.io/vccthepha/`;
            }

            return { thaiDate, totalCount, msg, hasData: sortedHcodes.length > 0 };
        };

        const initialSummary = generateSummary(defaultDateIso);

        const result = await Swal.fire({
            title: '<i class="fab fa-telegram" style="color:#0284c7;"></i> ส่ง Telegram นัดหมาย',
            html: `
                <div style="text-align:left; font-family:'Kanit',sans-serif; font-size:14px;">
                    <div style="margin-bottom:12px;">
                        <label style="font-weight:600; display:block; margin-bottom:4px; color:#334155;">เลือกวันที่ต้องการส่งแจ้งเตือน:</label>
                        <input type="date" id="tgApptDate" value="${defaultDateIso}" 
                               style="width:100%; padding:8px 12px; border:1px solid #cbd5e1; border-radius:8px; font-family:'Kanit',sans-serif; font-size:14px; box-sizing:border-box;">
                    </div>
                    <div style="background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; padding:12px; margin-bottom:12px;">
                        <div style="font-weight:600; color:#0369a1; margin-bottom:6px;"><i class="fas fa-eye"></i> ตัวอย่างข้อความที่จะส่ง:</div>
                        <pre id="tgMsgPreview" style="background:#fff; border:1px solid #e2e8f0; border-radius:6px; padding:10px; font-family:'Kanit',sans-serif; font-size:12px; white-space:pre-wrap; max-height:180px; overflow-y:auto; margin:0; color:#1e293b;"></pre>
                    </div>
                    <div style="font-size:12px; color:#64748b; text-align:center;">
                        * ข้อความจะถูกส่งไปยังกลุ่ม Telegram เครือข่ายสุขภาพอำเภอเทพาโดยตรง
                    </div>
                </div>
            `,
            didOpen: () => {
                const dateInput = document.getElementById('tgApptDate');
                const previewEl = document.getElementById('tgMsgPreview');
                const updatePreview = () => {
                    const s = generateSummary(dateInput.value || defaultDateIso);
                    previewEl.innerHTML = s.msg;
                };
                dateInput.addEventListener('change', updatePreview);
                updatePreview();
            },
            showCancelButton: true,
            confirmButtonText: '<i class="fab fa-telegram-plane"></i> ยืนยันส่ง Telegram',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#0284c7',
            preConfirm: () => {
                const dateVal = document.getElementById('tgApptDate').value || defaultDateIso;
                return generateSummary(dateVal);
            }
        });

        if (!result.isConfirmed || !result.value) return;

        showLoading('กำลังส่งข้อความเข้า Telegram...');
        try {
            const botToken = '8758808567:AAFoP_pRaWcZkWILgPTlHFYXwpwZP2OW1B4';
            const chatId = '-5333140982';
            const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: result.value.msg,
                    parse_mode: 'HTML',
                    disable_web_page_preview: true
                })
            });

            const resJson = await res.json();
            hideLoading();

            if (resJson && resJson.ok) {
                if (typeof logActivity === 'function') {
                    logActivity('TELEGRAM', 'notify', `ส่งแจ้งเตือนนัดหมาย (${result.value.thaiDate}) เข้า Telegram ยอดรวม ${result.value.totalCount} ราย`);
                }
                Swal.fire({
                    icon: 'success',
                    title: 'ส่ง Telegram สำเร็จ!',
                    text: `ส่งข้อความแจ้งเตือนนัดหมาย (${result.value.thaiDate}) เรียบร้อยแล้ว`,
                    timer: 2500,
                    showConfirmButton: false
                });
            } else {
                console.error('Telegram API error:', resJson);
                Swal.fire('เกิดข้อผิดพลาด', (resJson && resJson.description) || 'ไม่สามารถส่งข้อความได้', 'error');
            }
        } catch (err) {
            hideLoading();
            console.error('Send Telegram error:', err);
            Swal.fire('ส่งไม่สำเร็จ', 'ไม่สามารถเชื่อมต่อกับ Telegram API ได้: ' + err.message, 'error');
        }
    }
    window.sendTomorrowApptsToTelegram = sendTomorrowApptsToTelegram;

    function parseThaiDateToISO(thaiDateStr) {
        if (!thaiDateStr && thaiDateStr !== 0) return null;

        // 0. รองรับ Excel serial number (เช่น 46034 ซึ่งคือ 2026-01-12)
        if (typeof thaiDateStr === 'number' || (typeof thaiDateStr === 'string' && /^\d{5}$/.test(thaiDateStr.trim()))) {
            const num = Number(thaiDateStr);
            if (num >= 25569 && num <= 80000) { // อยู่ระหว่างปี 1970 ถึง 2119
                const epoch = new Date(Date.UTC(1899, 11, 30));
                const d = new Date(epoch.getTime() + Math.round(num) * 86400000);
                const y = d.getUTCFullYear();
                const m = d.getUTCMonth() + 1;
                const day = d.getUTCDate();
                return y + '-' + String(m).padStart(2, '0') + '-' + String(day).padStart(2, '0');
            }
        }

        // 1. กรณีเป็น Date object
        if (thaiDateStr instanceof Date) {
            if (isNaN(thaiDateStr.getTime())) return null;
            const adjusted = new Date(thaiDateStr.getTime() + 5 * 60 * 1000);
            let y = adjusted.getFullYear();
            let m = adjusted.getMonth() + 1;
            let d = adjusted.getDate();
            if (y > 2400) y -= 543;
            return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        }

        const s = String(thaiDateStr).trim();
        if (!s || s === '-' || s === '0' || s === 'undefined' || s === 'null') return null;

        // 2. รูปแบบ ISO: YYYY-MM-DD หรือ YYYY/MM/DD
        const isoM = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
        if (isoM) {
            let y = parseInt(isoM[1], 10);
            let m = parseInt(isoM[2], 10);
            let d = parseInt(isoM[3], 10);
            if (y > 2400) y -= 543;
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            }
        }

        // 3. รูปแบบ 8 หลักติดกัน: YYYYMMDD เช่น 20260112 หรือ 25690112
        const ymd8 = s.match(/^(\d{4})(\d{2})(\d{2})$/);
        if (ymd8) {
            let y = parseInt(ymd8[1], 10);
            let m = parseInt(ymd8[2], 10);
            let d = parseInt(ymd8[3], 10);
            if (y > 2400) y -= 543;
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            }
        }

        // 4. รูปแบบ DD/MM/YYYY หรือ DD-MM-YYYY (มาตรฐานไทย วัน/เดือน/ปี)
        const ddmmyyyy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
        if (ddmmyyyy) {
            let p1 = parseInt(ddmmyyyy[1], 10);
            let p2 = parseInt(ddmmyyyy[2], 10);
            let y = parseInt(ddmmyyyy[3], 10);
            if (y < 100) y += 2000;
            if (y > 2400) y -= 543;

            let d = p1;
            let m = p2;
            // กรณี US format: ถ้า p2 > 12 และ p1 <= 12 แสดงว่า p2 คือวัน, p1 คือเดือน (MM/DD/YYYY)
            if (p2 > 12 && p1 <= 12) {
                m = p1;
                d = p2;
            }
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            }
        }

        // 5. รูปแบบข้อความภาษาไทย เช่น "9 ธ.ค. 2569" หรือ "12 มกราคม 2569"
        const thaiMonths = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.', 
                            'มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
        let parts = s.split(/\s+/);
        if (parts.length >= 3) {
            let d = parseInt(parts[0], 10);
            let mStr = parts[1];
            let y = parseInt(parts[2], 10);
            let mIdx = thaiMonths.findIndex(tm => tm === mStr);
            if (mIdx !== -1) {
                let m = (mIdx % 12) + 1;
                if (y > 2400) y -= 543;
                if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
                    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
                }
            }
        }

        // 6. JS Date parse fallback
        const parsed = new Date(s);
        if (!isNaN(parsed.getTime())) {
            let y = parsed.getFullYear();
            if (y > 2400) y -= 543;
            let m = parsed.getMonth() + 1;
            let d = parsed.getDate();
            if (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1900 && y <= 2100) {
                return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
            }
        }

        return null;
    }
    window.parseThaiDateToISO = parseThaiDateToISO;

    function ensureApptManageModal() {
        if (document.getElementById('manageApptModal')) return;
        document.body.insertAdjacentHTML('beforeend',
            '<div id="manageApptModal" class="modal">' +
            '<div class="modal-content">' +
            '<div class="modal-header"><h3>เพิ่มนัดหมายวัคซีน</h3><button class="modal-close" onclick="closeApptManageModal()">×</button></div>' +
            '<div class="modal-body">' +
            '<div class="form-row">' +
            '<div class="form-group"><label>HN</label><input type="text" id="ma_hn"></div>' +
            '<div class="form-group"><label class="form-label-req">ชื่อ-สกุล</label><input type="text" id="ma_name"></div>' +
            '</div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label class="form-label-req">วันที่นัด</label><input type="date" id="ma_date"></div>' +
            '<div class="form-group"><label class="form-label-req">วัคซีน</label><input type="text" id="ma_vaccine" placeholder="เช่น DTP4, OPV4"></div>' +
            '</div>' +
            '<div class="form-row">' +
            '<div class="form-group"><label>หมู่ที่</label><input type="text" id="ma_village"></div>' +
            '<div class="form-group"><label>บ้านเลขที่</label><input type="text" id="ma_house"></div>' +
            '</div>' +
            '</div>' +
            '<div class="modal-footer"><button class="btn-cancel" onclick="closeApptManageModal()">ยกเลิก</button><button class="btn-save" onclick="saveNewAppt()">บันทึกนัดหมาย</button></div>' +
            '</div></div>');
    }

    function openAddApptModal() {
        document.getElementById('ma_hn').value = '';
        document.getElementById('ma_name').value = '';
        document.getElementById('ma_date').value = '';
        document.getElementById('ma_vaccine').value = '';
        document.getElementById('ma_village').value = '';
        document.getElementById('ma_house').value = '';
        document.getElementById('manageApptModal').classList.add('active');
    }

    function closeApptManageModal() {
        const m = document.getElementById('manageApptModal');
        if (m) m.classList.remove('active');
    }

    async function saveNewAppt() {
        const data = {
            hn: document.getElementById('ma_hn').value.trim(),
            name: document.getElementById('ma_name').value.trim(),
            date: document.getElementById('ma_date').value,
            vaccine: document.getElementById('ma_vaccine').value.trim(),
            village: document.getElementById('ma_village').value.trim(),
            house: document.getElementById('ma_house').value.trim()
        };

        if (!data.name || !data.date || !data.vaccine) {
            return Swal.fire('แจ้งเตือน', 'กรุณากรอก ชื่อ, วันที่นัด และวัคซีน ให้ครบถ้วน', 'warning');
        }

        const d = new Date(data.date);
        const thaiMonths = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
        data.thaiDate = `${d.getDate()} ${thaiMonths[d.getMonth()]} ${d.getFullYear() + 543}`;

        showLoading('กำลังบันทึก...');
        try {
            const res = await callGAS('addAppointmentRecord', [data]);
            hideLoading();
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'สำเร็จ', timer: 1500, showConfirmButton: false });
                closeApptManageModal();
                loadCalendarPage();
            } else Swal.fire('ผิดพลาด', res.message, 'error');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    }

    async function deleteApptRecord(hn, dateStr) {
        const r = await Swal.fire({
            title: 'ยืนยันการลบ',
            text: 'คุณต้องการลบนัดหมายนี้ใช่หรือไม่?',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#dc3545',
            confirmButtonText: 'ลบ',
            cancelButtonText: 'ยกเลิก'
        });
        if (!r.isConfirmed) return;

        showLoading('กำลังลบ...');
        try {
            const res = await callGAS('deleteAppointmentRecord', [hn, dateStr]);
            hideLoading();
            if (res.success) {
                Swal.fire({ icon: 'success', title: 'ลบสำเร็จ', timer: 1500, showConfirmButton: false });
                loadCalendarPage();
            } else Swal.fire('ผิดพลาด', res.message, 'error');
        } catch (e) { hideLoading(); Swal.fire('ผิดพลาด', e.message, 'error'); }
    }

