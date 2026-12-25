// ============================================================================
// HIZLI RAPOR - 05A-EDITOR-ELECTRICAL-RULES.JS
// Açıklama: Elektrik İç Tesisat (TKM-FR.318) Bağlantı Kuralları, 2.2/6.1 Hesapları ve Varsayılanlar
// ============================================================================


const ELECTRICAL_22_LINK_RULES = [
    {
        guid: '930c427b-c0e1-442c-b4fa-6c8235486d57',
        shortLabel: 'Gerilim altındaki bölümlerin yalıtılması (iç kapak veya pleksi koruma)',
        visualGuids: ['d15eb74f-badd-49ea-ba95-ac4230cd5f7f'],
        defaultWhenEmpty: 'Var',
        defectText: 'Pano içerisinde gerilim altındaki aktif bölümlere doğrudan dokunmayı önleyen iç kapak veya pleksi koruma bulunmamaktadır (TS HD 60364-4-41).'
    },
    {
        guid: '619a1b60-0c36-4835-9bd6-00318b69832b',
        shortLabel: 'Mahfaza (IPXY, Pano kilidi, tehlike işareti vb.)',
        visualGuids: [
            'af7097ae-e0ff-4069-a64f-a524b6da87c9',
            'cd8491fb-f0f9-460c-b2e1-4498d74dafbd',
            'f5e4e4a7-f71f-4d8a-9aca-e67ae12ef9d2'
        ],
        defaultWhenEmpty: 'Var',
        defectText: 'Pano mahfazası (IP koruma, pano kilidi veya elektrik tehlike uyarı işareti) uygun değildir.'
    },
    {
        guid: '4bcb9475-e58b-4cf1-ad73-ea44fe01bc2d',
        shortLabel: 'Engel',
        visualGuids: ['36200b35-2f22-4b08-9bf8-27c5f36e1bb1'],
        defaultWhenEmpty: 'Var',
        defectText: 'Doğrudan dokunmaya karşı engel koruma önlemi uygun değildir.'
    },
    {
        guid: 'a45cd0bf-7881-465d-9e16-07346cf02e8e',
        shortLabel: 'El ulaşma uzaklığı dışına yerleştirme',
        visualGuids: [],
        defaultWhenEmpty: 'Yok',
        defectText: 'El ulaşma uzaklığı dışına yerleştirme koruma önlemi uygun değildir.'
    },
    {
        guid: 'f0692f94-58bf-4a0c-9770-c5bf0215db58',
        shortLabel: 'İlave koruma',
        visualGuids: [
            '160910e4-2bdc-4f6b-9ce9-b9fb85b0f877',
            '44c2419b-ccf2-4111-ba47-bc7bc178c9fa'
        ],
        defaultWhenEmpty: 'Var',
        defectText: 'Tamamlayıcı / ilave koruma (ek potansiyel dengeleme veya pano kapak koruma bağlantısı) uygun değildir.'
    },
    {
        guid: '4ccb36a2-cb3b-41eb-abff-04c9796f01c9',
        shortLabel: '30 mA RCD (5xI için 40 ms açma zamanı); devre kesicisi <32 A devreler için (TS HD 60364-4-41)',
        visualGuids: [],
        defaultWhenEmpty: 'Var',
        isRcdRule: true,
        defectText: '<32 A devreler için 30 mA RCD (Kaçak Akım Koruma Rölesi) koruması veya açma testi sonucu uygun değildir.'
    }
];

function getElectrical21Guids() {
    const questions = AppState.electricalTemplate?.areas?.[0]?.topics?.[0]?.questions || [];
    return questions.map(q => q.guid).filter(Boolean);
}

function getElectrical22Guids() {
    return ELECTRICAL_22_LINK_RULES.map(r => r.guid);
}

function ensureElectrical2201DetailsFromPrevious() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    const sec21Guids = getElectrical21Guids();
    if (!insp || !fd || String(insp.template_id) !== '2201' || !sec21Guids.length) return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};

    const hasAny21Answer = sec21Guids.some(guid => String(fd.answers[`q_${guid}`] ?? '').trim() !== '');
    if (hasAny21Answer) {
        fd._details21Initialized = true;
        return;
    }
    if (fd._details21Initialized) return;
    if (!insp.work_order_id) return;

    const allInsps = (window.OfflineDB && window.OfflineDB.state && Array.isArray(window.OfflineDB.state.inspections))
        ? window.OfflineDB.state.inspections
        : (Array.isArray(AppState.inspectionsCache) ? AppState.inspectionsCache : []);

    const candidates = allInsps.filter(item =>
        item &&
        String(item.work_order_id) === String(insp.work_order_id) &&
        String(item.id) !== String(insp.id) &&
        String(item.template_id) === '2201'
    );
    if (!candidates.length) return;

    const extractFd = (item) => {
        let sfd = null;
        try {
            const rawLocal = localStorage.getItem(`enlab_insp_${item.id}`);
            if (rawLocal) sfd = JSON.parse(rawLocal);
        } catch (e) {}
        if (!sfd && item.form_data && typeof item.form_data === 'object') sfd = item.form_data;
        if (!sfd && item.data_json) {
            try { sfd = typeof item.data_json === 'string' ? JSON.parse(item.data_json) : item.data_json; } catch (e) {}
        }
        return sfd;
    };

    const getScore = (item) => {
        const tsStr = item.local_updated_at || item.updated_at || '';
        const ts = tsStr ? Date.parse(tsStr) : NaN;
        if (!Number.isNaN(ts) && ts > 0) return ts;
        const n = Number(item.id);
        return Number.isFinite(n) ? n : 0;
    };

    const withData = [];
    candidates.forEach((item, idx) => {
        const sfd = extractFd(item);
        if (!sfd || !sfd.answers) return;
        const hasVal = sec21Guids.some(guid => String(sfd.answers[`q_${guid}`] ?? '').trim() !== '');
        if (hasVal) withData.push({ sfd, score: getScore(item), idx });
    });
    if (!withData.length) return;

    withData.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
    const latestFd = withData[0].sfd;

    let copied = 0;
    sec21Guids.forEach(guid => {
        const val = latestFd.answers[`q_${guid}`];
        if (val !== undefined && String(val).trim() !== '') {
            fd.answers[`q_${guid}`] = val;
            copied++;
        }
    });
    if (copied > 0) {
        fd._details21Initialized = true;
        if (typeof triggerAutoSave === 'function') triggerAutoSave();
    }
}

