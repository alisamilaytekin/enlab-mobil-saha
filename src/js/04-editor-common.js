// ============================================================================
// HIZLI RAPOR - 04-EDITOR-COMMON.JS
// Açıklama: Rapor Editörü Ana Gövde, Ortak Firma ve Ölçüm Aletleri
// Satır Aralığı: 5203 - 5946 (744 satır)
// ============================================================================

async function renderInspectionEditor(inspectionId, overrideTemplateId = null) {

    let insp = null;

    try {

        const res = await fetch(`/api/inspections/${inspectionId}`);

        if (res.ok) {

            const raw = await res.json();

            insp = normalizeInspection(raw.inspection || raw);

        }

    } catch (e) {}



    if (!insp || !insp.id) {

        insp = normalizeInspection({

            id: inspectionId || String(Date.now()),

            work_order_id: '',

            work_order_code: '',

            company_name: '',

            equipment_name: 'Elektrik İç Tesisatı',

            report_no: '',

            inspection_date: '',

            inspector: 'Ali Şamil Aytekin',

            serial_no: '',

            location: '',

            template_id: overrideTemplateId || '2201',

            template_code: 'TKM-FR.318',

            status: 'Tamamlanacak',

            result: 'UYGUN',

            data_json: '{}'

        });

    }



    if (overrideTemplateId && String(overrideTemplateId) !== String(insp.template_id)) {

        insp.template_id = String(overrideTemplateId);

        const tplMeta = (window.ENLAB_REPORT_TEMPLATES || []).find(t => String(t.id) === String(overrideTemplateId));

        if (tplMeta) insp.template_code = tplMeta.code;

    }



    const localRaw = localStorage.getItem(`enlab_insp_${insp.id}`);

    let localData = null;

    if (localRaw) {

        try { localData = JSON.parse(localRaw); } catch (e) {}

    }



    const formData = Object.assign({}, insp.form_data || {}, localData || {});

    if (!formData.answers) formData.answers = {};

    if (!formData.tableRows) formData.tableRows = {};

    if (!formData.specializedFields) formData.specializedFields = {};

    if (!formData.specializedChecks) formData.specializedChecks = {};

    if (!formData.specializedRows) formData.specializedRows = [];

    if (!formData.photos) formData.photos = [];

    if (formData.defectNotes === undefined) formData.defectNotes = '';

    if (formData.generalNotes === undefined) formData.generalNotes = '';

    if (!formData.overallResult) formData.overallResult = 'UYGUN';

    if (formData.nextInspectionDate === undefined) formData.nextInspectionDate = '';

    if (!formData.grounding) formData.grounding = { details: {}, detected: {}, method: 'Çevrim empedansı', points: [], selectivity: [] };

    if (!formData.generator) formData.generator = { info: {}, equipment: {}, checks: {}, potential: {}, measurements: {}, battery: {}, devices: [] };





    AppState.currentInspection = insp;

    AppState.currentFormData = formData;

    AppState.activeAreaIndex = 0;



    paintInspectionEditorUI();

}



