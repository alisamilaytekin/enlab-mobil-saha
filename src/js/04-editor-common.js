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



function syncEditorTopHeader(insp, jobNotes) {
    const globalHeader = document.getElementById('appGlobalHeader');
    const editorHeader = document.getElementById('editorTopHeader');
    if (globalHeader) globalHeader.classList.add('hidden');
    if (!editorHeader) return;
    editorHeader.classList.remove('hidden');

    const prefs = typeof getEditorHeaderPrefs === 'function'
        ? getEditorHeaderPrefs()
        : { showThemeBtn: false, showNotesBtn: false };
    const hasNotes = Boolean(String(jobNotes || '').trim());
    const eqName = String(insp.equipment_name || '').trim();
    const custName = String(insp.customer_name || '').trim();
    const subLabel = eqName && custName && eqName !== custName
        ? eqName
        : getCleanTemplateTypeLabel(insp.template_id, insp.template_code);

    editorHeader.innerHTML = `
        <button type="button" onclick="if(typeof flushPendingAutoSave==='function') flushPendingAutoSave(); navigateTo('work-order-details', {id: '${insp.work_order_id || 43129}'})"
            aria-label="Geri"
            class="h-8 px-2 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 font-semibold text-xs rounded-lg shrink-0 flex items-center gap-1 transition">
            <i class="fa-solid fa-arrow-left text-[11px]"></i>
            <span>Geri</span>
        </button>
        <div class="min-w-0 flex-1 px-1">
            <div id="editorTopHeaderTitle" class="font-bold text-xs text-slate-900 truncate leading-tight">${escapeHtml(custName || eqName || 'Rapor')}</div>
            <div class="text-[10px] leading-tight truncate flex items-center gap-1">
                <span id="editorLastSavedBadge" class="hidden text-emerald-700 font-medium tabular-nums"></span>
                <span id="editorHeaderSubLabel" class="text-slate-500 truncate">${escapeHtml(subLabel)}</span>
            </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="cloneInspectionReport('${escapeForJs(insp.id)}', '${escapeForJs(insp.work_order_id || '')}')" title="Temiz Kopya (Benzer Panodan Başlat)" aria-label="Temiz Kopya"
                class="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 flex items-center justify-center transition active:scale-95">
                <i class="fa-solid fa-clone text-xs"></i>
            </button>
            ${prefs.showThemeBtn ? `
                <button id="editorThemeToggleBtn" type="button" onclick="cycleUiTheme()" title="Tema değiştir (Açık / Güneş / Koyu)" aria-label="Tema değiştir"
                    class="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition active:scale-95">
                    <i class="fa-solid fa-circle-half-stroke text-xs"></i>
                </button>
            ` : ''}
            ${prefs.showNotesBtn ? `
                <button type="button" onclick="const d=document.getElementById('editorNotebookDrawer'); if(d){ d.classList.toggle('hidden'); if(!d.classList.contains('hidden')) document.getElementById('pageContent')?.scrollTo({top:0,behavior:'smooth'}); }"
                    class="relative h-8 px-2 bg-white hover:bg-slate-50 active:scale-95 text-slate-700 font-semibold text-[11px] rounded-lg border border-slate-200 transition flex items-center gap-1"
                    title="Saha Notları" aria-label="Saha Notları">
                    <i class="fa-solid fa-note-sticky text-slate-500 text-[11px]"></i>
                    <span>Notlar</span>
                    ${hasNotes ? '<span class="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500"></span>' : ''}
                </button>
            ` : ''}
            <button type="button" onclick="printOfficialReport()"
                class="h-8 px-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 transition"
                aria-label="PDF Çıktı Al">
                <i class="fa-solid fa-file-lines text-rose-400 text-[11px]"></i>
                <span>PDF</span>
            </button>
        </div>
    `;

    if (typeof applyUiTheme === 'function' && typeof getUiTheme === 'function') {
        applyUiTheme(getUiTheme(), false);
    }
    if (typeof updateRelativeSavedBadge === 'function') {
        updateRelativeSavedBadge();
    }
}
window.syncEditorTopHeader = syncEditorTopHeader;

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

    const headerPrefs = typeof getEditorHeaderPrefs === 'function'
        ? getEditorHeaderPrefs()
        : { showThemeBtn: false, showNotesBtn: false };

    const wo = (window.OfflineDB?.state?.workOrders || []).find(w => String(w.id) === String(insp.work_order_id)) || AppState.currentWorkOrder || {};

    const jobNotes = wo.field_notes || '';

    syncEditorTopHeader(insp, jobNotes);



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

        <div class="max-w-2xl mx-auto space-y-2 pb-8">

            ${isStudioTemplate ? `
                <!-- STUDIO TEMPLATE EQUIPMENT NAME CARD -->
                <div id="editorFullHeaderCard" class="bg-white rounded-xl border border-slate-200 px-2.5 py-1.5 flex items-center gap-2">
                    <label for="editorEquipmentNameInput" class="text-[11px] font-semibold text-slate-700 shrink-0">Pano / Ekipman</label>
                    <input id="editorEquipmentNameInput" type="text"
                        value="${escapeHtml(insp.equipment_name || '')}"
                        placeholder="Örn: ADP, TDP-1..."
                        oninput="updateInspectionName(this.value);"
                        class="flex-1 min-w-0 h-8 bg-slate-50 border border-slate-300 rounded-lg px-2.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-slate-500 focus:outline-none">
                </div>
            ` : ''}

            ${headerPrefs.showNotesBtn ? `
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
            ` : ''}

            <div id="editorDynamicBody" class="space-y-2.5">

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

    // Aktif gözle kontrol araması varsa yeniden çizim sonrası filtreyi koru
    if (AppState.visualSearchQuery && typeof filterVisualCheckQuestionsLive === 'function') {
        filterVisualCheckQuestionsLive(AppState.visualSearchQuery);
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

    const eqTrim = String(newName || '').trim();
    const custTrim = String(AppState.currentInspection.customer_name || '').trim();
    const titleEl = document.getElementById('editorTopHeaderTitle');
    const subEl = document.getElementById('editorHeaderSubLabel');
    if (titleEl && !custTrim) {
        titleEl.textContent = eqTrim || 'Rapor';
    }
    if (subEl) {
        subEl.textContent = (eqTrim && custTrim && eqTrim !== custTrim)
            ? eqTrim
            : getCleanTemplateTypeLabel(AppState.currentInspection.template_id, AppState.currentInspection.template_code);
    }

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

        <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">

            <div class="px-3 py-2.5 bg-slate-200/80 border-b border-slate-300 text-slate-900 flex items-center justify-between gap-2">

                <div class="flex items-center gap-2 min-w-0">
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold leading-none shrink-0">1</span>
                    <span class="font-extrabold text-[13px] uppercase tracking-[0.03em] text-slate-900 leading-snug">FİRMA VE RAPOR BİLGİLERİ</span>
                </div>

                <div class="flex items-center gap-2">
                    <span class="text-[11px] text-slate-600 font-semibold hidden sm:inline">${escapeHtml(ci.reportNo || insp.report_no || '')}</span>
                    ${hasFirmData && showFirmInputs ? `
                        <button type="button" onclick="toggleCompanyDetailsEdit()"
                            class="h-7 px-2.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-semibold flex items-center gap-1 transition">
                            <i class="fa-solid fa-chevron-up text-[9px]"></i>
                            <span>Gizle</span>
                        </button>
                    ` : ''}
                </div>

            </div>

            <div class="p-2.5 bg-slate-200/70 space-y-2.5 text-xs">

                ${hasFirmData && !showFirmInputs ? `
                    <!-- SADE FİRMA ÖZET SATIRI -->
                    <div onclick="toggleCompanyDetailsEdit()" class="p-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 cursor-pointer flex items-center justify-between gap-2 transition">
                        <div class="min-w-0 flex-1 space-y-0.5">
                            <div class="font-bold text-slate-900 truncate flex items-center gap-1.5">
                                <span>${escapeHtml(ci.firmName)}</span>
                                ${ci.address ? `<span class="text-slate-400 font-normal">·</span><span class="text-slate-600 font-normal truncate">${escapeHtml(ci.address)}</span>` : ''}
                            </div>
                            <div class="text-[11px] text-slate-600 flex items-center gap-2 flex-wrap">
                                ${ci.isgKatipNo ? `<span>İSG: <strong class="text-slate-800">${escapeHtml(ci.isgKatipNo)}</strong></span>` : ''}
                                ${ci.sgkSicilNo ? `<span>SGK: <strong class="text-slate-800">${escapeHtml(ci.sgkSicilNo)}</strong></span>` : ''}
                                ${ci.contactEmail ? `<span>${escapeHtml(ci.contactEmail)}</span>` : ''}
                            </div>
                        </div>
                        <span class="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-300 text-slate-800 font-semibold text-[11px] shrink-0">Düzenle</span>
                    </div>
                ` : `
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2.5 rounded-xl bg-white border border-slate-300">
                        <div class="sm:col-span-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Firma Adı</label>
                            <input type="text" value="${escapeHtml(ci.firmName || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.firmName=this.value; triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 font-semibold text-slate-900 bg-white focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="sm:col-span-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Periyodik Kontrol Adresi</label>
                            <input type="text" value="${escapeHtml(ci.address || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.address=this.value; triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 font-semibold text-slate-900 bg-white focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">İSG-KATİP Sözleşme ID</label>
                            <input type="text" value="${escapeHtml(ci.isgKatipNo || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.isgKatipNo=this.value; triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 font-semibold text-slate-900 bg-white focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">SGK Sicil No</label>
                            <input type="text" value="${escapeHtml(ci.sgkSicilNo || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.sgkSicilNo=this.value; triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 font-semibold text-slate-900 bg-white focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="sm:col-span-2 p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Yetkili E-posta Adresi</label>
                            <input type="email" value="${escapeHtml(ci.contactEmail || '')}" placeholder="yetkili@firma.com"
                                oninput="AppState.currentFormData.companyInfo.contactEmail=this.value; AppState.currentInspection.contact_email=this.value; if(AppState.currentInspection.work_order_id && typeof saveWorkOrderEmailRealtime==='function'){saveWorkOrderEmailRealtime(AppState.currentInspection.work_order_id, this.value);} triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 font-semibold text-slate-900 bg-white focus:border-slate-900 focus:outline-none">
                        </div>
                    </div>
                `}

                <div class="p-2.5 rounded-xl bg-white border border-slate-300 space-y-2">
                    <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                        <label for="editorEquipmentNameInput" class="block text-[11px] font-bold text-slate-800 mb-1">Pano / Ekipman</label>
                        <input id="editorEquipmentNameInput" type="text" value="${escapeHtml(insp.equipment_name || ci.equipmentName || '')}" placeholder="Örn: Ana Dağıtım Panosu"
                            oninput="updateInspectionName(this.value);"
                            class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 bg-white font-semibold text-slate-900 focus:border-slate-900 focus:outline-none">
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Seri No / Pano Kodu</label>
                            <input id="editorSerialCodeInput" type="text" value="${escapeHtml(ci.serialCode || '')}" placeholder="Örn: ADP-01"
                                oninput="AppState.currentFormData.companyInfo.serialCode=this.value; AppState.currentInspection.serial_no=this.value; triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 bg-white font-semibold text-slate-900 focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label for="editorReportNoInput" class="block text-[11px] font-bold text-slate-800 mb-1">Rapor No</label>
                            <input id="editorReportNoInput" type="text" value="${escapeHtml(ci.reportNo || insp.report_no || '')}" placeholder=""
                                oninput="AppState.currentFormData.companyInfo.reportNo=this.value; AppState.currentInspection.report_no=this.value; triggerAutoSave();"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2.5 bg-white font-semibold text-slate-900 focus:border-slate-900 focus:outline-none">
                        </div>
                    </div>
                </div>

                <div class="p-2.5 rounded-xl bg-white border border-slate-300 space-y-2.5">

                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Başlangıç Tarihi</label>
                            <input type="date" id="editorStartDateInput" value="${escapeHtml(toIsoDate(ci.controlStartDate || insp.inspection_date) || getLocalTodayIso())}"
                                onchange="updateReportDateTimeField('startDate', this.value)"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2 text-xs font-semibold text-slate-900 bg-white tracking-normal focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Başlangıç Saati</label>
                            <input type="time" id="editorStartTimeInput" value="${escapeHtml(ci.controlStartTime || '')}"
                                onchange="updateReportDateTimeField('startTime', this.value)"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2 text-xs font-semibold text-slate-900 bg-white tracking-normal focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Bitiş Tarihi</label>
                            <input type="date" id="editorEndDateInput" value="${escapeHtml(toIsoDate(ci.controlEndDate || ci.controlStartDate || insp.inspection_date) || getLocalTodayIso())}"
                                onchange="updateReportDateTimeField('endDate', this.value)"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2 text-xs font-semibold text-slate-900 bg-white tracking-normal focus:border-slate-900 focus:outline-none">
                        </div>

                        <div class="p-2 rounded-lg bg-slate-50 border border-slate-200">
                            <label class="block text-[11px] font-bold text-slate-800 mb-1">Bitiş Saati</label>
                            <input type="time" id="editorEndTimeInput" value="${escapeHtml(ci.controlEndTime || '')}"
                                onchange="updateReportDateTimeField('endTime', this.value)"
                                class="w-full h-9 border-[1.5px] border-slate-400/90 rounded-md px-2 text-xs font-semibold text-slate-900 bg-white tracking-normal focus:border-slate-900 focus:outline-none">
                        </div>

                    </div>

                    <div class="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-200">
                        <div class="flex items-center gap-1 flex-wrap">
                            <span class="text-[11px] font-bold text-slate-700 mr-0.5">Bitiş:</span>
                            <button type="button" onclick="setReportEndTimeOffset(20)" class="h-7 px-2.5 rounded-md text-[11px] font-semibold border transition ${ci.selectedEndOffset === 20 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-400/80'}">+20dk</button>
                            <button type="button" onclick="setReportEndTimeOffset(30)" class="h-7 px-2.5 rounded-md text-[11px] font-semibold border transition ${ci.selectedEndOffset === 30 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-400/80'}">+30dk</button>
                            <button type="button" onclick="setReportEndTimeOffset(60)" class="h-7 px-2.5 rounded-md text-[11px] font-semibold border transition ${ci.selectedEndOffset === 60 ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-400/80'}">+1s</button>
                            <button type="button" onclick="setReportEndTimeNow()" class="h-7 px-2.5 rounded-md text-[11px] font-semibold border transition ${ci.selectedEndOffset === 'now' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-400/80'}">Şimdi</button>
                        </div>

                        <div class="flex items-center gap-1.5">
                            <label class="text-[11px] font-bold text-slate-700">Sonraki:</label>
                            <input type="date" id="editorQuickNextDateInput" value="${escapeHtml(toIsoDate(AppState.currentFormData.nextInspectionDate || ci.nextControlDate) || '')}"
                                onchange="updateReportNextDateManual(this.value)"
                                class="h-8 border-[1.5px] border-slate-400/90 rounded-md px-2 text-xs font-semibold text-slate-900 bg-white tracking-normal focus:border-slate-900 focus:outline-none">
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

                                    class="w-full h-9 px-2.5 border-[1.5px] ${isLockedManaged ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-400/90 bg-white text-slate-900 focus:border-slate-900'} rounded-md font-semibold focus:outline-none">

                            </div>

                            <div>

                                <label class="block text-[11px] font-bold text-slate-800 mb-1">Seri No</label>

                                <input type="text" value="${escapeHtml(dev.serial || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'serial', this.value)"

                                    class="w-full h-9 px-2.5 border-[1.5px] ${isLockedManaged ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-400/90 bg-white text-slate-900 focus:border-slate-900'} rounded-md font-semibold focus:outline-none">

                            </div>

                            <div>

                                <label class="block text-[11px] font-bold text-slate-800 mb-1">Sertifika No</label>

                                <input type="text" value="${escapeHtml(dev.certNo || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'certNo', this.value)"

                                    class="w-full h-9 px-2.5 border-[1.5px] ${isLockedManaged ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-400/90 bg-white text-slate-900 focus:border-slate-900'} rounded-md font-semibold focus:outline-none">

                            </div>

                            <div>

                                <label class="block text-[11px] font-bold text-slate-800 mb-1">Kalibrasyon Tarihi</label>

                                <input type="text" value="${escapeHtml(dev.calDate || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'calDate', this.value)"

                                    class="w-full h-9 px-2.5 border-[1.5px] ${isLockedManaged ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-400/90 bg-white text-slate-900 focus:border-slate-900'} rounded-md font-semibold focus:outline-none">

                            </div>

                            <div>

                                <label class="block text-[11px] font-bold text-slate-800 mb-1">Geçerlilik Tarihi</label>

                                <input type="text" value="${escapeHtml(dev.validDate || '')}" placeholder="" ${isLockedManaged ? 'readonly' : ''}

                                    oninput="updateMeasuringDeviceCell(${dIdx}, 'validDate', this.value)"

                                    class="w-full h-9 px-2.5 border-[1.5px] ${isLockedManaged ? 'border-slate-300 bg-slate-100 text-slate-700' : 'border-slate-400/90 bg-white text-slate-900 focus:border-slate-900'} rounded-md font-semibold focus:outline-none">

                            </div>

                        </div>
                        `}

                    </div>
        `;
    }).join('') : `
        <div class="p-4 rounded-xl border-2 border-dashed border-slate-300 bg-white text-center space-y-2.5">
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

        <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">

            <div class="px-3 py-2.5 bg-slate-200/80 border-b border-slate-300 text-slate-900 font-bold text-xs flex items-center justify-between gap-2 flex-wrap">

                <div class="flex items-center gap-2 min-w-0">
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold leading-none shrink-0">4</span>
                    <span class="truncate">${escapeHtml(title.replace(/^4\.\s*/, ''))} (${devices.length})</span>
                </div>

                <div class="flex items-center gap-1 flex-wrap">
                    ${hasCatalogUi ? `
                        <button type="button" onclick="syncSettingsDevicesToCurrentReportPrompt()"
                            class="h-7 px-2 bg-white hover:bg-slate-100 active:scale-95 text-slate-700 border border-slate-300 font-semibold rounded-lg text-[10px] flex items-center gap-1 transition"
                            title="Ayarlardaki üzerinizdeki cihazları bu rapora çek">
                            <i class="fa-solid fa-arrows-rotate text-slate-500"></i>
                            <span>Üzerimdekiler</span>
                        </button>
                        <button type="button" onclick="openReportAddDeviceModal()"
                            class="h-7 px-2 bg-white hover:bg-slate-100 active:scale-95 text-slate-700 border border-slate-300 font-semibold rounded-lg text-[10px] flex items-center gap-1 transition">
                            <i class="fa-solid fa-list-check text-slate-500"></i>
                            <span>${isLockedManaged ? 'Atananlar' : 'Havuz'}</span>
                        </button>
                    ` : ''}
                    ${isLockedManaged ? '' : `
                        <button type="button" onclick="addManualMeasuringDeviceRow()"
                            class="h-7 px-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-semibold rounded-lg text-[10px] flex items-center gap-1 transition">
                            <i class="fa-solid fa-plus"></i>
                            <span>Manuel</span>
                        </button>
                    `}
                </div>

            </div>

            <div class="p-2.5 bg-slate-200/70 space-y-2 text-xs">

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