function evaluateElectrical22RuleStatus(rule, fd) {
    const answers = fd?.answers || {};
    if (rule.isRcdRule) {
        const rows = fd?.tableRows?.topic_3_3 || [];
        let hasRcdFail = false;
        rows.forEach(r => {
            if (!r || typeof r !== 'object') return;
            const res = String(r['241bf571-43dd-46d1-836d-ecdff0c7acd2'] || '').trim();
            if (res !== 'Uygun Değil' && res !== 'X') return;
            const linyeName = String(r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').toLowerCase();
            const curve = String(r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').toLowerCase();
            const iDeltaRaw = String(r['e42d31e0-dbc3-4e34-88c2-5e95f8e85636'] || '').replace(',', '.');
            const iDelta = parseFloat(iDeltaRaw);
            const inAmp = parseFloat(String(r['bd17d9ca-3087-4406-9f16-867d10642df6'] || '').replace(',', '.'));
            const isRcdOrSmallBreaker =
                (!Number.isNaN(iDelta) && iDelta <= 30) ||
                curve.includes('rccb') || curve.includes('rcd') || curve.includes('kakr') ||
                linyeName.includes('rcd') || linyeName.includes('kakr') ||
                (!Number.isNaN(inAmp) && inAmp > 0 && inAmp <= 32);
            if (isRcdOrSmallBreaker) hasRcdFail = true;
        });
        if (hasRcdFail) return 'Uygunsuz';
        return rule.defaultWhenEmpty;
    }

    if (!rule.visualGuids || !rule.visualGuids.length) {
        return rule.defaultWhenEmpty;
    }

    const vals = rule.visualGuids.map(g => String(answers[`q_${g}`] || '').trim());
    if (vals.some(v => v === 'Uygun Değil' || v === 'Kısmen Uygun')) {
        return 'Uygunsuz';
    }
    if (vals.some(v => v === 'Uygun')) {
        return 'Var';
    }
    if (vals.every(v => v === 'Uygulaması Yok') && vals.some(Boolean)) {
        return 'Yok';
    }
    return rule.defaultWhenEmpty;
}

function getElectrical22VisualDetailNotes(rule, fd) {
    const answers = fd?.answers || {};
    const sels = fd?.itemDefectSelections || {};
    const questionsMap = {};
    (AppState.electricalTemplate?.areas || []).forEach(a => {
        (a.topics || []).forEach(t => {
            (t.questions || []).forEach(q => {
                questionsMap[q.guid] = q.question;
            });
        });
    });

    const parts = [];
    (rule.visualGuids || []).forEach(vg => {
        const ans = String(answers[`q_${vg}`] || '').trim();
        if (ans === 'Uygun Değil' || ans === 'Kısmen Uygun') {
            const sel = sels[`q_${vg}`];
            const title = questionsMap[vg] || '';
            if (sel && sel.sentence) {
                parts.push(sel.sentence);
            } else if (title && window.STANDARD_DEFECT_NOTES && window.STANDARD_DEFECT_NOTES[title]) {
                parts.push(window.STANDARD_DEFECT_NOTES[title]);
            } else if (title) {
                parts.push(`${title} uygun değil`);
            }
        }
    });
    return parts.join(' ');
}

function getElectrical22DefectLines(fd) {
    if (!fd || !fd.answers) return [];
    const lines = [];
    ELECTRICAL_22_LINK_RULES.forEach(rule => {
        const val = String(fd.answers[`q_${rule.guid}`] || '').trim();
        if (val === 'Uygunsuz') {
            // Eğer bağlı olduğu 5.x Gözle Kontrol maddesinde veya 6.1 Linye tablosunda zaten kusur seçiliyse,
            // Bölüm 7'ye aynı kusur cümlesini ikinci kez (mükerrer) ekleme!
            const linkedVisual = getElectrical22VisualDetailNotes(rule, fd);
            if (linkedVisual) return;
            if (rule.isRcdRule && evaluateElectrical22RuleStatus(rule, fd) === 'Uygunsuz') return;
            lines.push(`• [2.2 Tespit Edilen Bilgiler - ${rule.shortLabel}]: Uygunsuz (${rule.defectText})`);
        }
    });
    return lines;
}
window.getElectrical22DefectLines = getElectrical22DefectLines;

function syncElectrical2201Section22FromTriggers(triggeredGuid = null, allowDefectNoteSync = true) {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return false;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    const manualMap = fd._manual22Answers || {};
    let changed = false;

    const cleanTrigger = triggeredGuid ? String(triggeredGuid).replace(/^q_/, '') : null;

    ELECTRICAL_22_LINK_RULES.forEach(rule => {
        const qKey = `q_${rule.guid}`;
        const curVal = String(fd.answers[qKey] || '').trim();
        const isLinkedTrigger = !cleanTrigger || (rule.visualGuids && rule.visualGuids.includes(cleanTrigger)) || (cleanTrigger === 'topic_3_3' && rule.isRcdRule);
        if (!isLinkedTrigger) return;

        const nextVal = evaluateElectrical22RuleStatus(rule, fd);
        const shouldForceDefect = (nextVal === 'Uygunsuz');
        const wasTriggerUpdated = Boolean(cleanTrigger && ((rule.visualGuids && rule.visualGuids.includes(cleanTrigger)) || (cleanTrigger === 'topic_3_3' && rule.isRcdRule)));

        if (shouldForceDefect || !curVal || (wasTriggerUpdated && !manualMap[rule.guid])) {
            if (curVal !== nextVal) {
                fd.answers[qKey] = nextVal;
                changed = true;
            }
        } else if (wasTriggerUpdated && manualMap[rule.guid] && curVal === 'Uygunsuz' && nextVal === 'Var') {
            // Gözle kontrol düzeltildiyse kilidi çöz ve Var yap
            delete manualMap[rule.guid];
            fd.answers[qKey] = nextVal;
            changed = true;
        }
    });

    // DKD/SPD (6.1 <-> 2.2) çift yönlü tutarlılık senkronu
    const dkdTipKey = `q_${ELEC_61_GUIDS.DKD_TIP}`;
    const dkdKaKey = `q_${ELEC_61_GUIDS.DKD_KA}`;
    const sec22DkdKey = 'q_ddb49ead-c7b4-42b9-b449-0cc456ce6fbc';
    const dkdVal = String(fd.answers[dkdTipKey] || '').trim();
    const sec22DkdVal = String(fd.answers[sec22DkdKey] || '').trim();

    if (cleanTrigger === ELEC_61_GUIDS.DKD_TIP && dkdVal) {
        const targetDkd = dkdVal === 'Mevcut Değil' ? 'Hayır' : 'Evet';
        delete manualMap['ddb49ead-c7b4-42b9-b449-0cc456ce6fbc'];
        if (fd.answers[sec22DkdKey] !== targetDkd) {
            fd.answers[sec22DkdKey] = targetDkd;
            changed = true;
        }
        if (dkdVal === 'Mevcut Değil') {
            fd.answers[dkdKaKey] = 'Yok';
            updateElectricalQuestionDom(dkdKaKey, 'Yok');
        }
    } else if (cleanTrigger === 'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc') {
        if (sec22DkdVal === 'Hayır') {
            if (fd.answers[dkdTipKey] !== 'Mevcut Değil') {
                fd.answers[dkdTipKey] = 'Mevcut Değil';
                changed = true;
            }
            if (fd.answers[dkdKaKey] !== 'Yok') {
                fd.answers[dkdKaKey] = 'Yok';
                updateElectricalQuestionDom(dkdKaKey, 'Yok');
                changed = true;
            }
        } else if (sec22DkdVal === 'Evet' && (!dkdVal || dkdVal === 'Mevcut Değil')) {
            fd.answers[dkdTipKey] = 'Sınıf II';
            if (!fd.answers[dkdKaKey] || fd.answers[dkdKaKey] === 'Yok') {
                fd.answers[dkdKaKey] = '';
                updateElectricalQuestionDom(dkdKaKey, '');
            }
            changed = true;
        }
    } else if (dkdVal) {
        const targetDkd = dkdVal === 'Mevcut Değil' ? 'Hayır' : 'Evet';
        if (fd.answers[sec22DkdKey] !== targetDkd) {
            fd.answers[sec22DkdKey] = targetDkd;
            changed = true;
        }
    }

    if (allowDefectNoteSync && typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    return changed;
}
window.syncElectrical2201Section22FromTriggers = syncElectrical2201Section22FromTriggers;

function ensureElectrical2201Section22Defaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return;
    const changed = syncElectrical2201Section22FromTriggers(null, false);
    if (changed && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

const ELEC_61_GUIDS = {
    ZX: 'c1229a3e-6354-4c60-a437-3f1b53e90729',
    ZLN: 'a07f1984-6eb3-48fe-ad63-5b3383d2fe7b',
    IK3: 'fb491c19-e0ac-49f2-8144-b4719ad1fce5',
    DKD_TIP: 'dc17ec9f-90bc-442a-a61b-729215d36fa0',
    V_FF: '38645b9b-e756-4d53-8b3a-e32012f2ba24',
    V_LN: 'bfe4eebe-fd77-47fa-a152-df2a70f2c73f',
    V_NPE: 'd4512880-a16c-4f08-ad98-f71be809ba6f',
    DKD_KA: '675db3c1-9c92-49c2-b54a-3a7fb2b27959'
};

const ELECTRICAL_61_X_DEFECTS = [
    {
        guid: ELEC_61_GUIDS.ZX,
        line: '• [6.1 Zx Ölçümü]: Panodan ölçülen faz-toprak çevrim empedansı (Zx) ölçümü uygun değildir / değer alınamamıştır (X). Topraklama ve koruma sürekliliği kontrol edilmelidir.'
    },
    {
        guid: ELEC_61_GUIDS.ZLN,
        line: '• [6.1 ZLN Ölçümü]: Panodan ölçülen faz-nötr çevrim empedansı (ZLN) ölçümü uygun değildir / değer alınamamıştır (X). Bağlantı ve nötr hattı kontrol edilmelidir.'
    },
    {
        guid: ELEC_61_GUIDS.IK3,
        line: '• [6.1 Kısa Devre Akımı]: Hesaplanan 3 fazlı kısa devre akımı ölçümü/değeri uygun değildir (X).'
    },
    {
        guid: ELEC_61_GUIDS.V_FF,
        line: '• [6.1 Faz-Faz Gerilim (F-F)]: Faz-Faz şebeke gerilimi ölçümü uygun değildir / enerji tespit edilememiştir (X).'
    },
    {
        guid: ELEC_61_GUIDS.V_LN,
        line: '• [6.1 Faz-Nötr Gerilim (L-N)]: Faz-Nötr gerilim ölçümü uygun değildir / nötr hattı kontrol edilmelidir (X).'
    },
    {
        guid: ELEC_61_GUIDS.V_NPE,
        line: '• [6.1 Nötr-Toprak Gerilim (N-PE)]: Nötr-Toprak (N-PE) gerilimi sınır değer dışında veya uygun değildir (X). Toprak-nötr arası gerilimin 1,5 V\'dan düşük olması gerekmektedir.'
    },
    {
        guid: ELEC_61_GUIDS.DKD_KA,
        line: '• [6.1 DKD Dayanma Akımı]: Aşırı gerilim koruma cihazı (DKD) dayanma akımı ölçümü/değeri uygun değildir (X).'
    }
];

const TOPIC_3_3_MEASURED_COLS = {
    'bd17d9ca-3087-4406-9f16-867d10642df6': 'Nominal Akım In',
    'ee0ef618-52cb-4dd9-9361-15200dcee077': 'Kesme Kapasitesi Icu',
    '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e': 'Faz Kesiti',
    '07697e7d-212a-4c84-be0e-fd64e539b5b0': 'N/PEN Kesiti',
    'e16540f3-b6b7-486a-8f40-2722add48bb7': 'PE Koruma Kesiti',
    '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437': 'İşletme Akımı Ib',
    'd3bb692d-56ca-4b1b-b609-81198be785b0': 'İletken Akımı Iz',
    'e42d31e0-dbc3-4e34-88c2-5e95f8e85636': 'RCD IΔ (mA)',
    '016eca98-d8f9-4a4d-bdfd-36160d324726': 'RCD Açma Süresi TΔ (ms)'
};
const TOPIC_3_3_NAME_GUID = '405e297d-cea7-45ec-9c1e-6e2116cfb541';
const TOPIC_3_3_RES_GUID = '241bf571-43dd-46d1-836d-ecdff0c7acd2';
const TOPIC_3_4_MEASURED_COLS = {
    '7a977dd5-098c-4a56-a047-f1fe69cc7ed2': 'Potansiyel Dengeleme Kesiti',
    '0cee7c0e-d915-4069-825a-b0984512cd08': 'Potansiyel Dengeleme Süreklilik',
    '4980b506-7bc6-423e-898e-6f89536754f3': 'Tamamlayıcı PD Kesiti',
    'b4af8cc0-2dad-4768-8fc3-5393757675af': 'Tamamlayıcı PD Süreklilik'
};
const TOPIC_3_4_NAME_GUID = '2f743a60-497c-41bc-84aa-a499220310a3';
const TOPIC_3_4_RES_GUID = 'b21fd22e-6cd7-431c-8949-b67fdc46613c';
const TOPIC_3_5_MEASURED_COLS = {
    '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': 'Eni',
    '0f614ecc-406f-46b3-8d63-a759c3e119e7': 'Boyu',
    '33143091-c517-439e-b79d-6bde5d06143f': 'Zemin İzolasyon Direnci'
};
const TOPIC_3_5_NAME_GUID = 'd0096971-113c-4f4c-ac4e-31ba59227c0b';
const TOPIC_3_5_RES_GUID = '1114914a-a154-4859-93f9-19b22fddc098';

function isElectricalMarkedX(val) {
    return String(val ?? '').trim().toLowerCase() === 'x';
}

function parseElectricalNumber(raw) {
    const clean = String(raw ?? '').trim().replace(',', '.');
    if (!clean) return NaN;
    const num = Number(clean);
    return Number.isFinite(num) ? num : NaN;
}

function randomElectricalVoltageFF(excludeCurrentVal) {
    const pool = [393, 394, 395, 396, 397];
    const curInt = parseInt(String(excludeCurrentVal ?? '').trim(), 10);
    const filtered = pool.length > 1 && pool.includes(curInt) ? pool.filter(v => v !== curInt) : pool;
    return filtered[Math.floor(Math.random() * filtered.length)];
}

function computeElectricalLNFromFF(ffRaw) {
    if (isElectricalMarkedX(ffRaw)) return null;
    const ff = parseElectricalNumber(ffRaw);
    if (!Number.isFinite(ff) || ff <= 0) return null;
    return String(Math.round(ff / Math.sqrt(3)));
}

function computeElectricalShortCircuitIk3(zlnRaw, vlnRaw, vffRaw) {
    if (isElectricalMarkedX(zlnRaw)) return null;
    const zln = parseElectricalNumber(zlnRaw);
    if (!Number.isFinite(zln) || zln <= 0) return null;
    const zEff = zln >= 0.07 ? Math.max(0.001, zln - 0.05) : zln;
    let uln = (!isElectricalMarkedX(vlnRaw)) ? parseElectricalNumber(vlnRaw) : NaN;
    if (!Number.isFinite(uln) || uln <= 0) {
        const ff = (!isElectricalMarkedX(vffRaw)) ? parseElectricalNumber(vffRaw) : NaN;
        uln = (Number.isFinite(ff) && ff > 0) ? (ff / Math.sqrt(3)) : 230;
    }
    const ik3 = uln / (zEff * 1000);
    if (!Number.isFinite(ik3) || ik3 <= 0) return null;
    return String(parseFloat(ik3.toFixed(2))).replace('.', ',');
}

function updateElectricalQuestionDom(qKey, val) {
    if (typeof document === 'undefined') return;
    const input = document.querySelector(`[data-qkey="${qKey}"]`);
    if (input && input.value !== val) {
        input.value = val;
    }
}

function syncElectrical61AutoCalculations(fd, triggerGuid = null) {
    if (!fd || !fd.answers) return;
    const ffKey = `q_${ELEC_61_GUIDS.V_FF}`;
    const lnKey = `q_${ELEC_61_GUIDS.V_LN}`;
    const zlnKey = `q_${ELEC_61_GUIDS.ZLN}`;
    const ik3Key = `q_${ELEC_61_GUIDS.IK3}`;

    if (triggerGuid === ELEC_61_GUIDS.V_FF) {
        fd._voltage61Initialized = true;
        const lnComputed = computeElectricalLNFromFF(fd.answers[ffKey]);
        if (lnComputed !== null) {
            fd.answers[lnKey] = lnComputed;
            updateElectricalQuestionDom(lnKey, lnComputed);
        }
    }

    if (!triggerGuid || triggerGuid === ELEC_61_GUIDS.V_FF || triggerGuid === ELEC_61_GUIDS.V_LN || triggerGuid === ELEC_61_GUIDS.ZLN) {
        const curIk3 = String(fd.answers[ik3Key] ?? '').trim();
        if (!isElectricalMarkedX(curIk3)) {
            const ik3Computed = computeElectricalShortCircuitIk3(fd.answers[zlnKey], fd.answers[lnKey], fd.answers[ffKey]);
            if (ik3Computed !== null) {
                fd.answers[ik3Key] = ik3Computed;
                updateElectricalQuestionDom(ik3Key, ik3Computed);
            }
        }
    }
}

function randomizeElectrical61Voltage() {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    const ffKey = `q_${ELEC_61_GUIDS.V_FF}`;
    const nextFF = String(randomElectricalVoltageFF(fd.answers[ffKey]));
    fd.answers[ffKey] = nextFF;
    fd._voltage61Initialized = true;
    updateElectricalQuestionDom(ffKey, nextFF);
    syncElectrical61AutoCalculations(fd, ELEC_61_GUIDS.V_FF);
    if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    if (typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}
window.randomizeElectrical61Voltage = randomizeElectrical61Voltage;

function ensureElectrical2201VisualChecksDefaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    const area2 = AppState.electricalTemplate?.areas?.[2];
    if (!insp || !fd || String(insp.template_id) !== '2201' || !area2) return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    if (fd._visualDefaultsInitialized) return;

    let filled = 0;
    (area2.topics || []).forEach(topic => {
        (topic.questions || []).forEach(q => {
            if (q.type === 'YesNo') {
                const qKey = `q_${q.guid}`;
                if (fd.answers[qKey] === undefined || String(fd.answers[qKey]).trim() === '') {
                    fd.answers[qKey] = 'Uygun';
                    filled++;
                }
            }
        });
    });
    fd._visualDefaultsInitialized = true;
    if (filled > 0 && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

function ensureElectrical2201Section61Defaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};

    const ffKey = `q_${ELEC_61_GUIDS.V_FF}`;
    const lnKey = `q_${ELEC_61_GUIDS.V_LN}`;
    let changed = false;

    if (!fd._voltage61Initialized && !String(fd.answers[ffKey] || '').trim()) {
        fd.answers[ffKey] = String(randomElectricalVoltageFF());
        fd._voltage61Initialized = true;
        changed = true;
    } else if (String(fd.answers[ffKey] || '').trim()) {
        fd._voltage61Initialized = true;
    }

    if (!String(fd.answers[lnKey] || '').trim() && !isElectricalMarkedX(fd.answers[ffKey])) {
        const lnComputed = computeElectricalLNFromFF(fd.answers[ffKey]);
        if (lnComputed !== null) {
            fd.answers[lnKey] = lnComputed;
            changed = true;
        }
    }

    const zlnVal = fd.answers[`q_${ELEC_61_GUIDS.ZLN}`];
    const ik3Key = `q_${ELEC_61_GUIDS.IK3}`;
    if (!String(fd.answers[ik3Key] || '').trim() && zlnVal && !isElectricalMarkedX(zlnVal)) {
        const ik3Computed = computeElectricalShortCircuitIk3(zlnVal, fd.answers[lnKey], fd.answers[ffKey]);
        if (ik3Computed !== null) {
            fd.answers[ik3Key] = ik3Computed;
            changed = true;
        }
    }

    if (changed && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

function evaluateLinyeRowStatus(rowObj, panelIk3 = NaN) {
    const r = rowObj && typeof rowObj === 'object' ? rowObj : {};
    const rawRes = String(r[TOPIC_3_3_RES_GUID] || '').trim();
    const gIn  = 'bd17d9ca-3087-4406-9f16-867d10642df6';
    const gIcu = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
    const gIb  = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
    const gIz  = 'd3bb692d-56ca-4b1b-b609-81198be785b0';

    const nIn  = parseElectricalNumber(r[gIn]);
    const nIcu = parseElectricalNumber(r[gIcu]);
    const nIb  = parseElectricalNumber(r[gIb]);
    const nIz  = parseElectricalNumber(r[gIz]);

    const violations = [];
    const badGuids = new Set();
    if (Number.isFinite(nIn) && Number.isFinite(nIz) && nIn > nIz) {
        violations.push(`In > Iz (${nIn} A > ${nIz} A)`);
        badGuids.add(gIn);
        badGuids.add(gIz);
    }
    if (Number.isFinite(nIb) && Number.isFinite(nIn) && nIb > nIn) {
        violations.push(`Ib > In (${nIb} A > ${nIn} A)`);
        badGuids.add(gIb);
        badGuids.add(gIn);
    }
    if (Number.isFinite(panelIk3) && Number.isFinite(nIcu) && panelIk3 > nIcu) {
        violations.push(`Ik3 > Icu (${panelIk3} kA > ${nIcu} kA)`);
        badGuids.add(gIcu);
    }

    const xCols = [];
    Object.keys(TOPIC_3_3_MEASURED_COLS).forEach(colGuid => {
        if (isElectricalMarkedX(r[colGuid])) {
            xCols.push(TOPIC_3_3_MEASURED_COLS[colGuid]);
            badGuids.add(colGuid);
        }
    });

    const hasAutoFail = violations.length > 0 || xCols.length > 0;
    const isManualOverride = Boolean(r._manualOverride) && (rawRes === 'Uygun' || rawRes === '✓' || rawRes === 'Uygulaması Yok' || rawRes === 'N');

    let effectiveStatus = rawRes;
    if (hasAutoFail && !isManualOverride) {
        effectiveStatus = 'Uygun Değil';
    }

    const isBad = effectiveStatus === 'Uygun Değil' || effectiveStatus === 'X';
    const isOk = !isBad && (effectiveStatus === 'Uygun' || effectiveStatus === '✓');
    const isNa = !isBad && (effectiveStatus === 'Uygulaması Yok' || effectiveStatus === 'N');

    return {
        rawRes,
        effectiveStatus,
        violations,
        xCols,
        badGuids,
        hasAutoFail,
        isManualOverride,
        isBad,
        isOk,
        isNa
    };
}
window.evaluateLinyeRowStatus = evaluateLinyeRowStatus;

function getElectricalMeasurementStats(fd) {
    if (!fd) return { linyeTotal: 0, linyeDefectCount: 0, otherMeasDefectCount: 0, measurementDefectCount: 0 };
    const answers = fd.answers || {};
    const panelIk3 = parseElectricalNumber(answers[`q_${ELEC_61_GUIDS.IK3}`]);
    const tr = fd.tableRows || {};
    const linyeRows = Array.isArray(tr.topic_3_3) ? tr.topic_3_3 : [];
    let linyeDefectCount = 0;
    let otherMeasDefectCount = 0;

    ELECTRICAL_61_X_DEFECTS.forEach(item => {
        if (isElectricalMarkedX(answers[`q_${item.guid}`])) otherMeasDefectCount++;
    });

    linyeRows.forEach(r => {
        if (!r || typeof r !== 'object') return;
        const evalRes = evaluateLinyeRowStatus(r, panelIk3);
        if (evalRes.isBad) linyeDefectCount++;
    });

    if (fd.loadScheduleStatus === 'Uygun Değil') {
        linyeDefectCount++;
    }

    (tr.topic_3_4 || []).forEach(r => {
        if (!r || typeof r !== 'object') return;
        const resVal = String(r[TOPIC_3_4_RES_GUID] || '').trim();
        const hasX = Object.keys(TOPIC_3_4_MEASURED_COLS).some(g => isElectricalMarkedX(r[g]));
        if (hasX || resVal === 'Uygun Değil' || resVal === 'X') otherMeasDefectCount++;
    });

    (tr.topic_3_5 || []).forEach(r => {
        if (!r || typeof r !== 'object') return;
        const resVal = String(r[TOPIC_3_5_RES_GUID] || '').trim();
        const hasX = Object.keys(TOPIC_3_5_MEASURED_COLS).some(g => isElectricalMarkedX(r[g]));
        if (hasX || resVal === 'Uygun Değil' || resVal === 'X') otherMeasDefectCount++;
    });

    return {
        linyeTotal: linyeRows.length,
        linyeDefectCount,
        otherMeasDefectCount,
        measurementDefectCount: linyeDefectCount + otherMeasDefectCount
    };
}
window.getElectricalMeasurementStats = getElectricalMeasurementStats;

function getElectrical61DefectLines(fd) {
    if (!fd) return [];
    const lines = [];
    const answers = fd.answers || {};

    ELECTRICAL_61_X_DEFECTS.forEach(item => {
        if (isElectricalMarkedX(answers[`q_${item.guid}`])) {
            lines.push(item.line);
        }
    });

    if (fd.loadScheduleStatus === 'Uygun Değil') {
        lines.push('• [6.1 Yükleme Cetveli]: Pano yükleme cetveli ve faz/devre yük dağılımı uygun değildir.');
    }

    const tr = fd.tableRows || {};

    const panelIk3 = parseElectricalNumber(answers[`q_${ELEC_61_GUIDS.IK3}`]);

    (tr.topic_3_3 || []).forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const rowLabel = String(r[TOPIC_3_3_NAME_GUID] || '').trim() || `Linye #${idx + 1}`;
        const ev = evaluateLinyeRowStatus(r, panelIk3);
        if (ev.isManualOverride) return;

        if (ev.xCols.length > 0) {
            lines.push(`• [6.1 Linye - ${rowLabel}]: ${ev.xCols.join(', ')} ölçüm değeri uygun değildir / açma yapmamıştır (X). **`);
        } else if (ev.isBad && ev.violations.length === 0) {
            lines.push(`• [6.1 Linye - ${rowLabel}]: Linye koruma/ölçüm kontrolü uygun değildir (X). **`);
        }

        if (ev.violations.length > 0) {
            lines.push(`• [6.1 Linye Koordinasyonu - ${rowLabel}]: Kablo-şalter koordinasyonu (Ib ≤ In ≤ Iz, Icu ≥ Ik3) sağlanmamaktadır: ${ev.violations.join(', ')} (TS HD 60364). **`);
        }
    });

    (tr.topic_3_4 || []).forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const rowLabel = String(r[TOPIC_3_4_NAME_GUID] || '').trim() || `Bölüm #${idx + 1}`;
        const xCols = [];
        Object.keys(TOPIC_3_4_MEASURED_COLS).forEach(colGuid => {
            if (isElectricalMarkedX(r[colGuid])) {
                xCols.push(TOPIC_3_4_MEASURED_COLS[colGuid]);
            }
        });
        const resVal = String(r[TOPIC_3_4_RES_GUID] || '').trim();
        if (xCols.length > 0) {
            lines.push(`• [6.2 Potansiyel Dengeleme - ${rowLabel}]: ${xCols.join(', ')} ölçümü uygun değildir (X).`);
        } else if (resVal === 'Uygun Değil' || resVal === 'X') {
            lines.push(`• [6.2 Potansiyel Dengeleme - ${rowLabel}]: Potansiyel dengeleme iletkeni kontrolü uygun değildir (X).`);
        }
    });

    (tr.topic_3_5 || []).forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const rowLabel = String(r[TOPIC_3_5_NAME_GUID] || '').trim() || `Zemin #${idx + 1}`;
        const xCols = [];
        Object.keys(TOPIC_3_5_MEASURED_COLS).forEach(colGuid => {
            if (isElectricalMarkedX(r[colGuid])) {
                xCols.push(TOPIC_3_5_MEASURED_COLS[colGuid]);
            }
        });
        const resVal = String(r[TOPIC_3_5_RES_GUID] || '').trim();
        if (xCols.length > 0 || resVal === 'Uygun Değil' || resVal === 'X') {
            lines.push(`• [6.3 Zemin İzolasyonu - ${rowLabel}]: Zemin izolasyonunun olmadığı veya yalıtım direncinin (< 50 kΩ) uygun olmadığı tespit edilmiştir.`);
        }
    });

    return lines;
}
window.getElectrical61DefectLines = getElectrical61DefectLines;