function paintInspectionEditorUI() {
    const container = document.getElementById('pageContent');
    const insp = AppState.currentInspection;
    if (!container || !insp) return;

    // Scroll ve odak koruma (kullanıcının en üste atılmasını ve odak kaybını önler)
    const prevScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    const activeEl = document.activeElement;
    const activeId = activeEl && activeEl.id ? activeEl.id : null;
    let selStart = null, selEnd = null;
    if (activeEl && ('selectionStart' in activeEl)) {
        selStart = activeEl.selectionStart;
        selEnd = activeEl.selectionEnd;
    }

    

    if (container) container.classList.add('pb-8');

    const isStudioTemplate = Boolean(window.StudioTemplateManager && window.StudioTemplateManager.isStudioTemplateId(insp.template_id));

    const isElectrical2201 = !isStudioTemplate && String(insp.template_id) === '2201' && AppState.electricalTemplate && AppState.electricalTemplate.areas;

    const isGrounding2202 = !isStudioTemplate && String(insp.template_id) === '2202';

    const isGenerator2205 = !isStudioTemplate && String(insp.template_id) === '2205';



    const templateOptions = (window.ENLAB_REPORT_TEMPLATES || []).map(t => `

        <option value="${t.id}" ${String(t.id) === String(insp.template_id) ? 'selected' : ''}>

            ${t.code} - ${t.name}

        </option>

    `).join('');



    const wo = (window.OfflineDB?.state?.workOrders || []).find(w => String(w.id) === String(insp.work_order_id)) || AppState.currentWorkOrder || {};

    const jobNotes = wo.field_notes || '';



    let editorBodyHtml = '';

    if (isStudioTemplate && typeof window.renderStudioTemplateEditor === 'function') {

        editorBodyHtml = window.renderStudioTemplateEditor(insp, AppState.currentFormData);

    } else if (isElectrical2201) {

        editorBodyHtml = renderElectrical2201Editor();

    } else if (isGrounding2202) {

        editorBodyHtml = renderGrounding2202Editor();

    } else if (isGenerator2205) {

        editorBodyHtml = renderGenerator2205Editor();

    } else {

        editorBodyHtml = renderSpecializedTemplateEditor();

    }



    container.innerHTML = `

        <div class="max-w-2xl mx-auto space-y-3 pb-8">

            <!-- SWISS PRECISION EDITOR HEADER (NO NESTED BOXES, 36-40PX TOUCH FLOOR) -->

            <div class="card-craft-white p-3 space-y-2.5">

                <div class="flex items-center justify-between gap-2">

                    <button onclick="if(typeof flushPendingAutoSave==='function') flushPendingAutoSave(); navigateTo('work-order-details', {id: '${insp.work_order_id || 43129}'})" class="h-9 px-3 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-xs rounded-xl shrink-0 transition border border-slate-200 flex items-center gap-1.5">

                        <i class="fa-solid fa-arrow-left text-[11px]"></i>
                        <span>Geri</span>

                    </button>

                    <div class="flex items-center gap-1.5 shrink-0">

                        <button onclick="document.getElementById('editorNotebookDrawer')?.classList.toggle('hidden')" class="h-9 px-2.5 bg-amber-50 hover:bg-amber-100 active:scale-95 text-amber-900 font-bold text-xs rounded-xl border border-amber-200 transition flex items-center gap-1" title="Saha Notları">

                            <i class="fa-solid fa-note-sticky text-amber-600"></i>
                            <span class="hidden sm:inline">Notlar</span>

                        </button>

                        <button onclick="saveCurrentInspection(true)" class="h-9 px-3.5 btn-craft-primary active:scale-95 text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5">

                            <i class="fa-solid fa-floppy-disk"></i>
                            <span>Kaydet</span>

                        </button>

                        <button onclick="printOfficialReport()" class="h-9 px-3.5 btn-craft-dark active:scale-95 text-amber-400 font-bold text-xs rounded-xl flex items-center gap-1.5 transition">

                            <i class="fa-solid fa-file-pdf"></i>
                            <span>PDF</span>

                        </button>

                    </div>

                </div>



                <div class="pt-2 border-t border-slate-100 space-y-1.5">

                    <div class="flex items-center justify-between gap-2 text-xs">

                        <div class="min-w-0 flex-1 flex items-center gap-1.5">

                            <i class="fa-solid fa-building text-slate-400 text-[11px] shrink-0"></i>

                            <span class="font-bold text-slate-700 truncate">${escapeHtml(insp.customer_name || 'Firma')}</span>

                        </div>

                        <span class="px-2 py-0.5 bg-slate-100 border border-slate-200/80 text-slate-600 font-semibold text-[11px] rounded-md shrink-0">
                            ${getCleanTemplateTypeLabel(insp.template_id, insp.template_code)}
                        </span>

                    </div>

                    <!-- TEMİZ EKİPMAN / PANO ADI GİRİŞİ -->
                    <div class="flex items-center gap-2">

                        <label class="text-xs font-bold text-slate-700 shrink-0 flex items-center gap-1.5">

                            <i class="fa-solid fa-bolt text-amber-500 text-xs"></i>

                            <span>Pano / Ekipman:</span>

                        </label>

                        <input type="text"

                            value="${escapeHtml(insp.equipment_name || '')}"

                            placeholder="Örn: ADP, TDP-1..."

                            oninput="updateInspectionName(this.value)"

                            class="flex-1 min-w-0 h-9 bg-slate-50 border border-slate-300 rounded-xl px-3 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none">

                    </div>

                </div>

            </div>



            <!-- COLLAPSIBLE NOTEBOOK DRAWER -->

            <div id="editorNotebookDrawer" class="hidden bg-amber-50 rounded-xl border border-amber-300 p-3 space-y-2">

                <div class="flex items-center justify-between gap-2">

                    <span class="font-bold text-xs text-amber-950">Başlık Notları</span>

                    <div class="flex items-center gap-1">

                        <button onclick="transferJobNotesToReport('general')" class="px-2 py-1 bg-sky-600 text-white font-bold text-[11px] rounded">

                            Notlara Aktar

                        </button>

                        <button onclick="transferJobNotesToReport('defect')" class="px-2 py-1 bg-rose-600 text-white font-bold text-[11px] rounded">

                            Kusurlara Aktar

                        </button>

                    </div>

                </div>

                <textarea id="editorJobNotesArea" rows="3"

                    oninput="saveWorkOrderNotesRealtime('${insp.work_order_id || 43129}', this.value)"

                    placeholder=""

                    class="w-full border border-amber-300 bg-white rounded-lg p-2 text-xs text-slate-900 focus:outline-none">${jobNotes}</textarea>

            </div>



            <div id="editorDynamicBody" class="space-y-3">

                ${editorBodyHtml}

            </div>

        </div>

    `;
    // Scroll pozisyonunu derhal eski yerine döndür
    if (prevScrollY > 0) {
        window.scrollTo({ top: prevScrollY, behavior: 'instant' });
        requestAnimationFrame(() => {
            window.scrollTo({ top: prevScrollY, behavior: 'instant' });
        });
    }

    // Odaklanılmış eleman varsa odağı ve imleç konumunu geri yükle
    if (activeId) {
        const el = document.getElementById(activeId);
        if (el) {
            try {
                el.focus();
                if (selStart !== null && selEnd !== null && ('setSelectionRange' in el)) {
                    el.setSelectionRange(selStart, selEnd);
                }
            } catch (e) {}
        }
    }
}



function updateInspectionName(newName) {

    if (!AppState.currentInspection) return;

    AppState.currentInspection.equipment_name = newName;

    if (AppState.currentFormData) {

        if (!AppState.currentFormData.companyInfo) AppState.currentFormData.companyInfo = {};

        AppState.currentFormData.companyInfo.equipmentName = newName;

        // 2201: 5.1 ve 6.1 Pano Adı alanlarını üstteki Ekipman Adı ile otomatik senkron tut
        if (String(AppState.currentInspection.template_id) === '2201' && AppState.currentFormData.answers) {
            const serial = (AppState.currentFormData.companyInfo.serialCode || AppState.currentInspection.serial_no || '').trim();
            const fullPanelLabel = serial && newName ? `${newName} (${serial})` : (newName || '');
            AppState.currentFormData.answers['q_4806ef6b-a811-4c26-b76f-6467779e5499'] = newName || '';
            AppState.currentFormData.answers['q_3e5cfce4-bb64-4339-b086-f0947d8dbccb'] = fullPanelLabel;
        } else if (window.StudioTemplateManager && window.StudioTemplateManager.isStudioTemplateId(AppState.currentInspection.template_id) && typeof window.syncEquipmentNameToStudioSchema === 'function') {
            window.syncEquipmentNameToStudioSchema(AppState.currentInspection, AppState.currentFormData, newName);
        }

    }

    const item = AppState.inspectionsCache.find(x => String(x.id) === String(AppState.currentInspection.id));

    if (item) item.equipment_name = newName;

    triggerAutoSave();

}



