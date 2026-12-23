// ============================================================================
// HIZLI RAPOR - 10B-PDF-2201-ELECTRICAL.JS
// Açıklama: 2201 Elektrik İç Tesisatı (TKM-FR.318 / ZPKR02) Resmi A4 PDF Şablonu
// ============================================================================

function sanitizeIbmTechnicalText(raw) {
    if (raw === null || raw === undefined) return '';
    return String(raw)
        .replace(/AŞIRI\s+GERİM/gi, 'AŞIRI GERİLİM')
        .replace(/OTOMATİK\s+KESILMESI/gi, 'OTOMATİK KESİLMESİ')
        .replace(/KESILMESI/g, 'KESİLMESİ')
        .replace(/detayları\(varsa\)/gi, 'detayları (varsa)')
        .replace(/var mı\?\(>%\s*20\)/gi, 'var mı? (> %20)')
        .replace(/metodu\(çoklu/gi, 'metodu (çoklu')
        .replace(/PVC kablolar için\s*>\s*70\s*derece/gi, '(PVC kablolar için > 70 °C)')
        .replace(/>\s*70\s*derece/gi, '> 70 °C')
        .replace(/Pano kapak bağlantısı kontrolü\s*6\s*mm2/gi, 'Pano kapak bağlantısı kontrolü (≥ 6 mm²)')
        .replace(/Ek Potansiyel dengeleme İletkeni\s*\(Tamamlayıcı pot\.den\)/gi, 'Ek potansiyel dengeleme iletkeni (tamamlayıcı)')
        .replace(/Kablo renk kodları\s+Nötr:\s*Mavi\s+Toprak:\s*Sarı\/\s*Yeşil/gi, 'Kablo renk kodları (Nötr: Mavi · Toprak: Sarı/Yeşil)')
        .replace(/5xI\s+için\s+40\s*ms/gi, '5×IΔn için ≤ 40 ms')
        .replace(/devre kesicisi\s*<32\s*A/gi, 'devre kesicisi < 32 A')
        .replace(/(\d)\s*x\s*(\d)/g, '$1×$2')
        .replace(/\bmm2\b/gi, 'mm²')
        .replace(/(\d)mm2\b/gi, '$1 mm²');
}

function buildPdfPages2201IbmCarbon(insp, fd, ci, reportNo, formCode, area0, area1, area2, area3) {
    const cleanTitle = 'Elektrik İç Tesisatı Gözle Kontrol ve Fonksiyon Testleri Periyodik Kontrol Raporu';
    const ICONS = window.IBM_SVG_ICONS || {};

    const getAns = (q) => {
        if (!q) return '';
        const raw = fd.answers[`q_${q.guid}`] ?? SAMPLE_PDF_DEFAULTS[q.question] ?? '';
        return String(raw).trim();
    };

    const isEmptyVal = (v) => {
        const s = String(v == null ? '' : v).trim();
        return !s || s === '-' || s === '—' || s === '–';
    };

    const parseNumSafe = (raw) => {
        const cleaned = String(raw ?? '').trim().replace(',', '.').replace(/[^0-9.\-]/g, '');
        if (!cleaned) return NaN;
        const n = Number(cleaned);
        return Number.isFinite(n) ? n : NaN;
    };

    // kind: 'text' (sans), 'num' (sans tabular-nums for measurements/dates), 'code' (mono for IDs/codes)
    const fmtVal = (v, unit = '', kind = 'text') => {
        if (isEmptyVal(v)) return '';
        let s = String(v).trim();
        if (unit && /^[\d.,/\s<>≤≥]+$/.test(s) && !s.toLowerCase().includes(unit.trim().toLowerCase())) {
            s = `${s} ${unit.trim()}`;
        }
        if (kind === 'code' || kind === true) return `<span class="ibm-mono">${escapeHtml(s)}</span>`;
        if (kind === 'num') return `<span class="ibm-num">${escapeHtml(s)}</span>`;
        return escapeHtml(s);
    };

    const formatFirmDisplay = (rawName) => {
        const s = String(rawName || '').trim();
        if (!s) return '';
        if (s === s.toLocaleLowerCase('tr-TR')) {
            return /[ğüşöçı]/i.test(s) ? s.toLocaleUpperCase('tr-TR') : s.toUpperCase();
        }
        return s;
    };

    // Sadece tamamen küçük harf (veya yalnızca ilk harfi büyük) girilmiş adresleri Türkçe başlık düzenine çevirir
    const formatAddressDisplay = (rawAddr) => {
        const s = String(rawAddr || '').trim();
        if (!s) return '';
        const words = s.split(/\s+/);
        const upperWords = words.filter(w => /^[A-ZÇĞİÖŞÜ]/.test(w)).length;
        if (words.length >= 3 && upperWords <= 1) {
            return words.map(w => {
                if (/^\d/.test(w)) return w;
                const low = w.toLocaleLowerCase('tr-TR');
                if (low === 'no' || low === 'no:' || low === 'no.') return low === 'no' ? 'No:' : 'No' + low.slice(2);
                return low.charAt(0).toLocaleUpperCase('tr-TR') + low.slice(1);
            }).join(' ');
        }
        return s;
    };

    const renderIbmRadio = (label, selected) => {
        const disp = sanitizeIbmTechnicalText(label);
        return `<span class="ibm-opt ${selected ? 'is-on' : 'is-off'}">${selected ? ICONS.radioOn : ICONS.radioOff}<span>${escapeHtml(disp)}</span></span>`;
    };

    const renderIbmRadioGroup = (q) => {
        if (!q) return '';
        const cur = getAns(q);
        const opts = Array.isArray(q.options) && q.options.length ? q.options : [];
        if (!opts.length) return fmtVal(cur);
        const matched = opts.some(opt => cur.toLowerCase() === String(opt).trim().toLowerCase());
        const html = opts.map(opt => {
            const sel = cur.toLowerCase() === String(opt).trim().toLowerCase();
            return renderIbmRadio(opt, sel);
        }).join('');
        const extra = (cur && !matched) ? `<span class="ibm-opt is-on">(${escapeHtml(cur)})</span>` : '';
        return `<div class="ibm-opt-group">${html}${extra}</div>`;
    };

    const renderIbmPairRadio = (guid, optA, optB) => {
        const cur = String(fd.answers[`q_${guid}`] || '').trim().toLowerCase();
        const selA = cur === optA.toLowerCase();
        const selB = cur === optB.toLowerCase();
        return `<div class="ibm-opt-group">${renderIbmRadio(optA, selA)}${renderIbmRadio(optB, selB)}</div>`;
    };

    // Tutarlı ikon + metin değerlendirme rozetleri (Siyah-beyaz baskıda dahi net ayrım)
    const renderEvalText = (rawVal, defectRefCode = '') => {
        const sym = formatSymbolForPrint(rawVal || '');
        if (!sym) return '';
        if (sym === '✓') {
            return `<span class="ibm-eval is-ok">${ICONS.evalOk || '✓'}<span>Uygun</span></span>`;
        }
        if (sym === 'X' || sym === '✕') {
            const refHtml = defectRefCode ? `<span class="ibm-eval-ref">${escapeHtml(defectRefCode)}</span>` : '';
            return `<span class="ibm-eval is-bad">${ICONS.evalBad || '✕'}<span>Uygun Değil</span>${refHtml}</span>`;
        }
        if (sym === 'N' || String(rawVal).trim().toLowerCase() === 'uygulanamaz') {
            return `<span class="ibm-eval is-na">${ICONS.evalNa || '–'}<span>Uygulanamaz</span></span>`;
        }
        if (sym === 'G') {
            return `<span class="ibm-eval is-warn">${ICONS.evalWarn || '!'}<span>Görülemedi</span></span>`;
        }
        return `<span class="ibm-eval is-na">${escapeHtml(String(rawVal).trim())}</span>`;
    };

    // Başlangıç ve Bitiş Tarih/Saatini Bakanlık 2 ayrı satırına güvenle ayır
    const resolveStartEndDates = () => {
        const fmtTr = (d) => (typeof toTrDate === 'function' ? toTrDate(d) : String(d || '').trim());
        const sDate = fmtTr(ci.controlStartDate);
        const eDate = fmtTr(ci.controlEndDate || ci.controlStartDate);
        const st = String(ci.controlStartTime || '').trim();
        const et = String(ci.controlEndTime || '').trim();
        let startOut = [sDate, st].filter(Boolean).join(' ').trim();
        let endOut = et ? [eDate || sDate, et].filter(Boolean).join(' ').trim() : (ci.controlEndDate ? eDate : '');

        if ((!startOut || !endOut) && ci.startEndTime) {
            const raw = String(ci.startEndTime).trim();
            const parts = raw.split(/\s*[-–]\s*/);
            if (parts.length >= 2) {
                if (!startOut) startOut = parts[0].trim();
                if (!endOut) {
                    const p1 = parts[1].trim();
                    const dateMatch = startOut.match(/^(\d{2}\.\d{2}\.\d{4})/);
                    endOut = (/^\d{1,2}:\d{2}/.test(p1) && dateMatch) ? `${dateMatch[1]} ${p1}` : p1;
                }
            } else if (!startOut) {
                startOut = raw;
            }
        }
        return { startOut, endOut };
    };

    const { startOut: controlStartDisplay, endOut: controlEndDisplay } = resolveStartEndDates();
    const reportDateDisplay = insp.inspection_date || ci.reportDate || '';
    const nextControlDisplay = fd.nextInspectionDate || ci.nextControlDate || '';

    const sec21Qs = (area0 && area0.topics && area0.topics[0] && area0.topics[0].questions) || [];
    const sec22Qs = (area0 && area0.topics && area0.topics[1] && area0.topics[1].questions) || [];
    const visualTopics = (area2 && area2.topics ? area2.topics.slice(1) : []);
    const q61 = (area3 && area3.topics && area3.topics[2] && area3.topics[2].questions) || [];

    const validPhotos = (fd.photos || []).filter(p => {
        if (!p) return false;
        if (typeof p === 'string') return p.length > 10;
        return Boolean(p.dataUrl || p.data || p.url);
    });

    const isRowPopulated = (row, topicQs) => {
        if (!row) return false;
        return (topicQs || []).some(tq => !isEmptyVal(row[tq.guid]));
    };

    // Sayım ve otomatik koordinasyon kontrolü (Sayfa 1 Özet + 6.1 tablo + 7. bölüm çapraz referans)
    const linyeTopic = area3 && area3.topics ? area3.topics[3] : null;
    const pdTopic = area3 && area3.topics ? area3.topics[4] : null;
    const groundTopic = area3 && area3.topics ? area3.topics[5] : null;

    const linyePopulated = linyeTopic ? ((fd.tableRows['topic_3_3'] || []).filter(r => isRowPopulated(r, linyeTopic.questions))) : [];
    const pdPopulated = pdTopic ? ((fd.tableRows['topic_3_4'] || []).filter(r => isRowPopulated(r, pdTopic.questions))) : [];
    const groundPopulated = groundTopic ? ((fd.tableRows['topic_3_5'] || []).filter(r => isRowPopulated(r, groundTopic.questions))) : [];

    const panelIk3Val = parseNumSafe(getAns(q61[2]));
    const linyeRuleAlerts = [];
    const linyeRowViolations = new Map();

    // Linye GUID sabitleri (Ib < In < Iz ve Icu >= Ik3 kontrolü)
    const LINYE_GUID_NAME = '405e297d-cea7-45ec-9c1e-6e2116cfb541';
    const LINYE_GUID_IN   = 'bd17d9ca-3087-4406-9f16-867d10642df6';
    const LINYE_GUID_ICU  = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
    const LINYE_GUID_IB   = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
    const LINYE_GUID_IZ   = 'd3bb692d-56ca-4b1b-b609-81198be785b0';

    linyePopulated.forEach((r, idx) => {
        const nIn = parseNumSafe(r[LINYE_GUID_IN]);
        const nIcu = parseNumSafe(r[LINYE_GUID_ICU]);
        const nIb = parseNumSafe(r[LINYE_GUID_IB]);
        const nIz = parseNumSafe(r[LINYE_GUID_IZ]);
        const rowName = String(r[LINYE_GUID_NAME] || `Satır ${idx + 1}`).trim();
        const badGuids = new Set();
        const msgs = [];

        if (Number.isFinite(nIn) && Number.isFinite(nIz) && nIn > nIz) {
            badGuids.add(LINYE_GUID_IN);
            badGuids.add(LINYE_GUID_IZ);
            msgs.push(`In (${nIn} A) > Iz (${nIz} A)`);
        }
        if (Number.isFinite(nIb) && Number.isFinite(nIn) && nIb > nIn) {
            badGuids.add(LINYE_GUID_IB);
            badGuids.add(LINYE_GUID_IN);
            msgs.push(`Ib (${nIb} A) > In (${nIn} A)`);
        }
        if (Number.isFinite(panelIk3Val) && Number.isFinite(nIcu) && panelIk3Val > nIcu) {
            badGuids.add(LINYE_GUID_ICU);
            msgs.push(`Ik3 (${panelIk3Val} kA) > Icu (${nIcu} kA)`);
        }
        if (badGuids.size > 0) {
            linyeRowViolations.set(idx, { badGuids, msgs });
            linyeRuleAlerts.push(`Satır ${idx + 1} (${rowName}): ${msgs.join(', ')}`);
        }
    });

    // Kusur satırlarını yapılandır ve 5. bölüm kriterleriyle K1..Kn çapraz bağla
    const cleanedRawDefects = typeof window.deduplicateLegacy22DefectNotes === 'function'
        ? window.deduplicateLegacy22DefectNotes(fd.defectNotes || '')
        : (fd.defectNotes || '');
    const rawDefectLines = cleanedRawDefects.trim() && cleanedRawDefects.trim() !== 'Kusur tespiti bulunmamaktadır.'
        ? cleanedRawDefects.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
        : [];

    const isHeavyDefectText = (title, desc, rawLine) => {
        if (rawLine.includes('**')) return true;
        if (/(?:^|[^*])\*([^*]|$)/.test(rawLine)) return false;
        const hay = `${title} ${desc}`.toLocaleLowerCase('tr-TR');
        return /ip2x|pleksi|faza erişim|iç kapak|açıkta iletken|yalıtımlı değil|kontak gevşekliği|seri ark|>\s*70|70\s*°?c|aşırı yük ısınması|aşırı ısınma|ib\s*<\s*in|in\s*>\s*iz|kısa devre kesme|icu|rcd|kaçak akım|eş\s*potansiyel|zemin izolasyon direnci/.test(hay);
    };

    const normalizeKey = (s) => sanitizeIbmTechnicalText(String(s || ''))
        .toLocaleLowerCase('tr-TR')
        .replace(/[^a-zçğıöşü0-9]+/g, ' ')
        .trim();

    const structuredDefects = rawDefectLines.map((line, idx) => {
        const cleanLine = line.replace(/^[•\-–—*]\s*/, '').trim();
        let criterion = 'Genel Tespit';
        let description = cleanLine;
        let sectionRef = 'Bölüm 5';

        const bracketMatch = cleanLine.match(/^\[([^\]]+)\]\s*:?\s*(.*)$/);
        if (bracketMatch) {
            criterion = sanitizeIbmTechnicalText(bracketMatch[1].trim());
            description = sanitizeIbmTechnicalText(bracketMatch[2].trim() || cleanLine);
            if (/^6\./.test(criterion) || /linye|empedans|gerilim|dkd|rcd|zemin|potansiyel/i.test(criterion)) {
                sectionRef = 'Bölüm 6';
            } else if (/^2\./.test(criterion) || /doğrudan dokunma/i.test(criterion)) {
                sectionRef = 'Bölüm 2.2';
            }
        }
        const isHeavy = isHeavyDefectText(criterion, description, line);
        const cleanDescription = description.replace(/\s*\*{1,2}\s*$/, '').trim();
        return {
            code: `K${idx + 1}`,
            criterion,
            sectionRef,
            description: cleanDescription,
            isHeavy,
            normCriterion: normalizeKey(criterion)
        };
    });

    const findDefectRefForQuestion = (questionText) => {
        const normQ = normalizeKey(questionText);
        if (!normQ) return '';
        const found = structuredDefects.find(d =>
            d.normCriterion === normQ ||
            (d.normCriterion.length >= 10 && normQ.includes(d.normCriterion)) ||
            (normQ.length >= 10 && d.normCriterion.includes(normQ))
        );
        return found ? found.code : '';
    };

    const heavyDefectCount = structuredDefects.filter(d => d.isHeavy).length;
    const hasMinorDefect = structuredDefects.some(d => !d.isHeavy);
    const isSuitable = fd.overallResult !== 'UYGUN DEĞİL';
    const gradeCode = fd.defectGrade || 'C1';
    const gradeCls = gradeCode.toLowerCase();

    const firmDisplay = formatFirmDisplay(ci.firmName || insp.customer_name || '');
    const addressDisplay = formatAddressDisplay(ci.address || '');
    const equipmentDisplay = insp.equipment_name || ci.equipmentName || 'Elektrik İç Tesisatı';

    const ibmMeta = {
        cleanTitle,
        formCode: formCode || 'ZPKR02',
        reportNo
    };

    const blocks = [];

    // ========================================================================
    // SAYFA 1 — RAPOR ÖZET ŞERİDİ + 1. FİRMA BİLGİLERİ (Bakanlık ZPKR02)
    // ========================================================================
    const totalDefectDisplay = structuredDefects.length;
    const defectSummaryText = totalDefectDisplay === 0
        ? 'Uygunsuzluk yok'
        : `<strong>${totalDefectDisplay}</strong> uygunsuzluk${heavyDefectCount > 0 ? ` (<strong>${heavyDefectCount}</strong> ağır)` : ''}`;
    const metricParts = [
        defectSummaryText,
        linyePopulated.length > 0 ? `<strong>${linyePopulated.length}</strong> linye` : '',
        pdPopulated.length > 0 ? `<strong>${pdPopulated.length}</strong> PD` : '',
        groundPopulated.length > 0 ? `<strong>${groundPopulated.length}</strong> zemin` : ''
    ].filter(Boolean).join(' &middot; ');

    const execSummaryHtml = `
        <div class="ibm-exec-summary ${isSuitable ? 'is-ok' : 'is-bad'}">
            <div class="ibm-exec-left">
                <span class="ibm-exec-status ${isSuitable ? 'is-ok' : 'is-bad'}">
                    ${isSuitable ? (ICONS.verdictOk || '✓') : (ICONS.verdictFail || '✕')}
                    <span>${isSuitable ? 'KULLANIMI UYGUNDUR' : 'KULLANIMI UYGUN DEĞİLDİR'}</span>
                </span>
                ${!isSuitable ? `<span class="ibm-exec-grade ${escapeHtml(gradeCls)}">${escapeHtml(gradeCode)}</span>` : ''}
                <span class="ibm-exec-metrics ibm-num">${metricParts}</span>
            </div>
            <div class="ibm-exec-right ibm-num">
                ${nextControlDisplay ? `Sonraki Kontrol: <strong>${escapeHtml(nextControlDisplay)}</strong>` : ''}
            </div>
        </div>
    `;

    blocks.push(`
        ${execSummaryHtml}
        <div class="ibm-sec-head" style="margin-top:5px;"><span class="ibm-sec-num">1.</span><span>FİRMA BİLGİLERİ</span></div>
        <table class="ibm-table ibm-table-p1">
            <colgroup><col style="width:20%;"><col style="width:29%;"><col style="width:27%;"><col style="width:24%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Firma Adı</td>
                    <td class="ibm-val" style="font-weight:700;">${escapeHtml(firmDisplay)}</td>
                    <td class="ibm-lbl ibm-vdiv">Rapor Numarası</td>
                    <td class="ibm-val">${fmtVal(reportNo, '', 'code')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl" rowspan="4" style="vertical-align:top;">Periyodik Kontrol Adresi</td>
                    <td class="ibm-val" rowspan="4" style="vertical-align:top;">${fmtVal(addressDisplay)}</td>
                    <td class="ibm-lbl ibm-vdiv">Rapor Tarihi</td>
                    <td class="ibm-val">${fmtVal(reportDateDisplay, '', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl ibm-vdiv">İSG-KATİP Sözleşme ID</td>
                    <td class="ibm-val">${fmtVal(ci.isgKatipNo, '', 'code')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl ibm-vdiv">Periyodik Kontrol Başlangıç Tarihi ve Saati</td>
                    <td class="ibm-val">${fmtVal(controlStartDisplay, '', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl ibm-vdiv">Periyodik Kontrol Bitiş Tarihi ve Saati</td>
                    <td class="ibm-val">${fmtVal(controlEndDisplay, '', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">SGK Sicil Numarası</td>
                    <td class="ibm-val">${fmtVal(ci.sgkSicilNo, '', 'code')}</td>
                    <td class="ibm-lbl ibm-vdiv">Bir Sonraki Periyodik Kontrol Tarihi</td>
                    <td class="ibm-val">${fmtVal(nextControlDisplay, '', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl" style="vertical-align:top;">Periyodik Kontrol Metodu ve Kapsamı</td>
                    <td colspan="3" style="padding-top:3px !important;padding-bottom:3px !important;">
                        <ul class="ibm-scope-list">
                            <li>TS HD 60364-4-43 Alçak Gerilim Elektrik Tesisatları - Bölüm 4: Güvenlik İçin Koruma Grup 43 - Aşırı Akıma Karşı Koruma</li>
                            <li>TS HD 60364-6 Alçak Gerilim Elektrik Tesisatları – Bölüm 6: Doğrulama</li>
                            <li>İş Ekipmanlarının Kullanımında Sağlık ve Güvenlik Şartları Yönetmeliği</li>
                            <li>Elektrik İç Tesisleri Yönetmeliği</li>
                            <li>Elektrik Tesislerinde Topraklamalar Yönetmeliği</li>
                        </ul>
                    </td>
                </tr>
            </tbody>
        </table>
    `);

    // ========================================================================
    // SAYFA 1 — 2. EKİPMAN BİLGİLERİ (2.1 DETAY + 2.2 TESPİT EDİLEN — %100 BAKANLIK)
    // ========================================================================
    const q = sec21Qs;
    const curPhase = getAns(q[10]);
    const aaOpts = [
        { val: 'AA(1 faz-2 tel)', lbl: '1 faz, 2 tel' },
        { val: 'AA(1 faz-3 tel)', lbl: '1 faz, 3 tel' },
        { val: 'AA(2 faz-3 tel)', lbl: '2 faz, 3 tel' },
        { val: 'AA(3 faz-3 tel)', lbl: '3 faz, 3 tel' },
        { val: 'AA(3 faz-4 tel)', lbl: '3 faz, 4 tel' }
    ];
    const daOpts = [
        { val: 'DA(2 kutup)', lbl: '2 kutup' },
        { val: 'DA(3 kutup)', lbl: '3 kutup' },
        { val: 'DA(Diğer)', lbl: 'Diğer' }
    ];
    const isAA = curPhase.toUpperCase().startsWith('AA');
    const isDA = curPhase.toUpperCase().startsWith('DA');

    const breakerTip = getAns(q[19]);
    const breakerIn = getAns(q[20]);
    const breakerDisplayHtml = `
        <div class="ibm-kv-list">
            <div class="ibm-kv-row"><span class="ibm-kv-k">Tip</span><span class="ibm-kv-v">${fmtVal(breakerTip)}</span></div>
            <div class="ibm-kv-row"><span class="ibm-kv-k">Nominal Akım</span><span class="ibm-kv-v">${fmtVal(breakerIn, 'A', 'num')}</span></div>
        </div>
    `;

    const rcdMa = getAns(q[22]);
    const rcdMs = getAns(q[23]);
    const rcdTripCombined = (isEmptyVal(rcdMa) && isEmptyVal(rcdMs))
        ? ''
        : `<span class="ibm-num">${isEmptyVal(rcdMa) ? '' : escapeHtml(rcdMa) + (/ma$/i.test(rcdMa) ? '' : ' mA')}${(!isEmptyVal(rcdMa) && !isEmptyVal(rcdMs)) ? ' / ' : ''}${isEmptyVal(rcdMs) ? '' : escapeHtml(rcdMs) + (/ms$/i.test(rcdMs) ? '' : ' ms')}</span>`;

    blocks.push(`
        <div class="ibm-sec-head" style="margin-top:6px;"><span class="ibm-sec-num">2.</span><span>EKİPMAN BİLGİLERİ</span></div>
        <div class="ibm-sub-bar" style="margin-top:3px;"><span>2.1. DETAY BİLGİLER</span></div>
        <table class="ibm-table ibm-table-p1">
            <colgroup><col style="width:19%;"><col style="width:31%;"><col style="width:25%;"><col style="width:25%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Enerji sağlayan kuruluş</td>
                    <td class="ibm-val">${fmtVal(getAns(q[0]))}</td>
                    <td class="ibm-lbl ibm-vdiv">Şebeke tipi</td>
                    <td class="ibm-val">${renderIbmRadioGroup(q[1])}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Şebeke gerilimi</td>
                    <td class="ibm-val">${fmtVal(getAns(q[2]), 'V', 'num')}</td>
                    <td class="ibm-lbl ibm-vdiv">Kontrol nedeni</td>
                    <td class="ibm-val">${renderIbmRadioGroup(q[5])}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Tesise ait proje var mı?</td>
                    <td class="ibm-val">${renderIbmRadioGroup(q[3])}</td>
                    <td class="ibm-lbl ibm-vdiv">Tek hat şeması var mı?</td>
                    <td class="ibm-val">${renderIbmRadioGroup(q[4])}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Yapı cinsi</td>
                    <td class="ibm-val">${renderIbmRadioGroup(q[7])}</td>
                    <td class="ibm-lbl ibm-vdiv">Topraklayıcı tipi</td>
                    <td class="ibm-val">${renderIbmRadioGroup(q[6])}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Ekipmanın kullanım amacı</td>
                    <td class="ibm-val">${fmtVal(getAns(q[8]))}</td>
                    <td class="ibm-lbl ibm-vdiv">Son kontrol tarihi</td>
                    <td class="ibm-val">${fmtVal(getAns(q[9]), '', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl" rowspan="4" style="vertical-align:top;">Faz iletkenlerinin sayısı ve tipi</td>
                    <td class="ibm-val" rowspan="4" style="vertical-align:top;">
                        <div style="font-size:6.3pt;font-weight:700;color:${isAA ? '#1f3a5f' : '#64748b'};margin-bottom:1px;">AA</div>
                        <div class="ibm-opt-group" style="margin-bottom:2.5px;gap:1.5px 6px;">
                            ${aaOpts.map(o => renderIbmRadio(o.lbl, curPhase.toLowerCase() === o.val.toLowerCase())).join('')}
                        </div>
                        <div style="border-top:0.5pt solid #e2e8f0;padding-top:2px;font-size:6.3pt;font-weight:700;color:${isDA ? '#1f3a5f' : '#64748b'};margin-bottom:1px;">DA</div>
                        <div class="ibm-opt-group" style="gap:1.5px 6px;">
                            ${daOpts.map(o => renderIbmRadio(o.lbl, curPhase.toLowerCase() === o.val.toLowerCase())).join('')}
                        </div>
                    </td>
                    <td class="ibm-lbl ibm-vdiv">Temel topraklama direnci (Ω)</td>
                    <td class="ibm-val">${fmtVal(getAns(q[11]), 'Ω', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl ibm-vdiv">İlave topraklama elektrotu detayları (varsa)</td>
                    <td class="ibm-val">${fmtVal(getAns(q[12]))}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl ibm-vdiv">Sistem topraklama iletkeni ve kesiti</td>
                    <td class="ibm-val">${fmtVal(getAns(q[13]), 'mm²', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl ibm-vdiv">Ana eşpotansiyel iletkeni ve kesiti</td>
                    <td class="ibm-val">${fmtVal(getAns(q[14]), 'mm²', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl" style="vertical-align:top;">Besleme kaynağı karakteristikleri<div style="font-size:5.7pt;color:#64748b;margin-top:1.5px;font-weight:400;">(1. Fazdan alınan değer)</div></td>
                    <td class="ibm-val" style="vertical-align:top;">
                        <div class="ibm-kv-list">
                            <div class="ibm-kv-row"><span class="ibm-kv-k">Nominal gerilim, U/Uo(1)</span><span class="ibm-kv-v">${fmtVal(getAns(q[15]), 'kV', 'num')}</span></div>
                            <div class="ibm-kv-row"><span class="ibm-kv-k">Nominal frekans, f(1)</span><span class="ibm-kv-v">${fmtVal(getAns(q[16]), 'Hz', 'num')}</span></div>
                            <div class="ibm-kv-row"><span class="ibm-kv-k">Hata Akımı Olasılığı, IF(1)</span><span class="ibm-kv-v">${fmtVal(getAns(q[17]), 'kA', 'num')}</span></div>
                            <div class="ibm-kv-row"><span class="ibm-kv-k">Dış çevrim empedansı ZE</span><span class="ibm-kv-v">${fmtVal(getAns(q[18]), 'Ω', 'num')}</span></div>
                        </div>
                    </td>
                    <td class="ibm-lbl ibm-vdiv">TT-TN-S Şebeke için ana RCD anma akımı</td>
                    <td class="ibm-val">${fmtVal(getAns(q[21]), 'A', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl" style="vertical-align:top;">Ana kesici karakteristikleri</td>
                    <td class="ibm-val" style="vertical-align:top;">${breakerDisplayHtml}</td>
                    <td class="ibm-lbl ibm-vdiv">TT-TNS Şebeke için ana RCD test akımı (mA) ve süresi (ms)</td>
                    <td class="ibm-val">${rcdTripCombined}</td>
                </tr>
            </tbody>
        </table>
    `);

    const qChange20 = sec22Qs[0];
    const qSpd = sec22Qs[1];
    const qPrevTag = sec22Qs[2];
    const protectionQs = sec22Qs.slice(3);
    const protectionHtml = protectionQs.map(pq => {
        const cur = String(fd.answers[`q_${pq.guid}`] || '').trim();
        const isSel = (cur === 'Var' || cur === 'Uygun');
        const isBad = (cur === 'Uygunsuz' || cur === 'Uygun Değil');
        const shortTxt = sanitizeIbmTechnicalText(
            String(pq.question || '')
                .replace(/^Tespit edilen bilgiler\s*\([^)]*\)\s*-\s*/i, '')
                .replace(/&lt;/g, '<')
                .replace(/&gt;/g, '>')
                .trim()
        );
        const icon = isBad ? ICONS.checkBad : (isSel ? ICONS.checkOn : ICONS.checkOff);
        const cls = isBad ? 'is-bad' : (isSel ? 'is-on' : 'is-off');
        return `<div class="ibm-chk-row ${cls}">${icon}<span>${escapeHtml(shortTxt)}${isBad ? ' <strong>(Uygunsuz)</strong>' : ''}</span></div>`;
    }).join('');

    blocks.push(`
        <div class="ibm-sub-bar" style="margin-top:4.5px;"><span>2.2. TESPİT EDİLEN BİLGİLER</span></div>
        <table class="ibm-table ibm-table-p1">
            <colgroup><col style="width:42%;"><col style="width:58%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Tesisatta kapsamlı değişiklik var mı? (&gt;%20)</td>
                    <td class="ibm-val">${qChange20 ? renderIbmPairRadio(qChange20.guid, 'Var', 'Yok') : ''}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Tesisatta aşırı gerilim koruma cihazları (DKD/SPD) kullanılmış mı?</td>
                    <td class="ibm-val">${qSpd ? renderIbmPairRadio(qSpd.guid, 'Evet', 'Hayır') : ''}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl" style="vertical-align:top;">Tespit edilen bilgiler (Doğrudan dokunmaya karşı koruma önlemleri)</td>
                    <td class="ibm-val">${protectionHtml}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Bir önceki periyodik kontrol etiketi var mı?</td>
                    <td class="ibm-val">${qPrevTag ? renderIbmPairRadio(qPrevTag.guid, 'Var', 'Yok') : ''}</td>
                </tr>
            </tbody>
        </table>
    `);

    // ========================================================================
    // SAYFA 2 — 3. TERMAL KAMERA + 4. ÖLÇÜM ALETLERİ + 5. KONTROL KRİTERLERİ VE TESTLER
    // ========================================================================
    const tCamRowsRaw = fd.tableRows['topic_1_0'] || [];
    const tCamTopic = area1 && area1.topics ? area1.topics[0] : null;
    const tCamSerials = new Set();
    const tCamCerts = new Set();
    let hasActiveThermalCam = false;

    const tCamPopulated = (tCamTopic && tCamRowsRaw.length)
        ? tCamRowsRaw.map(r => tCamTopic.questions.map(tq => String(r[tq.guid] || '').trim()))
            .filter(vals => vals.some(v => !isEmptyVal(v)))
        : [];

    const tCamBodyHtml = tCamPopulated.length
        ? tCamPopulated.map(vals => {
            const isNA = !vals[0] || vals[0].toLowerCase().includes('uygulaması yok') || vals[0].toLowerCase().includes('uygulanamaz');
            if (!isNA) {
                hasActiveThermalCam = true;
                if (vals[1]) tCamSerials.add(vals[1].toLowerCase());
                if (vals[4]) tCamCerts.add(vals[4].toLowerCase());
            }
            if (isNA && vals.slice(1).every(isEmptyVal)) {
                return `<tr>
                    <td class="ibm-val" style="text-align:left;color:#64748b;font-weight:500;">${escapeHtml(vals[0])}</td>
                    <td></td><td></td><td></td><td></td>
                </tr>`;
            }
            return `<tr>
                <td class="ibm-val" style="text-align:left;">${fmtVal(vals[0])}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(vals[1], '', 'code')}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(vals[2], '', 'num')}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(vals[3], '', 'num')}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(vals[4], '', 'code')}</td>
            </tr>`;
        }).join('')
        : `<tr><td></td><td></td><td></td><td></td><td></td></tr>`;

    const rawDevList = (fd.measuringDevices && fd.measuringDevices.length)
        ? fd.measuringDevices.filter(d => d && [d.name, d.serial, d.calDate, d.validDate, d.certNo].some(v => !isEmptyVal(v)))
        : [];
    let filteredDevList = rawDevList;
    if (hasActiveThermalCam && rawDevList.length > 1) {
        const deduped = rawDevList.filter(d => {
            const ser = String(d.serial || '').trim().toLowerCase();
            const cert = String(d.certNo || '').trim().toLowerCase();
            const nm = String(d.name || '').trim().toLowerCase();
            const dupSerial = ser && tCamSerials.has(ser);
            const dupCert = cert && tCamCerts.has(cert);
            const dupName = nm.includes('termal kamera') && (dupSerial || dupCert || !ser);
            return !(dupSerial || dupCert || dupName);
        });
        if (deduped.length > 0) filteredDevList = deduped;
    }

    const devBodyHtml = filteredDevList.length
        ? filteredDevList.map(d => `
            <tr>
                <td class="ibm-val" style="text-align:left;">${fmtVal(d.name)}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(d.serial, '', 'code')}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(d.calDate, '', 'num')}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(d.validDate, '', 'num')}</td>
                <td class="ibm-val" style="text-align:left;">${fmtVal(d.certNo, '', 'code')}</td>
            </tr>
        `).join('')
        : `<tr><td></td><td></td><td></td><td></td><td></td></tr>`;

    blocks.push(`
        <div class="tkm-force-page-break" style="display:none;"></div>
        <div class="ibm-sec-head" style="margin-top:4px;"><span class="ibm-sec-num">3.</span><span>TERMAL KAMERA BİLGİLERİ</span></div>
        <table class="ibm-table ibm-dev-table">
            <colgroup><col style="width:27%;"><col style="width:15%;"><col style="width:15%;"><col style="width:17%;"><col style="width:26%;"></colgroup>
            <thead><tr><th>Cihaz adı</th><th>Seri numarası</th><th>Kalibrasyon tarihi</th><th>Kalibrasyon geçerlilik tarihi</th><th>Kalibrasyon numarası</th></tr></thead>
            <tbody>${tCamBodyHtml}</tbody>
        </table>
    `);

    blocks.push(`
        <div class="ibm-sec-head" style="margin-top:7px;"><span class="ibm-sec-num">4.</span><span>ÖLÇÜM ALETLERİ BİLGİLERİ</span></div>
        <table class="ibm-table ibm-dev-table">
            <colgroup><col style="width:27%;"><col style="width:15%;"><col style="width:15%;"><col style="width:17%;"><col style="width:26%;"></colgroup>
            <thead><tr><th>Cihaz adı</th><th>Seri numarası</th><th>Kalibrasyon tarihi</th><th>Kalibrasyon geçerlilik tarihi</th><th>Kalibrasyon numarası</th></tr></thead>
            <tbody>${devBodyHtml}</tbody>
        </table>
    `);

    // 5. KONTROL KRİTERLERİ VE TESTLER — Tutarlı Rozetler + K1..Kn Referans + Anlamlı Termal Veri Alanları
    const qPano51 = area2 && area2.topics && area2.topics[0] && area2.topics[0].questions ? area2.topics[0].questions[0] : null;
    const pano51Val = getAns(qPano51) || equipmentDisplay;

    const renderSec5CellEval = (qItem, rawVal) => {
        const qTitle = sanitizeIbmTechnicalText(qItem.question || '');
        const sym = formatSymbolForPrint(rawVal || '');
        const lowTitle = qTitle.toLocaleLowerCase('tr-TR');
        const customTxt = String((fd.visualCustomText && fd.visualCustomText[`q_${qItem.guid}`]) || '').trim();
        if (customTxt && sym !== 'N' && sym !== 'G') {
            const wrapStyle = customTxt.length > 15 ? ' style="white-space:normal;word-break:break-word;line-height:1.18;"' : '';
            if (sym === 'X' || sym === '✕') {
                const defRef = findDefectRefForQuestion(qTitle);
                return `${renderEvalText(rawVal, defRef)} <span class="ibm-eval-data"${wrapStyle}>${escapeHtml(customTxt)}</span>`;
            }
            return `<span class="ibm-eval-data"${wrapStyle}>${escapeHtml(customTxt)}</span>`;
        }
        // "Fotoğraf tarihi" ve "Fotoğraf no." değerlendirme değil veri alanıdır: Uygun seçiliyse gerçek tarih/foto ref göster
        if (lowTitle === 'fotoğraf tarihi' && sym === '✓') {
            return reportDateDisplay
                ? `<span class="ibm-eval-data ibm-num">${escapeHtml(reportDateDisplay)}</span>`
                : renderEvalText(rawVal);
        }
        if ((lowTitle === 'fotoğraf no.' || lowTitle === 'fotoğraf no') && sym === '✓') {
            const refTxt = validPhotos.length === 1 ? 'F1' : (validPhotos.length > 1 ? `F1–F${validPhotos.length}` : '—');
            return `<span class="ibm-eval-data ibm-mono">${escapeHtml(refTxt)}</span>`;
        }
        const defRef = (sym === 'X' || sym === '✕') ? findDefectRefForQuestion(qTitle) : '';
        return renderEvalText(rawVal, defRef);
    };

    let unifiedSec5Rows = '';

    visualTopics.forEach((t) => {
        const qs = t.questions || [];
        const mid = Math.ceil(qs.length / 2);
        unifiedSec5Rows += `<tr class="ibm-sec5-group-row"><td colspan="4">${escapeHtml(sanitizeIbmTechnicalText(t.name))}</td></tr>`;
        for (let i = 0; i < mid; i++) {
            const qL = qs[i];
            const rawL = fd.answers[`q_${qL.guid}`] || '';
            const symL = formatSymbolForPrint(rawL);
            const isBadL = (symL === 'X' || symL === '✕');
            const clsL = isBadL ? ' tkm-cell-bad' : '';

            const rIdx = i + mid;
            const qR = rIdx < qs.length ? qs[rIdx] : null;
            const rawR = qR ? (fd.answers[`q_${qR.guid}`] || '') : '';
            const symR = qR ? formatSymbolForPrint(rawR) : '';
            const isBadR = (symR === 'X' || symR === '✕');
            const clsR = isBadR ? ' tkm-cell-bad' : '';

            unifiedSec5Rows += `
                <tr>
                    <td class="${clsL.trim()}" style="text-align:left;font-weight:${isBadL ? '600' : '400'};">${escapeHtml(sanitizeIbmTechnicalText(qL.question))}</td>
                    <td class="ibm-rdiv-strong${clsL}" style="text-align:center;">${renderSec5CellEval(qL, rawL)}</td>
                    ${qR ? `
                        <td class="ibm-sec5-right-crit${clsR}" style="text-align:left;font-weight:${isBadR ? '600' : '400'};">${escapeHtml(sanitizeIbmTechnicalText(qR.question))}</td>
                        <td class="${clsR.trim()}" style="text-align:center;">${renderSec5CellEval(qR, rawR)}</td>
                    ` : `
                        <td colspan="2" class="ibm-empty-ghost"></td>
                    `}
                </tr>
            `;
        }
    });

    blocks.push(`
        <div class="ibm-group-banner">TEST VE KONTROLLER</div>
        <div class="ibm-sec-head" style="margin-top:2px;"><span class="ibm-sec-num">5.</span><span>KONTROL KRİTERLERİ VE TESTLER</span></div>
        <table class="ibm-pano-strip">
            <colgroup><col style="width:25%;"><col style="width:75%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Pano Adı/Ekipman Tanımlaması</td>
                    <td class="ibm-val" style="font-weight:700;">${escapeHtml(pano51Val)}</td>
                </tr>
            </tbody>
        </table>
        <table class="ibm-table ibm-sec5-table">
            <colgroup>
                <col style="width:35%;"><col style="width:15%;">
                <col style="width:35%;"><col style="width:15%;">
            </colgroup>
            <thead>
                <tr>
                    <th style="text-align:left;">Kontrol Kriteri</th>
                    <th class="ibm-rdiv-strong" style="text-align:center;">Değerlendirme</th>
                    <th class="ibm-sec5-right-crit" style="text-align:left;">Kontrol Kriteri</th>
                    <th style="text-align:center;">Değerlendirme</th>
                </tr>
            </thead>
            <tbody>${unifiedSec5Rows}</tbody>
        </table>
        <div class="ibm-footnote">Pano/Ekipman sayısı fazla olan tesislerde birden fazla form kullanılmalıdır.</div>
    `);

    // ========================================================================
    // SAYFA 3 — 6. FONKSİYON KONTROL KRİTERLERİ VE TESTLER
    // ========================================================================
    const qMethod = area3 && area3.topics && area3.topics[0] && area3.topics[0].questions ? area3.topics[0].questions[0] : null;
    const qPano61 = area3 && area3.topics && area3.topics[1] && area3.topics[1].questions ? area3.topics[1].questions[0] : null;
    const fallbackSerialCode = (ci.serialCode || insp.serial_no || '').trim();
    const rawPano61 = getAns(qPano61) || (fallbackSerialCode && equipmentDisplay && !equipmentDisplay.includes(fallbackSerialCode)
        ? `${equipmentDisplay} (${fallbackSerialCode})`
        : (equipmentDisplay || fallbackSerialCode || ''));
    const pano61Display = rawPano61.replace(/(\([^)]+\))\s*\1/g, '$1');

    const curMethodRaw = getAns(qMethod).toLowerCase();
    const methodItems = [
        { lbl: 'Üç Uçlu Karşılaştırma', match: (s) => s.includes('3 uçlu') || s.includes('üç uçlu') },
        { lbl: 'Çevrim Empedansı', match: (s) => s.includes('çevrim') || s.includes('empedans') },
        { lbl: 'Klamp Yöntemi', match: (s) => s.includes('klamp') }
    ];
    const methodHtml = `<div class="ibm-opt-group" style="gap:2px 14px;">${methodItems.map(m => renderIbmRadio(m.lbl, m.match(curMethodRaw))).join('')}</div>`;

    const dkdOpts = (q61[3] && Array.isArray(q61[3].options) && q61[3].options.length)
        ? q61[3].options
        : ['Mevcut Değil', 'Sınıf I', 'Sınıf II', 'Sınıf III', 'Diğer'];
    const curDkd = getAns(q61[3]);
    const dkdHtml = `<div class="ibm-opt-group" style="gap:2px 7px;">${dkdOpts.map(o => renderIbmRadio(o, curDkd.toLowerCase() === String(o).toLowerCase())).join('')}</div>`;

    blocks.push(`
        <div class="tkm-force-page-break" style="display:none;"></div>
        <div class="ibm-sec-head" style="margin-top:4px;"><span class="ibm-sec-num">6.</span><span>FONKSİYON KONTROL KRİTERLERİ VE TESTLER</span></div>
        <table class="ibm-table" style="margin-bottom:4px;">
            <colgroup><col style="width:24%;"><col style="width:76%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Ölçüm ve doğrulama metodu</td>
                    <td class="ibm-val">${methodHtml}</td>
                </tr>
            </tbody>
        </table>
        <div class="ibm-sub-bar is-long" style="margin-top:5px;"><span>6.1. AŞIRI AKIM CİHAZI / İLETKEN UYGUNLUĞU - GERİLİM KONTROLÜ - AŞIRI GERİLİM CİHAZLARI (DKD) KONTROLÜ - RCD TESTLERİ</span></div>
        <table class="ibm-pano-strip">
            <colgroup><col style="width:26%;"><col style="width:74%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Pano (Ekipman) Adı-Etiketi veya Kodu</td>
                    <td class="ibm-val" style="font-weight:700;">${escapeHtml(pano61Display)}</td>
                </tr>
            </tbody>
        </table>
        <table class="ibm-table">
            <colgroup><col style="width:26%;"><col style="width:11%;"><col style="width:9%;"><col style="width:9%;"><col style="width:11%;"><col style="width:15%;"><col style="width:19%;"></colgroup>
            <tbody>
                <tr>
                    <td class="ibm-lbl">Panodan ölçülen faz-toprak çevrim empedansı (Zx) (Ω)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[0]), 'Ω', 'num')}</td>
                    <td class="ibm-lbl ibm-vdiv-strong" rowspan="3" style="text-align:center;font-weight:600;">Gerilimler</td>
                    <td class="ibm-lbl ibm-vdiv" style="text-align:center;">F-F (V)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[4]), 'V', 'num')}</td>
                    <td class="ibm-lbl ibm-vdiv-strong" rowspan="2">Aşırı gerilim koruma (DKD) tipi</td>
                    <td class="ibm-val" rowspan="2">${dkdHtml}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Panodan ölçülen faz-nötr çevrim empedansı (ZLN) (Ω)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[1]), 'Ω', 'num')}</td>
                    <td class="ibm-lbl ibm-vdiv" style="text-align:center;">L-N (V)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[5]), 'V', 'num')}</td>
                </tr>
                <tr>
                    <td class="ibm-lbl">Hesaplanan 3 fazlı kısa devre akımı (kA)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[2]), 'kA', 'num')}</td>
                    <td class="ibm-lbl ibm-vdiv" style="text-align:center;">N-PE (V)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[6]), 'V', 'num')}</td>
                    <td class="ibm-lbl ibm-vdiv-strong">Aşırı gerilim koruma (DKD) dayanma akımı (kA)</td>
                    <td class="ibm-val" style="text-align:center;">${fmtVal(getAns(q61[7]), 'kA', 'num')}</td>
                </tr>
            </tbody>
        </table>
    `);

    // Linye hiyerarşisini tespit et (Ana Şalter -> Besleme/RCD -> Alt Sigortalar)
    const hasMainOrFeeder = linyePopulated.some(r => {
        const nm = String(r[LINYE_GUID_NAME] || '').toLocaleLowerCase('tr-TR');
        return /ana\s*şalter|ana\s*kesici|giriş|tmş|besleme|kakr|rccb|rcd/.test(nm);
    });
    const classifyLinyeTier = (row) => {
        if (!hasMainOrFeeder) return 'normal';
        const nm = String(row[LINYE_GUID_NAME] || '').toLocaleLowerCase('tr-TR');
        const curve = String(row['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').toLocaleLowerCase('tr-TR');
        if (/ana\s*şalter|ana\s*kesici|giriş\s*şalter/.test(nm) || curve === 'tmş' || curve === 'tms') return 'main';
        if (/besleme|kakr|rccb|rcd|kaçak\s*akım|grup/.test(nm) || curve === 'rccb' || curve === 'rcd') return 'feeder';
        return 'circuit';
    };

    const pushIbmSplittableTable = (topic, tKey, subTitle, isLastSec6 = false) => {
        if (!topic) return;
        const rawRows = (fd.tableRows[tKey] && fd.tableRows[tKey].length) ? fd.tableRows[tKey] : [];
        const populatedRows = rawRows.filter(r => isRowPopulated(r, topic.questions));
        const hasData = populatedRows.length > 0;

        let colWidths = [];
        let theadHtml = '';
        let contTitle = subTitle ? `${subTitle} (Devamı)` : '';
        let legendHtml = '';

        if (tKey === 'topic_3_3') {
            colWidths = ['3.4%', '20.6%', '5.2%', '4.8%', '5.4%', '5.8%', '5.4%', '5.4%', '5.4%', '5.4%', '5.4%', '6.2%', '6.0%', '15.6%'];
            contTitle = '6.1. Linye Ölçüm ve Test Tablosu (Devamı)';
            // Yatay okunabilir kompakt başlıklar + tablo altı lejant (Dikey metin kırılması kaldırıldı!)
            theadHtml = `
                <thead>
                    <tr>
                        <th rowspan="2">No</th>
                        <th rowspan="2" style="text-align:left;padding-left:5px;">Pano / Tablo No – Linye Adı</th>
                        <th colspan="4" class="tkm-linye-group-th">Aşırı Akım Koruma Cihazı</th>
                        <th colspan="5" class="tkm-linye-group-th">İletken (mm² / A)</th>
                        <th colspan="2" class="tkm-linye-group-th">RCD Testi</th>
                        <th rowspan="2">Sonuç</th>
                    </tr>
                    <tr>
                        <th>Eğri</th>
                        <th>Kutup</th>
                        <th>In<br>(A)</th>
                        <th>Icu<br>(kA)</th>
                        <th>S Faz</th>
                        <th>S N</th>
                        <th>S PE</th>
                        <th>Ib<br>(A)</th>
                        <th>Iz<br>(A)</th>
                        <th>IΔn<br>(mA)</th>
                        <th>tΔ<br>(ms)</th>
                    </tr>
                </thead>
            `;
            const ruleAlertBar = linyeRuleAlerts.length > 0
                ? `<div class="ibm-rule-warn-bar" data-ibm-table-tail="1">Koordinasyon Uyarısı (TS HD 60364 / Ib ≤ In ≤ Iz, Icu ≥ Ik3): ${escapeHtml(linyeRuleAlerts.join(' · '))}</div>`
                : '';
            legendHtml = `
                ${ruleAlertBar}
                <div class="ibm-table-legend" data-ibm-table-tail="1">
                    <strong>Kısaltmalar:</strong> Eğri: Açma eğrisi tipi &middot; In: Nominal akım &middot; Icu: Kısa devre kesme kapasitesi &middot; S Faz / S N / S PE: İletken kesitleri (mm²) &middot; Ib: Tasarım/yük akımı &middot; Iz: Akım taşıma kapasitesi &middot; IΔn / tΔ: RCD açma akımı ve süresi.
                </div>
            `;
        } else if (tKey === 'topic_3_4') {
            colWidths = ['4%', '26%', '12%', '13%', '15.5%', '15.5%', '14%'];
            theadHtml = `
                <thead>
                    <tr>
                        <th>No</th>
                        <th style="text-align:left;padding-left:5px;">Potansiyel dengeleme yapılan ilgili bölüm</th>
                        <th>PD iletken kesiti (mm²)</th>
                        <th>PD süreklilik (Ω)</th>
                        <th>Tamamlayıcı PD kesiti (mm²)</th>
                        <th>Tamamlayıcı PD süreklilik (Ω)</th>
                        <th>Sonuç</th>
                    </tr>
                </thead>
            `;
        } else {
            colWidths = ['4%', '37%', '10%', '10%', '23%', '16%'];
            theadHtml = `
                <thead>
                    <tr>
                        <th>No</th>
                        <th style="text-align:left;padding-left:5px;">İzolasyon halısının (Zemin yalıtımının) yeri</th>
                        <th>Eni (m)</th>
                        <th>Boyu (m)</th>
                        <th>Zemin izolasyon direnci (kΩ)</th>
                        <th>Sonuç</th>
                    </tr>
                </thead>
            `;
        }

        const colGroupHtml = `<colgroup>${colWidths.map(w => `<col style="width:${w};">`).join('')}</colgroup>`;
        const footNote = isLastSec6 ? `<div class="ibm-footnote" data-ibm-table-tail="1">Nokta sayısı fazla olan tesislerde birden fazla form kullanılabilir. Ya da formun sadece 6. Bölümü çoğaltılabilir.</div>` : '';
        const titleBarHtml = subTitle ? `<div class="ibm-sub-bar" style="margin-top:6px;"><span>${escapeHtml(subTitle)}</span></div>` : '';

        if (!hasData) {
            const blankCells = colWidths.map(() => '<td></td>').join('');
            const blankRowsHtml = `<tr class="ibm-grid-blank-row">${blankCells}</tr>`;
            blocks.push(`
                ${titleBarHtml}
                <table class="ibm-grid-table">
                    ${colGroupHtml}
                    ${theadHtml}
                    <tbody>${blankRowsHtml}</tbody>
                </table>
                ${legendHtml}
                ${footNote}
            `);
            return;
        }

        const trs = populatedRows.map((r, idx) => {
            const lastQ = topic.questions[topic.questions.length - 1];
            const resSym = (lastQ && lastQ.type === 'YesNo') ? formatSymbolForPrint(r[lastQ.guid] || '') : '';
            const tier = tKey === 'topic_3_3' ? classifyLinyeTier(r) : 'normal';
            const rowViol = tKey === 'topic_3_3' ? linyeRowViolations.get(idx) : null;
            const isBadRow = (resSym === 'X' || resSym === '✕' || Boolean(rowViol));

            const trClasses = [];
            if (isBadRow) trClasses.push('tkm-row-bad');
            else if (tier === 'main') trClasses.push('ibm-linye-main');
            else if (tier === 'feeder') trClasses.push('ibm-linye-feeder');
            const trAttr = trClasses.length ? ` class="${trClasses.join(' ')}"` : '';

            return `
                <tr${trAttr}>
                    <td class="ibm-num" style="color:#64748b;text-align:center;">${idx + 1}</td>
                    ${topic.questions.map((tq, qIdx) => {
                        const rawVal = r[tq.guid] ?? '';
                        if (tq.type === 'YesNo') {
                            if (rowViol) {
                                const rowName = String(r[LINYE_GUID_NAME] || '').trim();
                                const refCode = findDefectRefForQuestion(`6.1 Linye Koordinasyonu - ${rowName}`) || findDefectRefForQuestion(rowName);
                                return `<td style="text-align:center;">${renderEvalText('Uygun Değil', refCode)}</td>`;
                            }
                            return `<td style="text-align:center;">${renderEvalText(rawVal)}</td>`;
                        }
                        const sVal = String(rawVal).trim();
                        const isX = sVal.toLowerCase() === 'x';
                        const isRuleBad = Boolean(rowViol && rowViol.badGuids.has(tq.guid));
                        const isFirstText = (qIdx === 0);

                        const tdClasses = [];
                        if (isX) tdClasses.push('tkm-cell-bad');
                        if (isRuleBad) tdClasses.push('ibm-cell-rule-fail');
                        const tdClsAttr = tdClasses.length ? ` class="${tdClasses.join(' ')}"` : '';

                        if (isFirstText) {
                            const indentHtml = (tier === 'circuit') ? `<span class="ibm-linye-indent">└</span>` : '';
                            const padLeft = tier === 'circuit' ? '9px' : '5px';
                            return `<td${tdClsAttr} style="text-align:left;padding-left:${padLeft};font-weight:${tier === 'main' ? '700' : '600'};">${indentHtml}${fmtVal(sVal)}</td>`;
                        }
                        const flagHtml = isRuleBad ? `<span class="ibm-rule-flag" title="${escapeHtml(rowViol.msgs.join('; '))}">!</span>` : '';
                        return `<td${tdClsAttr} style="text-align:center;">${fmtVal(sVal, '', 'num')}${flagHtml}</td>`;
                    }).join('')}
                </tr>
            `;
        }).join('');

        // Tek bir bölünebilir tablo: paginateBlocksIntoA4Pages yalnızca gerçek A4 sayfa geçişinde thead tekrarlar!
        blocks.push(`
            ${titleBarHtml}
            <table class="ibm-grid-table" data-ibm-splittable="1" data-ibm-cont-title="${escapeHtml(contTitle)}">
                ${colGroupHtml}
                ${theadHtml}
                <tbody>${trs}</tbody>
            </table>
            ${legendHtml}
            ${footNote}
        `);
    };

    pushIbmSplittableTable(area3.topics[3], 'topic_3_3', '');
    pushIbmSplittableTable(area3.topics[4], 'topic_3_4', '6.2. POTANSİYEL DENGELEME İLETKENLERİ KONTROLÜ');
    pushIbmSplittableTable(area3.topics[5], 'topic_3_5', '6.3. ZEMİN İZOLASYONUNUN KONTROLÜ', true);

    // ========================================================================
    // BÖLÜM 7 — YAPILANDIRILMIŞ KUSUR TABLOSU (K1..Kn + Derece * / **)
    // ========================================================================
    const defectContentHtml = structuredDefects.length === 0
        ? `<div class="ibm-defect-pass-bar">${ICONS.evalOk || '✓'}<span>Kusur tespiti bulunmamaktadır.</span></div>`
        : `
            <table class="ibm-defect-table">
                <colgroup>
                    <col style="width:7%;">
                    <col style="width:26%;">
                    <col style="width:54%;">
                    <col style="width:13%;">
                </colgroup>
                <thead>
                    <tr>
                        <th style="text-align:center;">Kod</th>
                        <th>Kriter / Bölüm</th>
                        <th>Tespit Açıklaması</th>
                        <th style="text-align:center;">Derece</th>
                    </tr>
                </thead>
                <tbody>
                    ${structuredDefects.map(d => `
                        <tr${d.isHeavy ? ' class="is-heavy"' : ''}>
                            <td style="text-align:center;"><span class="ibm-defect-code${d.isHeavy ? ' is-heavy' : ''}">${escapeHtml(d.code)}</span></td>
                            <td>
                                <div style="font-weight:600;color:#0f172a;">${escapeHtml(d.criterion)}</div>
                                <div style="font-size:6pt;color:#64748b;margin-top:1px;">${escapeHtml(d.sectionRef)}</div>
                            </td>
                            <td style="color:${d.isHeavy ? '#7a1812' : '#0f172a'};">${escapeHtml(d.description)}</td>
                            <td style="text-align:center;">
                                ${d.isHeavy
                                    ? `<span class="ibm-sev-pill is-heavy">** Ağır</span>`
                                    : `<span class="ibm-sev-pill is-light">* Hafif</span>`}
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;

    blocks.push(`
        <div class="ibm-sec-head" style="margin-top:8px;"><span class="ibm-sec-num">7.</span><span>KUSUR AÇIKLAMALARI</span></div>
        ${defectContentHtml}
        <div class="ibm-footnote">Kusur derecesi “*” hafif kusurlu ve “**” ağır kusurlu anlamında kullanılmaktadır. Değerlendirme “Uygun”, “Uygun Değil” ve “Uygulanamaz” olarak yapılmıştır.</div>
    `);

    // ========================================================================
    // BÖLÜM 8 — EKİPMAN FOTOĞRAFLARI (1 Foto: Dengeli Tam Kart · 2: 2 Sütun · 3+: 3 Sütun)
    // ========================================================================
    if (validPhotos.length === 0) {
        blocks.push(`
            <div class="ibm-sec-head" style="margin-top:8px;"><span class="ibm-sec-num">8.</span><span>EKİPMAN FOTOĞRAFLARI</span></div>
            <div class="ibm-note-box is-photo-empty">Ekipman fotoğrafı eklenmemiştir.</div>
        `);
    } else {
        const getSrc = (item) => (typeof item === 'string' ? item : (item.dataUrl || item.data || item.url || ''));
        const getCaption = (item, photoNum) => {
            if (!item || typeof item === 'string') return '';
            const text = (item.description || item.caption || '').trim();
            if (!text) return '';
            const low = text.toLowerCase();
            if (low === `fotoğraf ${photoNum}` || low === 'adp') return '';
            return text;
        };

        if (validPhotos.length === 1) {
            const ph = validPhotos[0];
            const cap = getCaption(ph, 1);
            blocks.push(`
                <div class="ibm-sec-head" style="margin-top:8px;"><span class="ibm-sec-num">8.</span><span>EKİPMAN FOTOĞRAFLARI</span></div>
                <div class="ibm-photo-single">
                    <div class="ibm-photo-single-img">
                        <img src="${getSrc(ph)}" alt="Fotoğraf 1" style="max-height:134px;max-width:100%;object-fit:contain;display:block;">
                    </div>
                    <div class="ibm-photo-single-meta">
                        <div style="font-size:7.4pt;font-weight:700;color:#1f3a5f;margin-bottom:3px;">Fotoğraf 1 (F1)</div>
                        <div style="color:#0f172a;font-weight:600;margin-bottom:2px;">${escapeHtml(pano51Val)}</div>
                        ${cap ? `<div style="margin-top:2px;">${escapeHtml(cap)}</div>` : ''}
                        ${reportDateDisplay ? `<div class="ibm-num" style="font-size:6.3pt;color:#64748b;margin-top:4px;">Kayıt Tarihi: ${escapeHtml(reportDateDisplay)}</div>` : ''}
                    </div>
                </div>
            `);
        } else {
            const colsPerRow = validPhotos.length >= 3 ? 3 : 2;
            const gridCls = colsPerRow === 3 ? 'ibm-photo-grid is-three' : 'ibm-photo-grid';
            for (let i = 0; i < validPhotos.length; i += colsPerRow) {
                const slice = validPhotos.slice(i, i + colsPerRow);
                const hdr = i === 0 ? `<div class="ibm-sec-head" style="margin-top:8px;"><span class="ibm-sec-num">8.</span><span>EKİPMAN FOTOĞRAFLARI</span></div>` : '';
                blocks.push(`
                    ${hdr}
                    <div class="${gridCls}">
                        ${slice.map((ph, pIdx) => {
                            const num = i + pIdx + 1;
                            const cap = getCaption(ph, num);
                            return `
                                <div class="ibm-photo-card">
                                    <div class="ibm-photo-card-hdr">Fotoğraf ${num} <span class="ibm-mono" style="color:#64748b;font-weight:500;">(F${num})</span></div>
                                    <div class="ibm-photo-card-img">
                                        <img src="${getSrc(ph)}" alt="Fotoğraf ${num}" style="max-height:124px;max-width:100%;object-fit:contain;display:block;">
                                    </div>
                                    ${cap ? `<div class="ibm-photo-card-cap">${escapeHtml(cap)}</div>` : ''}
                                </div>
                            `;
                        }).join('')}
                    </div>
                `);
            }
        }
    }

    // ========================================================================
    // BÖLÜM 9 — NOTLAR (Boşsa gereksiz ölü boşluk yaratmadan tek satır)
    // ========================================================================
    const userNoteText = String(fd.generalNotes || '').trim();
    blocks.push(`
        <div class="ibm-sec-head" style="margin-top:8px;"><span class="ibm-sec-num">9.</span><span>NOTLAR</span></div>
        ${userNoteText
            ? `<div class="ibm-note-box">${escapeHtml(userNoteText).replace(/\n/g, '<br>')}</div>`
            : `<div class="ibm-note-box is-note-empty">Ek not bulunmamaktadır.</div>`}
    `);

    // ========================================================================
    // BÖLÜM 10 — SONUÇ VE KANAAT + BÖLÜM 11 — ONAY (Doğal Akış, Ölü Sayfa Yok)
    // ========================================================================
    const isC1 = !isSuitable && gradeCode === 'C1';
    const isC2 = !isSuitable && gradeCode === 'C2';
    const isC3 = !isSuitable && gradeCode === 'C3';

    const verdictRadioOk = isSuitable ? ICONS.radioOn : ICONS.radioOff;
    const verdictRadioFail = !isSuitable ? ICONS.radioOn : ICONS.radioOff;
    const chipIcon = (active) => active
        ? `<svg width="9" height="9" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;"><circle cx="6" cy="6" r="4.8" fill="none" stroke="#ffffff" stroke-width="1.3"/><circle cx="6" cy="6" r="2.6" fill="#ffffff"/></svg>`
        : ICONS.radioOff;

    // Aşırı kırmızı tekrarını önlemek için giriş cümlesinde sakin vurgu, altta net karar rozeti
    const leadVerdictPhrase = isSuitable
        ? `<strong style="color:#14573a;">kullanımı uygundur</strong> / <span style="color:#94a3b8;">kullanımı uygun değildir</span>.`
        : `<span style="color:#94a3b8;">kullanımı uygundur</span> / <strong style="color:#0f172a;">kullanımı uygun değildir</strong>.`;

    const minorDefectHtml = hasMinorDefect
        ? `<div class="ibm-minor-defect-note">Tespit edilen hafif kusurların bir sonraki periyodik kontrol tarihine kadar giderilmesi gereklidir.</div>`
        : '';

    blocks.push(`
        <div class="ibm-sec-head" style="margin-top:9px;"><span class="ibm-sec-num">10.</span><span>SONUÇ VE KANAAT</span></div>
        <div class="ibm-sec10-frame">
            <div class="ibm-verdict-lead">
                Periyodik kontrol tarihi itibari ile yukarıda teknik özellikleri belirtilen Elektrik Tesisatının fonksiyon testleri muayenesi sonrasında mevcut şartlar altında ${leadVerdictPhrase} TS HD 60364 standardına göre kullanımı uygun olmayan tesisatlar aşağıdaki şekilde işaretlenir:
            </div>
            <div class="ibm-verdict-split">
                <div class="ibm-verdict-choices">
                    <span class="ibm-verdict-opt ${isSuitable ? 'is-ok-on' : ''}">${verdictRadioOk}<span>Kullanımı Uygundur</span></span>
                    <span class="ibm-verdict-opt ${!isSuitable ? 'is-fail-on' : ''}">${verdictRadioFail}<span>Kullanımı Uygun Değildir</span></span>
                </div>
                <div class="ibm-verdict-grades">
                    <span class="ibm-grade-chip ${isC1 ? 'is-c1-on' : ''}">${chipIcon(isC1)}<span>C1</span></span>
                    <span class="ibm-grade-chip ${isC2 ? 'is-c2-on' : ''}">${chipIcon(isC2)}<span>C2</span></span>
                    <span class="ibm-grade-chip ${isC3 ? 'is-c3-on' : ''}">${chipIcon(isC3)}<span>C3</span></span>
                </div>
            </div>
            ${minorDefectHtml}
            <div class="ibm-reg-body">
                <div class="ibm-reg-title">Ağır kusur tanımları (TS HD 60364 / EİTY / ETTY):</div>
                <div class="ibm-reg-cols">
                    <div class="ibm-reg-sub">Gözle Kontrol Bölümü</div>
                    <div>1. Faza erişim engeli IP2X koruma sınıfını sağlamıyorsa,</div>
                    <div>2. Kablo ek noktaları yalıtımlı değilse, pano içinde ucu açıkta iletken varsa,</div>
                    <div>3. Pano elemanları bağlantı noktalarında kontak gevşekliği (seri ark) tespit edilmişse,</div>
                    <div>4. PVC izoleli kablolarda ve pano elemanlarının dokunulabilen metal olmayan yüzeylerinde aşırı ısınma tespit edilmişse.</div>
                    <div class="ibm-reg-sub" style="margin-top:3.5px;">Fonksiyon Testleri Bölümü</div>
                    <div>1. Hesaplanan 3 fazlı kısa devre akımı, pano içinde bulunan herhangi bir aşırı akım koruma cihazı etiketinde yazan kısa devre kesme kapasitesinden (<span class="ibm-mono">Icu</span>) fazla ise,</div>
                    <div>2. Aşırı akım koruma elemanı değerleri linye kesiti ile uyumsuz ise,</div>
                    <div>3. El ulaşma mesafesindeki metal bölümler, ekipmanın toprak barası veya toprak ucuyla eş potansiyel değilse,</div>
                    <div>4. RCD performans testi sonuçları yetersiz ise,</div>
                    <div>5. Kablo şalter koordinasyonunun aşağıdaki uygunsuzluğu; Devre Tasarım Akımı (<span class="ibm-mono">Ib</span>), Devre Kesici Akımı (<span class="ibm-mono">In</span>) ve Kablo Akım Taşıma Kapasitesi (<span class="ibm-mono">Iz</span>) için <span class="ibm-mono">Ib&lt;In&lt;Iz</span> sağlanmadıysa,</div>
                    <div>6. Zemin yalıtımının aşağıdaki uygunsuzlukları;<br>a) El ulaşma mesafesinde bulunan zemin izolasyonu uygun boyutta değilse, (EİTY Md. 33d)<br>b) Zemin izolasyon direnci 50 kΩ’dan büyük değilse, (EİTY Md. 48)</div>
                    <div>7. N/PEN iletkeni kesitinin ve kullanım yerinin aşağıdaki uygunsuzlukları;<br>a) N/PEN kesiti ile faz iletkeni kesiti eşit değilse. (EİTY Md 57b3-ii-1)<br>İstisna: N/PEN kesitinin faz iletkeninin kesitinden küçük olması durumunda (örneğin 3×70+35 mm² gibi) faz iletkenlerini koruyan devre kesici anma akımının, N/PEN iletkeni kesitine göre (örnekteki 35 mm²’ye göre) belirlenmesi kuralı ihlal edildiyse (EİTY Md 57b3-ii-2)<br>b) PEN iletkeni kesiti &gt;10 mm² değilse (EİTY Md 36)<br>c) PEN iletkeni yangın tehlikesi olan yerlerden geçirilmemesi kuralı ihlal edildiyse (EİTY Md 64)<br>d) PEN iletkeni Exproof tehlikeli bölge sınırları içinden geçirilmemesi kuralı ihlal edildiyse (IEC 60079-14)</div>
                    <div>8. PE koruma iletkeni kesitinin aşağıdaki uygunsuzluğu; Koruma iletkeni kesiti ETTY Md. 9e1i’de verilen formülle yapılan hesap sonucuna ve ETTY Çizelge 8’de verilen tabloya uygun değilse,</div>
                    <div>9. PD potansiyel dengeleme iletkeni kesitinin aşağıdaki uygunsuzluğu; <span class="ibm-mono">6 mm² &lt; PD &lt; 25 mm²</span> değilse,</div>
                    <div>10. Tamamlayıcı potansiyel dengeleme: <span class="ibm-mono">PD &gt; 4 mm²</span> değilse.<br><strong>Ağır kusur olarak değerlendirilir.</strong></div>
                </div>
                <div class="ibm-c-strip">
                    <div class="ibm-c-box c1${isC1 ? ' is-active' : ''}"><strong>C1</strong> – Tehlike mevcut. Yaralanma riski. Derhal düzeltici eylem gerekli.</div>
                    <div class="ibm-c-box c2${isC2 ? ' is-active' : ''}"><strong>C2</strong> – Potansiyel olarak tehlikeli – acil düzeltici eylem gerekli.</div>
                    <div class="ibm-c-box c3${isC3 ? ' is-active' : ''}"><strong>C3</strong> – İyileştirme önerilir.</div>
                </div>
            </div>
            <div class="ibm-validity-line">Bu rapor “Alçak Gerilim Topraklama Tesisatı Kontrol Raporu” ile birlikte geçerlidir.</div>
        </div>
    `);

    // 11. PERİYODİK KONTROLLERİ YAPMAYA YETKİLİ KİŞİ BİLGİLERİ VE ONAY
    blocks.push(buildTkmOnaySection(insp, '11', '11. PERİYODİK KONTROLLERİ YAPMAYA YETKİLİ KİŞİ BİLGİLERİ VE ONAY'));

    return paginateBlocksIntoA4Pages(blocks, cleanTitle, formCode, reportNo, ibmMeta);
}