const ELEC_21_GUIDS = {
    NETWORK_TYPE: '26ee591d-05ba-4a47-857d-e40120d312ee',
    GRID_VOLTAGE: 'ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8',
    HAS_PROJECT: '03facbae-a3ef-4403-88db-2c86da421539',
    HAS_SINGLE_LINE: 'f30211b6-9dcd-4c8d-9fad-5f45c6bb436a',
    GROUNDER_TYPE: '4f035efc-81b9-4568-9ee9-8a3c0daa0bd6',
    LAST_CONTROL_DATE: '8613340f-35df-4930-a2d2-daf45e08997f',
    EXTRA_ELECTRODE: '045b232d-d221-4dc6-b104-6fd9fa994c8d',
    SUPPLY_VOLTAGE_KV: '480aca54-3a02-45d6-88e5-cbaa2353cfc6',
    MAIN_BREAKER_TYPE: '1203adb0-74e0-4260-aaec-f619ef290bef',
    MAIN_BREAKER_IN: '98e0d12e-16c9-45fe-9f7e-81e3fecbcafb',
    MAIN_RCD_IN: 'c38c11fa-81c8-4120-bfba-d6f77c684bd7',
    MAIN_RCD_TRIP_MA: '3c9d406a-3a6e-47d8-97d2-3f44034a74c1',
    MAIN_RCD_TRIP_MS: '622a425b-1739-4a70-94d5-433b9af7051c'
};

