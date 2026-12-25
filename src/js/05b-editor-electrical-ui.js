// ============================================================================
// HIZLI RAPOR - 05B-EDITOR-ELECTRICAL-UI.JS
// Açıklama: Elektrik İç Tesisat (TKM-FR.318) Editör Arayüzü, Bölüm Kartları ve Soru Girişleri
// ============================================================================

function renderElectrical2201Editor() {

    const tpl = AppState.electricalTemplate;

    if (!tpl || !tpl.areas) return '<div class="p-4 bg-white rounded-xl text-xs">Şablon yüklenemedi.</div>';



    ensureCompanyInfo();

    ensureMeasuringDevices();

    ensureThermalCameraDevice();

    ensureElectrical2201DetailsFromPrevious();

    ensureElectrical2201VisualChecksDefaults();

    ensureElectrical2201Section61Defaults();

    ensureElectrical2201SmartRadioAndPanelDefaults();

    ensureElectrical2201Section22Defaults();



    const fd = AppState.currentFormData;

    const areas = tpl.areas.filter(a => a.topics && a.topics.length > 0);



    AppState.showAllAreas = false;
    if (AppState.activeAreaIndex === undefined || AppState.activeAreaIndex === 1) AppState.activeAreaIndex = 0;

    const activeIdx = AppState.activeAreaIndex;

    // Gözle kontrol uygunsuzluk sayısı
    let visualDefectCount = 0;
    (areas[2]?.topics || []).forEach(t => {
        (t.questions || []).forEach(q => {
            const v = fd.answers?.[`q_${q.guid}`];
            if (v === 'Uygun Değil' || v === 'Kısmen Uygun') visualDefectCount++;
        });
    });

    const measStats = getElectricalMeasurementStats(fd);
    const linyeCount = Math.max(measStats.linyeTotal, 1);
    const linyeDefectCount = measStats.linyeDefectCount || 0;
    const otherMeasDefectCount = measStats.otherMeasDefectCount || 0;
    const photoCount = (fd.photos || []).length;

    // 6 Net, Kompakt Adım — 6.1 Linye ayrı tam sayfa sekmesinde
    const steps = [
        { short: 'Genel', id: 0 },
        { short: 'Gözle', id: 2, defectCount: visualDefectCount },
        { short: 'Ölçüm', id: 3, defectCount: otherMeasDefectCount },
        { short: linyeDefectCount > 0 ? 'Linye' : `Linye (${linyeCount})`, id: 31, defectCount: linyeDefectCount },
        { short: photoCount > 0 ? `Foto (${photoCount})` : 'Foto', id: 4 },
        { short: 'Sonuç', id: 5, isBad: fd.overallResult === 'UYGUN DEĞİL' }
    ];

    const tabsHtml = `
        <div id="editorStepTabsBar" class="sticky top-0 z-20 bg-white/95 backdrop-blur-sm p-1 rounded-xl border border-slate-200 flex items-center gap-0.5 overflow-x-auto no-scrollbar">
            ${steps.map(s => {
                const isActive = activeIdx === s.id;
                const badgeHtml = s.defectCount > 0
                    ? `<span class="ml-0.5 px-1 py-0.5 rounded-full text-[9px] font-bold leading-none shrink-0 ${isActive ? 'bg-rose-500 text-white' : 'bg-rose-600 text-white'}">${s.defectCount}✕</span>`
                    : (s.isBad ? `<span class="ml-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? 'bg-rose-400' : 'bg-rose-600'}" aria-label="Uygun Değil"></span>` : '');
                return `
                    <button type="button" onclick="AppState.showAllAreas = false; AppState.activeAreaIndex = ${s.id}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top: 0, behavior: 'smooth'});"
                        class="h-8 px-1.5 flex-auto min-w-0 rounded-lg text-[10.5px] font-semibold text-center whitespace-nowrap transition flex items-center justify-center ${
                            isActive
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-700 hover:bg-slate-100'
                        }">
                        <span>${s.short}</span>${badgeHtml}
                    </button>
                `;
            }).join('')}
        </div>
    `;



    const showTab0 = (activeIdx === 0);

    const showTab2 = (activeIdx === 2);

    const showTab3 = (activeIdx === 3);

    const showTabLinye = (activeIdx === 31);

    const showTab4 = (activeIdx === 4);

    const showTab5 = (activeIdx === 5);



    const section1Html = showTab0 ? renderSharedCompanyInfoSection() : '';

    const area0Html = (showTab0 && areas[0]) ? renderElectrical2201AreaBlock(areas[0], '2') : '';

    const area1Html = (showTab0 && areas[1]) ? renderElectrical2201AreaBlock(areas[1], '3') : '';

    const section4Html = showTab0 ? renderSharedMeasuringDevicesSection('4. Ölçüm Aletleri Bilgileri') : '';

    const area2Html = (showTab2 && areas[2]) ? renderElectrical2201AreaBlock(areas[2], '5') : '';

    const area3Html = (showTab3 && areas[3]) ? renderElectrical2201AreaBlock(areas[3], '6', { excludeLinye: true }) : '';

    const linyeTopicObj = areas[3]?.topics?.find(t => t.index === 3);
    const linyeTabHtml = (showTabLinye && areas[3] && linyeTopicObj) ? `
        <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">
            ${renderElectrical2201Topic(areas[3], linyeTopicObj, '6')}
        </div>
    ` : '';

    const photosHtml = showTab4 ? renderPhotoSectionUI() : '';

    const evaluationHtml = showTab5 ? renderEvaluationAndFooterSection() : '';

    const inlineFooterHtml = typeof renderElectricalInlineStepFooter === 'function' ? renderElectricalInlineStepFooter() : '';

    return `

        <div class="space-y-5">

            ${tabsHtml}

            ${section1Html}

            ${area0Html}

            ${area1Html}
            ${section4Html}

            ${area2Html}

            ${area3Html}

            ${linyeTabHtml}

            ${photosHtml}

            ${evaluationHtml}

            ${inlineFooterHtml}

        </div>

    `;

}



function getConciseAreaHeading(area) {
    const raw = String(area?.name || '').trim();
    if (area?.index === 2) return 'GÖZLE KONTROL';
    if (area?.index === 3) return 'FONKSİYON KONTROL VE ÖLÇÜMLER';
    return raw.toUpperCase();
}

function getConciseTopicHeading(subNum, rawName) {
    const clean = String(rawName || '').trim();
    if (subNum === '5.3' && clean.length > 55) {
        return {
            title: 'DOLAYLI DOKUNMAYA KARŞI KORUMA',
            subtitle: clean
        };
    }
    if (subNum === '6.1' && clean.length > 55) {
        return {
            title: 'GERİLİM, DKD VE RCD KONTROLLERİ',
            subtitle: clean
        };
    }
    if (clean.length > 68) {
        return {
            title: clean.slice(0, 62).trim() + '…',
            subtitle: clean
        };
    }
    return { title: clean.toUpperCase(), subtitle: '' };
}