function ensureCompanyInfo() {

    const insp = AppState.currentInspection || {};

    const fd = AppState.currentFormData;

    if (!fd) return;

    if (!fd.companyInfo) fd.companyInfo = {};

    const wo = (window.OfflineDB?.state?.workOrders || []).find(w => String(w.id) === String(insp.work_order_id)) || AppState.currentWorkOrder || {};

    if (!fd.companyInfo.firmName) fd.companyInfo.firmName = insp.customer_name || insp.company_name || wo.company_name || '';

    if (!fd.companyInfo.address) fd.companyInfo.address = insp.address || wo.company_address || '';

    if (!fd.companyInfo.isgKatipNo) fd.companyInfo.isgKatipNo = insp.isg_katip_no || wo.isg_katip_no || '';

    if (!fd.companyInfo.sgkSicilNo) fd.companyInfo.sgkSicilNo = insp.sgk_sicil_no || wo.sgk_sicil_no || '';

    if (!fd.companyInfo.contactEmail) fd.companyInfo.contactEmail = insp.contact_email || insp.customer_email || wo.contact_email || '';

    if (fd.companyInfo.equipmentName === undefined) fd.companyInfo.equipmentName = insp.equipment_name || '';

    if (fd.companyInfo.serialCode === undefined) fd.companyInfo.serialCode = insp.serial_no || '';

    if (fd.companyInfo.startEndTime === undefined) fd.companyInfo.startEndTime = '';

    if (fd.companyInfo.reportNo === undefined) fd.companyInfo.reportNo = insp.report_no || '';

    if (fd.companyInfo.reportDate === undefined) fd.companyInfo.reportDate = insp.inspection_date || '';

    if (fd.companyInfo.nextControlDate === undefined) fd.companyInfo.nextControlDate = fd.nextInspectionDate || '';

    // İlk kez rapora girildiğinde tarih, saat ve sonraki kontrol tarihini otomatik ayarla
    const ci = fd.companyInfo;
    if (!ci._dateTimeInitialized) {
        if (ci.startEndTime && String(ci.startEndTime).trim()) {
            // Mevcut eski formatlı kaydı koru ve parçalayabildiklerini picker'lara aktar
            const raw = String(ci.startEndTime).trim();
            const times = raw.match(/\b(\d{1,2}:\d{2})\b/g) || [];
            const dates = raw.match(/\b(\d{1,2}\.\d{1,2}\.\d{4})\b/g) || [];
            ci.controlStartDate = toIsoDate(dates[0] || insp.inspection_date || ci.reportDate) || getLocalTodayIso();
            ci.controlEndDate = toIsoDate(dates[1] || dates[0] || ci.controlStartDate) || ci.controlStartDate;
            ci.controlStartTime = times[0] ? times[0].padStart(5, '0') : '';
            ci.controlEndTime = times[1] ? times[1].padStart(5, '0') : '';
        } else {
            const prefs = (typeof ReportDateTimePrefs !== 'undefined') ? ReportDateTimePrefs.get() : { fixedStartTime: '', fixedEndTime: '' };
            const todayIso = getLocalTodayIso();
            const startTime = prefs.fixedStartTime || getLocalNowHHMM();
            const endTime = prefs.fixedEndTime || '';
            let endIso = todayIso;
            if (prefs.fixedStartTime && prefs.fixedEndTime && prefs.fixedEndTime < prefs.fixedStartTime) {
                endIso = addDaysIso(todayIso, 1);
            }
            ci.controlStartDate = todayIso;
            ci.controlStartTime = startTime;
            ci.controlEndDate = endIso;
            ci.controlEndTime = endTime;
            ci.startEndTime = formatStartEndTimeDisplay(todayIso, startTime, endIso, endTime);
            const trStart = toTrDate(todayIso);
            ci.reportDate = trStart;
            insp.inspection_date = trStart;
            const months = (typeof ReportDateTimePrefs !== 'undefined') ? ReportDateTimePrefs.getValidityMonths(insp.template_id) : 12;
            const nextTr = toTrDate(addMonthsIso(todayIso, months));
            fd.nextInspectionDate = nextTr;
            ci.nextControlDate = nextTr;
        }
        ci._dateTimeInitialized = true;
    } else {
        if (!ci.controlStartDate) ci.controlStartDate = toIsoDate(insp.inspection_date || ci.reportDate) || getLocalTodayIso();
        if (!ci.controlEndDate) ci.controlEndDate = ci.controlStartDate;
        if (!ci.startEndTime) {
            ci.startEndTime = formatStartEndTimeDisplay(ci.controlStartDate, ci.controlStartTime, ci.controlEndDate, ci.controlEndTime);
        }
    }

}

function syncReportNextDateFromStart(baseIso) {
    const fd = AppState.currentFormData;
    const insp = AppState.currentInspection;
    if (!fd || !insp || !baseIso) return;
    if (!fd.companyInfo) fd.companyInfo = {};
    const months = (typeof ReportDateTimePrefs !== 'undefined') ? ReportDateTimePrefs.getValidityMonths(insp.template_id) : 12;
    const nextIso = addMonthsIso(baseIso, months);
    const nextTr = toTrDate(nextIso);
    fd.nextInspectionDate = nextTr;
    fd.companyInfo.nextControlDate = nextTr;
    const qNext = document.getElementById('editorQuickNextDateInput');
    if (qNext && qNext.value !== nextIso) qNext.value = nextIso;
    const sNext = document.getElementById('editorNextControlDateInput');
    if (sNext && sNext.value !== nextIso) sNext.value = nextIso;
}