const WorkOrderRcdMemoryManager = {
    STORAGE_KEY: 'enlab_wo_rcd_memory_v1',
    loadAll() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (e) {}
        return {};
    },
    saveAll(map) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(map || {}));
        } catch (e) {}
    },
    get(workOrderId) {
        const woKey = String(workOrderId || '').trim();
        if (!woKey) return { tripCurrentMa: '', tripTimeMs: '', historyCurrentMa: [], historyTimeMs: [], byInspection: {} };
        const all = this.loadAll();
        let entry = all[woKey];
        if (!entry && window.OfflineDB?.state?.workOrders) {
            const wo = window.OfflineDB.state.workOrders.find(w => String(w.id) === woKey);
            if (wo && wo.rcd_memory) entry = wo.rcd_memory;
        }
        if (!entry || typeof entry !== 'object') {
            return { tripCurrentMa: '', tripTimeMs: '', historyCurrentMa: [], historyTimeMs: [], byInspection: {} };
        }
        return {
            tripCurrentMa: String(entry.tripCurrentMa || ''),
            tripTimeMs: String(entry.tripTimeMs || ''),
            historyCurrentMa: Array.isArray(entry.historyCurrentMa) ? entry.historyCurrentMa : [],
            historyTimeMs: Array.isArray(entry.historyTimeMs) ? entry.historyTimeMs : [],
            byInspection: (entry.byInspection && typeof entry.byInspection === 'object') ? entry.byInspection : {},
            updatedAt: entry.updatedAt || ''
        };
    },
    record(workOrderId, field, value, inspMeta = null) {
        const woKey = String(workOrderId || '').trim();
        if (!woKey) return;
        const cleanVal = String(value ?? '').trim();
        const all = this.loadAll();
        const cur = this.get(woKey);
        const nowIso = new Date().toISOString();

        if (field === 'tripCurrentMa') {
            cur.tripCurrentMa = cleanVal;
            if (cleanVal) {
                cur.historyCurrentMa = [cleanVal, ...cur.historyCurrentMa.filter(x => x !== cleanVal)].slice(0, 12);
            }
        } else if (field === 'tripTimeMs') {
            cur.tripTimeMs = cleanVal;
            if (cleanVal) {
                cur.historyTimeMs = [cleanVal, ...cur.historyTimeMs.filter(x => x !== cleanVal)].slice(0, 12);
            }
        }

        const inspId = inspMeta?.id ? String(inspMeta.id) : '';
        if (inspId) {
            const prevRec = cur.byInspection[inspId] || {};
            cur.byInspection[inspId] = {
                equipmentName: inspMeta.equipment_name || prevRec.equipmentName || '',
                tripCurrentMa: field === 'tripCurrentMa' ? cleanVal : (prevRec.tripCurrentMa || ''),
                tripTimeMs: field === 'tripTimeMs' ? cleanVal : (prevRec.tripTimeMs || ''),
                updatedAt: nowIso
            };
        }

        cur.updatedAt = nowIso;
        all[woKey] = cur;
        this.saveAll(all);

        try {
            if (window.OfflineDB?.state?.workOrders) {
                const wo = window.OfflineDB.state.workOrders.find(w => String(w.id) === woKey);
                if (wo) {
                    wo.rcd_memory = cur;
                    if (typeof window.OfflineDB.save === 'function') window.OfflineDB.save();
                }
            }
        } catch (e) {}
    }
};
window.WorkOrderRcdMemoryManager = WorkOrderRcdMemoryManager;