function getElectricalCompletionReport(insp, fd) {
    const res = {
        visualTotal: 0,
        visualAnswered: 0,
        visualUnanswered: 0,
        visualDefects: 0,
        emptyRequiredMeasurements: 0,
        missingRequiredCount: 0
    };
    if (!fd) return res;
    const tpl = AppState.electricalTemplate;
    const areas = (tpl?.areas || []).filter(a => a.topics && a.topics.length > 0);
    (areas[2]?.topics || []).forEach(t => {
        if (t.index === 0) return;
        (t.questions || []).forEach(q => {
            res.visualTotal++;
            const v = String(fd.answers?.[`q_${q.guid}`] || '').trim();
            if (v) {
                res.visualAnswered++;
                if (v === 'Uygun Değil' || v === 'Kısmen Uygun') res.visualDefects++;
            } else {
                res.visualUnanswered++;
            }
        });
    });
    const reqMeasGuids = [ELEC_61_GUIDS.ZX, ELEC_61_GUIDS.ZLN, ELEC_61_GUIDS.V_FF, ELEC_61_GUIDS.V_LN, ELEC_61_GUIDS.V_NPE];
    reqMeasGuids.forEach(g => {
        if (!String(fd.answers?.[`q_${g}`] || '').trim()) res.emptyRequiredMeasurements++;
    });
    const ci = fd.companyInfo || {};
    if (String(insp?.equipment_name || '').trim().length < 3) res.missingRequiredCount++;
    if (!String(ci.reportNo || insp?.report_no || '').trim()) res.missingRequiredCount++;
    if (!String(ci.serialCode || insp?.serial_no || '').trim()) res.missingRequiredCount++;
    return res;
}
window.getElectricalCompletionReport = getElectricalCompletionReport;

function renderElectricalInlineStepFooter() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd) return '';
    const order = [0, 2, 3, 31, 4, 5];
    const labels = { 0: 'Genel', 2: 'Gözle', 3: 'Ölçüm', 31: 'Linye', 4: 'Foto', 5: 'Sonuç' };
    const curId = order.includes(AppState.activeAreaIndex) ? AppState.activeAreaIndex : 0;
    const pos = order.indexOf(curId);
    const prevId = pos > 0 ? order[pos - 1] : null;
    const nextId = pos < order.length - 1 ? order[pos + 1] : null;

    if (prevId === null && nextId === null) return '';

    return `
        <div class="pt-1 pb-2 flex items-center justify-between gap-2">
            ${prevId !== null ? `
                <button type="button" onclick="AppState.showAllAreas=false; AppState.activeAreaIndex=${prevId}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top:0,behavior:'smooth'});"
                    class="h-9 px-3 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-semibold text-xs flex items-center gap-1.5 shrink-0 transition active:scale-95">
                    <i class="fa-solid fa-arrow-left text-[11px]"></i>
                    <span>${labels[prevId]}</span>
                </button>
            ` : `<span></span>`}

            ${nextId !== null ? `
                <button type="button" onclick="AppState.showAllAreas=false; AppState.activeAreaIndex=${nextId}; paintInspectionEditorUI(); document.getElementById('pageContent')?.scrollTo({top:0,behavior:'smooth'});"
                    class="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 shrink-0 transition active:scale-95">
                    <span>Sonraki Bölüm: ${labels[nextId]}</span>
                    <i class="fa-solid fa-arrow-right text-[11px]"></i>
                </button>
            ` : `<span></span>`}
        </div>
    `;
}
window.renderElectricalInlineStepFooter = renderElectricalInlineStepFooter;

function renderElectrical2201AreaBlock(area, secNum, opts = {}) {

    const areaHeading = getConciseAreaHeading(area);
    const stdApplied = Boolean(AppState.currentFormData?._standard21Applied);
    const comp = area.index === 2 ? getElectricalCompletionReport(AppState.currentInspection, AppState.currentFormData) : null;
    const onlyDefects = Boolean(AppState.visualOnlyDefects);
    const visibleTopics = (opts && opts.excludeLinye && area.index === 3)
        ? area.topics.filter(t => t.index !== 3)
        : area.topics;

    return `

        <div class="bg-white rounded-xl border border-slate-300 shadow-xs overflow-hidden">

            <div class="px-3 py-2 bg-slate-200/80 border-b border-slate-300 text-slate-900 flex items-center justify-between gap-2">

                <div class="flex items-center gap-1.5 min-w-0 flex-1">
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold leading-none shrink-0">${secNum}</span>
                    <span class="font-extrabold text-xs uppercase tracking-[0.02em] text-slate-900 truncate">${escapeHtml(areaHeading)}</span>
                    ${comp && comp.visualTotal > 0 ? `<span class="text-[11px] font-semibold text-slate-600 shrink-0 tabular-nums">(${comp.visualAnswered}/${comp.visualTotal})</span>` : ''}
                </div>

                ${area.index === 0 ? (stdApplied ? `
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="h-7 px-2 rounded-md bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-semibold inline-flex items-center gap-1">
                            <i class="fa-solid fa-check text-emerald-600 text-[10px]"></i>
                            <span>Standart uygulandı</span>
                        </span>
                        <button type="button" onclick="resetElectrical2201StandardFieldDefaults()"
                            class="text-[11px] font-semibold text-slate-700 hover:text-rose-700 underline px-1">
                            Sıfırla
                        </button>
                    </div>
                ` : `
                    <button type="button" onclick="applyElectrical2201StandardFieldDefaults()"
                        class="h-8 px-2.5 active:scale-95 font-semibold rounded-lg text-[11px] shrink-0 flex items-center gap-1 border bg-white hover:bg-slate-50 text-slate-800 border-slate-300 transition"
                        title="Boş kalan standart şebeke, frekans, proje ve kontrol nedeni alanlarını tek tıkla doldur">
                        <i class="fa-solid fa-bolt text-slate-600 text-[10px]"></i>
                        <span>Standart Doldur</span>
                    </button>
                `) : ''}

                ${area.index === 2 ? `<button type="button" onclick="markAllVisualChecksSuitable(false)" class="h-8 px-2.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 font-semibold rounded-lg text-[11px] shrink-0 transition">Tümünü Uygun Yap</button>` : ''}

            </div>

            ${area.index === 2 ? `

                <div class="px-3 py-2 bg-white border-b border-slate-200">

                    <div class="flex items-center gap-1.5">
                        <div class="relative flex-1 min-w-[140px]">

                            <i class="fa-solid fa-magnifying-glass absolute left-2.5 top-3 text-slate-500 text-[11px] pointer-events-none"></i>

                            <input type="text" id="visualCheckSearchInput" value="${escapeHtml(AppState.visualSearchQuery || '')}"

                                oninput="AppState.visualSearchQuery=this.value; filterVisualCheckQuestionsLive(this.value);"

                                placeholder="Maddelerde ara..."

                                class="w-full h-9 bg-slate-50 border border-slate-300 rounded-lg pl-8 pr-8 text-xs text-slate-900 focus:bg-white focus:border-slate-500 focus:outline-none">

                            <button type="button" id="visualCheckSearchClearBtn"
                                onclick="AppState.visualSearchQuery=''; const inp=document.getElementById('visualCheckSearchInput'); if(inp){inp.value=''; inp.focus();} filterVisualCheckQuestionsLive('');"
                                aria-label="Aramayı temizle"
                                class="${AppState.visualSearchQuery ? '' : 'hidden'} absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 flex items-center justify-center text-xs font-bold">
                                ×
                            </button>

                        </div>
                        <button type="button"
                            onclick="AppState.visualOnlyDefects = !AppState.visualOnlyDefects; paintInspectionEditorUI();"
                            class="h-9 px-2.5 rounded-lg border text-[11px] font-semibold shrink-0 flex items-center gap-1 transition active:scale-95 ${
                                onlyDefects
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-white hover:bg-rose-50 text-slate-700 border-slate-300'
                            }">
                            <i class="fa-solid fa-filter text-[10px]"></i>
                            <span>Kusurlar (${comp ? comp.visualDefects : 0})</span>
                        </button>
                    </div>

                </div>

            ` : ''}

            <div class="${(area.index === 0 || area.index === 2 || area.index === 3) ? 'bg-slate-200/70 space-y-5' : 'p-2.5 space-y-4'}">

                ${visibleTopics.map(topic => renderElectrical2201Topic(area, topic, secNum)).join('')}

            </div>

        </div>

    `;

}