function updateReportDateTimeField(field, value) {
    ensureCompanyInfo();
    const ci = AppState.currentFormData.companyInfo;
    const insp = AppState.currentInspection;
    ci._dateTimeInitialized = true;

    if (field === 'startDate') {
        const iso = toIsoDate(value);
        if (!iso) return;
        const prevStart = ci.controlStartDate;
        ci.controlStartDate = iso;
        if (!ci.controlEndDate || ci.controlEndDate === prevStart || ci.controlEndDate < iso) {
            ci.controlEndDate = (ci.controlStartTime && ci.controlEndTime && ci.controlEndTime < ci.controlStartTime)
                ? addDaysIso(iso, 1)
                : iso;
            const endDateEl = document.getElementById('editorEndDateInput');
            if (endDateEl) endDateEl.value = ci.controlEndDate;
        }
        const tr = toTrDate(iso);
        ci.reportDate = tr;
        if (insp) insp.inspection_date = tr;
        const repDateEl = document.getElementById('editorReportDateInput');
        if (repDateEl) repDateEl.value = iso;
        syncReportNextDateFromStart(iso);
    } else if (field === 'startTime') {
        ci.controlStartTime = String(value || '').trim();
        if (ci.controlStartDate) syncReportNextDateFromStart(ci.controlStartDate);
    } else if (field === 'endDate') {
        const iso = toIsoDate(value);
        if (iso) {
            ci.controlEndDate = iso;
            const curRepIso = toIsoDate(ci.reportDate || (insp && insp.inspection_date) || '');
            if (!curRepIso || curRepIso < iso) {
                const tr = toTrDate(iso);
                ci.reportDate = tr;
                if (insp) insp.inspection_date = tr;
                const repDateEl = document.getElementById('editorReportDateInput');
                if (repDateEl) repDateEl.value = iso;
            }
        }
    } else if (field === 'endTime') {
        ci.controlEndTime = String(value || '').trim();
        if (ci.controlStartDate && ci.controlStartTime && ci.controlEndTime && ci.controlEndTime < ci.controlStartTime && ci.controlEndDate === ci.controlStartDate) {
            ci.controlEndDate = addDaysIso(ci.controlStartDate, 1);
            const endDateEl = document.getElementById('editorEndDateInput');
            if (endDateEl) endDateEl.value = ci.controlEndDate;
            const curRepIso = toIsoDate(ci.reportDate || (insp && insp.inspection_date) || '');
            if (!curRepIso || curRepIso < ci.controlEndDate) {
                const tr = toTrDate(ci.controlEndDate);
                ci.reportDate = tr;
                if (insp) insp.inspection_date = tr;
                const repDateEl = document.getElementById('editorReportDateInput');
                if (repDateEl) repDateEl.value = ci.controlEndDate;
            }
        }
        if (ci.controlStartDate && !AppState.currentFormData.nextInspectionDate) {
            syncReportNextDateFromStart(ci.controlStartDate);
        }
    }

    ci.startEndTime = formatStartEndTimeDisplay(ci.controlStartDate, ci.controlStartTime, ci.controlEndDate, ci.controlEndTime);
    const previewEl = document.getElementById('editorStartEndPreview');
    if (previewEl) previewEl.textContent = ci.startEndTime || '-';
    triggerAutoSave();
}

function setReportEndTimeNow() {
    ensureCompanyInfo();
    const ci = AppState.currentFormData.companyInfo;
    const nowTime = getLocalNowHHMM();
    const todayIso = getLocalTodayIso();
    ci.controlEndTime = nowTime;
    ci.controlEndDate = todayIso;
    ci.selectedEndOffset = 'now';
    const endTimeEl = document.getElementById('editorEndTimeInput');
    if (endTimeEl) endTimeEl.value = nowTime;
    const endDateEl = document.getElementById('editorEndDateInput');
    if (endDateEl) endDateEl.value = todayIso;
    updateReportDateTimeField('endTime', nowTime);
    paintInspectionEditorUI();
}

function setReportEndTimeOffset(offsetMinutes = 30) {
    ensureCompanyInfo();
    const ci = AppState.currentFormData.companyInfo;
    const startStr = String(ci.controlStartTime || getLocalNowHHMM()).trim();
    const m = startStr.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return setReportEndTimeNow();
    const baseMins = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    const nextTotal = baseMins + (parseInt(offsetMinutes, 10) || 30);
    const dayShift = Math.floor(nextTotal / 1440);
    const rem = ((nextTotal % 1440) + 1440) % 1440;
    const hh = String(Math.floor(rem / 60)).padStart(2, '0');
    const mm = String(rem % 60).padStart(2, '0');
    const newEndTime = `${hh}:${mm}`;
    const startIso = ci.controlStartDate || getLocalTodayIso();
    const newEndIso = dayShift > 0 ? addDaysIso(startIso, dayShift) : startIso;
    ci.controlEndDate = newEndIso;
    ci.controlEndTime = newEndTime;
    ci.selectedEndOffset = Number(offsetMinutes);
    const endTimeEl = document.getElementById('editorEndTimeInput');
    if (endTimeEl) endTimeEl.value = newEndTime;
    const endDateEl = document.getElementById('editorEndDateInput');
    if (endDateEl) endDateEl.value = newEndIso;
    updateReportDateTimeField('endTime', newEndTime);
    paintInspectionEditorUI();
}

function toggleCompanyDetailsEdit() {
    AppState.showCompanyDetailsEdit = !AppState.showCompanyDetailsEdit;
    paintInspectionEditorUI();
}

function toggleDeviceRowDetails(dIdx) {
    if (!AppState.expandedDeviceRows) AppState.expandedDeviceRows = {};
    AppState.expandedDeviceRows[dIdx] = !AppState.expandedDeviceRows[dIdx];
    paintInspectionEditorUI();
}

function updateReportDateManual(isoVal) {
    const iso = toIsoDate(isoVal);
    if (!iso || !AppState.currentInspection || !AppState.currentFormData) return;
    ensureCompanyInfo();
    const tr = toTrDate(iso);
    AppState.currentInspection.inspection_date = tr;
    AppState.currentFormData.companyInfo.reportDate = tr;
    syncReportNextDateFromStart(iso);
    triggerAutoSave();
}