function onElectrical2201AnswerUpdated(qKey, value, isDirectInput = false) {
    const fd = AppState.currentFormData;
    if (!fd) return;
    const cleanGuid = String(qKey || '').replace(/^q_/, '');

    if (getElectrical21Guids().includes(cleanGuid)) {
        fd._details21Initialized = true;
        if (cleanGuid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MA || cleanGuid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MS) {
            const insp = AppState.currentInspection;
            const woId = insp?.work_order_id || AppState.currentWorkOrder?.id;
            if (woId) {
                WorkOrderRcdMemoryManager.record(
                    woId,
                    cleanGuid === ELEC_21_GUIDS.MAIN_RCD_TRIP_MA ? 'tripCurrentMa' : 'tripTimeMs',
                    value,
                    insp
                );
            }
        }
        return;
    }

    if (getElectrical22Guids().includes(cleanGuid) || cleanGuid === 'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc') {
        if (!fd._manual22Answers || typeof fd._manual22Answers !== 'object') fd._manual22Answers = {};
        if (String(value || '').trim()) {
            fd._manual22Answers[cleanGuid] = true;
        } else {
            delete fd._manual22Answers[cleanGuid];
        }
        if (cleanGuid === 'ddb49ead-c7b4-42b9-b449-0cc456ce6fbc') {
            syncElectrical2201Section22FromTriggers(cleanGuid, false);
        }
        if (value === 'Uygunsuz') {
            fd.overallResult = 'UYGUN DEĞİL';
            if (AppState.currentInspection) AppState.currentInspection.result_status = 'UYGUN DEĞİL';
        }
        if (typeof syncAllDefectsToDefectNotes === 'function') {
            syncAllDefectsToDefectNotes();
        }
        return;
    }

    if (cleanGuid === ELEC_61_GUIDS.V_FF || cleanGuid === ELEC_61_GUIDS.V_LN || cleanGuid === ELEC_61_GUIDS.ZLN || cleanGuid === ELEC_61_GUIDS.IK3) {
        syncElectrical61AutoCalculations(fd, cleanGuid);
    }

    if (ELECTRICAL_61_X_DEFECTS.some(d => d.guid === cleanGuid)) {
        if (typeof document !== 'undefined') {
            const el = document.querySelector(`[data-qkey="${qKey}"]`);
            if (el) {
                if (isElectricalMarkedX(value)) {
                    el.classList.add('border-rose-400', 'bg-rose-50/50', 'text-rose-700', 'font-bold');
                } else {
                    el.classList.remove('border-rose-400', 'bg-rose-50/50', 'text-rose-700', 'font-bold');
                }
            }
        }
        if (typeof syncAllDefectsToDefectNotes === 'function') {
            syncAllDefectsToDefectNotes();
        }
    }

    if (!isDirectInput) {
        syncElectrical2201Section22FromTriggers(cleanGuid, true);
    }
}
window.onElectrical2201AnswerUpdated = onElectrical2201AnswerUpdated;