function toggleVisualCustomTextInput(qKey) {
    if (!AppState.openVisualCustomText) AppState.openVisualCustomText = {};
    const fd = AppState.currentFormData;
    const hasVal = Boolean(String(fd?.visualCustomText?.[qKey] || '').trim());
    const currentlyOpen = AppState.openVisualCustomText[qKey] === undefined ? hasVal : Boolean(AppState.openVisualCustomText[qKey]);
    AppState.openVisualCustomText[qKey] = !currentlyOpen;
    paintInspectionEditorUI();
    if (AppState.openVisualCustomText[qKey]) {
        setTimeout(() => {
            const inp = document.getElementById(`visualCustomText_${qKey}`);
            if (inp) inp.focus();
        }, 20);
    }
}
window.toggleVisualCustomTextInput = toggleVisualCustomTextInput;

function handleVisualCustomTextInput(qKey, value) {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.visualCustomText || typeof fd.visualCustomText !== 'object') fd.visualCustomText = {};
    const strVal = String(value ?? '');
    if (strVal.trim()) {
        fd.visualCustomText[qKey] = strVal;
        if (!String(fd.answers?.[qKey] || '').trim()) {
            fd.answers[qKey] = 'Uygun';
        }
    } else {
        delete fd.visualCustomText[qKey];
    }
    triggerAutoSave();
}
window.handleVisualCustomTextInput = handleVisualCustomTextInput;

function fillVisualCustomTextToday(qKey) {
    const todayIso = typeof getLocalTodayIso === 'function' ? getLocalTodayIso() : new Date().toISOString().slice(0, 10);
    const fmt = /^\d{4}-\d{2}-\d{2}$/.test(todayIso) ? todayIso.split('-').reverse().join('.') : todayIso;
    if (!AppState.openVisualCustomText) AppState.openVisualCustomText = {};
    AppState.openVisualCustomText[qKey] = true;
    handleVisualCustomTextInput(qKey, fmt);
    paintInspectionEditorUI();
    setTimeout(() => {
        const inp = document.getElementById(`visualCustomText_${qKey}`);
        if (inp) {
            inp.focus();
            try { inp.setSelectionRange(fmt.length, fmt.length); } catch (e) {}
        }
    }, 20);
}
window.fillVisualCustomTextToday = fillVisualCustomTextToday;