function updateReportNextDateManual(isoVal) {
    const iso = toIsoDate(isoVal);
    if (!AppState.currentFormData) return;
    if (!AppState.currentFormData.companyInfo) AppState.currentFormData.companyInfo = {};
    const tr = iso ? toTrDate(iso) : '';
    AppState.currentFormData.nextInspectionDate = tr;
    AppState.currentFormData.companyInfo.nextControlDate = tr;
    const qNext = document.getElementById('editorQuickNextDateInput');
    if (qNext && qNext.value !== iso) qNext.value = iso;
    const sNext = document.getElementById('editorNextControlDateInput');
    if (sNext && sNext.value !== iso) sNext.value = iso;
    triggerAutoSave();
}

window.updateReportDateTimeField = updateReportDateTimeField;
window.setReportEndTimeNow = setReportEndTimeNow;
window.setReportEndTimeOffset = setReportEndTimeOffset;
window.toggleCompanyDetailsEdit = toggleCompanyDetailsEdit;
window.toggleDeviceRowDetails = toggleDeviceRowDetails;
window.updateReportDateManual = updateReportDateManual;
window.updateReportNextDateManual = updateReportNextDateManual;



function renderSharedCompanyInfoSection() {

    ensureCompanyInfo();

    const insp = AppState.currentInspection || {};

    const ci = AppState.currentFormData.companyInfo;

    const hasFirmData = Boolean((ci.firmName || '').trim());
    const showFirmInputs = !hasFirmData || Boolean(AppState.showCompanyDetailsEdit);

    return `

        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">

            <div class="px-3.5 py-2.5 bg-slate-800 text-white font-bold text-xs flex items-center justify-between gap-2">

                <span>1. Firma ve Rapor Bilgileri</span>

                <div class="flex items-center gap-2">
                    <span class="text-[11px] text-slate-300 font-mono hidden sm:inline">${escapeHtml(ci.reportNo || insp.report_no || '')}</span>
                    ${hasFirmData ? `
                        <button type="button" onclick="toggleCompanyDetailsEdit()"
                            class="px-2 py-0.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-100 text-[11px] font-bold flex items-center gap-1 transition">
                            <i class="fa-solid ${showFirmInputs ? 'fa-chevron-up' : 'fa-pen'} text-[10px] text-sky-400"></i>
                            <span>${showFirmInputs ? 'Firma Bilgilerini Gizle' : 'Firma Bilgilerini Düzenle'}</span>
                        </button>
                    ` : ''}
                </div>

            </div>

            <div class="p-3.5 space-y-2.5 text-xs">

                ${hasFirmData && !showFirmInputs ? `
                    <!-- SADE FİRMA ÖZET KARTI (Kafa karıştıran 5 mükerrer kutu yerine tek satır özet) -->
                    <div onclick="toggleCompanyDetailsEdit()" class="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200 cursor-pointer flex items-center justify-between gap-2 transition">
                        <div class="min-w-0 flex-1 space-y-0.5">
                            <div class="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                <i class="fa-solid fa-building text-sky-600 text-[11px]"></i>
                                <span>${escapeHtml(ci.firmName)}</span>
                                ${ci.address ? `<span class="text-slate-400 font-normal">·</span><span class="text-slate-600 font-medium truncate">${escapeHtml(ci.address)}</span>` : ''}
                            </div>
                            <div class="text-[10px] text-slate-500 flex items-center gap-2 flex-wrap font-mono">
                                ${ci.isgKatipNo ? `<span>İSG-KATİP: <strong>${escapeHtml(ci.isgKatipNo)}</strong></span>` : ''}
                                ${ci.sgkSicilNo ? `<span>SGK: <strong>${escapeHtml(ci.sgkSicilNo)}</strong></span>` : ''}
                                ${ci.contactEmail ? `<span><i class="fa-regular fa-envelope mr-0.5"></i>${escapeHtml(ci.contactEmail)}</span>` : ''}
                            </div>
                        </div>
                        <span class="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 font-bold text-[10px] shrink-0">Düzenle ▾</span>
                    </div>
                ` : `
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-2.5 rounded-xl bg-slate-50/70 border border-slate-200">
                        <div class="sm:col-span-2">
                            <label class="block font-bold text-slate-700 mb-1">Firma Adı</label>
                            <input type="text" value="${escapeHtml(ci.firmName || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.firmName=this.value; triggerAutoSave();"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-white">
                        </div>

                        <div class="sm:col-span-2">
                            <label class="block font-bold text-slate-700 mb-1">Periyodik Kontrol Adresi</label>
                            <input type="text" value="${escapeHtml(ci.address || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.address=this.value; triggerAutoSave();"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                        </div>

                        <div>
                            <label class="block font-bold text-slate-700 mb-1">İSG-KATİP Sözleşme ID</label>
                            <input type="text" value="${escapeHtml(ci.isgKatipNo || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.isgKatipNo=this.value; triggerAutoSave();"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                        </div>

                        <div>
                            <label class="block font-bold text-slate-700 mb-1">SGK Sicil No</label>
                            <input type="text" value="${escapeHtml(ci.sgkSicilNo || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.sgkSicilNo=this.value; triggerAutoSave();"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                        </div>

                        <div class="sm:col-span-2">
                            <label class="block font-bold text-slate-700 mb-1"><i class="fa-solid fa-envelope text-sky-600 mr-1"></i>Yetkili E-posta Adresi</label>
                            <input type="email" value="${escapeHtml(ci.contactEmail || '')}" placeholder="yetkili@firma.com"
                                oninput="AppState.currentFormData.companyInfo.contactEmail=this.value; AppState.currentInspection.contact_email=this.value; if(AppState.currentInspection.work_order_id && typeof saveWorkOrderEmailRealtime==='function'){saveWorkOrderEmailRealtime(AppState.currentInspection.work_order_id, this.value);} triggerAutoSave();"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                        </div>
                    </div>
                `}

                <div class="grid grid-cols-2 gap-2.5">
                    <div>
                        <label class="block font-bold text-slate-700 mb-1">Seri No / Pano Kodu</label>
                        <input type="text" value="${escapeHtml(ci.serialCode || '')}" placeholder="Örn: ADP-01"
                            oninput="AppState.currentFormData.companyInfo.serialCode=this.value; AppState.currentInspection.serial_no=this.value; triggerAutoSave();"
                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                    </div>

                    <div>
                        <label class="block font-bold text-slate-700 mb-1">Rapor No</label>
                        <input type="text" value="${escapeHtml(ci.reportNo || insp.report_no || '')}" placeholder=""
                            oninput="AppState.currentFormData.companyInfo.reportNo=this.value; AppState.currentInspection.report_no=this.value; triggerAutoSave();"
                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white">
                    </div>
                </div>

                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">

                    <div class="flex items-center justify-between gap-2 flex-wrap">

                        <span class="font-bold text-slate-800 text-xs flex items-center gap-1.5">

                            <i class="fa-solid fa-clock text-sky-600"></i>

                            <span>Kontrol Tarih &amp; Saati</span>

                        </span>

                        <span id="editorStartEndPreview" class="text-[11px] font-mono font-semibold text-sky-800 bg-white px-2 py-0.5 rounded border border-slate-200">${escapeHtml(ci.startEndTime || '-')}</span>

                    </div>

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">

                        <div>

                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Başlangıç Tarihi</label>

                            <input type="date" id="editorStartDateInput" value="${escapeHtml(toIsoDate(ci.controlStartDate || insp.inspection_date) || getLocalTodayIso())}"

                                onchange="updateReportDateTimeField('startDate', this.value)"

                                class="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white">

                        </div>

                        <div>

                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Başlangıç Saati</label>

                            <input type="time" id="editorStartTimeInput" value="${escapeHtml(ci.controlStartTime || '')}"

                                onchange="updateReportDateTimeField('startTime', this.value)"

                                class="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white">

                        </div>

                        <div>

                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Bitiş Tarihi</label>

                            <input type="date" id="editorEndDateInput" value="${escapeHtml(toIsoDate(ci.controlEndDate || ci.controlStartDate || insp.inspection_date) || getLocalTodayIso())}"

                                onchange="updateReportDateTimeField('endDate', this.value)"

                                class="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white">

                        </div>

                        <div>

                            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Bitiş Saati</label>

                            <input type="time" id="editorEndTimeInput" value="${escapeHtml(ci.controlEndTime || '')}"

                                onchange="updateReportDateTimeField('endTime', this.value)"

                                class="w-full border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-semibold bg-white">

                        </div>

                    </div>

                    <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 flex-wrap">
                        <div class="flex items-center gap-1 flex-wrap">
                            <span class="text-[10px] font-bold text-slate-500 mr-0.5">Hızlı Bitiş:</span>
                            <button type="button" onclick="setReportEndTimeOffset(20)" class="px-2 py-1 rounded-md text-[10px] font-bold border transition ${ci.selectedEndOffset === 20 ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-300'}">${ci.selectedEndOffset === 20 ? '✓ ' : ''}+20 dk</button>
                            <button type="button" onclick="setReportEndTimeOffset(30)" class="px-2 py-1 rounded-md text-[10px] font-bold border transition ${ci.selectedEndOffset === 30 ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-300'}">${ci.selectedEndOffset === 30 ? '✓ ' : ''}+30 dk</button>
                            <button type="button" onclick="setReportEndTimeOffset(60)" class="px-2 py-1 rounded-md text-[10px] font-bold border transition ${ci.selectedEndOffset === 60 ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-300'}">${ci.selectedEndOffset === 60 ? '✓ ' : ''}+1 Saat</button>
                            <button type="button" onclick="setReportEndTimeNow()" class="px-2 py-1 rounded-md text-[10px] font-bold border transition ${ci.selectedEndOffset === 'now' ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs' : 'bg-sky-100 hover:bg-sky-200 text-sky-800 border-sky-200'}">${ci.selectedEndOffset === 'now' ? '✓ ' : ''}Şimdi</button>
                        </div>

                        <div class="flex items-center gap-1.5">
                            <label class="text-[10px] font-bold text-slate-600">Sonraki Kontrol:</label>
                            <input type="date" id="editorQuickNextDateInput" value="${escapeHtml(toIsoDate(AppState.currentFormData.nextInspectionDate || ci.nextControlDate) || '')}"
                                onchange="updateReportNextDateManual(this.value)"
                                class="border border-slate-300 rounded-lg px-2 py-1 text-[11px] font-semibold bg-white">
                        </div>
                    </div>

                </div>

            </div>

        </div>

    `;

}