function buildPdfPages2201(insp, fd, ci, reportNo, formCode, activePdfTheme) {

        const reportMainTitle = 'ELEKTRİK İÇ TESİSATI GÖZLE KONTROL VE FONKSİYON<br>TESTLERİ';

        const areas = AppState.electricalTemplate.areas.filter(a => a.topics && a.topics.length > 0);

        const area0 = areas[0]; // 2. EKİPMAN BİLGİLERİ

        const area1 = areas[1]; // 3. TERMAL KAMERA BİLGİLERİ

        const area2 = areas[2]; // 5. GÖZLE KONTROL KRİTERLERİ

        const area3 = areas[3]; // 6. FONKSİYON KONTROL KRİTERLERİ

        if (typeof isIbmTheme === 'function' && isIbmTheme(activePdfTheme)) {
            return buildPdfPages2201IbmCarbon(insp, fd, ci, reportNo, formCode, area0, area1, area2, area3);
        }



        const renderOrderedGridTable = (questions, colsPerRow = 3) => {

            let colgroup = '';

            if (colsPerRow === 3) {

                colgroup = `

                    <colgroup>

                        <col style="width:19%;"><col style="width:14.3%;">

                        <col style="width:19%;"><col style="width:14.3%;">

                        <col style="width:19%;"><col style="width:14.4%;">

                    </colgroup>

                `;

            } else if (colsPerRow === 4) {

                colgroup = `

                    <colgroup>

                        <col style="width:14.5%;"><col style="width:10.5%;">

                        <col style="width:14.5%;"><col style="width:10.5%;">

                        <col style="width:14.5%;"><col style="width:10.5%;">

                        <col style="width:14.5%;"><col style="width:10.5%;">

                    </colgroup>

                `;

            } else {

                colgroup = `<colgroup><col style="width:50%;"><col style="width:50%;"></colgroup>`;

            }



            let html = `<table class="tkm-table">${colgroup}<tbody>`;

            for (let i = 0; i < questions.length; i += colsPerRow) {

                html += '<tr>';

                for (let c = 0; c < colsPerRow; c++) {

                    const q = questions[i + c];

                    if (q) {

                        const ans = fd.answers[`q_${q.guid}`] ?? SAMPLE_PDF_DEFAULTS[q.question] ?? '';

                        html += `

                            <td style="text-align:center;vertical-align:middle;font-weight:400;color:#111;">${q.question}</td>

                            <td style="text-align:left;vertical-align:middle;font-weight:400;padding-left:5px;color:#111;">${ans}</td>

                        `;

                    } else {

                        html += `<td></td><td></td>`;

                    }

                }

                html += '</tr>';

            }

            html += '</tbody></table>';

            return html;

        };



        // 3. Termal Kamera Table

        const tCamRows = fd.tableRows['topic_1_0'] || [];

        const tCamTopic = area1.topics[0];

        const tCamBody = tCamRows.length

            ? tCamRows.map(r => `

                <tr>${tCamTopic.questions.map((q, idx) => `<td style="text-align:${idx === 0 && (r[q.guid] || '').includes('Uygulaması Yok') ? 'left' : 'center'};">${r[q.guid] || ''}</td>`).join('')}</tr>

            `).join('')

            : `<tr><td style="text-align:left;">Uygulaması Yok</td><td></td><td></td><td></td><td></td></tr>`;



        // 4. Ölçüm Aletleri Table

        const devList = (fd.measuringDevices && fd.measuringDevices.length) ? fd.measuringDevices : [

            { name: '', serial: '', calDate: '', validDate: '', certNo: '' }

        ];

        const devRowsHtml = devList.map(d => `

            <tr>

                <td style="text-align:center;">${d.name || ''}</td>

                <td style="text-align:center;">${d.serial || ''}</td>

                <td style="text-align:center;">${d.calDate || ''}</td>

                <td style="text-align:center;">${d.validDate || ''}</td>

                <td style="text-align:center;">${d.certNo || ''}</td>

            </tr>

        `).join('');



        const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        const useRamsMinistryEnhanced2201 = isRamsTheme(activePdfTheme) && (window.RAMS_2201_ENHANCED_LAYOUT !== false);

        const renderRadioDotHtml = (selected, isBad = false) => {
            const fill = isBad ? '#ffffff' : (selected ? '#0f172a' : '#ffffff');
            const stroke = isBad ? '#be123c' : '#0f172a';
            return `<svg width="8.5" height="8.5" viewBox="0 0 12 12" style="flex-shrink:0;display:block;vertical-align:middle;" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="${fill}" stroke="${stroke}" stroke-width="1.35"/></svg>`;
        };

        const getAns = (q) => {
            if (!q) return '';
            const raw = fd.answers[`q_${q.guid}`] ?? SAMPLE_PDF_DEFAULTS[q.question] ?? '';
            return String(raw).trim();
        };

        const renderRadioOptionsInline = (q, gapPx = '5px') => {
            if (!q) return '';
            const cur = getAns(q);
            const opts = Array.isArray(q.options) && q.options.length ? q.options : [];
            if (!opts.length) return escapeHtml(cur);
            const matchedAny = opts.some(opt => cur.toLowerCase() === String(opt).trim().toLowerCase());
            const itemsHtml = opts.map(opt => {
                const isSel = cur.toLowerCase() === String(opt).trim().toLowerCase();
                return `<span style="display:inline-flex;align-items:center;gap:3.5px;font-weight:${isSel ? '700' : '400'};color:${isSel ? '#0f172a' : '#334155'};white-space:nowrap;line-height:1.2;">${renderRadioDotHtml(isSel)}<span>${escapeHtml(opt)}</span></span>`;
            }).join('');
            const extraCustom = (cur && !matchedAny) ? `<span style="font-weight:700;color:#0f172a;">(${escapeHtml(cur)})</span>` : '';
            return `<div style="display:flex;flex-wrap:wrap;gap:2px ${gapPx};align-items:center;font-size:6.95pt;line-height:1.2;">${itemsHtml}${extraCustom}</div>`;
        };

        const renderCompleteVisualTopicBlock = (subNumberTitle, questions, showHeaderRow = true, showLegendRow = true) => {
            const currentTheme = activePdfTheme;
            const getVisualCellOut = (qObj, symVal, useBadge) => {
                const customTxt = String((fd.visualCustomText && qObj && fd.visualCustomText[`q_${qObj.guid}`]) || '').trim();
                if (customTxt && symVal !== 'N' && symVal !== 'G') {
                    const wrapRule = customTxt.length <= 28
                        ? 'white-space:nowrap;'
                        : 'white-space:normal;word-break:break-word;';
                    const txtHtml = `<span style="display:inline-block;font-size:6.5pt;font-weight:700;color:#0f172a;line-height:1.18;${wrapRule}">${escapeHtml(customTxt)}</span>`;
                    if (symVal === 'X') return `${useBadge ? formatSymbolBadge(symVal) : symVal} ${txtHtml}`;
                    return txtHtml;
                }
                return useBadge ? formatSymbolBadge(symVal) : symVal;
            };
            const getMaxCustomTextLen = (qList) => (qList || []).reduce((mx, qObj) => {
                if (!qObj) return mx;
                const symVal = formatSymbolForPrint(fd.answers[`q_${qObj.guid}`] || '');
                if (symVal === 'N' || symVal === 'G') return mx;
                const customTxt = String((fd.visualCustomText && fd.visualCustomText[`q_${qObj.guid}`]) || '').trim();
                if (!customTxt) return mx;
                const extra = (symVal === 'X') ? 4 : 0;
                return Math.max(mx, customTxt.length + extra);
            }, 0);

            if (isRamsTheme(currentTheme)) {
                // Dual column (2-sütun) layout matching Ministry format!
                const mid = Math.ceil(questions.length / 2);
                const leftQs = questions.slice(0, mid);
                const rightQs = questions.slice(mid);
                const maxLeftLen = getMaxCustomTextLen(leftQs);
                const maxRightLen = getMaxCustomTextLen(rightQs);

                // A4 içerik genişliği 189mm (~714px): sol ve sağ yarım her zaman tam %50 + %50 kalır
                const letterPct = 3.4;
                const calcEvalPct = (maxLen) => {
                    if (!maxLen) return 4.8;
                    const px = Math.min(200, Math.max(76, Math.ceil(maxLen * 5.8 + 20)));
                    return Number(((px / 714) * 100).toFixed(2));
                };
                const leftEvalPct = calcEvalPct(maxLeftLen);
                const rightEvalPct = calcEvalPct(maxRightLen);
                const leftTextPct = Number((50 - letterPct - leftEvalPct).toFixed(2));
                const rightTextPct = Number((50 - letterPct - rightEvalPct).toFixed(2));

                let rowsHtml = '';
                for (let i = 0; i < mid; i++) {
                    const qL = questions[i];
                    const letterL = letters[i] || (i + 1);
                    const symL = formatSymbolForPrint(fd.answers[`q_${qL.guid}`] || '');
                    const badgeL = getVisualCellOut(qL, symL, true);
                    const badClsL = (useRamsMinistryEnhanced2201 && symL === 'X') ? ' class="tkm-cell-bad"' : '';

                    const rightIdx = i + mid;
                    const qR = rightIdx < questions.length ? questions[rightIdx] : null;
                    const letterR = qR ? (letters[rightIdx] || (rightIdx + 1)) : '';
                    const symR = qR ? formatSymbolForPrint(fd.answers[`q_${qR.guid}`] || '') : '';
                    const badgeR = qR ? getVisualCellOut(qR, symR, true) : '';
                    const badClsR = (useRamsMinistryEnhanced2201 && symR === 'X') ? ' class="tkm-cell-bad"' : '';

                    rowsHtml += `
                        <tr>
                            <td${badClsL} style="text-align:center;vertical-align:middle;font-weight:700;">${letterL}</td>
                            <td${badClsL} style="text-align:left;vertical-align:middle;padding-left:4px;font-size:6.9pt;">${qL.question}</td>
                            <td${badClsL} style="text-align:center;vertical-align:middle;border-right:1.5px solid #333333 !important;">${badgeL}</td>
                            ${qR ? `
                                <td${badClsR} style="text-align:center;vertical-align:middle;font-weight:700;border-left:1.5px solid #333333 !important;">${letterR}</td>
                                <td${badClsR} style="text-align:left;vertical-align:middle;padding-left:4px;font-size:6.9pt;">${qR.question}</td>
                                <td${badClsR} style="text-align:center;vertical-align:middle;">${badgeR}</td>
                            ` : `
                                <td style="vertical-align:middle;border-left:1.5px solid #333333 !important;"></td>
                                <td style="vertical-align:middle;"></td>
                                <td style="vertical-align:middle;"></td>
                            `}
                        </tr>
                    `;
                }

                const theadHtml = (!useRamsMinistryEnhanced2201 || showHeaderRow) ? `
                    <thead>
                        <tr>
                            <th style="vertical-align:middle;"></th>
                            <th style="text-align:left;vertical-align:middle;padding-left:4px;font-weight:700;">Soru / Kriter</th>
                            <th style="text-align:center;vertical-align:middle;font-weight:700;border-right:1.5px solid #333333 !important;">1</th>
                            <th style="vertical-align:middle;border-left:1.5px solid #333333 !important;"></th>
                            <th style="text-align:left;vertical-align:middle;padding-left:4px;font-weight:700;">Soru / Kriter</th>
                            <th style="text-align:center;vertical-align:middle;font-weight:700;">1</th>
                        </tr>
                    </thead>
                ` : '';

                const legendHtml = (!useRamsMinistryEnhanced2201 || showLegendRow)
                    ? `<div class="tkm-legend">✓: Uygun; X: Uygun Değil; N: Uygulaması Yok; G: Görülemedi</div>`
                    : '';

                return `
                    <div class="tkm-sub-bar">${subNumberTitle}</div>
                    <table class="tkm-table tkm-table-twocol">
                        <colgroup>
                            <col style="width:${letterPct}%;">
                            <col style="width:${leftTextPct}%;">
                            <col style="width:${leftEvalPct}%;">
                            <col style="width:${letterPct}%;">
                            <col style="width:${rightTextPct}%;">
                            <col style="width:${rightEvalPct}%;">
                        </colgroup>
                        ${theadHtml}
                        <tbody>${rowsHtml}</tbody>
                    </table>
                    ${legendHtml}
                `;
            }

            // CLASSIC THEME
            const maxClassicLen = getMaxCustomTextLen(questions);
            const classicEvalW = maxClassicLen ? Math.min(220, Math.max(82, Math.ceil(maxClassicLen * 6.0 + 22))) : 42;
            const rowsHtml = questions.map((q, idx) => {
                const letter = letters[idx] || (idx + 1);
                const sym = formatSymbolForPrint(fd.answers[`q_${q.guid}`] || '');
                const cellOut = getVisualCellOut(q, sym, false);
                return `
                    <tr>
                        <td style="text-align:center;font-weight:700;">${letter}</td>
                        <td style="text-align:left;padding-left:6px;">${q.question}</td>
                        <td style="text-align:center;">${cellOut}</td>
                    </tr>
                `;
            }).join('');

            return `
                <div class="tkm-sub-bar">${subNumberTitle}</div>
                <table class="tkm-table">
                    <colgroup>
                        <col style="width:28px;">
                        <col>
                        <col style="width:${classicEvalW}px;">
                    </colgroup>
                    <thead>
                        <tr>
                            <th></th>
                            <th style="text-align:left;padding-left:6px;font-weight:700;">Soru / Kriter</th>
                            <th style="text-align:center;font-weight:700;">1</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
                <div class="tkm-legend">✓: Uygun; X: Uygun Değil; N: Uygulaması Yok; G: Görülemedi</div>
            `;
        };



        // Build atomic, indivisible blocks so NO heading or table is EVER cut in half or orphaned!

        const blocks = [];



        // Block 1: 1. FİRMA BİLGİLERİ
        const docCodeBarHtml = isRamsTheme(activePdfTheme) ? '' : `
            <div style="display:flex;justify-content:flex-end;margin-bottom:3px;">
                <table style="border:1px solid #000000;font-size:6.7pt;border-collapse:collapse;background:#ffffff;">
                    <tr>
                        <td style="padding:1.5px 6px;font-weight:700;border:1px solid #000000;background:#f4f4f4;">Doküman Kodu</td>
                        <td style="padding:1.5px 6px;border:1px solid #000000;font-weight:600;">ZPKR02</td>
                        <td style="padding:1.5px 6px;font-weight:700;border:1px solid #000000;background:#f4f4f4;">Yürürlük Tarihi</td>
                        <td style="padding:1.5px 6px;border:1px solid #000000;">01.09.2025</td>
                    </tr>
                </table>
            </div>
        `;

        const lblCls1 = useRamsMinistryEnhanced2201 ? ' class="tkm-label-cell"' : '';
        const valCls1 = useRamsMinistryEnhanced2201 ? ' class="tkm-val-cell"' : '';

        blocks.push(`
            ${docCodeBarHtml}
            <div class="tkm-sec-title">1. FİRMA BİLGİLERİ</div>

            <table class="tkm-table">

                <colgroup>

                    <col style="width:19%;">

                    <col style="width:36%;">

                    <col style="width:17%;">

                    <col style="width:28%;">

                </colgroup>

                <tbody>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">Firma Adı</td>

                        <td${valCls1} colspan="3">${ci.firmName}</td>

                    </tr>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">Periyodik Kontrol Adresi</td>

                        <td${valCls1} colspan="3">${ci.address}</td>

                    </tr>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">İSG-KATİP Sözleşme ID</td>

                        <td${valCls1}>${ci.isgKatipNo}</td>

                        <td${lblCls1} style="font-weight:700;">SGK Sicil Numarası</td>

                        <td${valCls1}>${ci.sgkSicilNo}</td>

                    </tr>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">Rapor Numarası</td>

                        <td${valCls1}>${reportNo}</td>

                        <td${lblCls1} style="font-weight:700;">Rapor Tarihi</td>

                        <td${valCls1}>${insp.inspection_date || ci.reportDate}</td>

                    </tr>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">Periyodik Kontrol Başlangıç ve<br>Bitiş Tarih ve Saati</td>

                        <td${valCls1}>${ci.startEndTime}</td>

                        <td${lblCls1} style="font-weight:700;">Bir Sonraki Periyodik<br>Kontrol Tarihi</td>

                        <td${valCls1}>${fd.nextInspectionDate || ci.nextControlDate}</td>

                    </tr>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">Rapor / Ekipman Adı</td>

                        <td${valCls1}>${insp.equipment_name || ci.equipmentName || 'Elektrik İç Tesisatı'}</td>

                        <td${lblCls1} style="font-weight:700;">Ekipman Seri No / Kod</td>

                        <td${valCls1}>${ci.serialCode || insp.serial_no || ''}</td>

                    </tr>

                    <tr>

                        <td${lblCls1} style="font-weight:700;">Periyodik Kontrol Metodu ve<br>Kapsamı</td>

                        <td colspan="3" style="line-height:1.22;">

                            • TS HD 60364-4-43 Alçak Gerilim Elektrik Tesisatları- Bölüm 4: Güvenlik İçin Koruma Grup 43 - Aşırı Akıma Karşı Koruma<br>
                            • TS HD 60364-6 Alçak Gerilim Elektrik Tesisatları – Bölüm 6: Doğrulama<br>
                            • İş Ekipmanlarının Kullanımında Sağlık ve Güvenlik Şartları Yönetmeliği<br>
                            • Elektrik İç Tesisleri Yönetmeliği<br>
                            • Elektrik Tesislerinde Topraklamalar Yönetmeliği

                        </td>

                    </tr>

                </tbody>

            </table>

        `);



        // Block 2: 2. EKİPMAN BİLGİLERİ + 2.1. DETAY BİLGİLER
        const sec21Questions = area0.topics[0].questions || [];
        const renderMinistrySec21Table = () => {
            const q = sec21Questions;
            const qPhase = q[10];
            const curPhase = getAns(qPhase);
            const aaOpts = ['AA(1 faz-2 tel)', 'AA(1 faz-3 tel)', 'AA(2 faz-3 tel)', 'AA(3 faz-3 tel)', 'AA(3 faz-4 tel)'];
            const daOpts = ['DA(2 kutup)', 'DA(3 kutup)', 'DA(Diğer)'];
            const isAAGroup = curPhase.toUpperCase().startsWith('AA');
            const isDAGroup = curPhase.toUpperCase().startsWith('DA');

            const renderPhaseCol = (groupTitle, isGroupSelected, list) => `
                <div style="display:flex;flex-wrap:wrap;gap:3px 6px;align-items:center;">
                    <span style="display:inline-flex;align-items:center;gap:3.5px;font-weight:700;color:#0f172a;font-size:7.1pt;margin-right:2px;white-space:nowrap;line-height:1.2;">
                        ${renderRadioDotHtml(isGroupSelected)}<span>${groupTitle}:</span>
                    </span>
                    ${list.map(opt => {
                        const sel = curPhase.toLowerCase() === opt.toLowerCase();
                        return `<span style="display:inline-flex;align-items:center;gap:3.5px;font-size:6.95pt;font-weight:${sel ? '700' : '400'};color:${sel ? '#0f172a' : '#334155'};white-space:nowrap;line-height:1.2;">${renderRadioDotHtml(sel)}<span>${escapeHtml(opt)}</span></span>`;
                    }).join('')}
                </div>
            `;

            const lblStyle = 'text-align:left;padding:2px 4px;line-height:1.18;font-size:7.2pt;vertical-align:middle;';
            const valStyle = 'text-align:left;padding:2px 4px;line-height:1.18;font-size:7.35pt;vertical-align:middle;';

            return `
                <table class="tkm-table">
                    <colgroup>
                        <col style="width:20%;">
                        <col style="width:29%;">
                        <col style="width:21%;">
                        <col style="width:30%;">
                    </colgroup>
                    <tbody>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[0] ? q[0].question : 'Enerji sağlayan kuruluş'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[0]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[1] ? q[1].question : 'Şebeke tipi'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${renderRadioOptionsInline(q[1], '4.5px')}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[2] ? q[2].question : 'Şebeke gerilimi (V)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[2]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[5] ? q[5].question : 'Kontrol nedeni'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${renderRadioOptionsInline(q[5], '8px')}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[3] ? q[3].question : 'Tesise ait proje var mı?'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${renderRadioOptionsInline(q[3], '10px')}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[4] ? q[4].question : 'Tek hat şeması var mı?'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${renderRadioOptionsInline(q[4], '10px')}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[7] ? q[7].question : 'Yapı cinsi'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${renderRadioOptionsInline(q[7], '5px')}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[6] ? q[6].question : 'Topraklayıcı tipi'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${renderRadioOptionsInline(q[6], '4.5px')}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[8] ? q[8].question : 'Ekipmanın kullanım amacı'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[8]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[9] ? q[9].question : 'Son kontrol tarihi'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[9]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" rowspan="5" style="${lblStyle}">
                                ${qPhase ? qPhase.question : 'Faz iletkenlerinin sayısı ve tipi'}
                            </td>
                            <td class="tkm-val-cell" rowspan="5" style="${valStyle}">
                                <div style="display:flex;flex-direction:column;gap:3px;">
                                    ${renderPhaseCol('AA', isAAGroup, aaOpts)}
                                    <div style="border-top:1px dashed #cbd5e1;padding-top:2px;">
                                        ${renderPhaseCol('DA', isDAGroup, daOpts)}
                                    </div>
                                </div>
                            </td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[11] ? q[11].question : 'Temel topraklama direnci (Ω)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[11]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[12] ? q[12].question : 'İlave topraklama elektrotu detayları(varsa)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[12]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[13] ? q[13].question : 'Sistem topraklama iletkeni ve kesiti (mm²)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[13]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[14] ? q[14].question : 'Ana eşpotansiyel iletkeni ve kesiti (mm²)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[14]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[19] ? q[19].question : 'Ana kesici karakteristikleri-Tip'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[19]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[15] ? q[15].question : 'Besleme kaynağı karakteristikleri-Nominal gerilim, U/Uo (kV)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[15]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[20] ? q[20].question : 'Ana kesici karakteristikleri-Nominal akım (A)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[20]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[16] ? q[16].question : 'Besleme kaynağı karakteristikleri-Nominal frekans, f (Hz)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[16]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[21] ? q[21].question : 'TT/TN-S Şebeke için ana RCD anma akımı (A)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[21]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[17] ? q[17].question : 'Besleme kaynağı karakteristikleri-Hata akımı olasılığı, IF (kA)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[17]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[22] ? q[22].question : 'TT/TN-S Şebeke için ana RCD açma akımı (mA)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[22]))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[18] ? q[18].question : 'Besleme kaynağı karakteristikleri-Dış çevrim empedansı ZE (Ω)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[18]))}</td>
                            <td class="tkm-label-cell" style="${lblStyle}">${q[23] ? q[23].question : 'TT/TN-S Şebeke için ana RCD açma zamanı (ms)'}</td>
                            <td class="tkm-val-cell" style="${valStyle}">${escapeHtml(getAns(q[23]))}</td>
                        </tr>
                    </tbody>
                </table>
            `;
        };

        blocks.push(`

            <div class="tkm-sec-title">2. EKİPMAN BİLGİLERİ</div>

            <div class="tkm-sub-bar">2.1. DETAY BİLGİLER</div>

            ${useRamsMinistryEnhanced2201 ? renderMinistrySec21Table() : renderOrderedGridTable(area0.topics[0].questions, 3)}

        `);



        // Block 3: 2.2. TESPİT EDİLEN BİLGİLER
        const sec22Questions = area0.topics[1].questions || [];
        const renderMinistrySec22Table = () => {
            const dotHtml = (selected, isBad = false) => {
                const fill = isBad ? '#ffffff' : (selected ? '#0f172a' : '#ffffff');
                const stroke = isBad ? '#be123c' : '#0f172a';
                return `<svg width="8.5" height="8.5" viewBox="0 0 12 12" style="flex-shrink:0;display:block;vertical-align:middle;" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="${fill}" stroke="${stroke}" stroke-width="1.35"/></svg>`;
            };
            const optPairHtml = (guid, optA, optB) => {
                const cur = String(fd.answers[`q_${guid}`] || '').trim();
                const selA = cur === optA;
                const selB = cur === optB;
                return `
                    <div style="display:inline-grid;grid-template-columns:56px auto;align-items:center;column-gap:4px;">
                        <span style="display:inline-flex;align-items:center;gap:4px;font-weight:${selA ? '700' : '400'};color:#0f172a;line-height:1.18;">${dotHtml(selA)}<span>${optA}</span></span>
                        <span style="display:inline-flex;align-items:center;gap:4px;font-weight:${selB ? '700' : '400'};color:#0f172a;line-height:1.18;">${dotHtml(selB)}<span>${optB}</span></span>
                    </div>
                `;
            };

            const qChange = sec22Questions[0];
            const qSpd = sec22Questions[1];
            const qPrevTag = sec22Questions[2];
            const protectionQs = sec22Questions.slice(3);

            const protectionRowsHtml = protectionQs.map(q => {
                const cur = String(fd.answers[`q_${q.guid}`] || '').trim();
                const isSelected = (cur === 'Var' || cur === 'Uygun');
                const isBad = (cur === 'Uygunsuz' || cur === 'Uygun Değil');
                const shortTxt = String(q.question || '').replace(/^Tespit edilen bilgiler\s*\([^)]*\)\s*-\s*/i, '').trim();
                return `
                    <div style="display:flex;align-items:flex-start;gap:4.5px;line-height:1.22;margin-bottom:1.5px;">
                        <span style="flex-shrink:0;margin-top:1.5px;">${dotHtml(isSelected, isBad)}</span>
                        <span style="font-weight:${(isSelected || isBad) ? '700' : '400'};color:${isBad ? '#be123c' : '#0f172a'};">
                            ${shortTxt}${isBad ? ' <span style="color:#be123c;font-weight:700;">(Uygunsuz)</span>' : ''}
                        </span>
                    </div>
                `;
            }).join('');

            return `
                <table class="tkm-table">
                    <colgroup>
                        <col style="width:43%;">
                        <col style="width:57%;">
                    </colgroup>
                    <tbody>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;font-weight:600;color:#0f172a;vertical-align:middle;">${qChange ? qChange.question : 'Tesisatta kapsamlı değişiklik var mı? (&gt;%20)'}</td>
                            <td class="tkm-val-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;vertical-align:middle;">${qChange ? optPairHtml(qChange.guid, 'Var', 'Yok') : ''}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;font-weight:600;color:#0f172a;vertical-align:middle;">${qSpd ? qSpd.question : 'Tesisatta aşırı gerilim koruma cihazları (DKD/SPD) kullanılmış mı?'}</td>
                            <td class="tkm-val-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;vertical-align:middle;">${qSpd ? optPairHtml(qSpd.guid, 'Evet', 'Hayır') : ''}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;font-weight:600;vertical-align:middle;color:#0f172a;">
                                Tespit edilen bilgiler<br>(Doğrudan dokunmaya karşı koruma önlemleri)
                            </td>
                            <td class="tkm-val-cell" style="text-align:left;padding:2.5px 4px;line-height:1.2;font-size:6.85pt;vertical-align:middle;">
                                ${protectionRowsHtml}
                            </td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;font-weight:600;color:#0f172a;vertical-align:middle;">${qPrevTag ? qPrevTag.question : 'Bir önceki periyodik kontrol etiketi var mı?'}</td>
                            <td class="tkm-val-cell" style="text-align:left;padding:2.5px 4px;line-height:1.18;vertical-align:middle;">${qPrevTag ? optPairHtml(qPrevTag.guid, 'Var', 'Yok') : ''}</td>
                        </tr>
                    </tbody>
                </table>
            `;
        };

        blocks.push(`

            <div class="tkm-sub-bar">2.2. TESPİT EDİLEN BİLGİLER</div>

            ${isRamsTheme(activePdfTheme) ? renderMinistrySec22Table() : renderOrderedGridTable(sec22Questions, 3)}

        `);



        // Block 4: 3. TERMAL KAMERA BİLGİLERİ (RAMS formatında 3, 4 ve 5. bölümler 2. sayfada yer alır)

        blocks.push(`
            ${isRamsTheme(activePdfTheme) ? '<div class="tkm-force-page-break" style="display:none;"></div>' : ''}

            <div class="tkm-sec-title">3. TERMAL KAMERA BİLGİLERİ</div>

            <table class="tkm-table">

                <colgroup>

                    <col style="width:20%;"><col style="width:18%;"><col style="width:20%;"><col style="width:22%;"><col style="width:20%;">

                </colgroup>

                <thead>

                    <tr>

                        <th style="text-align:center;font-weight:700;">Cihaz Adı</th>

                        <th style="text-align:center;font-weight:700;">Seri Numarası</th>
                        <th style="text-align:center;font-weight:700;">Kalibrasyon Tarihi</th>
                        <th style="text-align:center;font-weight:700;">Kalibrasyon Geçerlilik Tarihi</th>
                        <th style="text-align:center;font-weight:700;">Kalibrasyon Numarası</th>

                    </tr>

                </thead>

                <tbody>${tCamBody}</tbody>

            </table>

        `);



        // Block 5: 4. ÖLÇÜM ALETLERİ BİLGİLERİ

        blocks.push(`

            <div class="tkm-sec-title">4. ÖLÇÜM ALETLERİ BİLGİLERİ</div>

            <table class="tkm-table">

                <colgroup>

                    <col style="width:24%;"><col style="width:17%;"><col style="width:19%;"><col style="width:21%;"><col style="width:19%;">

                </colgroup>

                <thead>

                    <tr>

                        <th style="text-align:center;font-weight:700;">Cihaz Adı</th>

                        <th style="text-align:center;font-weight:700;">Seri Numarası</th>
                        <th style="text-align:center;font-weight:700;">Kalibrasyon Tarihi</th>
                        <th style="text-align:center;font-weight:700;">Kalibrasyon Geçerlilik Tarihi</th>
                        <th style="text-align:center;font-weight:700;">Kalibrasyon Numarası</th>

                    </tr>

                </thead>

                <tbody>${devRowsHtml}</tbody>

            </table>

        `);



        // Block 6: 5. TEST VE KONTROLLER Title + 5.1. PANO ADI/EKİPMAN TANIMLAMASI
        const qPano51 = area2.topics[0].questions[0];
        const fallbackPanelName = (insp.equipment_name || ci.equipmentName || '').trim();
        const fallbackSerialCode = (ci.serialCode || insp.serial_no || '').trim();
        const pano51Val = getAns(qPano51) || fallbackPanelName;
        const sec51TableHtml = useRamsMinistryEnhanced2201 ? `
            <table class="tkm-table">
                <colgroup><col style="width:32%;"><col style="width:68%;"></colgroup>
                <tbody>
                    <tr>
                        <td class="tkm-label-cell" style="text-align:left;padding:2px 6px;">${qPano51 ? qPano51.question : 'Pano Adı/Ekipman Tanımlaması'}</td>
                        <td class="tkm-val-cell" style="text-align:left;padding:2px 6px;">${escapeHtml(pano51Val)}</td>
                    </tr>
                </tbody>
            </table>
        ` : renderOrderedGridTable(area2.topics[0].questions, 1);

        blocks.push(`
            ${!isRamsTheme(activePdfTheme) ? '<div class="tkm-force-page-break" style="display:none;"></div>' : ''}
            <div class="tkm-sec-title" style="text-align:left;font-size:8.4pt;color:#111111;font-weight:700;letter-spacing:0.2px;padding:2px 0;margin:2px 0;">TEST VE KONTROLLER</div>
            <div class="tkm-sec-title">5. KONTROL KRİTERLERİ VE TESTLER</div>

            <div class="tkm-sub-bar">5.1. ${area2.topics[0].name}</div>

            ${sec51TableHtml}

        `);



        // Blocks for 5.2 through 5.8
        const visualTopics = area2.topics.slice(1);
        visualTopics.forEach((t, idx) => {
            const isFirstVisual = (idx === 0);
            const isLastVisual = (idx === visualTopics.length - 1);
            let blockHtml = renderCompleteVisualTopicBlock(`5.${idx + 2}. ${t.name}`, t.questions, isFirstVisual, isLastVisual);
            if (isLastVisual) {
                blockHtml += `
                    <div style="font-size:6.8pt;color:#333333;font-style:italic;margin-top:2px;padding:2px 4px;">
                        Pano/Ekipman sayısı fazla olan tesislerde birden fazla form kullanılmalıdır.
                    </div>
                `;
            }
            blocks.push(blockHtml);
        });



        // Block for 6. FONKSİYON KONTROL KRİTERLERİ VE TESTLER
        // Rams formatında 6. Başlık 3. sayfadan başlar!
        const sec6Break = isRamsTheme(activePdfTheme) ? '<div class="tkm-force-page-break" style="display:none;"></div>' : '';

        const renderMinistrySec6TopHtml = () => {
            const qMethod = area3.topics[0].questions[0];
            const qPano61 = area3.topics[1].questions[0];
            const q61 = area3.topics[2].questions || [];
            // q61[0]: Zx, q61[1]: ZLN, q61[2]: IK3, q61[3]: DKD tipi, q61[4]: F-F, q61[5]: L-N, q61[6]: N-PE, q61[7]: DKD dayanma akımı
            const cellValAndCls = (quest) => {
                const v = getAns(quest);
                const isX = v.toLowerCase() === 'x';
                return {
                    val: escapeHtml(v),
                    cls: isX ? 'tkm-val-cell tkm-cell-bad' : 'tkm-val-cell'
                };
            };
            const cZx = cellValAndCls(q61[0]);
            const cZln = cellValAndCls(q61[1]);
            const cIk3 = cellValAndCls(q61[2]);
            const cFF = cellValAndCls(q61[4]);
            const cLN = cellValAndCls(q61[5]);
            const cNPE = cellValAndCls(q61[6]);
            const cDkdKa = cellValAndCls(q61[7]);

            return `
                <div class="tkm-sub-bar">Ölçüm ve Doğrulama Metodu</div>
                <table class="tkm-table" style="margin-bottom:2px;">
                    <tbody>
                        <tr>
                            <td class="tkm-val-cell" style="text-align:left;padding:2.5px 6px;font-size:7.4pt;">${renderRadioOptionsInline(qMethod, '18px')}</td>
                        </tr>
                    </tbody>
                </table>
                <div class="tkm-sub-bar">6.1. ${area3.topics[2].name}</div>
                <table class="tkm-table" style="margin-bottom:2px;">
                    <colgroup>
                        <col style="width:25%;">
                        <col style="width:11%;">
                        <col style="width:16%;">
                        <col style="width:11%;">
                        <col style="width:22%;">
                        <col style="width:15%;">
                    </colgroup>
                    <tbody>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2.5px 6px;">${qPano61 ? qPano61.question : 'Pano (Ekipman) Adı-Etiketi veya Kodu'}</td>
                            <td class="tkm-val-cell" colspan="5" style="text-align:left;padding:2.5px 6px;">${escapeHtml(getAns(qPano61) || (fallbackSerialCode && fallbackPanelName && !fallbackPanelName.includes(fallbackSerialCode) ? `${fallbackPanelName} (${fallbackSerialCode})` : (fallbackPanelName || fallbackSerialCode)))}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[0] ? q61[0].question : 'Panodan ölçülen faz-toprak çevrim empedansı (Zx) (Ω)'}</td>
                            <td class="${cZx.cls}" style="text-align:center;padding:2px 4px;">${cZx.val}</td>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[4] ? q61[4].question : 'Gerilimler F-F(V)'}</td>
                            <td class="${cFF.cls}" style="text-align:center;padding:2px 4px;">${cFF.val}</td>
                            <td class="tkm-label-cell" rowspan="2" style="text-align:left;padding:2px 5px;vertical-align:middle;">${q61[3] ? q61[3].question : 'Aşırı gerilim koruma (DKD) tipi'}</td>
                            <td class="tkm-val-cell" rowspan="2" style="text-align:left;padding:2px 5px;vertical-align:middle;font-size:6.8pt;line-height:1.3;">${renderRadioOptionsInline(q61[3], '6px')}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[1] ? q61[1].question : 'Panodan ölçülen faz-nötr çevrim empedansı (ZLN) (Ω)'}</td>
                            <td class="${cZln.cls}" style="text-align:center;padding:2px 4px;">${cZln.val}</td>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[5] ? q61[5].question : 'Gerilimler L-N(V)'}</td>
                            <td class="${cLN.cls}" style="text-align:center;padding:2px 4px;">${cLN.val}</td>
                        </tr>
                        <tr>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[2] ? q61[2].question : 'Hesaplanan 3 fazlı kısa devre akımı (kA)'}</td>
                            <td class="${cIk3.cls}" style="text-align:center;padding:2px 4px;">${cIk3.val}</td>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[6] ? q61[6].question : 'Gerilimler N-PE(V)'}</td>
                            <td class="${cNPE.cls}" style="text-align:center;padding:2px 4px;">${cNPE.val}</td>
                            <td class="tkm-label-cell" style="text-align:left;padding:2px 5px;">${q61[7] ? q61[7].question : 'Aşırı gerilim koruma (DKD) dayanma akımı (kA)'}</td>
                            <td class="${cDkdKa.cls}" style="text-align:center;padding:2px 4px;">${cDkdKa.val}</td>
                        </tr>
                    </tbody>
                </table>
            `;
        };

        blocks.push(`
            ${sec6Break}
            <div class="tkm-sec-title">6. FONKSİYON KONTROL KRİTERLERİ VE TESTLER</div>
            ${useRamsMinistryEnhanced2201 ? renderMinistrySec6TopHtml() : `
                <div class="tkm-sub-bar">Ölçüm ve Doğrulama Metodu</div>
                ${renderOrderedGridTable(area3.topics[0].questions, 1)}
                <div class="tkm-sub-bar">6.1. ${area3.topics[2].name}</div>
                <div style="margin-bottom:2px;">
                    ${renderOrderedGridTable(area3.topics[1].questions, 1)}
                </div>
                ${renderOrderedGridTable(area3.topics[2].questions, 4)}
            `}
        `);

        // Helper to push multi-row tables (6.1 Linye, 6.2 Potansiyel Dengeleme, 6.3 Zemin İzolasyonu)
        const parseNumSafeRams = (val) => {
            if (val === null || val === undefined) return NaN;
            const cleaned = String(val).trim().replace(',', '.').replace(/[^0-9.\-]/g, '');
            if (!cleaned) return NaN;
            const n = parseFloat(cleaned);
            return Number.isFinite(n) ? n : NaN;
        };
        const sec61QsRams = (area3 && area3.topics && area3.topics[2] && area3.topics[2].questions) || [];
        const panelIk3ValRams = parseNumSafeRams(getAns(sec61QsRams[2]));
        const RAMS_LINYE_GUID_IN  = 'bd17d9ca-3087-4406-9f16-867d10642df6';
        const RAMS_LINYE_GUID_ICU = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
        const RAMS_LINYE_GUID_IB  = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
        const RAMS_LINYE_GUID_IZ  = 'd3bb692d-56ca-4b1b-b609-81198be785b0';

        const hasLinyeCoordViolationRams = (row) => {
            if (!row) return false;
            const nIn = parseNumSafeRams(row[RAMS_LINYE_GUID_IN]);
            const nIcu = parseNumSafeRams(row[RAMS_LINYE_GUID_ICU]);
            const nIb = parseNumSafeRams(row[RAMS_LINYE_GUID_IB]);
            const nIz = parseNumSafeRams(row[RAMS_LINYE_GUID_IZ]);
            if (Number.isFinite(nIn) && Number.isFinite(nIz) && nIn > nIz) return true;
            if (Number.isFinite(nIb) && Number.isFinite(nIn) && nIb > nIn) return true;
            if (Number.isFinite(panelIk3ValRams) && Number.isFinite(nIcu) && panelIk3ValRams > nIcu) return true;
            return false;
        };

        const pushMultiRowTopicBlocks = (topic, tKey, subTitle, isLastSec6Topic = false) => {
            const allRows = (fd.tableRows[tKey] && fd.tableRows[tKey].length)
                ? fd.tableRows[tKey]
                : [createDefaultTopicRow(area3, topic, 1)];
            const chunkSize = 8;

            const topicColWidths = tKey === 'topic_3_3'
                ? (useRamsMinistryEnhanced2201
                    ? ['3.8%', '20.2%', '6.0%', '5.2%', '6.2%', '7.0%', '5.8%', '6.0%', '7.2%', '7.2%', '7.4%', '6.0%', '6.0%', '6.0%']
                    : ['2.7%', '14.5%', '7.6%', '5.6%', '7.6%', '8.4%', '6.8%', '7.0%', '7.6%', '7.4%', '7.4%', '6.4%', '6.4%', '4.6%'])
                : tKey === 'topic_3_4'
                    ? ['3.5%', '25.5%', '14.5%', '14.5%', '18.5%', '16.5%', '7.0%']
                    : tKey === 'topic_3_5'
                        ? ['3.5%', '38.5%', '11.5%', '11.5%', '27.0%', '8.0%']
                        : null;

            const colGroupHtml = (topicColWidths && topicColWidths.length === topic.questions.length + 1)
                ? `<colgroup>${topicColWidths.map(w => `<col style="width:${w};">`).join('')}</colgroup>`
                : '';

            const formatPdfTopicHdr = (q) => {
                let hdr = getShortTopicQuestionLabel(3, topic.index, q.question);
                if (tKey === 'topic_3_3') {
                    if (hdr === 'Pano / Linye Tanımı') return 'Pano / Tablo<br>Linye Adı';
                    if (hdr === 'Sonuç / Değerlendirme') return 'Sonuç';
                }
                return hdr;
            };

            const tableCls = tKey === 'topic_3_3' ? 'tkm-table tkm-linye-table' : 'tkm-table';
            const thNoStyle = topicColWidths
                ? 'text-align:center;font-weight:700;word-break:keep-all;overflow-wrap:normal;vertical-align:middle;'
                : 'width:24px;text-align:center;font-weight:700;font-size:7pt;vertical-align:middle;';
            const thDefaultStyle = tKey === 'topic_3_3'
                ? 'text-align:center;font-weight:700;word-break:keep-all;overflow-wrap:normal;vertical-align:middle;'
                : 'text-align:center;font-weight:700;font-size:6.8pt;line-height:1.18;padding:2.8px 3px;vertical-align:middle;';

            const buildTableHeadHtml = () => {
                if (useRamsMinistryEnhanced2201 && tKey === 'topic_3_3') {
                    // 2-tier grouped Ministry header with 100% unabridged Ministry terminology
                    return `
                        <thead>
                            <tr>
                                <th rowspan="2" style="${thNoStyle}">No</th>
                                <th rowspan="2" style="${thDefaultStyle}">Pano/Tablo numarası-<br>Linye Adı-Etiketi</th>
                                <th colspan="4" class="tkm-linye-group-th" style="text-align:center;">Aşırı Akım Koruma Cihazının</th>
                                <th colspan="5" class="tkm-linye-group-th" style="text-align:center;">İletkenin</th>
                                <th colspan="2" class="tkm-linye-group-th" style="text-align:center;">RCD Testi</th>
                                <th rowspan="2" style="${thDefaultStyle}">Sonuç</th>
                            </tr>
                            <tr>
                                <th style="${thDefaultStyle}">Açma eğrisi<br>tipi</th>
                                <th style="${thDefaultStyle}">Kutup<br>sayısı</th>
                                <th style="${thDefaultStyle}">Nominal akımı<br>In (A)</th>
                                <th style="${thDefaultStyle}">Kısa devre<br>kesme akımı<br>Icu (kA)</th>
                                <th style="${thDefaultStyle}">Faz kesiti<br>(mm²)</th>
                                <th style="${thDefaultStyle}">N/PEN<br>Kesiti<br>(mm²)</th>
                                <th style="${thDefaultStyle}">PE Koruma<br>iletkeni<br>kesiti (mm²)</th>
                                <th style="${thDefaultStyle}">Ib<br>Yük / Tasarım<br>akımı (A)</th>
                                <th style="${thDefaultStyle}">Iz Akım<br>taşıma<br>kapasitesi (A)</th>
                                <th style="${thDefaultStyle}">IΔ<br>(mA)</th>
                                <th style="${thDefaultStyle}">TΔ<br>(ms)</th>
                            </tr>
                        </thead>
                    `;
                }
                const ths = topic.questions.map(q => {
                    const hdr = formatPdfTopicHdr(q);
                    return `<th style="${thDefaultStyle}">${hdr}</th>`;
                }).join('');
                return `
                    <thead>
                        <tr>
                            <th style="${thNoStyle}">No</th>
                            ${ths}
                        </tr>
                    </thead>
                `;
            };

            const theadFullHtml = buildTableHeadHtml();

            const renderRowHtml = (r, rowNum) => {
                const lastQ = topic.questions[topic.questions.length - 1];
                const rowResultSym = (lastQ && lastQ.type === 'YesNo') ? formatSymbolForPrint(r[lastQ.guid] || '') : '';
                const coordFail = useRamsMinistryEnhanced2201 && tKey === 'topic_3_3' && hasLinyeCoordViolationRams(r);
                const isBadRow = useRamsMinistryEnhanced2201 && (rowResultSym === 'X' || coordFail);
                const trCls = isBadRow ? ' class="tkm-row-bad"' : '';

                return `
                    <tr${trCls}>
                        <td style="text-align:center;">${rowNum}</td>
                        ${topic.questions.map((q, qIdx) => {
                            const cellAlign = (qIdx === 0 && (tKey === 'topic_3_3' || tKey === 'topic_3_4' || tKey === 'topic_3_5')) ? 'left' : 'center';
                            const rawVal = r[q.guid] ?? '';
                            if (q.type === 'YesNo') {
                                const sym = coordFail ? 'X' : formatSymbolForPrint(rawVal);
                                const out = useRamsMinistryEnhanced2201 ? formatSymbolBadge(sym) : sym;
                                return `<td style="text-align:${cellAlign};font-size:7.1pt;">${out}</td>`;
                            }
                            const strVal = String(rawVal).trim();
                            const isXCell = useRamsMinistryEnhanced2201 && strVal.toLowerCase() === 'x';
                            const tdCls = isXCell ? ' class="tkm-cell-bad"' : '';
                            return `<td${tdCls} style="text-align:${cellAlign};font-size:7.1pt;">${escapeHtml(strVal)}</td>`;
                        }).join('')}
                    </tr>
                `;
            };

            if (useRamsMinistryEnhanced2201) {
                const trs = allRows.map((r, idx) => renderRowHtml(r, idx + 1)).join('');
                const footNoteHtml = isLastSec6Topic ? `
                    <div data-ibm-table-tail="1" style="font-size:6.8pt;color:#333333;font-style:italic;margin-top:2px;padding:2px 4px;">
                        Nokta sayısı fazla olan tesislerde birden fazla form kullanılabilir. Ya da formun sadece 6. Bölümü çoğaltılabilir.
                    </div>
                ` : '';

                blocks.push(`
                    <div class="tkm-sub-bar">${subTitle}</div>
                    <table class="${tableCls}" data-ibm-splittable="1" data-ibm-cont-title="${escapeHtml(subTitle + ' (Devamı)')}">
                        ${colGroupHtml}
                        ${theadFullHtml}
                        <tbody>${trs}</tbody>
                    </table>
                    <div class="tkm-legend" data-ibm-table-tail="1">✓: Uygun; X: Uygun Değil; N: Uygulaması Yok; G: Görülemedi</div>
                    ${footNoteHtml}
                `);
                return;
            }

            for (let start = 0; start < allRows.length; start += chunkSize) {
                const slice = allRows.slice(start, start + chunkSize);
                const trs = slice.map((r, idx) => renderRowHtml(r, start + idx + 1)).join('');
                const chunkTitle = start === 0 ? subTitle : `${subTitle} (Devamı)`;
                const isFinalChunk = (start + chunkSize >= allRows.length);
                const footNoteHtml = (isLastSec6Topic && isFinalChunk) ? `
                    <div style="font-size:6.8pt;color:#333333;font-style:italic;margin-top:2px;padding:2px 4px;">
                        Nokta sayısı fazla olan tesislerde birden fazla form kullanılabilir. Ya da formun sadece 6. Bölümü çoğaltılabilir.
                    </div>
                ` : '';

                blocks.push(`
                    <div class="tkm-sub-bar">${chunkTitle}</div>
                    <table class="${tableCls}">
                        ${colGroupHtml}
                        ${theadFullHtml}
                        <tbody>${trs}</tbody>
                    </table>
                    <div class="tkm-legend">✓: Uygun; X: Uygun Değil; N: Uygulaması Yok; G: Görülemedi</div>
                    ${footNoteHtml}
                `);
            }
        };

        // 6.1 Linye Ölçüm ve Test Tablosu
        pushMultiRowTopicBlocks(area3.topics[3], 'topic_3_3', '6.1. Linye Ölçüm ve Test Tablosu');

        // 6.2 Potansiyel Dengeleme İletkenleri Kontrolü (Bakanlık 6.2)
        pushMultiRowTopicBlocks(area3.topics[4], 'topic_3_4', '6.2. ' + area3.topics[4].name);

        // 6.3 Zemin İzolasyonunun Kontrolü (Bakanlık 6.3)
        pushMultiRowTopicBlocks(area3.topics[5], 'topic_3_5', '6.3. ' + area3.topics[5].name, true);

        // Block for 7. KUSUR AÇIKLAMALARI
        const cleanedRawDefects = typeof window.deduplicateLegacy22DefectNotes === 'function'
            ? window.deduplicateLegacy22DefectNotes(fd.defectNotes || '')
            : (fd.defectNotes || '');
        const rawDefectNotes = (cleanedRawDefects.trim() || 'Kusur tespiti bulunmamaktadır.');
        const renderRamsDefectNotesContent = () => {
            if (!rawDefectNotes || rawDefectNotes === 'Kusur tespiti bulunmamaktadır.') {
                return `<div style="color:#14573a;font-weight:700;font-size:7.3pt;">✓ Kusur tespiti bulunmamaktadır.</div>`;
            }
            const lines = rawDefectNotes.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
            return lines.map(line => {
                const isHeavy = line.includes('**');
                const isLight = !isHeavy && line.includes('*');
                const badge = isHeavy
                    ? `<span style="display:inline-block;padding:0.5px 4px;margin-right:5px;border-radius:3px;background:#fdecea;border:1px solid #f5c2c7;color:#7a1812;font-weight:800;font-size:6.3pt;vertical-align:middle;">AĞIR KUSUR (**)</span>`
                    : isLight
                        ? `<span style="display:inline-block;padding:0.5px 4px;margin-right:5px;border-radius:3px;background:#fef3c7;border:1px solid #fde68a;color:#92400e;font-weight:800;font-size:6.3pt;vertical-align:middle;">HAFİF KUSUR (*)</span>`
                        : '';
                const cleanLine = isHeavy
                    ? line.replace(/\s*\*\*+\s*$/, '').trim()
                    : isLight
                        ? line.replace(/\s*\*+\s*$/, '').trim()
                        : line;
                return `<div style="padding:1.5px 0;border-bottom:1px dashed #e2e8f0;line-height:1.28;color:${isHeavy ? '#7a1812' : '#0f172a'};font-weight:${isHeavy ? '700' : '500'};">${badge}${escapeHtml(cleanLine)}</div>`;
            }).join('');
        };

        blocks.push(`
            <div class="tkm-sec-title">7. KUSUR AÇIKLAMALARI</div>
            <table class="tkm-table ${useRamsMinistryEnhanced2201 ? 'tkm-defect-notes-box' : ''}">
                <tbody>
                    <tr>
                        <td style="min-height:22px;height:24px;vertical-align:top;text-align:left;padding:3.5px 6px;">
                            ${useRamsMinistryEnhanced2201 ? renderRamsDefectNotesContent() : escapeHtml(rawDefectNotes).replace(/\n/g, '<br>')}
                        </td>
                    </tr>
                </tbody>
            </table>
            <div style="font-size:6.8pt;color:#222222;font-weight:600;padding:2.5px 6px;margin-top:2px;background:#ffffff;border:1px solid ${useRamsMinistryEnhanced2201 ? '#cbd5e1' : '#000000'};border-radius:2px;line-height:1.25;">
                Kusur derecesi “*” hafif kusurlu ve “**” ağır kusurlu anlamında kullanılmaktadır. Değerlendirme “Uygun”, “Uygun Değil” ve “Uygulanamaz” olarak yapılmıştır.
            </div>
        `);

        // Block 8: 8. EKİPMAN FOTOĞRAFLARI (Bakanlık Formatı: SABİT 8. BÖLÜM - Asla silinmez / kaydırılmaz)
        const validPhotos = (fd.photos || []).filter(p => {
            if (!p) return false;
            if (typeof p === 'string') return p.length > 10;
            return Boolean(p.dataUrl || p.data || p.url);
        });

        if (validPhotos.length > 0) {
            let photoRowsHtml = '';

            const getSrc = (item) => {
                if (!item) return '';
                if (typeof item === 'string') return item;
                return item.dataUrl || item.data || item.url || '';
            };

            const getCaption = (item, photoNum) => {
                if (!item) return '';
                const code = String(item.linkedItemCode || '').trim();
                let text = (item.description || item.caption || '').trim();
                const lower = text.toLowerCase();
                if (lower === `fotoğraf ${photoNum}`.toLowerCase() ||
                    lower.includes('ana dağıtım') ||
                    lower === 'adp' ||
                    lower.includes('termal kamera')) {
                    text = '';
                }
                if (code) {
                    const prefix = `[${code}]`;
                    if (!text) return prefix;
                    return text.startsWith(prefix) ? text : `${prefix} ${text}`;
                }
                return text;
            };

            const renderPhotoCell = (src, photoNum, caption, widthPct) => `
                <td style="${widthPct ? `width:${widthPct};` : ''}text-align:center;padding:5px 6px;vertical-align:top;background:#ffffff;">
                    <!-- Fotoğraf Üstü: Sadece Fotoğraf 1, 2, 3... -->
                    <div style="font-weight:700;font-size:7.5pt;margin-bottom:4px;color:#111;">Fotoğraf ${photoNum}</div>
                    <!-- Fotoğraf Görseli -->
                    <div style="display:flex;align-items:center;justify-content:center;height:145px;overflow:hidden;background:#ffffff;border:1px solid #e2e8f0;">
                        <img src="${src}" alt="Fotoğraf ${photoNum}" style="max-height:145px;max-width:100%;object-fit:contain;display:block;margin:0 auto;">
                    </div>
                    <!-- Fotoğraf Altı: Kullanıcı Açıklaması / Tespit (Varsa) -->
                    ${caption ? `
                        <div style="font-size:7pt;color:#222222;margin-top:3px;padding:2px 4px;text-align:center;font-style:italic;line-height:1.25;background:#ffffff;border-top:1px solid #e2e8f0;">
                            ${escapeHtml(caption)}
                        </div>
                    ` : ''}
                </td>
            `;

            for (let i = 0; i < validPhotos.length; i += 2) {
                const p1 = validPhotos[i];
                const p2 = validPhotos[i + 1] || null;

                const photoNum1 = i + 1;
                const src1 = getSrc(p1);
                const caption1 = getCaption(p1, photoNum1);

                if (p2) {
                    const photoNum2 = i + 2;
                    const src2 = getSrc(p2);
                    const caption2 = getCaption(p2, photoNum2);

                    photoRowsHtml += `
                        <tr>
                            ${renderPhotoCell(src1, photoNum1, caption1, '50%')}
                            ${renderPhotoCell(src2, photoNum2, caption2, '50%')}
                        </tr>
                    `;
                } else {
                    photoRowsHtml += `
                        <tr>
                            ${renderPhotoCell(src1, photoNum1, caption1, null)}
                        </tr>
                    `;
                }
            }

            blocks.push(`
                <div class="tkm-sec-title">8. EKİPMAN FOTOĞRAFLARI</div>
                <table class="tkm-table" style="table-layout:fixed;background:#ffffff;">
                    <tbody>
                        ${photoRowsHtml}
                    </tbody>
                </table>
            `);
        } else {
            blocks.push(`
                <div class="tkm-sec-title">8. EKİPMAN FOTOĞRAFLARI</div>
                <table class="tkm-table" style="table-layout:fixed;background:#ffffff;">
                    <tbody>
                        <tr>
                            <td style="min-height:24px;height:24px;vertical-align:middle;text-align:center;color:#333333;font-style:italic;font-size:7.2pt;">
                                
                            </td>
                        </tr>
                    </tbody>
                </table>
            `);
        }

        // Block 9: 9. NOTLAR (Bakanlık Formatı: SABİT 9. BÖLÜM)
        const hasProjectAns = (fd.answers?.['q_03facbae-a3ef-4403-88db-2c86da421539'] || '').trim();
        const hasDiagramAns = (fd.answers?.['q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a'] || '').trim();
        const smartDefaultGeneralNote = (() => {
            if (hasProjectAns === 'Yok' && hasDiagramAns === 'Yok') {
                return 'Proje Bilgileri: Kontrol esnasında tesise ait onaylı elektrik tesisat projesi ve tek hat şeması ibraz edilmemiş olup, periyodik kontroller mevcut tesisat durumu üzerinden gerçekleştirilmiştir.';
            }
            if (hasProjectAns === 'Yok' && hasDiagramAns === 'Var') {
                return 'Proje Bilgileri: Kontrol esnasında pano tek hat şeması yerinde incelenmiş, elektrik tesisat projesi ibraz edilmemiştir.';
            }
            if (hasProjectAns === 'Var' && hasDiagramAns === 'Yok') {
                return 'Proje Bilgileri: Kontrol esnasında tesise ait elektrik tesisat projesi incelenmiş, pano içerisinde tek hat şeması bulunmadığı tespit edilmiştir.';
            }
            return 'Proje Bilgileri: Tesisin elektrik tesisat projeleri ve tek hat şeması yerinde incelenmiş olup kontroller bu doğrultuda gerçekleştirilmiştir.';
        })();
        blocks.push(`
            <div class="tkm-sec-title">9. NOTLAR</div>
            <table class="tkm-table ${useRamsMinistryEnhanced2201 ? 'tkm-general-notes-box' : ''}">
                <tbody>
                    <tr>
                        <td style="min-height:22px;height:22px;vertical-align:top;text-align:left;padding:3.5px 6px;font-size:7.2pt;line-height:1.2;">
                            ${escapeHtml(fd.generalNotes || smartDefaultGeneralNote).replace(/\n/g, '<br>')}
                        </td>
                    </tr>
                </tbody>
            </table>
        `);

        // Block 10: 10. SONUÇ VE KANAAT (Bakanlık Formatı: SABİT 10. BÖLÜM)
        const isSuitable = fd.overallResult !== 'UYGUN DEĞİL';
        const gradeMap = {
            'C1': 'C1 – Tehlike mevcut. Yaralanma riski. Derhal düzeltici eylem gerekli.',
            'C2': 'C2 – Potansiyel olarak tehlikeli – acil düzeltici eylem gerekli.',
            'C3': 'C3 – İyileştirme önerilir.'
        };
        const selectedGradeText = gradeMap[fd.defectGrade] || gradeMap.C1;
        const conclusionText = isSuitable 
            ? 'KULLANILMASI UYGUNDUR.' 
            : `KULLANILMASI UYGUN DEĞİLDİR. ${selectedGradeText}`;

        const conclusionBannerHtml = `
            <div class="tkm-conclusion-box ${isSuitable ? 'tkm-result-box-ok' : 'tkm-result-box-bad'}" style="margin-top:2px;margin-bottom:3px;font-size:7.4pt;font-weight:700;color:${isSuitable ? '#047857' : '#c00000'};line-height:1.25;">
                Periyodik kontrol tarihi itibari ile yukarıda teknik özellikleri belirtilen Elektrik Tesisatının fonksiyon testleri muayenesi sonrasında mevcut şartlar altında<br>
                <span style="font-size:8.5pt;">
                    ${conclusionText}
                </span>
            </div>
        `;

        const heavyDefectDefinitionsHtml = `
            <div style="font-weight:700;">Ağır kusur tanımları:</div>
            <div style="font-weight:700;margin-top:1px;">Gözle Kontrol Bölümü</div>
            <div>1. Faza erişim engeli IP2X koruma sınıfını sağlamıyorsa,</div>
            <div>2. Kablo ek noktaları yalıtımlı değilse, pano içinde ucu açıkta iletken varsa,</div>
            <div>3. Pano elemanları bağlantı noktalarında kontak gevşekliği (seri ark) tespit edilmişse,</div>
            <div>4. PVC izoleli kablolarda ve pano elemanlarının dokunulabilen metal olmayan yüzeylerinde aşırı ısınma tespit edilmişse.</div>

            <div style="font-weight:700;margin-top:2px;">Fonksiyon Testleri Bölümü</div>
            <div>1. Hesaplanan 3 fazlı kısa devre akımı, pano içinde bulunan herhangi bir aşırı akım koruma cihazı etiketinde yazan kısa devre kesme kapasitesinden (Icu) fazla ise,</div>
            <div>2. Aşırı akım koruma elemanı değerleri linye kesiti ile uyumsuz ise,</div>
            <div>3. El ulaşma mesafesindeki metal bölümler, ekipmanın toprak barası veya toprak ucuyla eş potansiyel değilse,</div>
            <div>4. RCD performans testi sonuçları yetersiz ise,</div>
            <div>5. Kablo şalter koordinasyonunun aşağıdaki uygunsuzluğu;<br>Devre Tasarım Akımı (Ib), Devre Kesici Akımı (In) ve Kablo Akım Taşıma Kapasitesi (Iz) için Ib ≤ In ≤ Iz sağlanmadıysa,</div>
            <div>6. Zemin yalıtımının aşağıdaki uygunsuzlukları;<br>a) El ulaşma mesafesinde bulunan zemin izolasyonu uygun boyutta değilse, (EİTY Md. 33d)<br>b) Zemin izolasyon direnci 50 kΩ’dan büyük değilse, (EİTY Md. 48)</div>
            <div>7. N/PEN iletkeni kesitinin ve kullanım yerinin aşağıdaki uygunsuzlukları;<br>a) N/PEN kesiti ile faz iletkeni kesiti eşit değilse. (EİTY Md. 57b3-ii-1)<br>İstisna: N/PEN kesitinin faz iletkeninin kesitinden küçük olması durumunda (örneğin 3×70+35 mm² gibi) faz iletkenlerini koruyan devre kesici anma akımının, N/PEN iletkeni kesitine göre (örnekteki 35 mm²’ye göre) belirlenmesi kuralı ihlal edildiyse (EİTY Md. 57b3-ii-2)<br>b) PEN iletkeni kesiti &gt; 10 mm² değilse (EİTY Md. 36)<br>c) PEN iletkeni yangın tehlikesi olan yerlerden geçirilmemesi kuralı ihlal edildiyse (EİTY Md. 64)<br>d) PEN iletkeni Exproof tehlikeli bölge sınırları içinden geçirilmemesi kuralı ihlal edildiyse (IEC 60079-14)</div>
            <div>8. PE koruma iletkeni kesitinin aşağıdaki uygunsuzluğu;<br>Koruma iletkeni kesiti ETTY Md. 9e1i’de verilen formülle yapılan hesap sonucuna ve ETTY Çizelge 8’de verilen tabloya uygun değilse,</div>
            <div>9. PD potansiyel dengeleme iletkeni kesitinin aşağıdaki uygunsuzluğu;<br>6 mm² &lt; PD &lt; 25 mm² değilse,</div>
            <div>10. Tamamlayıcı potansiyel dengeleme: PD &gt; 4 mm² değilse.</div>
            <div style="font-weight:700;margin-top:1px;">Ağır kusur olarak değerlendirilir.</div>

            <div style="margin-top:2px;">
                Bu rapor “Alçak Gerilim Topraklama Tesisatı Kontrol Raporu” ile birlikte geçerlidir.<br>
                TS HD 60364 standardına göre kullanımı uygun olmayan tesisatlar aşağıdaki şekilde işaretlenir:<br>
                C1 – Tehlike mevcut. Yaralanma riski. Derhal düzeltici eylem gerekli.<br>
                C2 – Potansiyel olarak tehlikeli – acil düzeltici eylem gerekli.<br>
                C3 – İyileştirme önerilir.
            </div>
        `;

        const ramsCompactHeavyDefsHtml = `
            <div style="column-count:2;column-gap:12px;font-size:7.1pt;line-height:1.15;text-align:left;">
                ${heavyDefectDefinitionsHtml}
            </div>
        `;

        blocks.push(`
            <div class="tkm-sec-title">10. SONUÇ VE KANAAT</div>
            <table class="tkm-table">
                <tbody>
                    <tr>
                        <td style="font-size:${useRamsMinistryEnhanced2201 ? '7.1pt' : '6.6pt'};line-height:1.15;padding:3.5px 6px;text-align:left;">
                            ${useRamsMinistryEnhanced2201
                                ? `${conclusionBannerHtml}${ramsCompactHeavyDefsHtml}`
                                : `${heavyDefectDefinitionsHtml}${conclusionBannerHtml}`
                            }
                        </td>
                    </tr>
                </tbody>
            </table>
        `);

        // Block 11: 11. PERİYODİK KONTROLLERİ YAPMAYA YETKİLİ KİŞİ BİLGİLERİ ve ONAY (Bakanlık Resmi Başlığı)
        blocks.push(buildTkmOnaySection(insp, '11', '11. PERİYODİK KONTROLLERİ YAPMAYA YETKİLİ KİŞİ BİLGİLERİ ve ONAY'));

        // Dynamically pack blocks into A4 pages using real DOM measurement!

        return paginateBlocksIntoA4Pages(blocks, reportMainTitle, formCode, reportNo);

}