function renderElectrical2201Topic(area, topic, secNum) {

    // 5.1 Pano Adı ve 6.2 Pano Adı alanları üstteki Ekipman Adı kutusuyla otomatik senkron
    if ((area.index === 2 && topic.index === 0) || (area.index === 3 && topic.index === 1)) {
        return '';
    }

    // Resmi Bakanlık PDF'i ile birebir uyumlu numaralandırma:
    let subNum = `${secNum}.${topic.index + 1}`;
    if (area.index === 3) {
        if (topic.index === 0) subNum = '6.0';
        else if (topic.index === 2) subNum = '6.1';
        else if (topic.index === 3) subNum = '6.1';
        else if (topic.index === 4) subNum = '6.2';
        else if (topic.index === 5) subNum = '6.3';
    }

    const tKey = `topic_${area.index}_${topic.index}`;

    if (topic.topicType === 'Table' && topic.tableType === 'FirstRow') {

        return renderDynamicTableTopic(area, topic, subNum, tKey);

    }

    if (topic.topicType === 'Table' && topic.tableType === 'FirstColumn') {

        const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        const onlyDefects = Boolean(AppState.visualOnlyDefects);
        const photosArr = AppState.currentFormData?.photos || [];

        const rowsHtml = topic.questions.map((q, qIdx) => {

            const qKey = `q_${q.guid}`;

            if (AppState.currentFormData.answers[qKey] === undefined) {

                AppState.currentFormData.answers[qKey] = '';

            }

            const val = AppState.currentFormData.answers[qKey];

            const isDefect = (val === 'Uygun Değil' || val === 'Kısmen Uygun');

            if (onlyDefects && !isDefect) return '';

            const selectedDefect = AppState.currentFormData.itemDefectSelections && AppState.currentFormData.itemDefectSelections[qKey]?.sentence;

            const safeQTitle = escapeForJs(q.question);
            const itemCode = `${subNum}-${letters[qIdx] || (qIdx + 1)}`;
            const linkedPhotoCount = photosArr.filter(p => p && (p.linkedQuestionKey === qKey || p.linkedItemCode === itemCode)).length;
            const lowQTitle = String(q.question || '').trim().toLocaleLowerCase('tr-TR');
            const isThermalDateQ = (lowQTitle === 'fotoğraf tarihi');
            const isThermalNoQ = (lowQTitle === 'fotoğraf no.' || lowQTitle === 'fotoğraf no');
            const isThermalCustomField = isThermalDateQ || isThermalNoQ;
            const customText = isThermalCustomField ? String(AppState.currentFormData?.visualCustomText?.[qKey] || '') : '';
            const explicitCustomState = AppState.openVisualCustomText?.[qKey];
            const isCustomOpen = isThermalCustomField && (explicitCustomState === undefined ? Boolean(customText.trim()) : Boolean(explicitCustomState));

            // Kompakt 4'lü segmented kontrol [✓|✕|N|G] (+ termal tarih/foto no için ek yazı butonu)
            const btnWCls = isThermalCustomField ? 'w-9' : 'w-10';
            const quickBtns = [
                { v: 'Uygun', lbl: '✓', title: 'Uygun', activeCls: 'bg-emerald-600 text-white' },
                { v: 'Uygun Değil', lbl: '✕', title: 'Uygun Değil (Kusur Seç)', activeCls: 'bg-rose-600 text-white' },
                { v: 'Uygulaması Yok', lbl: 'N', title: 'Uygulaması Yok', activeCls: 'bg-slate-700 text-white' },
                { v: 'Görülemedi', lbl: 'G', title: 'Görülemedi', activeCls: 'bg-amber-500 text-slate-950' }
            ].map(b => {
                const isSel = val === b.v;
                return `
                    <button type="button" onclick="handleAnswerChange('${qKey}', '${b.v}', '${safeQTitle}')"
                        title="${b.title}" aria-label="${b.title}"
                        class="${btnWCls} h-9 text-[13px] font-bold flex items-center justify-center transition ${
                            isSel ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                        }">
                        ${b.lbl}
                    </button>
                `;
            }).join('');

            const customTextBtnHtml = isThermalCustomField ? `
                <button type="button" onclick="toggleVisualCustomTextInput('${qKey}')"
                    title="Ek yazı / değer yaz" aria-label="Ek yazı yaz"
                    class="h-9 px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1 shrink-0 transition active:scale-95 ${
                        (isCustomOpen || customText.trim())
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                    }">
                    <i class="fa-solid fa-pen text-[10px]"></i>
                    <span>Yazı</span>
                </button>
            ` : '';

            return `

                <div data-visual-row="1" data-visual-defect="${isDefect ? '1' : '0'}" data-visual-q-title="${escapeHtml(q.question)}" data-visual-code="${escapeHtml(itemCode)}" class="border-b border-slate-200 last:border-b-0 ${isDefect ? 'bg-rose-50/45' : ''}">

                    <div class="px-3 py-2 flex items-center justify-between gap-2 text-xs">

                        <div class="min-w-0 flex-1 text-slate-900 leading-snug">

                            <span class="font-bold text-slate-600 mr-1">${letters[qIdx] || (qIdx + 1)}.</span>${q.question}
                            ${(!isCustomOpen && customText.trim()) ? `<div class="mt-0.5 inline-block px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-semibold text-slate-700">${escapeHtml(customText.trim())}</div>` : ''}

                        </div>

                        <div class="flex items-center gap-1.5 shrink-0">
                            <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">
                                ${quickBtns}
                            </div>
                            ${customTextBtnHtml}
                        </div>

                    </div>

                    ${isCustomOpen ? `
                        <div class="mx-3 mb-2.5 p-2 rounded-lg bg-slate-50 border border-slate-300 flex items-center gap-1.5">
                            <input type="text" id="visualCustomText_${qKey}" value="${escapeHtml(customText)}"
                                oninput="handleVisualCustomTextInput('${qKey}', this.value)"
                                placeholder="${isThermalDateQ ? 'Örn: 23.12.2026 veya ek açıklama...' : 'Örn: IR_0045, F1-F3...'}"
                                class="flex-1 min-w-0 h-8 border border-slate-400/80 bg-white rounded-md px-2.5 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none">
                            ${isThermalDateQ ? `
                                <button type="button" onclick="fillVisualCustomTextToday('${qKey}')"
                                    class="h-8 px-2 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-semibold shrink-0 transition">
                                    Bugün
                                </button>
                            ` : ''}
                        </div>
                    ` : ''}

                    ${isDefect ? `

                        <div class="mx-3 mb-2.5 p-2 rounded-lg bg-rose-50/90 border border-rose-200 text-rose-900 text-xs space-y-1.5">

                            <div class="font-medium text-rose-900 text-[11px] leading-snug">${selectedDefect || 'Uygunsuzluk cümlesi seçilmedi'}</div>

                            <div class="flex items-center justify-end gap-1.5 flex-wrap">
                                <button type="button" onclick="openDefectPhotoAttachPicker('${qKey}', '${escapeForJs(itemCode)}', '${safeQTitle}')"
                                    class="h-8 px-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-md font-semibold text-[11px] inline-flex items-center gap-1 transition">
                                    <i class="fa-solid fa-camera text-slate-600 text-[10px]"></i>
                                    <span>${linkedPhotoCount > 0 ? `Fotoğraf (${linkedPhotoCount})` : 'Fotoğraf ekle'}</span>
                                </button>
                                <button type="button" onclick="openItemDefectPickerModal('${qKey}', '${safeQTitle}', 'answer')"
                                    class="h-8 px-2.5 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-md font-semibold text-[11px] shrink-0 transition">
                                    ${selectedDefect ? 'Değiştir' : 'Seç'}
                                </button>
                            </div>

                        </div>

                    ` : ''}

                </div>

            `;

        }).join('');

        if (onlyDefects && !rowsHtml.trim()) return '';

        const topicHead = getConciseTopicHeading(subNum, topic.name);

        return `

            <div data-visual-topic="1" class="bg-white border-y border-slate-300/90 first:border-t-0 last:border-b-0">

                <div class="px-3 py-2 bg-slate-100 border-b border-slate-300/80 flex items-start gap-2">

                    <span class="px-1.5 py-0.5 mt-0.5 rounded bg-white border border-slate-300 text-slate-800 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug">${escapeHtml(topicHead.title)}</div>
                        ${topicHead.subtitle ? `<div class="text-[10px] text-slate-600 leading-snug mt-0.5">${escapeHtml(topicHead.subtitle)}</div>` : ''}
                    </div>

                </div>

                <div>${rowsHtml}</div>

            </div>

        `;

    }

    const isFlatListTopic = (area.index === 0 && (topic.index === 0 || topic.index === 1)) || (area.index === 3 && (topic.index === 0 || topic.index === 2));

    let questionsHtml = '';
    if (isFlatListTopic) {
        const isShortNumericQ = (q) => {
            if (!q || q.type === 'MultipleChoice' || q.type === 'YesNo') return false;
            const chipGuids = [
                ELEC_21_GUIDS.GRID_VOLTAGE, ELEC_21_GUIDS.SUPPLY_VOLTAGE_KV,
                ELEC_21_GUIDS.MAIN_BREAKER_TYPE, ELEC_21_GUIDS.MAIN_BREAKER_IN,
                ELEC_21_GUIDS.MAIN_RCD_IN, ELEC_21_GUIDS.MAIN_RCD_TRIP_MA, ELEC_21_GUIDS.MAIN_RCD_TRIP_MS
            ];
            if (chipGuids.includes(q.guid)) return false;
            const txt = (q.question || '').toLowerCase();
            if (txt.includes('kullanım amacı') || txt.includes('enerji sağlayan')) return false;
            return true;
        };
        const rendered = [];
        for (let i = 0; i < topic.questions.length; i++) {
            const curQ = topic.questions[i];
            const nextQ = topic.questions[i + 1];
            if (isShortNumericQ(curQ) && isShortNumericQ(nextQ)) {
                rendered.push(`
                    <div class="grid grid-cols-2 divide-x divide-slate-200">
                        ${renderElectrical2201QuestionInput(curQ, area.index, topic.index, true)}
                        ${renderElectrical2201QuestionInput(nextQ, area.index, topic.index, true)}
                    </div>
                `);
                i++;
            } else {
                rendered.push(renderElectrical2201QuestionInput(curQ, area.index, topic.index, true));
            }
        }
        questionsHtml = rendered.join('');
    } else {
        questionsHtml = topic.questions.map(q => renderElectrical2201QuestionInput(q, area.index, topic.index, false)).join('');
    }

    const topicHeaderTitle = (area.index === 3 && topic.index === 3)
        ? 'Linye Ölçüm ve Test Tablosu'
        : topic.name;

    if (isFlatListTopic) {
        const flatHead = getConciseTopicHeading(subNum, topicHeaderTitle);
        return `
            <div class="bg-white border-y border-slate-300/90 first:border-t-0 last:border-b-0">
                <div class="px-3 py-2 bg-slate-100 border-b border-slate-300/80 flex items-start gap-2">
                    <span class="px-1.5 py-0.5 mt-0.5 rounded bg-white border border-slate-300 text-slate-800 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug">${escapeHtml(flatHead.title)}</div>
                        ${flatHead.subtitle ? `<div class="text-[10px] text-slate-600 leading-snug mt-0.5">${escapeHtml(flatHead.subtitle)}</div>` : ''}
                    </div>
                </div>
                <div class="divide-y divide-slate-200">
                    ${questionsHtml}
                </div>
            </div>
        `;
    }

    const colCount = Number(topic.columnCount) || 3;
    const gridCls = colCount === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2';

    return `

        <div class="border border-slate-300/90 rounded-xl overflow-hidden bg-white">

            <div class="px-3 py-1.5 bg-slate-100 border-b border-slate-300/80 font-bold text-[11px] text-slate-800">

                ${topicHeaderTitle}

            </div>

            <div class="p-2.5 grid ${gridCls} gap-2">

                ${questionsHtml}

            </div>

        </div>

    `;

}