function isSharedMeasuringDeviceRowBlank(row) {
    if (!row || typeof row !== 'object') return true;
    return !String(row.name || '').trim()
        && !String(row.serial || '').trim()
        && !String(row.calDate || '').trim()
        && !String(row.validDate || '').trim()
        && !String(row.certNo || '').trim();
}

function ensureMeasuringDevices() {

    const fd = AppState.currentFormData;
    const insp = AppState.currentInspection;

    if (!fd) return;

    if (!Array.isArray(fd.measuringDevices)) {
        fd.measuringDevices = [];
    }

    const isBlankList = fd.measuringDevices.length === 0 || fd.measuringDevices.every(isSharedMeasuringDeviceRowBlank);
    if (!isBlankList && !fd._devicesInitialized) {
        fd._devicesInitialized = true;
    }

    if (!fd._devicesInitialized && isBlankList && window.MeasuringDevicesManager) {
        const mgr = window.MeasuringDevicesManager;
        if (mgr.isAutoApplyEnabled() && mgr.getAssignedDevices().length > 0) {
            mgr.applyDefaultsToFormData(fd, insp ? insp.template_id : null, false);
        }
    }

    if (!fd._devicesInitialized && fd.measuringDevices.length === 0) {
        fd.measuringDevices = [
            { name: '', serial: '', calDate: '', validDate: '', certNo: '' }
        ];
    }

}