function ensureThermalCameraDevice() {

    const fd = AppState.currentFormData;
    const tpl = AppState.electricalTemplate;
    if (!fd || !tpl || !tpl.areas) return;

    if (!fd.tableRows || typeof fd.tableRows !== 'object') {
        fd.tableRows = {};
    }

    const curRows = fd.tableRows.topic_1_0;
    const isBlank = !Array.isArray(curRows) || curRows.length === 0 || curRows.every(r =>
        !r || typeof r !== 'object' || Object.values(r).every(v => !String(v || '').trim())
    );

    if (!isBlank && !fd._thermalInitialized) {
        fd._thermalInitialized = true;
    }

    if (!fd._thermalInitialized && isBlank && window.MeasuringDevicesManager) {
        const mgr = window.MeasuringDevicesManager;
        if (mgr.isAutoApplyEnabled() && mgr.getAssignedThermalCamera()) {
            mgr.applyDefaultsToFormData(fd, '2201', false);
        }
    }

}

function ensureElectrical2201SmartRadioAndPanelDefaults() {
    const insp = AppState.currentInspection;
    const fd = AppState.currentFormData;
    if (!insp || !fd || String(insp.template_id) !== '2201') return;
    if (!fd.answers || typeof fd.answers !== 'object') fd.answers = {};
    let changed = false;

    // 1. Pano Adı (5.1 ve 6.1) üstteki Ekipman Adı ile otomatik senkron olsun (3 kez sorulmasın, PDF'te boş çıkmasın)
    const eqName = String(insp.equipment_name || fd.companyInfo?.equipmentName || '').trim();
    const serial = String(fd.companyInfo?.serialCode || insp.serial_no || '').trim();
    if (eqName) {
        const q51 = 'q_4806ef6b-a811-4c26-b76f-6467779e5499';
        const q61 = 'q_3e5cfce4-bb64-4339-b086-f0947d8dbccb';
        if (!String(fd.answers[q51] || '').trim()) {
            fd.answers[q51] = eqName;
            changed = true;
        }
        if (!String(fd.answers[q61] || '').trim()) {
            fd.answers[q61] = serial ? `${eqName} (${serial})` : eqName;
            changed = true;
        }
    }

    // 2. Resmi PDF'te boş kalmaması gereken temel radyo butonları için akıllı varsayılanlar (ilk açılışta)
    if (!fd._smartRadiosInitialized) {
        const defaultRadioMap = {
            'q_18337b76-c549-4c86-9149-0f7d093efc27': 'Periyodik Kontrol', // Kontrol nedeni
            'q_03facbae-a3ef-4403-88db-2c86da421539': 'Var',               // Tesise ait proje var mı?
            'q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a': 'Var',               // Tek hat şeması var mı?
            'q_a1206df8-1147-4f44-8b29-b23005235b6b': 'AA(3 faz-4 tel)',   // Faz iletkenlerinin sayısı ve tipi
            'q_ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8': '230/400',           // Şebeke gerilimi (V)
            'q_4cb81e03-b7c1-4f66-b728-a98fc76cd0ef': '50',                // Nominal frekans, f (Hz)
            'q_b5b1fe8c-0b83-4727-8d53-3064990806ce': 'Yok',               // Tesisatta kapsamlı değişiklik var mı?(>%20)
            'q_ddb49ead-c7b4-42b9-b449-0cc456ce6fbc': 'Hayır',             // DKD/SPD kullanılmış mı?
            'q_ac00a719-779a-4eed-a17c-153d5d1c2342': 'Var',               // Bir önceki periyodik kontrol etiketi var mı?
            'q_97839257-ba72-480f-8e3f-b044a1b0a8f1': 'Çevrim empedansı',  // Ölçüm ve doğrulama metodu
            'q_dc17ec9f-90bc-442a-a61b-729215d36fa0': 'Mevcut Değil'       // Aşırı gerilim koruma (DKD) tipi
        };
        Object.keys(defaultRadioMap).forEach(k => {
            if (!String(fd.answers[k] || '').trim()) {
                fd.answers[k] = defaultRadioMap[k];
                changed = true;
            }
        });
        fd._smartRadiosInitialized = true;
    }

    // 3. Son kontrol tarihi ve İlave topraklama elektrotu detayları varsayılan olarak "-" gelsin (değiştirilebilir)
    if (!fd._smart21DashDefaultsInitialized) {
        const qLastCtrl = `q_${ELEC_21_GUIDS.LAST_CONTROL_DATE}`;
        const qExtraEl = `q_${ELEC_21_GUIDS.EXTRA_ELECTRODE}`;
        if (!String(fd.answers[qLastCtrl] || '').trim()) {
            fd.answers[qLastCtrl] = '-';
            changed = true;
        }
        if (!String(fd.answers[qExtraEl] || '').trim()) {
            fd.answers[qExtraEl] = '-';
            changed = true;
        }
        fd._smart21DashDefaultsInitialized = true;
    }

    // 4. İş emri bazlı Ana RCD açma akımı (mA) ve açma zamanı (ms) hafıza senkronizasyonu
    const woId = insp.work_order_id || AppState.currentWorkOrder?.id;
    if (woId && !fd._woRcdMemorySynced) {
        const qRcdMa = `q_${ELEC_21_GUIDS.MAIN_RCD_TRIP_MA}`;
        const qRcdMs = `q_${ELEC_21_GUIDS.MAIN_RCD_TRIP_MS}`;
        const curMa = String(fd.answers[qRcdMa] || '').trim();
        const curMs = String(fd.answers[qRcdMs] || '').trim();
        const woMem = WorkOrderRcdMemoryManager.get(woId);

        if (curMa) {
            WorkOrderRcdMemoryManager.record(woId, 'tripCurrentMa', curMa, insp);
        } else if (woMem.tripCurrentMa) {
            fd.answers[qRcdMa] = woMem.tripCurrentMa;
            changed = true;
        }

        if (curMs) {
            WorkOrderRcdMemoryManager.record(woId, 'tripTimeMs', curMs, insp);
        } else if (woMem.tripTimeMs) {
            fd.answers[qRcdMs] = woMem.tripTimeMs;
            changed = true;
        }
        fd._woRcdMemorySynced = true;
    }

    if (changed && typeof triggerAutoSave === 'function') {
        triggerAutoSave();
    }
}

