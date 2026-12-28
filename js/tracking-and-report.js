    // ============================================================
    // OFFICER TRACKING PAGE
    // ============================================================

    async function loadOfficerTrackingPage() {
        let page = document.getElementById('officerTrackingPage');
        if (!page) {
            page = document.createElement('div');
            page.id = 'officerTrackingPage';
            page.className = 'page';
            document.getElementById('contentArea').appendChild(page);
        }
        page.classList.add('active');

        showLoading('กำลังโหลดแบบฟอร์มติดตามวัคซีน...');

        try {
            const userRoleNorm = String((APP.currentUser && APP.currentUser.role) || '').toLowerCase().trim();
            const isAdminAmpur = (userRoleNorm === 'admin_ampur' || userRoleNorm === 'admin');
            const currentUserHcode = (APP.currentUser && APP.currentUser.hcode) ? String(APP.currentUser.hcode).trim() : '';

            // ดึง Facility Map และ Vaccine Catalog
            const fRes = await callGAS('getFacilityMap', []);
            if (fRes && fRes.success) {
                APP.facilityMap = updateFacilityMap(fRes.map || {});
            }
            const vaccineResult = await callGAS('getVaccineCatalog', []);
            APP.vaccineCatalog = vaccineResult.success ? vaccineResult.catalog : [];

            // กำหนดสถานพยาบาลเป้าหมาย (สำหรับกรองหมู่ที่เฉพาะสถานพยาบาลที่ล็อกอิน)
            let targetHcode = currentUserHcode;
            let facilitySelectorHtml = '';

            if (isAdminAmpur) {
                // สำหรับ Admin_Ampur ให้มี Dropdown เลือกสถานพยาบาล
                const facList = [];
                if (APP.facilityMap) {
                    Object.keys(APP.facilityMap).forEach(k => {
                        const fac = APP.facilityMap[k];
                        if (fac && fac.name && !fac.name.includes('สสอ.') && !fac.name.includes('สำนักงานสาธารณสุขอำเภอ')) {
                            facList.push({ code: k, name: fac.name });
                        }
                    });
                }
                if (facList.length > 0 && (!targetHcode || targetHcode === '00860' || targetHcode === '860')) {
                    targetHcode = facList[0].code;
                }

                let facOpts = '';
                facList.forEach(f => {
                    const sel = (f.code === targetHcode) ? 'selected' : '';
                    facOpts += '<option value="' + esc(f.code) + '" ' + sel + '>' + esc(f.name) + ' (' + esc(f.code) + ')</option>';
                });

                facilitySelectorHtml = `
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label style="font-weight:600; color:#1e293b;"><i class="fas fa-hospital" style="color:#0284c7;"></i> สถานพยาบาล <span class="required">*</span></label>
                        <select id="officerFacility" onchange="officerOnFacilityChange()" style="width:100%; padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px; font-weight:500;">
                            ${facOpts}
                        </select>
                        <small style="color:#64748b; font-size:12px; margin-top:3px; display:block;">เลือกสถานพยาบาลเพื่อแสดงหมู่บ้านเฉพาะของหน่วยบริการนั้น</small>
                    </div>
                `;
            } else {
                // สำหรับเจ้าหน้าที่ รพ.สต. ล็อกอิน แสดงชื่อสถานพยาบาลที่ปฏิบัติงาน
                const facName = (APP.currentUser && APP.currentUser.hospital) 
                    ? APP.currentUser.hospital 
                    : (typeof getFacilityDisplayName === 'function' ? getFacilityDisplayName(targetHcode) : ('รพ.สต. รหัส ' + targetHcode));

                facilitySelectorHtml = `
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label style="font-weight:600; color:#1e293b;"><i class="fas fa-hospital" style="color:#0284c7;"></i> สถานพยาบาลที่ปฏิบัติงาน</label>
                        <div style="padding:9px 14px; background:#f0f9ff; border:1px solid #bae6fd; border-radius:8px; font-weight:600; color:#0369a1; font-size:14px; display:flex; align-items:center; gap:8px;">
                            <i class="fas fa-check-circle" style="color:#0284c7;"></i>
                            <span>${esc(facName)} (${esc(targetHcode || '-')})</span>
                        </div>
                        <input type="hidden" id="officerFacility" value="${esc(targetHcode)}">
                    </div>
                `;
            }

            // ดึงหมู่บ้านเฉพาะของสถานพยาบาลเป้าหมาย
            const villages = await getOfficerVillagesForFacility(targetHcode);
            hideLoading();

            let villageOptions = villages.map(function(v) {
                const selected = (APP.currentUser.village && APP.currentUser.village !== '-' && (APP.currentUser.village === v.name || APP.currentUser.village === v.no)) ? 'selected' : '';
                return '<option value="' + esc(v.name) + '" ' + selected + '>' + esc(v.name) + '</option>';
            }).join('');

            let vaccineOptions = '<option value="">-- เลือกวัคซีน --</option>';
            vaccineOptions += APP.vaccineCatalog.map(function(v) {
                return '<option value="' + esc(v.code) + '">' + esc(v.name) + '</option>';
            }).join('');

            page.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
                    <div class="page-title" style="margin-bottom:0;"><i class="fas fa-clipboard-list" style="color:#0284c7;"></i> แบบฟอร์มติดตามวัคซีนเด็ก</div>
                    <button type="button" class="btn" style="background:#f0f9ff; color:#0284c7; border:1.5px solid #bae6fd; border-radius:8px; font-size:13px; font-weight:600; padding:6px 14px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 1px 3px rgba(2,132,199,0.15);" onclick="navigateTo('foundChildReport')">
                        <i class="fas fa-search-plus"></i> ค้นหาและเพิ่มเด็กที่พบ (ข้ามเขต/นอกรายชื่อ)
                    </button>
                </div>
                <div class="tracking-form-container">
                    <div class="tracking-card" style="border-top:4px solid #0284c7; box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                        <h3><i class="fas fa-child" style="color:#0284c7;"></i> ข้อมูลเด็ก</h3>
                        
                        ${facilitySelectorHtml}

                        <div class="form-row-2">
                            <!-- หมู่ที่ เฉพาะสถานพยาบาลที่ล็อกอิน -->
                            <div class="form-group">
                                <label style="font-weight:600; color:#1e293b;">หมู่ที่ (เฉพาะสถานพยาบาลนี้) <span class="required">*</span></label>
                                <select id="officerVillage" onchange="officerOnVillageChange()" style="width:100%; padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px;">
                                    <option value="">-- เลือกหมู่ที่ --</option>
                                    ${villageOptions}
                                </select>
                            </div>

                            <!-- ชื่อเด็กในหมู่ที่ (Dropdown พร้อมพิมพ์ค้นหาได้) -->
                            <div class="form-group">
                                <label style="font-weight:600; color:#1e293b;">
                                    ชื่อเด็ก <span class="required">*</span> 
                                    <span id="childCountBadge" style="font-size:12px; font-weight:normal; color:#0284c7; margin-left:4px;"></span>
                                </label>
                                <div style="display:flex; gap:8px;">
                                    <input type="text" id="officerChildInput" list="officerChildDatalist" 
                                           oninput="officerOnChildInputChange()" 
                                           placeholder="คลิกเลือกชื่อเด็ก หรือพิมพ์ค้นหา..." 
                                           style="flex:1; padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13.5px;" 
                                           autocomplete="off">
                                    <datalist id="officerChildDatalist"></datalist>
                                    <select id="officerChildSelect" onchange="officerOnChildSelectChange()" 
                                            style="flex:1; padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13.5px;">
                                        <option value="">-- รายชื่อเด็กในหมู่ที่ --</option>
                                    </select>
                                </div>
                                <small style="color:#64748b; font-size:11.5px; margin-top:3px; display:block;">
                                    💡 คลิกเพื่อเลือกจาก Dropdown หรือพิมพ์ชื่อ/HN เพื่อค้นหาได้ทันที
                                </small>
                            </div>
                        </div>

                        <!-- การ์ดแสดงข้อมูลเด็กที่เลือก -->
                        <div id="officerChildInfo" style="display: none;"></div>
                    </div>

                    <div class="tracking-card" style="border-top:4px solid #10b981; box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                        <h3><i class="fas fa-syringe" style="color:#10b981;"></i> ข้อมูลการติดตามวัคซีน</h3>
                        <div class="form-row-2">
                            <div class="form-group">
                                <label>วันที่ติดตาม <span class="required">*</span></label>
                                <input type="date" id="officerVisitDate" value="${new Date().toISOString().slice(0,10)}" style="padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px;">
                            </div>
                            <div class="form-group">
                                <label>วัคซีนที่ให้/ติดตาม <span class="required">*</span></label>
                                <select id="officerVaccine" style="padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px;">${vaccineOptions}</select>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>สถานะการติดตาม <span class="required">*</span></label>
                            <select id="officerStatus" style="padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px;">
                                <option value="">-- เลือกสถานะ --</option>
                                <option value="ตามนัดปกติ">ตามนัดปกติ (ได้รับวัคซีนแล้ว)</option>
                                <option value="ขาดนัด">ขาดนัด (ยังไม่ได้รับวัคซีน)</option>
                                <option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>
                                <option value="เลื่อนนัด">เลื่อนนัด</option>
                                <option value="ย้ายออก">ย้ายออกพื้นที่</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>หมายเหตุ</label>
                            <textarea id="officerRemarks" rows="3" placeholder="บันทึกข้อมูลเพิ่มเติม เช่น สาเหตุที่ขาดนัด, การนัดหมายครั้งต่อไป ฯลฯ" style="padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:13.5px;"></textarea>
                        </div>
                    </div>

                    <div class="tracking-card" style="box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                        <h3><i class="fas fa-map-marker-alt" style="color:#f59e0b;"></i> พิกัด GPS (ตำแหน่งที่ติดตาม)</h3>
                        <div class="form-group">
                            <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                                <input type="text" id="officerGps" placeholder="ละติจูด,ลองจิจูด" style="flex:1; padding:9px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Kanit',sans-serif; font-size:14px;" readonly>
                                <button class="btn-gps" onclick="officerGetGPS()"><i class="fas fa-crosshairs"></i> ระบุพิกัดปัจจุบัน</button>
                            </div>
                            <div id="officerGpsDisplay" class="gps-result" style="display: none;"></div>
                            <div class="remark-text">* คลิกปุ่ม "ระบุพิกัดปัจจุบัน" เพื่อบันทึกตำแหน่งที่ติดตาม</div>
                        </div>
                    </div>

                    <div class="tracking-card" style="box-shadow:0 2px 8px rgba(0,0,0,0.06);">
                        <h3><i class="fas fa-camera" style="color:#8b5cf6;"></i> หลักฐานการติดตาม (รูปภาพ)</h3>
                        <div class="form-group">
                            <input type="file" id="officerFiles" multiple accept="image/*" onchange="officerHandleFiles()">
                            <div id="officerFileList" class="file-list" style="margin-top: 10px;"></div>
                            <div class="remark-text">* สามารถอัปโหลดรูปภาพประกอบการติดตามได้ (ไม่บังคับ)</div>
                        </div>
                    </div>

                    <div style="display: flex; gap: 15px; justify-content: center; margin-top: 20px;">
                        <button class="btn-submit" onclick="officerSubmitTracking()"><i class="fas fa-save"></i> บันทึกข้อมูลการติดตาม</button>
                        <button class="btn-reset-form" onclick="officerResetForm()"><i class="fas fa-undo-alt"></i> รีเซ็ตฟอร์ม</button>
                    </div>
                </div>
            `;

            APP.officerSelectedFiles = [];
            APP.officerCurrentChild = null;

            // หากมีหมู่บ้านของผู้ใช้ที่ระบุไว้ในโปรไฟล์ ให้เลือกให้อัตโนมัติและโหลดเด็ก
            if (APP.currentUser.village && APP.currentUser.village !== '-') {
                const villageSelect = document.getElementById('officerVillage');
                if (villageSelect && villageSelect.value) {
                    officerOnVillageChange();
                }
            }

        } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    // ดึงรายชื่อหมู่บ้านเฉพาะสถานพยาบาลที่กำหนด
    async function getOfficerVillagesForFacility(hcode) {
        if (!hcode || hcode === 'ทั้งหมด') return [];
        const unpHc = String(hcode).replace(/^0+/, '');
        const padHc = String(hcode).padStart(5, '0');

        let villages = [];
        const seenMoo = new Set();
        const seenNames = new Set();

        try {
            // 1. ดึงจากตาราง villages ของสถานพยาบาลนี้
            const { data, error } = await supabaseClient
                .from('villages')
                .select('*')
                .or('hcode.eq.' + hcode + ',hcode.eq.' + unpHc + ',hcode.eq.' + padHc)
                .order('village_no', { ascending: true });

            if (!error && data && data.length > 0) {
                data.forEach(v => {
                    const no = String(v.village_no || v.no || '').trim();
                    const name = String(v.village_name || v.name || '').trim();
                    const displayName = name ? (name.includes('หมู่') ? name : ('หมู่ที่ ' + no + ' ' + name).trim()) : ('หมู่ที่ ' + no);
                    if (no && no !== '-' && no !== '0') seenMoo.add(no);
                    if (name && name !== '-' && name !== '0') seenNames.add(name);
                    villages.push({ no: no, name: displayName, rawName: name, hcode: v.hcode });
                });
            }
        } catch (e) {
            console.warn('getOfficerVillagesForFacility table villages error:', e);
        }

        // 2. ดึงจากตาราง data ของสถานพยาบาลนี้มาผสานเพิ่มเติม (ป้องกันกรณีตาราง villages บันทึกไว้ไม่ครบทุกหมู่)
        try {
            const { data: cData, error: cErr } = await supabaseClient
                .from('data')
                .select('moo, villname, hcode')
                .or('hcode.eq.' + hcode + ',hcode.eq.' + unpHc + ',hcode.eq.' + padHc);

            if (!cErr && cData && cData.length > 0) {
                const vMap = new Map();
                cData.forEach(r => {
                    const m = String(r.moo || '').trim();
                    const vName = String(r.villname || '').trim();
                    if (m && m !== '-' && m !== '0' && !seenMoo.has(m)) {
                        const displayName = (vName && vName !== '-' && vName !== '0' && !vName.includes('หมู่')) ? ('หมู่ที่ ' + m + ' ' + vName) : ('หมู่ที่ ' + m + (vName && vName !== '-' ? ' ' + vName : ''));
                        if (!vMap.has(m)) {
                            vMap.set(m, { no: m, name: displayName, rawName: vName || displayName });
                        }
                    }
                });
                vMap.forEach(item => {
                    seenMoo.add(item.no);
                    villages.push({ no: item.no, name: item.name, rawName: item.rawName, hcode: hcode });
                });
            }
        } catch (e2) {
            console.warn('fallback villages from data error:', e2);
        }

        // เรียงลำดับตามหมายเลขหมู่
        villages.sort((a, b) => (Number(a.no) || 0) - (Number(b.no) || 0));

        return villages;
    }

    // เมื่อ Admin เปลี่ยนสถานพยาบาลในแบบฟอร์ม
    async function officerOnFacilityChange() {
        const facEl = document.getElementById('officerFacility');
        const targetHcode = facEl ? facEl.value : '';
        const villageSelect = document.getElementById('officerVillage');

        officerClearChildInfo();
        if (villageSelect) {
            villageSelect.innerHTML = '<option value="">⏳ กำลังโหลดหมู่บ้าน...</option>';
        }

        const villages = await getOfficerVillagesForFacility(targetHcode);
        let villageOptions = '<option value="">-- เลือกหมู่ที่ --</option>';
        villages.forEach(v => {
            villageOptions += '<option value="' + esc(v.name) + '">' + esc(v.name) + '</option>';
        });

        if (villageSelect) {
            villageSelect.innerHTML = villageOptions;
        }

        const childSelect = document.getElementById('officerChildSelect');
        if (childSelect) childSelect.innerHTML = '<option value="">-- กรุณาเลือกหมู่ที่ก่อน --</option>';
        const childDatalist = document.getElementById('officerChildDatalist');
        if (childDatalist) childDatalist.innerHTML = '';
        const childInput = document.getElementById('officerChildInput');
        if (childInput) childInput.value = '';
        const childCountBadge = document.getElementById('childCountBadge');
        if (childCountBadge) childCountBadge.textContent = '';
        window.OFFICER_VILLAGE_CHILDREN = [];
    }

    // เมื่อเลือกหมู่ที่ ให้โหลดเด็กในหมู่บ้านนั้นมาใส่ Dropdown และ Datalist
    async function officerOnVillageChange() {
        const villageSel = document.getElementById('officerVillage');
        const selectedVillage = villageSel ? villageSel.value : '';
        const childSelect = document.getElementById('officerChildSelect');
        const childDatalist = document.getElementById('officerChildDatalist');
        const childInput = document.getElementById('officerChildInput');
        const childCountBadge = document.getElementById('childCountBadge');

        officerClearChildInfo();

        if (!selectedVillage) {
            if (childSelect) childSelect.innerHTML = '<option value="">-- กรุณาเลือกหมู่ที่ก่อน --</option>';
            if (childDatalist) childDatalist.innerHTML = '';
            if (childInput) childInput.value = '';
            if (childCountBadge) childCountBadge.textContent = '';
            window.OFFICER_VILLAGE_CHILDREN = [];
            return;
        }

        if (childSelect) childSelect.innerHTML = '<option value="">⏳ กำลังโหลดรายชื่อเด็ก...</option>';
        if (childCountBadge) childCountBadge.textContent = '(กำลังโหลด...)';

        try {
            const facEl = document.getElementById('officerFacility');
            const targetHcode = facEl ? facEl.value : (APP.currentUser && APP.currentUser.hcode ? APP.currentUser.hcode : '');

            // ดึงเด็กทั้งหมดของสถานพยาบาล แล้วกรองหมู่ที่ฝั่ง client
            const res = await callGAS('getChildren', [{
                userRole: APP.currentUser ? APP.currentUser.role : '',
                userHcode: targetHcode,
                hcode: targetHcode
            }]);

            const allChildren = (res && res.success && res.children) ? res.children : [];

            // สกัดเลขหมู่จาก selectedVillage (เช่น "หมู่ที่ 3 บ้านทุ่งโดน" → "3")
            const vNumMatch = selectedVillage.match(/(\d+)/);
            const vNum = vNumMatch ? vNumMatch[1] : '';
            // สกัดชื่อหมู่บ้าน (ส่วนหลัง "หมู่ที่ X " หรือทั้ง string)
            const vNamePart = selectedVillage.replace(/หมู่ที่\s*\d+\s*/g, '').trim();

            let children = allChildren.filter(c => {
                const cMoo = String(c.village || '').replace(/^0+/, '').trim(); // เลขหมู่ ไม่มี leading zero
                const cVillName = String(c.villageName || '').trim();
                // เทียบเลขหมู่
                if (vNum && (cMoo === vNum || cMoo === String(parseInt(vNum)))) return true;
                // เทียบชื่อหมู่บ้าน
                if (vNamePart && cVillName && (cVillName.includes(vNamePart) || vNamePart.includes(cVillName))) return true;
                // เทียบ selectedVillage ทั้ง string กับ villageName
                if (cVillName && selectedVillage.includes(cVillName) && cVillName.length > 2) return true;
                return false;
            });

            // จัดเรียงตามชื่อเด็ก
            children.sort((a, b) => String(a.fullname || '').localeCompare(String(b.fullname || ''), 'th'));
            window.OFFICER_VILLAGE_CHILDREN = children;

            if (childCountBadge) {
                childCountBadge.textContent = '(พบ ' + children.length + ' คน)';
            }

            if (children.length === 0) {
                if (childSelect) childSelect.innerHTML = '<option value="">-- ไม่พบข้อมูลเด็กในหมู่นี้ --</option>';
                if (childDatalist) childDatalist.innerHTML = '';
                if (childInput) {
                    childInput.placeholder = 'ไม่พบเด็กในหมู่นี้';
                    childInput.value = '';
                }
                return;
            }

            // สร้าง Options สำหรับ Select Dropdown และ Datalist สำหรับพิมพ์ค้นหา
            let opts = '<option value="">-- เลือกชื่อเด็ก (' + children.length + ' คน) --</option>';
            let datalistHtml = '';

            children.forEach((c, idx) => {
                const cid = c.cid || c.id || '';
                const hn = c.hn || '';
                const house = (c.houseNumber && c.houseNumber !== '-') ? ('บ้านเลขที่ ' + c.houseNumber) : '';
                const label = (idx + 1) + '. ' + c.fullname + ' (HN: ' + (hn || '-') + (house ? ', ' + house : '') + ')';
                const searchVal = c.fullname + ' (HN: ' + (hn || '-') + (cid ? ', CID: ' + cid : '') + ')';

                opts += '<option value="' + esc(cid || hn) + '">' + esc(label) + '</option>';
                datalistHtml += '<option value="' + esc(searchVal) + '" data-cid="' + esc(cid || hn) + '">' + esc(label) + '</option>';
            });

            if (childSelect) childSelect.innerHTML = opts;
            if (childDatalist) childDatalist.innerHTML = datalistHtml;
            if (childInput) {
                childInput.placeholder = 'คลิกเลือกชื่อเด็ก หรือพิมพ์ค้นหา...';
                childInput.value = '';
            }

        } catch (e) {
            console.error('officerOnVillageChange error:', e);
            if (childSelect) childSelect.innerHTML = '<option value="">เกิดข้อผิดพลาดในการโหลดเด็ก</option>';
        }
    }

    // เมื่อเลือกจาก Select Dropdown
    function officerOnChildSelectChange() {
        const sel = document.getElementById('officerChildSelect');
        const cidOrHn = sel ? sel.value : '';
        if (!cidOrHn) {
            officerClearChildInfo();
            return;
        }
        const child = (window.OFFICER_VILLAGE_CHILDREN || []).find(c => (c.cid === cidOrHn || c.id === cidOrHn || c.hn === cidOrHn));
        if (child) {
            selectAndDisplayOfficerChild(child);
            const inp = document.getElementById('officerChildInput');
            if (inp) inp.value = child.fullname + ' (HN: ' + (child.hn || '-') + ')';
        }
    }

    // เมื่อพิมพ์ค้นหาหรือเลือกจาก Datalist Input
    function officerOnChildInputChange() {
        const inp = document.getElementById('officerChildInput');
        const val = inp ? inp.value.trim().toLowerCase() : '';
        if (!val) {
            officerClearChildInfo();
            return;
        }
        const cleanDigits = val.replace(/\D/g, '');
        const child = (window.OFFICER_VILLAGE_CHILDREN || []).find(c => {
            const fn = String(c.fullname || '').toLowerCase();
            const cid = String(c.cid || c.id || '').replace(/\D/g, '');
            const hn = String(c.hn || '').toLowerCase();
            if (fn.includes(val) || val.includes(fn)) return true;
            if (cleanDigits && cid && cid.includes(cleanDigits)) return true;
            if (hn && val.includes(hn)) return true;
            return false;
        });

        if (child) {
            selectAndDisplayOfficerChild(child);
            const sel = document.getElementById('officerChildSelect');
            if (sel) sel.value = child.cid || child.hn;
        }
    }

    // ฟังก์ชันแสดงข้อมูลเด็กที่เลือก
    function selectAndDisplayOfficerChild(child) {
        APP.officerCurrentChild = child;
        const infoDiv = document.getElementById('officerChildInfo');
        if (!infoDiv) return;

        infoDiv.innerHTML = `
            <div class="child-info-box" style="margin-top: 15px; background:#f0fdf4; border:1.5px solid #86efac; border-radius:10px; padding:16px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid #bbf7d0; padding-bottom:8px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <i class="fas fa-check-circle" style="color:#16a34a; font-size:18px;"></i>
                        <h4 style="margin:0; font-size:16px; font-weight:700; color:#14532d;">ข้อมูลเด็กที่เลือก</h4>
                    </div>
                    <span style="font-size:12px; background:#dcfce7; color:#15803d; padding:4px 12px; border-radius:12px; font-weight:600; border:1px solid #86efac;">
                        พร้อมบันทึกติดตาม
                    </span>
                </div>
                <div class="info-grid">
                    <p><strong>ชื่อ-สกุล:</strong> <span style="font-size:15px; font-weight:700; color:#0f172a;">${esc(child.fullname)}</span></p>
                    <p><strong>HN:</strong> ${esc(child.hn || '-')}</p>
                    <p><strong>เลขบัตร (CID):</strong> ${esc(child.cid || child.id || '-')}</p>
                    <p><strong>วันเกิด:</strong> ${formatDate(child.birthDate)}</p>
                    <p><strong>อายุ:</strong> ${esc(child.age)}</p>
                    <p><strong>บ้านเลขที่:</strong> ${esc(child.houseNumber || '-')}</p>
                    <p><strong>หมู่ที่:</strong> ${esc(child.village || '-')}</p>
                    <p><strong>สถานะวัคซีน:</strong> <span style="font-weight:600; color:${child.status === 'ครบตามเกณฑ์' ? '#15803d' : '#dc2626'};">${esc(child.status || '-')}</span></p>
                    <p><strong>โทรศัพท์:</strong> ${child.phone && child.phone !== '-' ? '<a href="tel:' + esc(child.phone.replace(/[^0-9+]/g, '')) + '" class="btn-call-pill" title="กดเพื่อโทรออก"><i class="fas fa-phone-alt"></i> โทร ' + esc(child.phone) + '</a>' : '-'}</p>
                    <p><strong>บิดา:</strong> ${esc(child.fatherName || '-')}</p>
                    <p><strong>มารดา:</strong> ${esc(child.motherName || '-')}</p>
                    <p><strong>อสม.ประจำ:</strong> ${esc(child.asm || '-')}</p>
                    ${child.gps && child.gps.includes(',') ? '<p style="grid-column: 1/-1;"><strong>แผนที่นำทาง:</strong> <a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(child.gps.trim()) + '" target="_blank" class="btn-nav-pill" title="เปิด Google Maps นำทาง"><i class="fas fa-directions"></i> นำทาง Google Maps ไปยังบ้านเด็ก</a></p>' : ''}
                </div>
            </div>
        `;
        infoDiv.style.display = 'block';

        if (child.gps && child.gps.includes(',')) {
            document.getElementById('officerGps').value = child.gps;
            const dispDiv = document.getElementById('officerGpsDisplay');
            if (dispDiv) {
                dispDiv.innerHTML =
                    '<i class="fas fa-map-marker-alt" style="color:#dc2626;"></i> พิกัดจากข้อมูลเด็ก: ' + child.gps +
                    '<br><small style="color:#64748b;">* หากต้องการอัปเดตพิกัดใหม่ ให้คลิกปุ่ม "ระบุพิกัดปัจจุบัน"</small>';
                dispDiv.style.display = 'block';
            }
        } else {
            document.getElementById('officerGps').value = '';
            const dispDiv2 = document.getElementById('officerGpsDisplay');
            if (dispDiv2) dispDiv2.style.display = 'none';
        }
    }

    function officerClearChildInfo() {
        APP.officerCurrentChild = null;
        const infoDiv = document.getElementById('officerChildInfo');
        if (infoDiv) infoDiv.style.display = 'none';
        const gpsEl = document.getElementById('officerGps');
        if (gpsEl) gpsEl.value = '';
        const dispDiv = document.getElementById('officerGpsDisplay');
        if (dispDiv) dispDiv.style.display = 'none';
    }

    // ฟังก์ชันค้นหาเด็กแบบด่วน (เผื่อผู้ใช้ต้องการพิมพ์ค้นหาด้วยตนเอง)
    async function officerSearchChild() {
        const village = document.getElementById('officerVillage') ? document.getElementById('officerVillage').value : '';
        const inp = document.getElementById('officerChildInput');
        const searchText = inp ? inp.value.trim() : '';

        if (!searchText) {
            Swal.fire('แจ้งเตือน', 'กรุณากรอกเลขบัตรหรือชื่อ-สกุลเด็กเพื่อค้นหา', 'warning');
            return;
        }

        // ลองค้นหาจากรายการเด็กในหมู่ที่โหลดไว้ก่อน
        if (window.OFFICER_VILLAGE_CHILDREN && window.OFFICER_VILLAGE_CHILDREN.length > 0) {
            const cleanDigits = searchText.replace(/\D/g, '');
            const match = window.OFFICER_VILLAGE_CHILDREN.find(c => {
                const fn = String(c.fullname || '').toLowerCase();
                const cid = String(c.cid || c.id || '').replace(/\D/g, '');
                const hn = String(c.hn || '').toLowerCase();
                if (fn.includes(searchText.toLowerCase())) return true;
                if (cleanDigits && cid && cid.includes(cleanDigits)) return true;
                if (hn && hn.includes(searchText.toLowerCase())) return true;
                return false;
            });
            if (match) {
                selectAndDisplayOfficerChild(match);
                const sel = document.getElementById('officerChildSelect');
                if (sel) sel.value = match.cid || match.hn;
                return;
            }
        }

        showLoading('กำลังค้นหาข้อมูลเด็ก...');
        try {
            const facEl = document.getElementById('officerFacility');
            const targetHcode = facEl ? facEl.value : (APP.currentUser && APP.currentUser.hcode ? APP.currentUser.hcode : '');
            const filters = {
                userRole: APP.currentUser ? APP.currentUser.role : '',
                userHcode: targetHcode,
                hcode: targetHcode,
                village: village
            };
            const result = await callGAS('searchChild', [searchText, village, filters]);
            hideLoading();

            const foundChild = result.child || (result.children && result.children[0]);
            if (result.success && foundChild) {
                selectAndDisplayOfficerChild(foundChild);
                if (inp) inp.value = foundChild.fullname + ' (HN: ' + (foundChild.hn || '-') + ')';
            } else {
                officerClearChildInfo();
                Swal.fire('ไม่พบข้อมูล', result.message || 'ไม่พบข้อมูลเด็กที่ตรงกับเงื่อนไขค้นหา', 'info');
            }
        } catch (err) {
            hideLoading();
            Swal.fire('ผิดพลาด', err.message, 'error');
        }
    }

    function officerGetGPS() {
        if (!navigator.geolocation) {
            Swal.fire('ไม่รองรับ', 'เบราว์เซอร์ของคุณไม่รองรับการระบุพิกัด', 'error');
            return;
        }

        showLoading('กำลังระบุพิกัด...');
        navigator.geolocation.getCurrentPosition(
            function(pos) {
                hideLoading();
                const coords = pos.coords.latitude.toFixed(6) + ',' + pos.coords.longitude.toFixed(6);
                document.getElementById('officerGps').value = coords;
                const dispDiv = document.getElementById('officerGpsDisplay');
                if (dispDiv) {
                    dispDiv.innerHTML =
                        '<i class="fas fa-check-circle" style="color:#28c76f;"></i> พิกัดปัจจุบัน: ' + coords +
                        ' (ความแม่นยำ: ±' + Math.round(pos.coords.accuracy) + ' ม.)';
                    dispDiv.style.display = 'block';
                }
                Swal.fire({ icon: 'success', title: 'บันทึกพิกัดแล้ว', text: coords, timer: 1500,
                    showConfirmButton: false });
            },
            function(err) {
                hideLoading();
                Swal.fire('ผิดพลาด', 'ไม่สามารถระบุพิกัดได้: ' + err.message, 'error');
            }, { enableHighAccuracy: true, timeout: 15000 }
        );
    }

    function officerHandleFiles() {
        const fileInput = document.getElementById('officerFiles');
        APP.officerSelectedFiles = Array.from(fileInput.files);
        officerRenderFileList();
    }

    function officerRenderFileList() {
        const el = document.getElementById('officerFileList');
        if (!el) return;
        el.innerHTML = APP.officerSelectedFiles.map(function(f, i) {
            const size = (f.size / 1024).toFixed(1) + ' KB';
            return '<div class="file-item"><span><i class="fas fa-image" style="color:#0284c7;margin-right:6px"></i>' +
                esc(f.name) + ' <small style="color:#aaa">(' + size + ')</small></span>' +
                '<button onclick="officerRemoveFile(' + i + ')" title="ลบ"><i class="fas fa-times"></i></button></div>';
        }).join('');
    }

    function officerRemoveFile(idx) {
        APP.officerSelectedFiles.splice(idx, 1);
        officerRenderFileList();
        const fileInput = document.getElementById('officerFiles');
        if (fileInput) fileInput.value = '';
    }

    async function officerSubmitTracking() {
        const village = document.getElementById('officerVillage').value;
        const visitDate = document.getElementById('officerVisitDate').value;
        const vaccine = document.getElementById('officerVaccine').value;
        const status = document.getElementById('officerStatus').value;
        const remarks = document.getElementById('officerRemarks').value;
        let gps = document.getElementById('officerGps').value;

        if (!village) {
            Swal.fire('แจ้งเตือน', 'กรุณาเลือกหมู่ที่', 'warning');
            return;
        }
        if (!APP.officerCurrentChild) {
            Swal.fire('แจ้งเตือน', 'กรุณาค้นหาและเลือกเด็กก่อนบันทึก', 'warning');
            return;
        }
        if (!status) {
            Swal.fire('แจ้งเตือน', 'กรุณาเลือกสถานะการติดตาม', 'warning');
            return;
        }
        if (!vaccine) {
            Swal.fire('แจ้งเตือน', 'กรุณาเลือกวัคซีน', 'warning');
            return;
        }

        if (!gps && APP.officerCurrentChild.gps) {
            gps = APP.officerCurrentChild.gps;
        }

        const fileData = [];
        for (let i = 0; i < APP.officerSelectedFiles.length; i++) {
            const f = APP.officerSelectedFiles[i];
            const b64 = await new Promise(function(resolve) {
                const r = new FileReader();
                r.onload = function(e) { resolve(e.target.result.split(',')[1]); };
                r.readAsDataURL(f);
            });
            fileData.push({ name: f.name, type: f.type, data: b64 });
        }

        const trackingData = {
            reporter: APP.currentUser.username,
            village: village,
            childName: APP.officerCurrentChild.fullname,
            childId: APP.officerCurrentChild.id,
            gps: gps,
            vaccine: vaccine,
            status: status,
            visitDate: visitDate,
            remarks: remarks,
            newApptDate: ''
        };

        showLoading('กำลังบันทึกข้อมูล...');
        try {
            const result = await callGAS('saveTrackingReport', [trackingData, fileData]);
            hideLoading();
            if (result.success) {
                Swal.fire({ icon: 'success', title: 'บันทึกสำเร็จ', text: result.message, timer: 2000,
                    showConfirmButton: false });
                officerResetForm();
            } else {
                Swal.fire('ผิดพลาด', result.message, 'error');
            }
        } catch (e) {
            hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error');
        }
    }

    function officerResetForm() {
        APP.officerCurrentChild = null;
        APP.officerSelectedFiles = [];

        if (document.getElementById('officerSearch')) document.getElementById('officerSearch').value = '';
        if (document.getElementById('officerChildInput')) document.getElementById('officerChildInput').value = '';
        if (document.getElementById('officerChildSelect')) document.getElementById('officerChildSelect').value = '';
        if (document.getElementById('childCountBadge')) document.getElementById('childCountBadge').textContent = '';
        document.getElementById('officerChildInfo').style.display = 'none';
        document.getElementById('officerVisitDate').value = new Date().toISOString().slice(0, 10);
        document.getElementById('officerVaccine').value = '';
        document.getElementById('officerStatus').value = '';
        document.getElementById('officerRemarks').value = '';
        document.getElementById('officerGps').value = '';
        document.getElementById('officerGpsDisplay').style.display = 'none';
        document.getElementById('officerFiles').value = '';
        document.getElementById('officerFileList').innerHTML = '';
    }

    // ============================================================
    // TRACKING FORM PAGE (for VHV)
    // ============================================================

    async function loadTrackingFormPage() {
        let page = document.getElementById('trackingFormPage');
        if (!page) {
            page = document.createElement('div');
            page.id = 'trackingFormPage';
            page.className = 'page';
            document.getElementById('contentArea').appendChild(page);
        }
        page.classList.add('active');
        showLoading();

        try {
            const vRes = await callGAS('getVillages', []);
            const villages = vRes.success ? vRes.villages : [];
            hideLoading();

            let vaccineOptions = APP.vaccineCatalog.map(function(v) {
                return '<option value="' + esc(v.code) + '">' + esc(v.name) + '</option>';
            }).join('');

            if (!vaccineOptions) {
                vaccineOptions = ['BCG (วัณโรค)', 'HBV1 (ตับอักเสบบี)', 'DTP-HBV-IPV เข็ม 1', 'DTP-HBV-IPV เข็ม 2',
                    'DTP-HBV-IPV เข็ม 3', 'OPV เข็ม 1', 'OPV เข็ม 2', 'OPV เข็ม 3', 'MMR1 (หัด)', 'MMR2 (หัด)',
                    'DTP เข็ม 4', 'DTP เข็ม 5', 'JE1', 'JE2'
                ].map(function(v) {
                    return '<option>' + v + '</option>';
                }).join('');
            }

            const villageValue = (APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser
                .village : '';
            const villageOptions = villages.map(function(v) {
                return '<option value="' + esc(v.name) + '"' + (v.name === villageValue ? ' selected' : '') +
                    '>' + esc(v.name) + '</option>';
            }).join('');

            page.innerHTML =
                '<div class="page-title"><i class="fas fa-clipboard-check"></i> รายงานการติดตามวัคซีน</div>' +
                '<div class="tracking-form-wrap">' +
                '<div class="section-card">' +
                '<h4><i class="fas fa-search"></i> ค้นหาเด็ก</h4>' +
                '<div class="form-group"><label class="form-label-req">หมู่ที่</label><select id="tr_village">' +
                '<option value="">-- เลือกหมู่ที่ --</option>' + villageOptions + '</select></div>' +
                '<div class="form-group"><label class="form-label-req">ค้นหาเด็ก (เลขบัตร/ชื่อ-สกุล)</label>' +
                '<div class="input-group"><input type="text" id="tr_search" placeholder="พิมพ์แล้วกด Enter หรือปุ่มค้นหา">' +
                '<button class="btn-filter" id="tr_searchBtn"><i class="fas fa-search"></i> ค้นหา</button></div></div>' +
                '<div id="tr_childInfo" style="display:none"></div>' +
                '</div>' +
                '<div class="section-card">' +
                '<h4><i class="fas fa-map-marker-alt"></i> พิกัดบ้าน (GPS)</h4>' +
                '<div class="form-group">' +
                '<div class="input-group"><input type="text" id="tr_gps" placeholder="คลิกปุ่มเพื่อระบุพิกัดอัตโนมัติ" readonly>' +
                '<button class="btn-filter" id="tr_gpsBtn"><i class="fas fa-crosshairs"></i> ปักหมุด</button></div>' +
                '<div class="gps-display" id="tr_gpsDisplay" style="display:none"></div>' +
                '</div>' +
                '</div>' +
                '<div class="section-card">' +
                '<h4><i class="fas fa-syringe"></i> ข้อมูลวัคซีนและสถานะ</h4>' +
                '<div class="form-row">' +
                '<div class="form-group"><label>วัคซีนที่ติดตาม</label><select id="tr_vaccine"><option value="">-- เลือกวัคซีน --</option>' +
                vaccineOptions + '</select></div>' +
                '<div class="form-group"><label class="form-label-req">สถานะ</label><select id="tr_status">' +
                '<option value="">-- เลือกสถานะ --</option>' +
                '<option value="ตามนัดปกติ">ตามนัดปกติ (ได้รับวัคซีนแล้ว)</option>' +
                '<option value="ขาดนัด">ขาดนัด (ยังไม่ได้รับวัคซีน)</option>' +
                '<option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option>' +
                '<option value="เลื่อนนัด">เลื่อนนัด</option>' +
                '<option value="ย้ายออก">ย้ายออกพื้นที่</option>' +
                '</select></div>' +
                '<div class="form-group">' +
                            '<label>หมายเหตุ</label>' +
                            '<textarea id="officerRemarks" rows="3" placeholder="บันทึกข้อมูลเพิ่มเติม เช่น สาเหตุที่ขาดนัด,การนัดหมายครั้งต่อไป ฯลฯ"></textarea>' +
                        '</div>' +
                        '</div>' +
                '<div class="form-group"><label>อัปโหลดรูปภาพ (ไม่บังคับ)</label>' +
                '<input type="file" id="tr_files" multiple accept="image/*">' +
                '<div id="tr_fileList" style="margin-top:8px"></div>' +
                '</div>' +
                '</div>' +
                '<div style="display:flex;gap:10px">' +
                '<button class="btn-save" style="flex:1;padding:12px" id="tr_submitBtn"><i class="fas fa-save"></i> บันทึกรายงาน</button>' +
                '<button class="btn-cancel" style="padding:12px 20px" id="tr_resetBtn"><i class="fas fa-undo"></i> รีเซ็ต</button>' +
                '</div>' +
                '</div>';

            document.getElementById('tr_searchBtn').addEventListener('click', doTrackingSearch);
            document.getElementById('tr_search').addEventListener('keydown', function(e) {
                if (e.key === 'Enter') doTrackingSearch();
            });
            document.getElementById('tr_gpsBtn').addEventListener('click', getGPS);
            document.getElementById('tr_files').addEventListener('change', handleFiles);
            document.getElementById('tr_submitBtn').addEventListener('click', submitTracking);
            document.getElementById('tr_resetBtn').addEventListener('click', resetTracking);
            APP.selectedFiles = [];
                if (APP.currentUser.village && APP.currentUser.village !== '-') {
                const trVillageSelect = document.getElementById('tr_village');
                if (trVillageSelect) {
                    trVillageSelect.disabled = true;
                    trVillageSelect.style.backgroundColor = '#f1f5f9'; 
                    trVillageSelect.style.cursor = 'not-allowed';
                }
            }

            } catch (err) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(err.message) + '</div>';
        }
    }

    async function doTrackingSearch() {
        const village = document.getElementById('tr_village') ? document.getElementById('tr_village').value : '';
        const search = document.getElementById('tr_search') ? document.getElementById('tr_search').value.trim() : '';
        const infoEl = document.getElementById('tr_childInfo');

        if (!village) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกหมู่ที่ก่อน', 'warning');
        if (!search) return Swal.fire('แจ้งเตือน', 'กรุณากรอกชื่อหรือเลขบัตรที่ต้องการค้นหา', 'warning');

        showLoading('กำลังค้นหา...');
        try {
            const filters = {
                userRole: APP.currentUser.role,
                userHcode: APP.currentUser.hcode,
                userSubdistrict: APP.currentUser.subdistrict,
                userVillage: APP.currentUser.village 
            };
            const result = await callGAS('searchChild', [search, village, filters]);
            hideLoading();
            if (result.success) {
                const c = result.child;
                const cleanPhone = (c.phone && c.phone !== '-') ? c.phone.replace(/[^0-9+]/g, '') : '';
                const phonePill = cleanPhone ? '<a href="tel:' + cleanPhone + '" class="btn-call-pill" title="กดเพื่อโทรออก"><i class="fas fa-phone-alt"></i> โทร ' + esc(c.phone) + '</a>' : '-';
                const navPill = (c.gps && c.gps.includes(',')) ? '<a href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(c.gps.trim()) + '" target="_blank" class="btn-nav-pill" style="margin-left:6px;"><i class="fas fa-directions"></i> นำทาง</a>' : '';

                infoEl.className = 'child-info-box';
                infoEl.innerHTML =
                    '<h4><i class="fas fa-child"></i> พบข้อมูลเด็ก</h4>' +
                    '<div class="info-grid">' +
                    '<p><strong>ชื่อ-สกุล:</strong> ' + esc(c.fullname) + '</p>' +
                    '<p><strong>HN:</strong> ' + esc(c.hn) + '</p>' +
                    '<p><strong>วันเกิด:</strong> ' + formatDate(c.birthDate) + '</p>' +
                    '<p><strong>อายุ:</strong> ' + esc(c.age) + '</p>' +
                    '<p><strong>บ้านเลขที่:</strong> ' + esc(c.houseNumber) + '</p>' +
                    '<p><strong>โทรศัพท์:</strong> ' + phonePill + '</p>' +
                    '<p><strong>บิดา:</strong> ' + esc(c.fatherName || '-') + '</p>' +
                    '<p><strong>มารดา:</strong> ' + esc(c.motherName || '-') + '</p>' +
                    (c.gps && c.gps.includes(',') ? '<p style="grid-column: 1/-1;"><strong>แผนที่นำทาง:</strong> ' + navPill + '</p>' : '') +
                    '</div>';
                infoEl.style.display = 'block';

                if (c.gps && c.gps.includes(',')) {
                    const gpsInput = document.getElementById('tr_gps');
                    if (gpsInput && !gpsInput.value) {
                        gpsInput.value = c.gps.trim();
                        const disp = document.getElementById('tr_gpsDisplay');
                        if (disp) {
                            disp.innerHTML = '<i class="fas fa-map-marker-alt"></i> พิกัดจากข้อมูลเด็ก: ' + c.gps.trim();
                            disp.style.display = 'block';
                        }
                    }
                }
            } else {
                infoEl.style.display = 'none';
                Swal.fire('ไม่พบข้อมูล', result.message, 'info');
            }
        } catch (e) { hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error'); }
    }

    function getGPS() {
        if (!navigator.geolocation) return Swal.fire('ไม่รองรับ', 'เบราว์เซอร์ไม่รองรับ GPS', 'error');
        showLoading('กำลังระบุพิกัด...');
        navigator.geolocation.getCurrentPosition(
            function(pos) {
                hideLoading();
                const coords = pos.coords.latitude.toFixed(6) + ',' + pos.coords.longitude.toFixed(6);
                document.getElementById('tr_gps').value = coords;
                const disp = document.getElementById('tr_gpsDisplay');
                if (disp) {
                    disp.textContent = '📍 ' + coords + ' (ความแม่นยำ: ±' + Math.round(pos.coords.accuracy) +
                        ' ม.)';
                    disp.style.display = 'block';
                }
                Swal.fire({ icon: 'success', title: 'บันทึกพิกัดสำเร็จ', text: coords, timer: 1500,
                    showConfirmButton: false });
            },
            function(err) {
                hideLoading();
                Swal.fire('ผิดพลาด', 'ไม่สามารถระบุพิกัดได้: ' + err.message, 'error');
            }, { enableHighAccuracy: true, timeout: 15000 }
        );
    }

    function handleFiles(e) {
        APP.selectedFiles = Array.from(e.target.files);
        renderFileList();
    }

    function renderFileList() {
        const el = document.getElementById('tr_fileList');
        if (!el) return;
        el.innerHTML = APP.selectedFiles.map(function(f, i) {
            const size = (f.size / 1024).toFixed(1) + ' KB';
            return '<div class="file-item"><span><i class="fas fa-image" style="color:#0284c7;margin-right:6px"></i>' +
                esc(f.name) + ' <small style="color:#aaa">(' + size + ')</small></span>' +
                '<button onclick="removeFile(' + i + ')" title="ลบ"><i class="fas fa-times"></i></button></div>';
        }).join('');
    }

    function removeFile(idx) {
        APP.selectedFiles.splice(idx, 1);
        renderFileList();
    }

    async function submitTracking() {
        const village = document.getElementById('tr_village').value;
        const childName = document.getElementById('tr_search').value.trim();
        const childInfo = document.getElementById('tr_childInfo');
        const gps = document.getElementById('tr_gps').value;
        const vaccine = document.getElementById('tr_vaccine').value;
        const status = document.getElementById('tr_status').value;

        if (!village || !childName || !status) return Swal.fire('แจ้งเตือน',
            'กรุณากรอกข้อมูลให้ครบ (หมู่ที่, ชื่อเด็ก, สถานะ)', 'warning');
        if (!childInfo || childInfo.style.display === 'none') return Swal.fire('แจ้งเตือน',
            'กรุณาค้นหาและยืนยันข้อมูลเด็กก่อน', 'warning');

        const fileData = [];
        for (let i = 0; i < APP.selectedFiles.length; i++) {
            const f = APP.selectedFiles[i];
            const b64 = await new Promise(function(resolve) {
                const r = new FileReader();
                r.onload = function(e) { resolve(e.target.result.split(',')[1]); };
                r.readAsDataURL(f);
            });
            fileData.push({ name: f.name, type: f.type, data: b64 });
        }

        const trackingData = {
            reporter: APP.currentUser.username,
            village: village,
            childName: childName,
            gps: gps,
            vaccine: vaccine,
            status: status
        };

        showLoading('กำลังบันทึก...');
        try {
            const result = await callGAS('saveTrackingReport', [trackingData, fileData]);
            hideLoading();
            if (result.success) {
                Swal.fire({ icon: 'success', title: 'บันทึกสำเร็จ', text: result.message, timer: 1800,
                    showConfirmButton: false });
                resetTracking();
            } else Swal.fire('ผิดพลาด', result.message, 'error');
        } catch (e) { hideLoading();
            Swal.fire('ผิดพลาด', e.message, 'error'); }
    }

    function resetTracking() {
        const ids = ['tr_search', 'tr_gps'];
        ids.forEach(function(id) { const el = document.getElementById(id); if (el) el.value = ''; });
        const selects = ['tr_vaccine', 'tr_status'];
        selects.forEach(function(id) { const el = document.getElementById(id); if (el) el.value = ''; });
        const info = document.getElementById('tr_childInfo');
        if (info) info.style.display = 'none';
        const gpsDisp = document.getElementById('tr_gpsDisplay');
        if (gpsDisp) gpsDisp.style.display = 'none';
        const fileInp = document.getElementById('tr_files');
        if (fileInp) fileInp.value = '';
        const fileList = document.getElementById('tr_fileList');
        if (fileList) fileList.innerHTML = '';
        APP.selectedFiles = [];
    }

    // ============================================================
    // REPORT PAGE
    // ============================================================

    async function loadReportPage() {
        const page = document.getElementById('reportPage');
        page.classList.add('active');
        showLoading('กำลังโหลดตัวกรอง...');

        let vRes, repRes, fRes;
        try {
            // [แก้ไขแล้ว] โหลดข้อมูลทีละคำสั่งเรียงกัน
            fRes = await callGAS('getFacilityMap', []);
            repRes = await callGAS('getTrackingReporters', [APP.currentUser.role, APP.currentUser.username, APP.currentUser.fullname]);
            vRes = await callGAS('getVillages', [APP.currentUser.role, APP.currentUser.hcode]);
        } catch (e) {
            hideLoading();
            page.innerHTML = '<div class="error-message">เกิดข้อผิดพลาด: ' + esc(e.message) + '</div>';
            return;
        }

        const villages = vRes.success ? vRes.villages : [];
        const reporters = repRes.success ? repRes.reporters : [];
        
        APP.villagesCache = villages;
        APP.facilityMap = updateFacilityMap(fRes.success ? fRes.map : {});

        const lockVillage = (APP.currentUser.role === 'เจ้าหน้าที่' && APP.currentUser.village && APP.currentUser.village !== '-') ? APP.currentUser.village : '';

        const isSpecialOfficer = isSpecialOfficerUser();
        const isAmpur = isAdminAmpurUser() || isSpecialOfficer;
        const myRep = APP.currentUser.username || APP.currentUser.fullname;

        let facilityFilterHtml = '';
        if (isAmpur) {
            const facilityOptions = buildFacilityDropdownOptions('ทั้งหมด', '-- ทั้งหมด --');
            facilityFilterHtml = '<div class="rpt-fg"><label><i class="fas fa-hospital"></i> สถานพยาบาล</label>' +
                '<select id="rptFacility" onchange="cascadeVillageOptions(this.value, \'rptVillage\')">' + facilityOptions + '</select></div>';
        }

        let villageOpts = '<option value="ทั้งหมด">-- ทั้งหมด --</option>' +
            villages.map(function(v) {
                return '<option value="' + esc(v.name) + '"' + (v.name === lockVillage ? ' selected' : '') +
                    '>' + esc(v.name) + '</option>';
            }).join('');

        let reporterOpts = '';
        if (isAmpur) {
            reporterOpts = '<option value="ทั้งหมด">-- ทั้งหมด --</option>' +
                reporters.map(function(r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('');
        } else {
            const displayRep = APP.currentUser.fullname ? `${APP.currentUser.fullname} (${APP.currentUser.username})` : myRep;
            reporterOpts = '<option value="' + esc(myRep) + '" selected>' + esc(displayRep) + '</option>';
        }

        const now = new Date();
        const y = now.getFullYear(), m = now.getMonth();
        const dateFrom = y + '-' + String(m + 1).padStart(2, '0') + '-01';
        const lastDay = new Date(y, m + 1, 0).getDate();
        const dateTo = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(lastDay).padStart(2, '0');

        const vaccineOptions = APP.vaccineCatalog.map(function(v) {
            return '<option value="' + esc(v.code) + '">' + esc(v.name) + '</option>';
        }).join('');

        page.innerHTML =
            '<div class="print-header">' +
            '<h2><i class="fas fa-file-medical-alt"></i> รายงานสรุปการติดตามวัคซีน</h2>' +
            '<p>ระบบติดตามวัคซีนเด็ก 0-5 ปี | พิมพ์: ' + new Date().toLocaleDateString('th-TH') + '</p></div>' +
            '<div class="page-title"><i class="fas fa-file-medical-alt"></i> รายงานสรุปการติดตามวัคซีน' +
            (!isAmpur ? '<span style="font-size:12px; font-weight:400; background:#e0f2fe; color:#0369a1; padding:4px 10px; border-radius:12px; margin-left:10px;"><i class="fas fa-user-shield"></i> แสดงเฉพาะข้อมูลตนเอง (' + esc(APP.currentUser.fullname || APP.currentUser.username) + ')</span>' : '') +
            '</div>' +
            '<div class="rpt-filter-card">' +
            '<h4><i class="fas fa-filter"></i> ตัวกรองข้อมูล (VCC_tracking)</h4>' +
            '<div class="rpt-filter-grid">' +
            facilityFilterHtml +
            '<div class="rpt-fg"><label><i class="fas fa-calendar"></i> วันที่เริ่มต้น</label>' +
            '<input type="date" id="rptDateFrom" value="' + dateFrom + '"></div>' +
            '<div class="rpt-fg"><label><i class="fas fa-calendar-check"></i> วันที่สิ้นสุด</label>' +
            '<input type="date" id="rptDateTo" value="' + dateTo + '"></div>' +
            '<div class="rpt-fg"><label><i class="fas fa-map-marker-alt"></i> หมู่ที่</label>' +
            '<select id="rptVillage"' + (lockVillage ? ' disabled' : '') + '>' + villageOpts + '</select></div>' +
            '<div class="rpt-fg"><label><i class="fas fa-tasks"></i> สถานะ</label>' +
            '<select id="rptStatus"><option value="ทั้งหมด">-- ทั้งหมด --</option>' +
            '<option value="ย้ายที่อยู่">🚚 ย้ายที่อยู่</option>' +
            '<option value="ตามนัดปกติ">ตามนัดปกติ</option>' +
            '<option value="ขาดนัด">ขาดนัด</option>' +
            '<option value="ปฏิเสธวัคซีน">ปฏิเสธวัคซีน</option></select></div>' +
            '<div class="rpt-fg"><label><i class="fas fa-syringe"></i> วัคซีน</label>' +
            '<select id="rptVaccine"><option value="ทั้งหมด">-- ทั้งหมด --</option>' + vaccineOptions + '</select></div>' +
            '<div class="rpt-fg"><label><i class="fas fa-user"></i> ผู้รายงาน</label>' +
            '<select id="rptReporter"' + (!isAmpur ? ' disabled style="background:#f1f5f9; cursor:not-allowed;"' : '') + '>' + reporterOpts + '</select></div>' +
            '<div class="rpt-fg"><label><i class="fas fa-search"></i> ค้นหาชื่อเด็ก</label>' +
            '<input type="text" id="rptSearch" placeholder="พิมพ์ชื่อเด็ก..."></div>' +
            '</div>' +
            '<div class="rpt-btn-row">' +
            '<button class="btn-rpt-search" id="rptSearchBtn"><i class="fas fa-search"></i> แสดงรายงาน</button>' +
            '<button class="btn-rpt-reset" id="rptResetBtn"><i class="fas fa-undo"></i> รีเซ็ต</button>' +
            '<button class="btn-rpt-print" id="rptPrintBtn"><i class="fas fa-print"></i> พิมพ์</button>' +
            '<button class="btn-rpt-csv" id="rptCsvBtn"><i class="fas fa-file-csv"></i> Export CSV</button>' +
            '<button class="btn-rpt-excel" id="rptExcelBtn" style="background:#16a34a; color:#fff; border:none; padding:8px 16px; border-radius:8px; font-weight:600; cursor:pointer;"><i class="fas fa-file-excel"></i> Export Excel</button>' +
            '</div></div>' +
            '<div id="rptSummaryStrip" class="rpt-summary-strip"></div>' +
            '<div id="rptChartsRow" class="rpt-charts-row"></div>' +
            '<div id="rptTableWrap" style="width:100%; overflow:hidden;"></div>';

        hideLoading();

        document.getElementById('rptSearchBtn').addEventListener('click', doLoadReport);
        document.getElementById('rptResetBtn').addEventListener('click', function() {
            const rptFac = document.getElementById('rptFacility');
            if (rptFac) {
                rptFac.value = 'ทั้งหมด';
                cascadeVillageOptions('ทั้งหมด', 'rptVillage');
            }
            document.getElementById('rptDateFrom').value = dateFrom;
            document.getElementById('rptDateTo').value = dateTo;
            if (!lockVillage) document.getElementById('rptVillage').value = 'ทั้งหมด';
            document.getElementById('rptStatus').value = 'ทั้งหมด';
            document.getElementById('rptVaccine').value = 'ทั้งหมด';
            if (isAmpur) {
                document.getElementById('rptReporter').value = 'ทั้งหมด';
            } else {
                document.getElementById('rptReporter').value = myRep;
            }
            document.getElementById('rptSearch').value = '';
            doLoadReport();
        });
        document.getElementById('rptPrintBtn').addEventListener('click', function() {
    // ✅ Audit Log
    logActivity('PRINT', 'print', 'พิมพ์รายงานการติดตามวัคซีน');
    window.print();
});
        document.getElementById('rptCsvBtn').addEventListener('click', exportRptCsv);
        const rptExcelBtn = document.getElementById('rptExcelBtn');
        if (rptExcelBtn) rptExcelBtn.addEventListener('click', exportRptExcel);

        doLoadReport();
    }
    async function doLoadReport() {
        showLoading('กำลังดึงข้อมูลรายงาน...');

        const isAmpur = isAdminAmpurUser() || isSpecialOfficerUser();
        const rptRepEl = document.getElementById('rptReporter');
        const reporterVal = !isAmpur ? (APP.currentUser.username || APP.currentUser.fullname) : (rptRepEl ? rptRepEl.value : 'ทั้งหมด');

        const filters = {
            hcode: (document.getElementById('rptFacility') || {}).value || (isAmpur ? 'ทั้งหมด' : (APP.currentUser.hcode || '')),
            dateFrom: (document.getElementById('rptDateFrom') || {}).value || '',
            dateTo: (document.getElementById('rptDateTo') || {}).value || '',
            village: (document.getElementById('rptVillage') || {}).value || 'ทั้งหมด',
            status: (document.getElementById('rptStatus') || {}).value || 'ทั้งหมด',
            vaccine: (document.getElementById('rptVaccine') || {}).value || 'ทั้งหมด',
            reporter: reporterVal,
            search: (document.getElementById('rptSearch') || {}).value || '',
            userRole: APP.currentUser.role,      
            userHcode: APP.currentUser.hcode,     
            userSubdistrict: APP.currentUser.subdistrict,
            username: APP.currentUser.username,
            fullname: APP.currentUser.fullname,
            isAmpur: isAmpur
        };

        if (APP.currentUser.role === 'เจ้าหน้าที่' && APP.currentUser.village && APP.currentUser.village !== '-') {
            filters.village = APP.currentUser.village;
        }

        try {
            const result = await callGAS('getTrackingReport', [filters]);
            hideLoading();

            if (!result.success) {
                Swal.fire('ผิดพลาด', result.message || 'ไม่สามารถโหลดรายงานได้', 'error');
                return;
            }

            APP.rptAllRecords = result.records || [];
            APP.rptHeaders = result.headers || ['Timestamp', 'Reporter', 'Village', 'ChildName', 'GPS', 'Vaccine', 'Status', 'Files'];
            const sm = result.summary || {};

            renderRptSummary(sm);
            renderRptCharts(sm);
            renderRptTable(APP.rptAllRecords, sm.total || 0);

        } catch (err) {
            hideLoading();
            Swal.fire('ผิดพลาด', err.message, 'error');
        }
    }

    function renderRptSummary(sm) {
        const el = document.getElementById('rptSummaryStrip');
        if (!el) return;

        function sumCard(cls, icon, label, num, pct) {
            return '<div class="rpt-sum-card ' + cls + '">' +
                '<div class="rpt-sum-label"><i class="' + icon + '"></i> ' + label + '</div>' +
                '<div class="rpt-sum-num">' + num + '</div>' +
                (pct !== undefined ? '<div class="rpt-sum-pct">' + pct + '%</div>' : '') +
                '</div>';
        }

        el.innerHTML =
            sumCard('c-total', 'fas fa-list-ol', 'รายการทั้งหมด', sm.total || 0) +
            sumCard('c-ontime', 'fas fa-check-circle', 'มาตามนัด', sm.onTime || 0, sm.onTimeRate || 0) +
            sumCard('c-missed', 'fas fa-exclamation-circle', 'ขาดนัด', sm.missed || 0, sm.missedRate || 0) +
            sumCard('c-refused', 'fas fa-times-circle', 'ปฏิเสธวัคซีน', sm.refused || 0, sm.refusedRate || 0) +
            sumCard('c-moved', 'fas fa-truck-moving', 'ย้ายที่อยู่', sm.moved || 0, sm.movedRate || 0) +
            sumCard('c-other', 'fas fa-question-circle', 'อื่นๆ/ไม่ระบุ', sm.other || 0);
    }

    function renderRptCharts(sm) {
        const el = document.getElementById('rptChartsRow');
        if (!el) return;

        Object.keys(APP.rptCharts).forEach(function(k) {
            try { APP.rptCharts[k].destroy(); } catch (e) {}
        });
        APP.rptCharts = {};

        const vaccineEntries = Object.entries(sm.vaccineCount || {}).sort(function(a, b) { return b[1] - a[1]; })
            .slice(0, 8);
        const maxVac = vaccineEntries.length > 0 ? vaccineEntries[0][1] : 1;

        const villageEntries = Object.entries(sm.villageCount || {}).sort(function(a, b) { return b[1] - a[1]; });
        const maxVil = villageEntries.length > 0 ? villageEntries[0][1] : 1;

        el.innerHTML =
            '<div class="rpt-chart-card">' +
            '<h5><i class="fas fa-chart-pie"></i> สัดส่วนสถานะการติดตาม</h5>' +
            '<canvas id="rptChartStatus"></canvas>' +
            '</div>' +
            '<div class="rpt-chart-card">' +
            '<h5><i class="fas fa-syringe"></i> วัคซีนที่ติดตามมากที่สุด (Top 8)</h5>' +
            (vaccineEntries.length > 0 ?
                '<table class="rpt-mini-table"><tbody>' +
                vaccineEntries.map(function(e) {
                    return '<tr><td>' + esc(e[0]) + '</td><td>' + e[1] + '</td>' +
                        '<td><div class="rpt-mini-bar-wrap"><div class="rpt-mini-bar" style="width:' +
                        Math.round(e[1] / maxVac * 100) + '%;background:#0284c7"></div></div></td></tr>';
                }).join('') +
                '</tbody></table>' :
                '<div style="text-align:center;color:#aaa;padding:20px">ยังไม่มีข้อมูล</div>') +
            '</div>' +
            '<div class="rpt-chart-card">' +
            '<h5><i class="fas fa-map-marker-alt"></i> จำนวนการติดตามแยกหมู่บ้าน</h5>' +
            (villageEntries.length > 0 ?
                '<canvas id="rptChartVillage"></canvas>' :
                '<div style="text-align:center;color:#aaa;padding:20px">ยังไม่มีข้อมูล</div>') +
            '</div>' +
            '<div class="rpt-chart-card">' +
            '<h5><i class="fas fa-user-check"></i> ผู้รายงาน (อสม./เจ้าหน้าที่)</h5>' +
            (Object.keys(sm.reporterCount || {}).length > 0 ?
                (function() {
                    const repEntries = Object.entries(sm.reporterCount).sort(function(a, b) { return b[1] -
                        a[1]; }).slice(0, 10);
                    const maxRep = repEntries[0][1];
                    return '<table class="rpt-mini-table"><tbody>' +
                        repEntries.map(function(e) {
                            return '<tr><td>' + esc(e[0]) + '</td><td>' + e[1] + '</td>' +
                                '<td><div class="rpt-mini-bar-wrap"><div class="rpt-mini-bar" style="width:' +
                                Math.round(e[1] / maxRep * 100) + '%;background:#28c76f"></div></div></td></tr>';
                        }).join('') + '</tbody></table>';
                })() :
                '<div style="text-align:center;color:#aaa;padding:20px">ยังไม่มีข้อมูล</div>') +
            '</div>';

        setTimeout(function() {
            const ctxS = document.getElementById('rptChartStatus');
            if (ctxS && (sm.total || 0) > 0) {
                APP.rptCharts.status = new Chart(ctxS, {
                    type: 'doughnut',
                    data: {
                        labels: ['มาตามนัดปกติ', 'ขาดนัด', 'ปฏิเสธวัคซีน', 'ย้ายที่อยู่', 'อื่นๆ'],
                        datasets: [{
                            data: [sm.onTime || 0, sm.missed || 0, sm.refused || 0, sm.moved || 0, sm.other || 0],
                            backgroundColor: ['#28c76f', '#ff9f43', '#ea5455', '#f59e0b', '#b0b7c3'],
                            borderWidth: 0,
                            hoverOffset: 8
                        }]
                    },
                    options: {
                        responsive: true,
                        plugins: {
                            legend: { position: 'bottom', labels: { font: { family: 'Kanit',
                                    size: 12 }, padding: 14 } },
                            tooltip: {
                                callbacks: {
                                    label: function(ctx) {
                                        const pct = sm.total > 0 ? Math.round(ctx.raw /
                                            sm.total * 100) : 0;
                                        return ' ' + ctx.label + ': ' + ctx.raw +
                                            ' ครั้ง (' + pct + '%)';
                                    }
                                }
                            }
                        }
                    }
                });
            }

            const ctxV = document.getElementById('rptChartVillage');
            if (ctxV && villageEntries.length > 0) {
                APP.rptCharts.village = new Chart(ctxV, {
                    type: 'bar',
                    data: {
                        labels: villageEntries.map(function(e) { return e[0]; }),
                        datasets: [{
                            label: 'จำนวนครั้ง',
                            data: villageEntries.map(function(e) { return e[1]; }),
                            backgroundColor: ['#0284c7', '#28c76f', '#ff9f43',
                                '#ea5455', '#9c27b0', '#17a2b8', '#ffc107',
                                '#6c757d'
                            ],
                            borderRadius: 7
                        }]
                    },
                    options: {
                        responsive: true,
                        plugins: { legend: { display: false } },
                        scales: {
                            y: { beginAtZero: true, ticks: { stepSize: 1,
                                    font: { family: 'Kanit' } } },
                            x: { ticks: { font: { family: 'Kanit', size: 11 } } }
                        }
                    }
                });
            }
        }, 100);
    }

    function renderRptTable(records, total) {
        const wrap = document.getElementById('rptTableWrap');
        if (!wrap) return;

        destroyDT('rptTable');

        wrap.innerHTML =
            '<div class="rpt-table-card">' +
            '<div class="rpt-table-header">' +
            '<div class="rpt-table-title"><i class="fas fa-table"></i> รายละเอียดการติดตาม' +
            '<span class="rpt-count-tag">' + total + ' รายการ</span></div>' +
            '</div>' +
            '<div class="data-table" style="width:100%; overflow:hidden;"><table id="rptTable" class="display nowrap" style="width:100%;">' +
            '<thead><tr>' +
            '<th>ลำดับ</th>' +
            '<th>' + esc(APP.rptHeaders[0] || 'Timestamp') + '</th>' +
            '<th>' + esc(APP.rptHeaders[1] || 'Reporter') + '</th>' +
            '<th>' + esc(APP.rptHeaders[2] || 'Village') + '</th>' +
            '<th>' + esc(APP.rptHeaders[3] || 'ChildName') + '</th>' +
            '<th>' + esc(APP.rptHeaders[5] || 'Vaccine') + '</th>' +
            '<th>' + esc(APP.rptHeaders[6] || 'Status') + '</th>' +
            '<th>หมายเหตุ / ข้อมูลที่อยู่ใหม่</th>' +
            '<th>' + esc(APP.rptHeaders[4] || 'GPS') + '</th>' +
            '<th>' + esc(APP.rptHeaders[7] || 'Files') + '</th>' +
            '<th>จัดการ</th>' +
            '</tr></thead>' +
            '<tbody>' +
            (records.length > 0 ?
                records.map(function(r, idx) {
                    const rowCls = r.status === 'ตามนัดปกติ' ? 'rpt-row-ontime' :
                        r.status === 'ขาดนัด' ? 'rpt-row-missed' :
                        r.status === 'ปฏิเสธวัคซีน' ? 'rpt-row-refused' :
                        (r.status === 'ย้ายที่อยู่' || (r.status && r.status.includes('ย้าย'))) ? 'rpt-row-moved' : '';
                    return '<tr class="' + rowCls + '">' +
                        '<td style="text-align:center;color:#aaa;font-size:12px">' + (idx + 1) + '</td>' +
                        '<td style="white-space:nowrap;font-size:12px">' + formatDateTime(r.timestamp) + '</td>' +
                        '<td>' + esc(r.reporter) + '</td>' +
                        '<td>' + esc(r.village) + '</td>' +
                        '<td style="font-weight:500">' + esc(r.childName) + '</td>' +
                        '<td>' + (r.vaccine ?
                            '<span style="background:#e8eaff;color:#0284c7;border-radius:5px;padding:2px 8px;font-size:12px">' +
                            esc(r.vaccine) + '</span>' :
                            '<span style="color:#ccc">-</span>') + '</td>' +
                        '<td><span class="status-badge ' + getStatusClass(r.status) + '">' + esc(r.status || '-') + '</span></td>' +
                        '<td style="font-size:12.5px;max-width:250px;white-space:normal;color:#334155;">' + esc(r.remarks || r.Remarks || '-') + '</td>' +
                        '<td>' + (r.hasGps ?
                            '<a class="gps-link" href="https://www.openstreetmap.org/?mlat=' +
                            (r.gps ? r.gps.split(',')[0] : '') + '&mlon=' + (r.gps ? r.gps.split(',')[1] : '') + '#map=15/' + (r.gps || '') +
                            '" target="_blank"><i class="fas fa-map-marker-alt"></i> ดูแผนที่</a>' :
                            '<span style="color:#ccc;font-size:12px">-</span>') + '</td>' +
                        '<td style="font-size:12px;color:#888">' + esc(r.files || '-') + '</td>' +
                        '<td style="white-space:nowrap;"><button class="action-btn edit" title="แก้ไขการติดตาม" onclick="window.onEditTrackingClick(' + idx + ')" style="font-size:11px;"><i class="fas fa-edit"></i> แก้ไข</button>' + ((APP.currentUser && (APP.currentUser.role === 'Admin_Ampur' || APP.currentUser.role === 'Admin_HOS' || APP.currentUser.role === 'admin' || APP.currentUser.role === 'staff_amp' || (typeof isAdminAmpurUser === 'function' && isAdminAmpurUser()))) ? ' <button class="action-btn delete" title="ลบรายการติดตามนี้" onclick="window.onDeleteTrackingByIndex(' + idx + ')" style="font-size:11px;background:#fee2e2;color:#ef4444;border:1px solid #fca5a5;padding:3px 8px;border-radius:6px;cursor:pointer;margin-left:4px;"><i class="fas fa-trash-alt"></i> ลบ</button>' : '') + '</td>' +
                        '</tr>';
                }).join('') :
                '') +
            '</tbody></table></div>' +
            '</div>';

        if (records.length > 0) {
            initDT('rptTable', {
                pageLength: 25,
                lengthMenu: [
                    [10, 25, 50, 100, -1],
                    [10, 25, 50, 100, "ทั้งหมด"]
                ],
                order: [
                    [1, 'desc']
                ],
                scrollX: true,
                autoWidth: false,
                columnDefs: [{ orderable: false, targets: [8, 9, 10] }]
            });
            setTimeout(function() {
                if ($.fn.DataTable.isDataTable('#rptTable')) {
                    $('#rptTable').DataTable().columns.adjust().draw();
                }
            }, 200);
        }
    }

    function exportRptCsv() {
        if (!APP.rptAllRecords || APP.rptAllRecords.length === 0) {
            return Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับ export', 'info');
        }

        const selStatus = (document.getElementById('rptStatus') || {}).value || 'ทั้งหมด';
        const isMoved = selStatus === 'ย้ายที่อยู่';

        const rows = [];
        rows.push([
            'ลำดับ',
            'วันที่-เวลาบันทึก (Timestamp)',
            'ผู้รายงาน (Reporter)',
            'หมู่บ้าน (Village)',
            'ชื่อ-นามสกุลเด็ก (ChildName)',
            'วัคซีน (Vaccine)',
            'สถานะการติดตาม (Status)',
            'หมายเหตุ / ข้อมูลที่อยู่ใหม่ (Remarks)',
            'วันที่ติดตามจริง (VisitDate)',
            'พิกัด GPS',
            'ไฟล์แนบ (Files)'
        ]);

        APP.rptAllRecords.forEach(function(r, i) {
            rows.push([
                i + 1,
                formatDateTime(r.timestamp),
                r.reporter || '',
                r.village || '',
                r.childName || '',
                r.vaccine || '',
                r.status || '',
                r.remarks || r.Remarks || '',
                r.visitDate || r.VisitDate || '',
                r.gps || '',
                r.files || ''
            ]);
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
        const prefix = isMoved ? 'VCC_Moved_Report_' : 'VCC_tracking_report_';
        a.download = prefix + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function exportRptExcel() {
        if (!APP.rptAllRecords || APP.rptAllRecords.length === 0) {
            return Swal.fire('แจ้งเตือน', 'ไม่มีข้อมูลสำหรับ export', 'info');
        }

        const selStatus = (document.getElementById('rptStatus') || {}).value || 'ทั้งหมด';
        const isMoved = selStatus === 'ย้ายที่อยู่';

        const rows = [
            [
                'ลำดับ',
                'วันที่-เวลาบันทึก (Timestamp)',
                'ผู้รายงาน (Reporter)',
                'หมู่บ้าน (Village)',
                'ชื่อ-นามสกุลเด็ก (ChildName)',
                'วัคซีน (Vaccine)',
                'สถานะการติดตาม (Status)',
                'หมายเหตุ / ข้อมูลที่อยู่ใหม่ (Remarks)',
                'วันที่ติดตามจริง (VisitDate)',
                'พิกัด GPS',
                'ไฟล์แนบ (Files)'
            ]
        ];

        APP.rptAllRecords.forEach(function(r, i) {
            rows.push([
                i + 1,
                formatDateTime(r.timestamp),
                r.reporter || '',
                r.village || '',
                r.childName || '',
                r.vaccine || '',
                r.status || '',
                r.remarks || r.Remarks || '',
                r.visitDate || r.VisitDate || '',
                r.gps || '',
                r.files || ''
            ]);
        });

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(rows);
        ws['!cols'] = [6, 20, 18, 15, 25, 20, 15, 32, 15, 22, 12].map(w => ({ wch: w }));

        const sheetName = isMoved ? 'เด็กย้ายที่อยู่' : 'รายงานการติดตาม';
        XLSX.utils.book_append_sheet(wb, ws, sheetName);

        const prefix = isMoved ? 'VCC_Moved_Report_' : 'VCC_tracking_report_';
        const fileName = prefix + new Date().toISOString().slice(0, 10) + '.xlsx';
        XLSX.writeFile(wb, fileName);

        Swal.fire({
            icon: 'success',
            title: 'ส่งออก Excel สำเร็จ',
            text: fileName + ' (' + APP.rptAllRecords.length + ' รายการ)',
            timer: 2500,
            showConfirmButton: false
        });
    }