function syncGeneratorMeasuringDevicesRef() {
    const fd = AppState.currentFormData;
    const insp = AppState.currentInspection;
    if (fd && insp && String(insp.template_id) === '2205' && fd.generator) {
        fd.generator.devices = fd.measuringDevices;
    }
}

function addManualMeasuringDeviceRow() {
    if (window.MeasuringDevicesManager && typeof window.MeasuringDevicesManager.isCloudManaged === 'function' && window.MeasuringDevicesManager.isCloudManaged()) {
        showToast('Yalnızca firma yöneticinizin atadığı ölçüm cihazlarını kullanabilirsiniz.', 'warning');
        return;
    }
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!Array.isArray(fd.measuringDevices)) fd.measuringDevices = [];
    fd.measuringDevices.push({ name: '', serial: '', calDate: '', validDate: '', certNo: '' });
    fd._devicesInitialized = true;
    syncGeneratorMeasuringDevicesRef();
    triggerAutoSave();
    paintInspectionEditorUI();
}

function removeMeasuringDeviceRow(dIdx) {
    const fd = AppState.currentFormData;
    if (!fd || !Array.isArray(fd.measuringDevices)) return;
    fd.measuringDevices.splice(dIdx, 1);
    fd._devicesInitialized = true;
    syncGeneratorMeasuringDevicesRef();
    triggerAutoSave();
    paintInspectionEditorUI();
}

function updateMeasuringDeviceCell(dIdx, field, val) {
    if (window.MeasuringDevicesManager && typeof window.MeasuringDevicesManager.isCloudManaged === 'function' && window.MeasuringDevicesManager.isCloudManaged()) {
        return;
    }
    const fd = AppState.currentFormData;
    if (!fd || !Array.isArray(fd.measuringDevices) || !fd.measuringDevices[dIdx]) return;
    fd.measuringDevices[dIdx][field] = val;
    fd._devicesInitialized = true;
    syncGeneratorMeasuringDevicesRef();
    triggerAutoSave();
}

window.addManualMeasuringDeviceRow = addManualMeasuringDeviceRow;
window.removeMeasuringDeviceRow = removeMeasuringDeviceRow;
window.updateMeasuringDeviceCell = updateMeasuringDeviceCell;

