// ============================================================================
// HIZLI RAPOR - 10B1-PDF-2201-IBM-CARBON.JS
// Açıklama: 2201 Elektrik İç Tesisatı Resmi A4 PDF Şablonu (IBM Carbon Varyantı)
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