function applyElectrical2201StandardFieldDefaults() {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.answers) fd.answers = {};
    const stdMap = {
        'q_26ee591d-05ba-4a47-857d-e40120d312ee': 'TN-S',
        'q_ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8': '230/400',
        'q_03facbae-a3ef-4403-88db-2c86da421539': 'Var',
        'q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a': 'Var',
        'q_18337b76-c549-4c86-9149-0f7d093efc27': 'Periyodik Kontrol',
        'q_4f035efc-81b9-4568-9ee9-8a3c0daa0bd6': 'Temel',
        'q_06cdc2dc-0830-49c4-9b36-a6d26c7344cc': 'Endüstri',
        'q_04faae5e-066a-4da0-a3a3-f8376a0f7a71': 'Elektrik Dağıtım ve Kuvvet/Aydınlatma Beslemesi',
        'q_a1206df8-1147-4f44-8b29-b23005235b6b': 'AA(3 faz-4 tel)',
        'q_480aca54-3a02-45d6-88e5-cbaa2353cfc6': '0,4',
        'q_4cb81e03-b7c1-4f66-b728-a98fc76cd0ef': '50',
        'q_b5b1fe8c-0b83-4727-8d53-3064990806ce': 'Yok',
        'q_ac00a719-779a-4eed-a17c-153d5d1c2342': 'Var',
        'q_97839257-ba72-480f-8e3f-b044a1b0a8f1': 'Çevrim empedansı',
        'q_dc17ec9f-90bc-442a-a61b-729215d36fa0': 'Mevcut Değil'
    };
    let count = 0;
    Object.keys(stdMap).forEach(k => {
        if (!String(fd.answers[k] || '').trim()) {
            fd.answers[k] = stdMap[k];
            count++;
        }
    });
    fd._details21Initialized = true;
    fd._smartRadiosInitialized = true;
    fd._standard21Applied = true;
    syncElectrical2201Section22FromTriggers(null, false);
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(count > 0 ? `${count} adet boş tesisat alanı standart saha değerleriyle dolduruldu!` : 'Tüm standart alanlar zaten dolu.');
}
window.applyElectrical2201StandardFieldDefaults = applyElectrical2201StandardFieldDefaults;