function renderSharedMeasuringDevicesSection(title = 'Ölçüm Aletleri Bilgileri') {

    ensureMeasuringDevices();

    const fd = AppState.currentFormData;

    const devices = fd.measuringDevices;
    const mgr = window.MeasuringDevicesManager || null;
    const hasCatalogUi = Boolean(mgr);
    const isLockedManaged = Boolean(mgr && typeof mgr.isCloudManaged === 'function' && mgr.isCloudManaged());

    const cardsHtml = devices.length ? devices.map((dev, dIdx) => {
        const subLabel = [dev.brand, dev.model].filter(Boolean).join(' ').trim();
        const calStatus = (mgr && dev.validDate) ? mgr.getCalibrationStatus(dev.validDate) : null;
        const isTherm = Boolean(dev.isThermal || (String(dev.category || '').toLowerCase().includes('termal')) || (String(dev.name || '').toLowerCase().includes('termal')));
        const isBlankRow = isSharedMeasuringDeviceRowBlank(dev);
        const isExpanded = isBlankRow || Boolean(AppState.expandedDeviceRows && AppState.expandedDeviceRows[dIdx]);
        const displayName = (dev.name || subLabel || `Cihaz #${dIdx + 1}`).trim();

        return `
                    <div class="p-2.5 rounded-xl border ${isTherm ? 'border-orange-200 bg-orange-50/30' : 'border-slate-200 bg-slate-50'} space-y-2">

                        <div class="flex items-center justify-between gap-2 flex-wrap">

                            <div onclick="toggleDeviceRowDetails(${dIdx})" class="flex items-center gap-1.5 flex-wrap min-w-0 flex-1 cursor-pointer">
                                <span class="w-5 h-5 rounded-md bg-slate-800 text-white font-mono font-bold text-[10px] flex items-center justify-center shrink-0">${dIdx + 1}</span>
                                <span class="font-bold text-slate-900 truncate">${escapeHtml(displayName)}</span>
                                ${subLabel && subLabel.toLowerCase() !== displayName.toLowerCase() ? `<span class="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-800 font-bold text-[10px] truncate max-w-[140px]">${escapeHtml(subLabel)}</span>` : ''}
                                ${dev.serial ? `<span class="text-[10px] font-mono text-slate-500">SN: <strong>${escapeHtml(dev.serial)}</strong></span>` : ''}
                                ${calStatus && calStatus.status !== 'unknown' ? `<span class="px-1.5 py-0.5 rounded-full border font-bold text-[9px] ${calStatus.badgeClass}">${escapeHtml(calStatus.label)}</span>` : ''}
                            </div>

                            <div class="flex items-center gap-1 shrink-0">
                                <button type="button" onclick="toggleDeviceRowDetails(${dIdx})"
                                    class="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-[10px] flex items-center gap-1 transition"
                                    title="Seri No ve Kalibrasyon detaylarını göster/gizle">
                                    <span>${isExpanded ? 'Gizle ▴' : 'Detay ▾'}</span>
                                </button>
                                ${hasCatalogUi ? `
                                    <button type="button" onclick="openReportSwapDeviceModal(${dIdx})"
                                        class="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-bold text-[10px] flex items-center gap-1 shadow-2xs transition">
                                        <i class="fa-solid fa-right-left"></i>
                                        <span>Değiştir</span>
                                    </button>
                                ` : ''}
                                <button type="button" onclick="removeMeasuringDeviceRow(${dIdx})"
                                    class="px-1.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-600 border border-rose-200 font-semibold text-[10px] flex items-center transition" title="Cihazı Rapordan Kaldır">
                                    <i class="fa-solid fa-trash-can"></i>
                                </button>
                            </div>

                        </div>

                        ${!isExpanded ? '' : `
                        <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80">

                            <div class="col-span-2">

                                <label class="block text-xs font-bold text-slate-700">Cihaz Adı</label>

                                <input type="text" value="${escapeHtml(dev.name || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'name', this.value)"

                                    class="w-full px-2 py-1.5 border border-slate-300 rounded-lg ${isLockedManaged ? 'bg-slate-100 text-slate-700' : 'bg-white'} font-semibold">

                            </div>

                            <div>

                                <label class="block text-xs font-bold text-slate-700">Seri No</label>

                                <input type="text" value="${escapeHtml(dev.serial || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'serial', this.value)"

                                    class="w-full px-2 py-1.5 border border-slate-300 rounded-lg ${isLockedManaged ? 'bg-slate-100 text-slate-700' : 'bg-white'}">

                            </div>

                            <div>

                                <label class="block text-xs font-bold text-slate-700">Sertifika No</label>

                                <input type="text" value="${escapeHtml(dev.certNo || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'certNo', this.value)"

                                    class="w-full px-2 py-1.5 border border-slate-300 rounded-lg ${isLockedManaged ? 'bg-slate-100 text-slate-700' : 'bg-white'}">

                            </div>

                            <div>

                                <label class="block text-xs font-bold text-slate-700">Kalibrasyon Tarihi</label>

                                <input type="text" value="${escapeHtml(dev.calDate || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'calDate', this.value)"

                                    class="w-full px-2 py-1.5 border border-slate-300 rounded-lg ${isLockedManaged ? 'bg-slate-100 text-slate-700' : 'bg-white'}">

                            </div>

                            <div>

                                <label class="block text-xs font-bold text-slate-700">Geçerlilik Tarihi</label>

                                <input type="text" value="${escapeHtml(dev.validDate || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'validDate', this.value)"

                                    class="w-full px-2 py-1.5 border border-slate-300 rounded-lg ${isLockedManaged ? 'bg-slate-100 text-slate-700' : 'bg-white'}">

                            </div>

                        </div>
                        `}

                    </div>
        `;
    }).join('') : `
        <div class="p-4 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 text-center space-y-2.5">
            <div class="text-xs font-bold text-slate-700">Bu raporda henüz ölçüm cihazı tanımlı değil.</div>
            <div class="flex items-center justify-center gap-2 flex-wrap">
                ${hasCatalogUi ? `
                    <button type="button" onclick="syncSettingsDevicesToCurrentReportPrompt()"
                        class="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-[11px] flex items-center gap-1">
                        <i class="fa-solid fa-arrows-rotate"></i>
                        <span>Üzerimdekileri Çek</span>
                    </button>
                    <button type="button" onclick="openReportAddDeviceModal()"
                        class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] flex items-center gap-1">
                        <i class="fa-solid fa-list-check"></i>
                        <span>Havuzdan Cihaz Ekle</span>
                    </button>
                ` : ''}
                ${isLockedManaged ? '' : `
                    <button type="button" onclick="addManualMeasuringDeviceRow()"
                        class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] flex items-center gap-1">
                        <i class="fa-solid fa-plus"></i>
                        <span>Boş Satır Ekle</span>
                    </button>
                `}
            </div>
        </div>
    `;

    return `

        <div class="bg-white rounded-xl border border-slate-200 overflow-hidden">

            <div class="px-3.5 py-2.5 bg-slate-800 text-white font-bold text-xs flex items-center justify-between gap-2 flex-wrap">

                <span>${title} (${devices.length})</span>

                <div class="flex items-center gap-1.5 flex-wrap">
                    ${hasCatalogUi ? `
                        <button type="button" onclick="syncSettingsDevicesToCurrentReportPrompt()"
                            class="px-2 py-1 bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-bold rounded-lg text-[11px] flex items-center gap-1 shadow-2xs transition"
                            title="Ayarlardaki üzerinizdeki cihazları bu rapora çek">
                            <i class="fa-solid fa-arrows-rotate"></i>
                            <span>Üzerimdekileri Çek</span>
                        </button>
                        <button type="button" onclick="openReportAddDeviceModal()"
                            class="px-2 py-1 bg-sky-500 hover:bg-sky-400 active:scale-95 text-slate-950 font-bold rounded-lg text-[11px] flex items-center gap-1 shadow-2xs transition">
                            <i class="fa-solid fa-list-check"></i>
                            <span>${isLockedManaged ? 'Atanan Cihazlardan Ekle' : 'Havuzdan Ekle'}</span>
                        </button>
                    ` : ''}
                    ${isLockedManaged ? '' : `
                        <button type="button" onclick="addManualMeasuringDeviceRow()"

                            class="px-2 py-1 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 font-bold rounded-lg text-[11px] flex items-center gap-1 shadow-2xs transition">

                            <i class="fa-solid fa-plus"></i>

                            <span>Manuel</span>

                        </button>
                    `}
                </div>

            </div>

            <div class="p-3 space-y-2.5 text-xs">

                ${cardsHtml}

            </div>

        </div>

    `;

}



function transferJobNotesToReport(target) {

    const notes = (document.getElementById('editorJobNotesArea')?.value || '').trim();

    if (!notes) {

        showToast('Aktarılacak saha notu bulunamadı', 'warning');

        return;

    }

    const fd = AppState.currentFormData;

    if (target === 'defect') {

        fd.defectNotes = (fd.defectNotes ? fd.defectNotes + '\n' : '') + notes;

        showToast('Kusur açıklamalarına aktarıldı');

    } else {

        fd.generalNotes = (fd.generalNotes ? fd.generalNotes + '\n' : '') + notes;

        showToast('Notlar bölümüne aktarıldı');

    }

    triggerAutoSave();

    paintInspectionEditorUI();

}



function switchEditorTemplate(newTemplateId) {

    const insp = AppState.currentInspection;

    if (!insp) return;

    insp.template_id = String(newTemplateId);

    const tplMeta = (window.ENLAB_REPORT_TEMPLATES || []).find(t => String(t.id) === String(newTemplateId));

    if (tplMeta) insp.template_code = tplMeta.code;

    triggerAutoSave();

    paintInspectionEditorUI();

    showToast(`Şablon: ${insp.template_code}`);

}