// Empty defaults so reports start completely blank

const SAMPLE_PDF_DEFAULTS = {};



function renderElectrical2201QuestionInput(q, areaIdx, topicIdx, isFlatRow = false) {

    const fd = AppState.currentFormData;

    const qKey = `q_${q.guid}`;

    const qTitle = q.question || '';
    const cleanTitle = qTitle.replace(/^Tespit edilen bilgiler\s*\([^)]*\)\s*-\s*/i, '').trim();
    const safeQTitle = escapeForJs(qTitle);

    let val = fd.answers[qKey];

    if (val === undefined) {

        val = '';

        fd.answers[qKey] = val;

    }

    if (q.type === 'YesNo') {

        const isDefect = (val === 'Uygun Değil' || val === 'Kısmen Uygun');
        const selectedDefect = fd.itemDefectSelections && fd.itemDefectSelections[qKey]?.sentence;

        const quickBtns = [
            { v: 'Uygun', lbl: '✓', activeCls: 'bg-emerald-600 text-white' },
            { v: 'Uygun Değil', lbl: '✕', activeCls: 'bg-rose-600 text-white' },
            { v: 'Uygulaması Yok', lbl: 'N', activeCls: 'bg-slate-700 text-white' },
            { v: 'Görülemedi', lbl: 'G', activeCls: 'bg-amber-500 text-slate-950' }
        ].map(b => `
            <button type="button" onclick="handleAnswerChange('${qKey}', '${b.v}', '${safeQTitle}')"
                class="w-8 h-8 text-[11px] font-bold flex items-center justify-center transition ${
                    val === b.v ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-500'
                }">${b.lbl}</button>
        `).join('');

        return `

            <div class="${isFlatRow ? 'px-3 py-2' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${isDefect ? 'bg-rose-50/45' : ''} space-y-1.5">

                <div class="flex items-center justify-between gap-2">

                    <label class="text-xs font-semibold text-slate-800 leading-snug">${cleanTitle}</label>

                    <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">${quickBtns}</div>

                </div>

                ${isDefect ? `

                    <div class="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-2">

                        <span class="font-medium text-rose-900 text-[11px] leading-snug min-w-0 flex-1">${selectedDefect || 'Uygunsuzluk cümlesi seçilmedi'}</span>

                        <button type="button" onclick="openItemDefectPickerModal('${qKey}', '${safeQTitle}', 'answer')"

                            class="h-6 px-2 bg-white hover:bg-rose-100 text-rose-700 border border-rose-300 rounded-md font-semibold text-[10px] shrink-0 transition">

                            ${selectedDefect ? 'Değiştir' : 'Seç'}

                        </button>

                    </div>

                ` : ''}

            </div>

        `;

    }

    if (q.type === 'MultipleChoice' && Array.isArray(q.options) && q.options.length > 0) {

        const is22ProtectionItem = (areaIdx === 0 && topicIdx === 1 && q.options.includes('Uygunsuz'));
        // Kutupluluğu olan sorular: iyi cevap yeşil (#059669), kusur cevabı kırmızı (#DC2626), nötr seçimler koyu slate (#0F172A)
        const ELEC_POLARITY_MAP = {
            [ELEC_21_GUIDS.HAS_PROJECT]: { good: ['var'], bad: ['yok'] },
            [ELEC_21_GUIDS.HAS_SINGLE_LINE]: { good: ['var'], bad: ['yok'] },
            'b5b1fe8c-0b83-4727-8d53-3064990806ce': { good: ['yok'], bad: ['var'] }, // Kapsamlı değişiklik (>%20)
            'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc': { good: ['evet'], bad: [] }, // DKD kullanılmış mı? (Olmaması uygunsuz değildir)
            'ac00a719-779a-4eed-a17c-153d5d1c2342': { good: ['var'], bad: ['yok'] } // Önceki periyodik kontrol etiketi
        };
        const polarity = is22ProtectionItem
            ? { good: ['var', 'uygun'], bad: ['uygunsuz', 'uygun değil'] }
            : (ELEC_POLARITY_MAP[q.guid] || null);
        const valLower = String(val || '').trim().toLowerCase();
        const isDangerSelected = Boolean(polarity && polarity.bad.includes(valLower));
        const wrapCls = isFlatRow
            ? `px-3 py-2.5 ${isDangerSelected ? 'bg-rose-50/45' : ''}`
            : `p-2.5 rounded-lg border ${isDangerSelected ? 'border-rose-300 bg-rose-50/45' : 'border-slate-200 bg-white'}`;

        // 2.1 Şebeke Tipi -> Tek satır 6'lı kompakt şerit
        if (q.guid === ELEC_21_GUIDS.NETWORK_TYPE) {
            const opts = ['TT', 'TN-S', 'TN', 'TN-CS', 'TN-C', 'IT'];
            return `
                <div class="${wrapCls} space-y-1.5">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="grid grid-cols-6 gap-1">
                        ${opts.map(opt => {
                            const isSel = String(val || '').toLowerCase() === opt.toLowerCase();
                            return `
                                <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                                    class="h-8 rounded-md border text-[11px] font-semibold text-center whitespace-nowrap transition active:scale-95 ${
                                        isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">${escapeHtml(opt)}</button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        // 2.1 Topraklayıcı Tipi
        if (q.guid === ELEC_21_GUIDS.GROUNDER_TYPE) {
            const opts = ['Temel', 'Yüzeysel', 'Ring', 'Derin', 'Belirlenemedi'];
            return `
                <div class="${wrapCls} space-y-1.5">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="flex flex-wrap gap-1">
                        ${opts.map(opt => {
                            const isSel = String(val || '').toLowerCase() === opt.toLowerCase();
                            return `
                                <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                                    class="h-8 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition active:scale-95 ${
                                        isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">${escapeHtml(opt)}</button>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        const pillOptions = is22ProtectionItem ? ['Var', 'Yok', 'Uygunsuz'] : q.options;

        // İkili (Var/Yok, Evet/Hayır) veya 2.2 3'lü sorular -> Tek satırda kompakt inline segmented!
        if (pillOptions.length === 2 || is22ProtectionItem) {
            const pillsHtml = pillOptions.map(opt => {
                const optLower = String(opt || '').trim().toLowerCase();
                const isSel = (valLower === optLower)
                    || (is22ProtectionItem && opt === 'Var' && val === 'Uygun');
                let activeCls = 'bg-slate-900 text-white';
                if (polarity) {
                    if (polarity.bad.includes(optLower)) activeCls = 'bg-rose-600 text-white';
                    else if (polarity.good.includes(optLower)) activeCls = 'bg-emerald-600 text-white';
                }
                const shortOpt = opt === 'Periyodik Kontrol' ? 'Periyodik' : (opt === 'İlk Kontrol' ? 'İlk' : opt);
                return `
                    <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                        class="h-8 px-2.5 text-[11px] font-semibold whitespace-nowrap transition ${
                            isSel ? activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                        }">
                        ${escapeHtml(shortOpt)}
                    </button>
                `;
            }).join('');

            return `
                <div class="${wrapCls} flex items-center justify-between gap-2">
                    <label class="text-xs font-semibold text-slate-800 leading-snug min-w-0 flex-1">${cleanTitle}</label>
                    <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 shrink-0 bg-white">
                        ${pillsHtml}
                    </div>
                </div>
            `;
        }

        if (pillOptions.length <= 8) {
            const pillsHtml = pillOptions.map(opt => {
                const isSel = (String(val || '').toLowerCase() === String(opt || '').toLowerCase());
                return `
                    <button type="button" onclick="handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                        class="h-8 px-2.5 rounded-md border text-[11px] font-semibold text-center whitespace-nowrap transition active:scale-95 ${
                            isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                        }">
                        ${escapeHtml(opt)}
                    </button>
                `;
            }).join('');

            return `
                <div class="${wrapCls} space-y-1.5">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="flex flex-wrap gap-1">
                        ${pillsHtml}
                    </div>
                </div>
            `;
        }

        const hasValInOpts = !val || q.options.includes(val);
        const optsList = hasValInOpts ? q.options : [...q.options, val];
        const opts = optsList.map(o => `<option value="${escapeHtml(o)}" ${val === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('');

        return `

            <div class="${wrapCls} space-y-1">

                <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>

                <select onchange="handleAnswerChange('${qKey}', this.value, '${safeQTitle}')"

                    class="w-full h-8 border border-slate-300 rounded-lg px-2.5 text-xs bg-white text-slate-900 font-medium focus:border-slate-500 focus:outline-none">

                    <option value="">Seçiniz...</option>

                    ${opts}

                </select>

            </div>

        `;

    }

    // 2.1 Hızlı Seçenekli Metin Alanları (Chip + "Diğer..." deseni: aynı değer iki kez gösterilmez)
    const renderSelectableTextCard = (chips, opts = {}) => {
        let chipsList = Array.isArray(chips) ? chips : [];
        if (opts.twoTier && Array.isArray(opts.topRow) && Array.isArray(opts.bottomRow)) {
            chipsList = [...opts.topRow, ...opts.bottomRow];
        }
        const isDisabled = Boolean(opts.disabled);
        const valTrim = String(val || '').trim();
        const valInChips = chipsList.some(c => String(c).trim().toLowerCase() === valTrim.toLowerCase());
        const isCustomOpen = Boolean(AppState.customInputOpen && AppState.customInputOpen[qKey]);
        const showCustomInput = isDisabled || chipsList.length === 0 || isCustomOpen || (Boolean(valTrim) && !valInChips);
        const isNumericDisplay = !valTrim || (/^[0-9.,/\s]+$/.test(valTrim) && /[0-9]/.test(valTrim));
        const showUnit = Boolean(opts.unit) && isNumericDisplay && !isDisabled;

        const chipsBlockHtml = chipsList.length > 0 && !isDisabled ? `
            <div class="flex flex-wrap items-center gap-1">
                ${chipsList.map(opt => {
                    const isSel = !isCustomOpen && valTrim.toLowerCase() === String(opt).trim().toLowerCase();
                    return `
                        <button type="button" onclick="if(AppState.customInputOpen) delete AppState.customInputOpen['${qKey}']; handleAnswerChange('${qKey}', '${escapeForJs(opt)}', '${safeQTitle}')"
                            class="h-8 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition active:scale-95 ${
                                isSel
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 border-slate-300/80'
                            }">
                            ${escapeHtml(opt)}
                        </button>
                    `;
                }).join('')}
                <button type="button"
                    onclick="if(!AppState.customInputOpen) AppState.customInputOpen={}; AppState.customInputOpen['${qKey}']=${showCustomInput && isCustomOpen ? 'false' : 'true'}; paintInspectionEditorUI(); setTimeout(()=>{ document.querySelector('[data-qkey=&quot;${qKey}&quot;]')?.focus(); }, 40);"
                    class="h-8 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap transition active:scale-95 ${
                        (isCustomOpen || (Boolean(valTrim) && !valInChips))
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white hover:bg-slate-100 text-slate-700 border-dashed border-slate-400'
                    }">
                    Diğer…
                </button>
            </div>
        ` : '';

        const unitTagHtml = showUnit
            ? `<span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-600 pointer-events-none select-none">${escapeHtml(opts.unit)}</span>`
            : '';

        return `
            <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${isDisabled ? 'bg-slate-50/80' : ''} space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-[11px] font-semibold ${isDisabled ? 'text-slate-600' : 'text-slate-800'} leading-snug">${cleanTitle}</label>
                    ${opts.disabledHint ? `<span class="text-[10px] font-semibold text-slate-600 shrink-0">${escapeHtml(opts.disabledHint)}</span>` : ''}
                </div>
                ${chipsBlockHtml}
                ${showCustomInput ? `
                    <div class="relative">
                        <input type="text" data-qkey="${qKey}" value="${String(val || '').replace(/"/g, '&quot;')}"
                            ${isDisabled ? 'disabled' : ''}
                            oninput="handleAnswerInput('${qKey}', this.value)"
                            placeholder="${escapeHtml(opts.placeholder || 'Değer yazın...')}"
                            class="w-full h-8 border rounded-lg px-2.5 ${showUnit ? 'pr-12' : ''} text-xs font-semibold focus:outline-none ${
                                isDisabled
                                    ? 'border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed'
                                    : 'border-slate-300 bg-slate-50/70 focus:bg-white text-slate-900 focus:border-slate-500'
                            }">
                        ${unitTagHtml}
                    </div>
                ` : ''}
            </div>
        `;
    };

    if (q.guid === ELEC_21_GUIDS.LAST_CONTROL_DATE) {
        if (!AppState.lastControlDateMode) AppState.lastControlDateMode = {};
        const rawDate = String(val || '').trim();
        const looksYearOnly = /^\d{4}$/.test(rawDate);
        if (AppState.lastControlDateMode[qKey] === undefined) {
            AppState.lastControlDateMode[qKey] = looksYearOnly ? 'year' : 'date';
        }
        const mode = AppState.lastControlDateMode[qKey];
        let isoVal = '';
        if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
            isoVal = rawDate;
        } else if (/^\d{2}\.\d{2}\.\d{4}$/.test(rawDate)) {
            const parts = rawDate.split('.');
            isoVal = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
        return `
            <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <button type="button"
                        onclick="if(!AppState.lastControlDateMode) AppState.lastControlDateMode={}; AppState.lastControlDateMode['${qKey}']='${mode === 'year' ? 'date' : 'year'}'; paintInspectionEditorUI();"
                        class="h-6 px-2 rounded-md border text-[10px] font-semibold transition ${
                            mode === 'year'
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                        }">
                        ${mode === 'year' ? 'Tam tarih seç' : 'Sadece yıl'}
                    </button>
                </div>
                ${mode === 'year' ? `
                    <input type="text" inputmode="numeric" maxlength="4" data-qkey="${qKey}"
                        value="${escapeHtml(rawDate)}"
                        oninput="handleAnswerInput('${qKey}', this.value)"
                        placeholder="Örn: 2025"
                        class="w-full h-8 border border-slate-300 bg-slate-50/70 focus:bg-white rounded-lg px-2.5 text-xs font-semibold text-slate-900 focus:border-slate-500 focus:outline-none">
                ` : `
                    <input type="date" data-qkey="${qKey}"
                        value="${escapeHtml(isoVal)}"
                        onchange="const v=this.value; const fmt=v && /^\\d{4}-\\d{2}-\\d{2}$/.test(v) ? v.split('-').reverse().join('.') : v; handleAnswerChange('${qKey}', fmt, '${safeQTitle}', true);"
                        class="w-full h-8 border border-slate-300 bg-slate-50/70 focus:bg-white rounded-lg px-2.5 text-xs font-semibold text-slate-900 focus:border-slate-500 focus:outline-none">
                `}
            </div>
        `;
    }

    if (q.guid === ELEC_21_GUIDS.GRID_VOLTAGE) {
        return renderSelectableTextCard(['230/400', '400', '230', '400/690'], { placeholder: '230/400', unit: 'V' });
    }

    if (q.guid === ELEC_21_GUIDS.SUPPLY_VOLTAGE_KV) {
        return renderSelectableTextCard(['0,4/0,23', '0,4', '0,23', '15,8', '31,5', '34,5'], { placeholder: '0,4', unit: 'kV' });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_BREAKER_TYPE) {
        return renderSelectableTextCard(null, {
            twoTier: true,
            topRow: ['Termik-Manyetik Şalter'],
            bottomRow: ['C Tipi Sigorta', 'D Tipi Sigorta', 'B Tipi Sigorta'],
            placeholder: 'Tip seçin veya yazın...'
        });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_BREAKER_IN) {
        return renderSelectableTextCard(['32', '40', '63', '80', '100', '125', '160', '250', '400', '630'], { placeholder: 'Nominal akım', unit: 'A' });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_RCD_IN) {
        return renderSelectableTextCard(['Toroid', '40', '63', '100', '125', '-'], { placeholder: 'Toroid veya 63', unit: 'A' });
    }

    const isMainRcdAbsent = String(fd.answers?.[`q_${ELEC_21_GUIDS.MAIN_RCD_IN}`] || '').trim() === '-';

    if (q.guid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MA) {
        const woId = AppState.currentInspection?.work_order_id || AppState.currentWorkOrder?.id;
        const woMem = WorkOrderRcdMemoryManager.get(woId);
        const mergedMa = [...new Set([...(woMem.historyCurrentMa || []), '30', '300', '500', '1000'])];
        if (isMainRcdAbsent && val !== '-') {
            val = '-';
            fd.answers[qKey] = '-';
        }
        return renderSelectableTextCard(mergedMa, {
            placeholder: 'Açma akımı',
            unit: 'mA',
            disabled: isMainRcdAbsent,
            disabledHint: isMainRcdAbsent ? 'Ana RCD yok' : '',
            memoryBadge: !isMainRcdAbsent && Boolean(woMem.tripCurrentMa)
        });
    }

    if (q.guid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MS) {
        const woId = AppState.currentInspection?.work_order_id || AppState.currentWorkOrder?.id;
        const woMem = WorkOrderRcdMemoryManager.get(woId);
        const mergedMs = [...new Set([...(woMem.historyTimeMs || []), '25', '40', '150', '300'])];
        if (isMainRcdAbsent && val !== '-') {
            val = '-';
            fd.answers[qKey] = '-';
        }
        return renderSelectableTextCard(mergedMs, {
            placeholder: 'Açma zamanı',
            unit: 'ms',
            disabled: isMainRcdAbsent,
            disabledHint: isMainRcdAbsent ? 'Ana RCD yok' : '',
            memoryBadge: !isMainRcdAbsent && Boolean(woMem.tripTimeMs)
        });
    }

    const isVFF = q.guid === ELEC_61_GUIDS.V_FF;
    const isVLN = q.guid === ELEC_61_GUIDS.V_LN;
    const isVNPE = q.guid === ELEC_61_GUIDS.V_NPE;
    const isIk3 = q.guid === ELEC_61_GUIDS.IK3;
    const isDkdKa = q.guid === ELEC_61_GUIDS.DKD_KA;
    const dkdTipVal = String(fd.answers?.[`q_${ELEC_61_GUIDS.DKD_TIP}`] || '').trim();
    const isDkdDisabled = isDkdKa && (dkdTipVal === 'Mevcut Değil' || dkdTipVal === '');
    if (isDkdDisabled && val !== 'Yok') {
        val = 'Yok';
        fd.answers[qKey] = 'Yok';
    }

    if (isIk3 && !(AppState._unlockComputedIk3)) {
        return `
            <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} flex flex-col justify-between">
                <div class="flex items-center justify-between gap-1.5 mb-1">
                    <label class="block text-[11px] font-semibold text-slate-800 leading-snug">${cleanTitle}</label>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-300 text-[10px] font-semibold inline-flex items-center gap-1">
                            <span class="font-serif italic font-bold">ƒ</span>
                            <span>otomatik</span>
                        </span>
                        <button type="button" onclick="AppState._unlockComputedIk3=true; paintInspectionEditorUI();"
                            class="text-[10px] font-semibold text-slate-600 hover:text-slate-900 underline">
                            Elle gir
                        </button>
                    </div>
                </div>
                <div class="w-full h-8 px-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-100 text-slate-800 text-xs font-bold flex items-center justify-between">
                    <span data-qkey="${qKey}">${escapeHtml(String(val || '-'))}</span>
                    <span class="text-[10px] font-semibold text-slate-600">kA</span>
                </div>
            </div>
        `;
    }

    const is61XField = ELECTRICAL_61_X_DEFECTS.some(d => d.guid === q.guid);
    const isMarkedX = !isDkdDisabled && is61XField && isElectricalMarkedX(val);

    // Aralık dışı ölçüm değerlendirmesi
    let rangeWarning = '';
    let rangeSeverity = '';
    const numVal = parseElectricalNumber(val);
    if (!isMarkedX && Number.isFinite(numVal)) {
        if (isVFF && (numVal < 360 || numVal > 440)) {
            rangeSeverity = 'error';
            rangeWarning = 'Aralık dışı (normal: 360–440 V, önerilen: 393–397 V)';
        } else if (isVFF && (numVal < 380 || numVal > 420)) {
            rangeSeverity = 'warn';
            rangeWarning = 'Önerilen aralık dışında (380–420 V)';
        } else if (isVLN && (numVal < 207 || numVal > 253)) {
            rangeSeverity = 'error';
            rangeWarning = 'Aralık dışı (normal: 207–253 V)';
        } else if (isVNPE && numVal > 1.5) {
            rangeSeverity = 'error';
            rangeWarning = 'Sınır değer aşıldı (N-PE ≤ 1,5 V olmalı)';
        }
    }

    const xInputCls = isDkdDisabled
        ? 'border-slate-300 bg-slate-100 text-slate-600 font-medium cursor-not-allowed'
        : (isMarkedX || rangeSeverity === 'error')
            ? 'border-rose-500 bg-rose-50/60 text-rose-800 font-bold'
            : rangeSeverity === 'warn'
                ? 'border-amber-500 bg-amber-50/60 text-amber-900 font-bold'
                : 'border-slate-400/90 bg-white focus:border-slate-900 font-semibold text-slate-900';

    return `

        <div class="${isFlatRow ? 'px-3 py-2.5' : 'p-2.5 rounded-lg border border-slate-200 bg-white'} ${(isMarkedX || rangeSeverity === 'error') ? 'bg-rose-50/45' : ''} ${isDkdDisabled ? 'bg-slate-50/80' : ''} flex flex-col justify-between">

            <div class="flex items-center justify-between gap-1.5 mb-1">
                <label class="block text-[11px] font-bold ${isDkdDisabled ? 'text-slate-600' : 'text-slate-800'} leading-snug">${cleanTitle}</label>
                ${isVFF ? `<button type="button" onclick="randomizeElectrical61Voltage()" class="h-5 px-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-[10px] font-semibold shrink-0 transition" title="393-397 V arası rastgele seç">393-397</button>` : ''}
                ${isDkdDisabled ? `<span class="text-[10px] font-semibold text-slate-600 shrink-0">DKD yok</span>` : ''}
                ${isIk3 ? `<button type="button" onclick="AppState._unlockComputedIk3=false; syncElectrical61AutoCalculations(AppState.currentFormData); paintInspectionEditorUI();" class="text-[10px] font-semibold text-slate-600 underline shrink-0">Otomatiğe dön</button>` : ''}
            </div>

            <input type="text" data-qkey="${qKey}" value="${String(val || '').replace(/"/g, '&quot;')}"
                ${isDkdDisabled ? 'disabled' : ''}

                oninput="handleAnswerInput('${qKey}', this.value)"
                onblur="if(${isVFF || isVLN || isVNPE}) paintInspectionEditorUI();"

                placeholder=""

                class="w-full h-9 border-[1.5px] ${xInputCls} rounded-lg px-2.5 text-xs focus:outline-none">

            ${rangeWarning ? `
                <div class="mt-1 text-[10px] font-semibold flex items-center gap-1 ${rangeSeverity === 'error' ? 'text-rose-700' : 'text-amber-700'}">
                    <i class="fa-solid fa-triangle-exclamation text-[9px] shrink-0"></i>
                    <span>${escapeHtml(rangeWarning)}</span>
                </div>
            ` : ''}

        </div>

    `;

}