function resetElectrical2201StandardFieldDefaults() {
    const fd = AppState.currentFormData;
    if (!fd || !fd.answers) return;
    const keys = [
        'q_26ee591d-05ba-4a47-857d-e40120d312ee',
        'q_ac5e5f99-6517-4c09-b8c3-2c38a8f0f1e8',
        'q_03facbae-a3ef-4403-88db-2c86da421539',
        'q_f30211b6-9dcd-4c8d-9fad-5f45c6bb436a',
        'q_18337b76-c549-4c86-9149-0f7d093efc27',
        'q_4f035efc-81b9-4568-9ee9-8a3c0daa0bd6',
        'q_06cdc2dc-0830-49c4-9b36-a6d26c7344cc',
        'q_04faae5e-066a-4da0-a3a3-f8376a0f7a71',
        'q_a1206df8-1147-4f44-8b29-b23005235b6b',
        'q_480aca54-3a02-45d6-88e5-cbaa2353cfc6',
        'q_4cb81e03-b7c1-4f66-b728-a98fc76cd0ef',
        'q_b5b1fe8c-0b83-4727-8d53-3064990806ce',
        'q_ac00a719-779a-4eed-a17c-153d5d1c2342',
        'q_97839257-ba72-480f-8e3f-b044a1b0a8f1',
        'q_dc17ec9f-90bc-442a-a61b-729215d36fa0'
    ];
    const backup = {};
    keys.forEach(k => { backup[k] = fd.answers[k]; fd.answers[k] = ''; });
    fd._standard21Applied = false;
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast('Standart alanlar sıfırlandı', 'info', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            keys.forEach(k => { fd.answers[k] = backup[k]; });
            fd._standard21Applied = true;
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Standart alanlar geri yüklendi');
        }
    });
}
window.resetElectrical2201StandardFieldDefaults = resetElectrical2201StandardFieldDefaults;

function toggleElectrical21AdvancedDrawer() {
    AppState.showElectrical21Advanced = !AppState.showElectrical21Advanced;
    paintInspectionEditorUI();
}
window.toggleElectrical21AdvancedDrawer = toggleElectrical21AdvancedDrawer;

function toggleThermalManualDetail() {
    AppState.showThermalManualDetail = !AppState.showThermalManualDetail;
    paintInspectionEditorUI();
}
window.toggleThermalManualDetail = toggleThermalManualDetail;