// Short, compact abbreviations for Section 6.1 Linye Tablosu

function getShortTopicQuestionLabel(areaIdx, topicIdx, questionText) {

    const q = questionText || '';

    if (areaIdx === 3 && topicIdx === 3) {

        if (q.includes('Pano/Tablo')) return 'Pano / Linye Tanımı';

        if (q.includes('Açma eğrisi')) return 'Açma Eğrisi (B / C / D)';

        if (q.includes('Kutup sayısı')) return 'Kutup Sayısı';

        if (q.includes('Nominal akımı In')) return 'Nominal Akım In (A)';

        if (q.includes('Icu')) return 'Kesme Kapasitesi Icu (kA)';

        if (q.includes('Faz kesiti')) return 'Faz Kesiti (mm²)';

        if (q.includes('N/PEN')) return 'N / PEN Kesiti (mm²)';

        if (q.includes('PE Koruma')) return 'PE Koruma Kesiti (mm²)';

        if (q.includes('Ib')) return 'İşletme Akımı Ib (A)';

        if (q.includes('Iz')) return 'İletken Akımı Iz (A)';

        if (q.includes('IΔ')) return 'RCD Açma Akımı IΔ (mA)';

        if (q.includes('TΔ')) return 'RCD Açma Süresi TΔ (ms)';

        if (q.includes('Değerlendirme') || q.includes('Sonuç')) return 'Sonuç';

    }

    return q;

}

