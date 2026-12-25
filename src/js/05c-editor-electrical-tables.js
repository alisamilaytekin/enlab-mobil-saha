// ============================================================================
// HIZLI RAPOR - 05C-EDITOR-ELECTRICAL-TABLES.JS
// Açıklama: Elektrik İç Tesisat Kablo Akım Tablosu, Hazır Setler ve Dinamik Tablo Editörü
// ============================================================================

const DEFAULT_CABLE_AMPACITY_ROWS = [
    { sec: '0,75', pe: '0,75', g1: { amp: '-',   fuse: '-'   }, g2: { amp: '13',  fuse: '10'  }, g3: { amp: '16',  fuse: '16'  } },
    { sec: '1',    pe: '1',    g1: { amp: '12',  fuse: '10'  }, g2: { amp: '16',  fuse: '16'  }, g3: { amp: '20',  fuse: '20'  } },
    { sec: '1,5',  pe: '1,5',  g1: { amp: '16',  fuse: '16'  }, g2: { amp: '20',  fuse: '20'  }, g3: { amp: '25',  fuse: '25'  } },
    { sec: '2,5',  pe: '2,5',  g1: { amp: '21',  fuse: '20'  }, g2: { amp: '27',  fuse: '25'  }, g3: { amp: '34',  fuse: '35'  } },
    { sec: '4',    pe: '4',    g1: { amp: '27',  fuse: '25'  }, g2: { amp: '36',  fuse: '35'  }, g3: { amp: '45',  fuse: '50'  } },
    { sec: '6',    pe: '6',    g1: { amp: '35',  fuse: '35'  }, g2: { amp: '47',  fuse: '50'  }, g3: { amp: '57',  fuse: '63'  } },
    { sec: '10',   pe: '10',   g1: { amp: '48',  fuse: '50'  }, g2: { amp: '65',  fuse: '63'  }, g3: { amp: '78',  fuse: '80'  } },
    { sec: '16',   pe: '16',   g1: { amp: '65',  fuse: '63'  }, g2: { amp: '87',  fuse: '80'  }, g3: { amp: '104', fuse: '100' } },
    { sec: '25',   pe: '16',   g1: { amp: '88',  fuse: '80'  }, g2: { amp: '115', fuse: '100' }, g3: { amp: '137', fuse: '125' } },
    { sec: '35',   pe: '16',   g1: { amp: '110', fuse: '100' }, g2: { amp: '143', fuse: '125' }, g3: { amp: '168', fuse: '160' } },
    { sec: '50',   pe: '25',   g1: { amp: '140', fuse: '125' }, g2: { amp: '178', fuse: '160' }, g3: { amp: '210', fuse: '200' } },
    { sec: '70',   pe: '35',   g1: { amp: '175', fuse: '160' }, g2: { amp: '220', fuse: '224' }, g3: { amp: '260', fuse: '250' } },
    { sec: '95',   pe: '50',   g1: { amp: '210', fuse: '200' }, g2: { amp: '265', fuse: '250' }, g3: { amp: '310', fuse: '300' } },
    { sec: '120',  pe: '70',   g1: { amp: '250', fuse: '250' }, g2: { amp: '310', fuse: '300' }, g3: { amp: '365', fuse: '355' } },
    { sec: '150',  pe: '70',   g1: { amp: '-',   fuse: '-'   }, g2: { amp: '355', fuse: '355' }, g3: { amp: '415', fuse: '425' } },
    { sec: '185',  pe: '95',   g1: { amp: '-',   fuse: '-'   }, g2: { amp: '405', fuse: '355' }, g3: { amp: '475', fuse: '425' } },
    { sec: '240',  pe: '120',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '480', fuse: '425' }, g3: { amp: '560', fuse: '500' } },
    { sec: '300',  pe: '150',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '555', fuse: '500' }, g3: { amp: '645', fuse: '600' } },
    { sec: '400',  pe: '185',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '-',   fuse: '-'   }, g3: { amp: '770', fuse: '710' } },
    { sec: '500',  pe: '240',  g1: { amp: '-',   fuse: '-'   }, g2: { amp: '-',   fuse: '-'   }, g3: { amp: '880', fuse: '850' } }
];

const CableAmpacityTableManager = {
    STORAGE_KEY: 'enlab_cable_ampacity_table_v1',
    _cache: null,
    _draft: null,

    normalizeSecKey(val) {
        return String(val || '').trim().replace(/\s*mm²?\s*$/i, '').replace('.', ',');
    },

    getDefaultConfig() {
        return {
            activeGroup: 3,
            rows: JSON.parse(JSON.stringify(DEFAULT_CABLE_AMPACITY_ROWS))
        };
    },

    getConfig() {
        if (this._cache) return this._cache;
        const def = this.getDefaultConfig();
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            if (!raw) {
                this._cache = def;
                return def;
            }
            const parsed = JSON.parse(raw);
            const grp = [1, 2, 3].includes(Number(parsed?.activeGroup)) ? Number(parsed.activeGroup) : 3;
            const rows = (Array.isArray(parsed?.rows) && parsed.rows.length > 0)
                ? parsed.rows.map(r => ({
                    sec: this.normalizeSecKey(r.sec),
                    pe: this.normalizeSecKey(r.pe || r.sec),
                    g1: { amp: String(r.g1?.amp ?? '-').trim() || '-', fuse: String(r.g1?.fuse ?? '-').trim() || '-' },
                    g2: { amp: String(r.g2?.amp ?? '-').trim() || '-', fuse: String(r.g2?.fuse ?? '-').trim() || '-' },
                    g3: { amp: String(r.g3?.amp ?? '-').trim() || '-', fuse: String(r.g3?.fuse ?? '-').trim() || '-' }
                })).filter(r => r.sec)
                : def.rows;
            this._cache = { activeGroup: grp, rows };
            return this._cache;
        } catch (e) {
            this._cache = def;
            return def;
        }
    },

    saveConfig(cfg) {
        const clean = {
            activeGroup: [1, 2, 3].includes(Number(cfg?.activeGroup)) ? Number(cfg.activeGroup) : 3,
            rows: Array.isArray(cfg?.rows) ? cfg.rows.map(r => ({
                sec: this.normalizeSecKey(r.sec),
                pe: this.normalizeSecKey(r.pe || r.sec),
                g1: { amp: String(r.g1?.amp ?? '-').trim() || '-', fuse: String(r.g1?.fuse ?? '-').trim() || '-' },
                g2: { amp: String(r.g2?.amp ?? '-').trim() || '-', fuse: String(r.g2?.fuse ?? '-').trim() || '-' },
                g3: { amp: String(r.g3?.amp ?? '-').trim() || '-', fuse: String(r.g3?.fuse ?? '-').trim() || '-' }
            })).filter(r => r.sec) : JSON.parse(JSON.stringify(DEFAULT_CABLE_AMPACITY_ROWS))
        };
        this._cache = clean;
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(clean));
        } catch (e) {}
        return clean;
    },

    setActiveGroup(groupNum) {
        const cfg = this.getConfig();
        cfg.activeGroup = [1, 2, 3].includes(Number(groupNum)) ? Number(groupNum) : 3;
        this.saveConfig(cfg);
        if (AppState.linyeGroupBuilder && typeof syncLinyeGroupDerivedValues === 'function') {
            syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
        }
        if (typeof renderSettingsPage === 'function' && AppState.currentRoute === 'settings') {
            renderSettingsPage();
        }
        if (typeof paintInspectionEditorUI === 'function' && AppState.currentRoute === 'editor') {
            paintInspectionEditorUI();
        }
        if (typeof showToast === 'function') {
            showToast(`Kablo akım taşıma grubu: ${cfg.activeGroup}. Grup seçildi`);
        }
    },

    resetToDefaults() {
        const def = this.getDefaultConfig();
        this.saveConfig(def);
        this._draft = JSON.parse(JSON.stringify(def));
        if (AppState.linyeGroupBuilder && typeof syncLinyeGroupDerivedValues === 'function') {
            syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
        }
        this.renderEditorModal(false);
        if (typeof renderSettingsPage === 'function' && AppState.currentRoute === 'settings') {
            renderSettingsPage();
        }
        if (typeof paintInspectionEditorUI === 'function' && AppState.currentRoute === 'editor') {
            paintInspectionEditorUI();
        }
        if (typeof showToast === 'function') {
            showToast('Kablo akım taşıma tablosu varsayılana sıfırlandı');
        }
    },

    getSections() {
        return this.getConfig().rows.map(r => r.sec);
    },

    lookup(sectionVal, groupOverride = null) {
        const key = this.normalizeSecKey(sectionVal);
        if (!key) return null;
        const cfg = this.getConfig();
        const row = cfg.rows.find(r => this.normalizeSecKey(r.sec) === key);
        if (!row) return null;
        const grp = [1, 2, 3].includes(Number(groupOverride)) ? Number(groupOverride) : cfg.activeGroup;
        const gObj = row[`g${grp}`] || row.g3 || {};
        const rawAmp = String(gObj.amp || '').trim();
        const rawFuse = String(gObj.fuse || '').trim();
        const iz = (rawAmp && rawAmp !== '-') ? rawAmp : '';
        const fuse = (rawFuse && rawFuse !== '-') ? rawFuse : '';
        return {
            sec: row.sec,
            pe: row.pe || row.sec,
            iz,
            fuse,
            group: grp,
            row
        };
    },

    renderSettingsCardHtml() {
        const cfg = this.getConfig();
        const grp = cfg.activeGroup;
        const previewSecs = ['1,5', '2,5', '4', '6', '10', '16', '25', '35', '50', '70', '95', '120'];
        const chipsHtml = previewSecs.map(s => {
            const entry = this.lookup(s, grp);
            const izVal = entry && entry.iz ? `${entry.iz}A` : '-';
            return `<span class="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-700"><strong class="text-slate-900">${s}</strong>→${izVal}</span>`;
        }).join('');

        return `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <i class="fa-solid fa-table-cells text-amber-600"></i>
                        <span>Kablo Akım Taşıma Tablosu (Iz)</span>
                    </div>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">${grp}. Grup Aktif</span>
                </div>

                <div class="space-y-1.5">
                    <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Aktif Döşeme Grubu</div>
                    <div class="grid grid-cols-3 gap-1.5">
                        ${[1, 2, 3].map(g => {
                            const active = grp === g;
                            return `
                                <button type="button" onclick="CableAmpacityTableManager.setActiveGroup(${g})"
                                    class="h-8 rounded-lg border text-xs font-bold transition active:scale-95 ${
                                        active
                                            ? 'bg-slate-900 text-white border-slate-900'
                                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">
                                    ${g}. Grup
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div class="flex items-center gap-1 flex-wrap">
                    ${chipsHtml}
                </div>

                <button type="button" onclick="CableAmpacityTableManager.openEditorModal()"
                    class="w-full py-2 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition">
                    <i class="fa-solid fa-pen-to-square text-[11px]"></i>
                    <span>Akım Taşıma Tablosunu Gör / Düzenle (${cfg.rows.length} Kesit)</span>
                </button>
            </div>
        `;
    },

    openEditorModal() {
        this._draft = JSON.parse(JSON.stringify(this.getConfig()));
        this.renderEditorModal(true);
    },

    updateDraftGroup(g) {
        if (!this._draft) return;
        this._draft.activeGroup = Number(g);
        this.renderEditorModal(false);
    },

    updateDraftCell(rowIdx, path, val) {
        if (!this._draft || !this._draft.rows[rowIdx]) return;
        const r = this._draft.rows[rowIdx];
        if (path === 'sec') r.sec = val;
        else if (path === 'pe') r.pe = val;
        else {
            const [gk, fk] = path.split('.');
            if (r[gk]) r[gk][fk] = val;
        }
    },

    addDraftRow() {
        if (!this._draft) return;
        this._draft.rows.push({
            sec: '',
            pe: '',
            g1: { amp: '-', fuse: '-' },
            g2: { amp: '-', fuse: '-' },
            g3: { amp: '-', fuse: '-' }
        });
        this.renderEditorModal(false);
    },

    removeDraftRow(rowIdx) {
        if (!this._draft || !this._draft.rows[rowIdx]) return;
        this._draft.rows.splice(rowIdx, 1);
        this.renderEditorModal(false);
    },

    saveDraftAndClose() {
        if (!this._draft) return;
        this.saveConfig(this._draft);
        this._draft = null;
        if (AppState.linyeGroupBuilder && typeof syncLinyeGroupDerivedValues === 'function') {
            syncLinyeGroupDerivedValues(AppState.linyeGroupBuilder);
        }
        if (typeof closeModal === 'function') closeModal();
        if (typeof renderSettingsPage === 'function' && AppState.currentRoute === 'settings') {
            renderSettingsPage();
        }
        if (typeof paintInspectionEditorUI === 'function' && AppState.currentRoute === 'editor') {
            paintInspectionEditorUI();
        }
        if (typeof showToast === 'function') {
            showToast('Kablo akım taşıma tablosu kaydedildi');
        }
    },

    renderEditorModal(useOpenModal = false) {
        const d = this._draft || this.getConfig();
        const ag = d.activeGroup;
        const grpHdrCls = (g) => ag === g ? 'bg-rose-600 text-white' : 'bg-slate-800 text-white';
        const grpCellBg = (g) => ag === g ? 'bg-rose-50/50' : '';

        const bodyHtml = `
            <div class="space-y-2.5 text-xs">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white">
                        ${[1, 2, 3].map(g => `
                            <button type="button" onclick="CableAmpacityTableManager.updateDraftGroup(${g})"
                                class="h-7 px-2.5 text-[11px] font-bold transition ${ag === g ? 'bg-rose-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}">
                                ${g}. Grup${ag === g ? ' ✓' : ''}
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" onclick="CableAmpacityTableManager.addDraftRow()"
                        class="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-[11px] font-bold">
                        + Kesit Ekle
                    </button>
                </div>

                <div class="overflow-x-auto border border-slate-300 rounded-xl">
                    <table class="w-full text-[10px] border-collapse min-w-[460px]">
                        <thead>
                            <tr>
                                <th rowspan="2" class="bg-slate-900 text-white px-1.5 py-1.5 border border-slate-700 text-center">Kesit<br>(mm²)</th>
                                <th colspan="2" class="${grpHdrCls(1)} px-1 py-1 border border-slate-700 text-center">1. GRUP</th>
                                <th colspan="2" class="${grpHdrCls(2)} px-1 py-1 border border-slate-700 text-center">2. GRUP</th>
                                <th colspan="2" class="${grpHdrCls(3)} px-1 py-1 border border-slate-700 text-center">3. GRUP</th>
                                <th rowspan="2" class="bg-slate-900 text-white px-1 py-1 border border-slate-700 text-center">PE</th>
                                <th rowspan="2" class="bg-slate-900 text-white px-1 py-1 border border-slate-700 text-center w-6"></th>
                            </tr>
                            <tr class="bg-slate-100 text-slate-700 font-bold">
                                <th class="px-1 py-1 border border-slate-300 text-center">Akım</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Sig.</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Akım</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Sig.</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Akım</th>
                                <th class="px-1 py-1 border border-slate-300 text-center">Sig.</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${d.rows.map((r, idx) => `
                                <tr class="bg-white">
                                    <td class="p-0.5 border border-slate-200">
                                        <input type="text" value="${escapeHtml(r.sec)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'sec', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-bold text-[10px] border border-slate-200 rounded bg-slate-50 text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(1)}">
                                        <input type="text" value="${escapeHtml(r.g1.amp)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g1.amp', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-semibold text-[10px] border border-slate-200 rounded bg-white text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(1)}">
                                        <input type="text" value="${escapeHtml(r.g1.fuse)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g1.fuse', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-white text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(2)}">
                                        <input type="text" value="${escapeHtml(r.g2.amp)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g2.amp', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-semibold text-[10px] border border-slate-200 rounded bg-white text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(2)}">
                                        <input type="text" value="${escapeHtml(r.g2.fuse)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g2.fuse', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-white text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(3)}">
                                        <input type="text" value="${escapeHtml(r.g3.amp)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g3.amp', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono font-bold text-[10px] border border-slate-200 rounded bg-white text-slate-900">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 ${grpCellBg(3)}">
                                        <input type="text" value="${escapeHtml(r.g3.fuse)}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'g3.fuse', this.value)"
                                            class="w-11 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-white text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200">
                                        <input type="text" value="${escapeHtml(r.pe || '')}" oninput="CableAmpacityTableManager.updateDraftCell(${idx}, 'pe', this.value)"
                                            class="w-10 h-6 px-1 text-center font-mono text-[10px] border border-slate-200 rounded bg-slate-50 text-slate-700">
                                    </td>
                                    <td class="p-0.5 border border-slate-200 text-center">
                                        <button type="button" onclick="CableAmpacityTableManager.removeDraftRow(${idx})" class="text-rose-500 hover:text-rose-700 font-bold px-1">×</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        const footerHtml = `
            <div class="w-full flex items-center justify-between gap-2">
                <button type="button" onclick="CableAmpacityTableManager.resetToDefaults()"
                    class="h-8 px-2.5 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[11px]">
                    Varsayılana Sıfırla
                </button>
                <div class="flex items-center gap-1.5">
                    <button type="button" onclick="closeModal()"
                        class="h-8 px-3 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">
                        İptal
                    </button>
                    <button type="button" onclick="CableAmpacityTableManager.saveDraftAndClose()"
                        class="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">
                        Kaydet
                    </button>
                </div>
            </div>
        `;

        if (useOpenModal) {
            openModal('Kablo Akım Taşıma Tablosu', bodyHtml, footerHtml);
        } else {
            const bodyEl = document.getElementById('modalBody');
            const footerEl = document.getElementById('modalFooter');
            if (bodyEl) bodyEl.innerHTML = bodyHtml;
            if (footerEl) footerEl.innerHTML = footerHtml;
        }
    }
};
window.CableAmpacityTableManager = CableAmpacityTableManager;

const STANDARD_CABLE_IZ_MAP = {
    '0,75': { pe: '0,75', iz: '16' },
    '1':    { pe: '1',    iz: '20' },
    '1,5':  { pe: '1,5',  iz: '25' },
    '1.5':  { pe: '1,5',  iz: '25' },
    '2,5':  { pe: '2,5',  iz: '34' },
    '2.5':  { pe: '2,5',  iz: '34' },
    '4':    { pe: '4',    iz: '45' },
    '6':    { pe: '6',    iz: '57' },
    '10':   { pe: '10',   iz: '78' },
    '16':   { pe: '16',   iz: '104' },
    '25':   { pe: '16',   iz: '137' },
    '35':   { pe: '16',   iz: '168' },
    '50':   { pe: '25',   iz: '210' },
    '70':   { pe: '35',   iz: '260' },
    '95':   { pe: '50',   iz: '310' },
    '120':  { pe: '70',   iz: '365' },
    '150':  { pe: '70',   iz: '415' },
    '185':  { pe: '95',   iz: '475' },
    '240':  { pe: '120',  iz: '560' },
    '300':  { pe: '150',  iz: '645' },
    '400':  { pe: '185',  iz: '770' },
    '500':  { pe: '240',  iz: '880' }
};

const QUICK_LINYE_PRESETS = [
    { label: 'B10 (1,5mm²)', curve: 'B', poles: '1', inAmp: '10', icu: '6', phase: '1,5', npen: '1,5', pe: '1,5', ib: '2,5', iz: '25', rcdI: '30', rcdT: '25' },
    { label: 'B16 (2,5mm²)', curve: 'B', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '4', iz: '34', rcdI: '30', rcdT: '25' },
    { label: 'C16 (2,5mm²)', curve: 'C', poles: '1', inAmp: '16', icu: '6', phase: '2,5', npen: '2,5', pe: '2,5', ib: '4', iz: '34', rcdI: '30', rcdT: '25' },
    { label: 'C20 (4mm²)',   curve: 'C', poles: '1', inAmp: '20', icu: '6', phase: '4',   npen: '4',   pe: '4',   ib: '5', iz: '45', rcdI: '30', rcdT: '25' },
    { label: 'C25 (4mm²)',   curve: 'C', poles: '1', inAmp: '25', icu: '6', phase: '4',   npen: '4',   pe: '4',   ib: '6,25', iz: '45', rcdI: '30', rcdT: '25' },
    { label: 'C32 (6mm²)',   curve: 'C', poles: '1', inAmp: '32', icu: '6', phase: '6',   npen: '6',   pe: '6',   ib: '8', iz: '57', rcdI: '30', rcdT: '25' },
    { label: '3P C25 (4mm²)', curve: 'C', poles: '3', inAmp: '25', icu: '6', phase: '4',  npen: '4',   pe: '4',   ib: '20', iz: '45', rcdI: '30', rcdT: '25' },
    { label: '3P C32 (6mm²)', curve: 'C', poles: '3', inAmp: '32', icu: '6', phase: '6',  npen: '6',   pe: '6',   ib: '25', iz: '57', rcdI: '30', rcdT: '25' },
    { label: '3P C40 (10mm²)', curve: 'C', poles: '3', inAmp: '40', icu: '6', phase: '10', npen: '10', pe: '10',  ib: '32', iz: '78', rcdI: '300', rcdT: '35' },
    { label: '3P C63 (16mm²)', curve: 'C', poles: '3', inAmp: '63', icu: '6', phase: '16', npen: '16', pe: '16',  ib: '50', iz: '104', rcdI: '300', rcdT: '35' },
    { label: '3P C100 (35mm²)', curve: 'C', poles: '3', inAmp: '100', icu: '36', phase: '35', npen: '35', pe: '16', ib: '80', iz: '168', rcdI: '300', rcdT: '35' }
];

function applyQuickLinyePreset(rowIndex, presetIdx) {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.topic_3_3;
    const preset = QUICK_LINYE_PRESETS[presetIdx];
    if (!rows || !rows[rowIndex] || !preset) return;
    const r = rows[rowIndex];
    const insp = AppState.currentInspection || {};
    const ampEntry = CableAmpacityTableManager.lookup(preset.phase);
    if (!String(r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').trim()) {
        r['405e297d-cea7-45ec-9c1e-6e2116cfb541'] = (insp.equipment_name || `Linye-${rowIndex + 1}`) + (rows.length > 1 ? ` - L${rowIndex + 1}` : '');
    }
    r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] = preset.curve;
    r['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] = preset.poles;
    r['bd17d9ca-3087-4406-9f16-867d10642df6'] = preset.inAmp;
    r['ee0ef618-52cb-4dd9-9361-15200dcee077'] = preset.icu;
    r['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] = preset.phase;
    r['07697e7d-212a-4c84-be0e-fd64e539b5b0'] = preset.npen;
    r['e16540f3-b6b7-486a-8f40-2722add48bb7'] = (ampEntry && ampEntry.pe) || preset.pe;
    r['16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437'] = fd.loadScheduleStatus === 'Uygun' ? preset.ib : '';
    r['d3bb692d-56ca-4b1b-b609-81198be785b0'] = (ampEntry && ampEntry.iz) || preset.iz;
    r['e42d31e0-dbc3-4e34-88c2-5e95f8e85636'] = preset.rcdI;
    r['016eca98-d8f9-4a4d-bdfd-36160d324726'] = preset.rcdT;
    r['241bf571-43dd-46d1-836d-ecdff0c7acd2'] = 'Uygun';

    if (typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
    }
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`Satır #${rowIndex + 1}: ${preset.label} değerleri otomatik dolduruldu!`);
}
window.applyQuickLinyePreset = applyQuickLinyePreset;

function applyQuickPotentialEquipotentialPreset(mode = 'standard') {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.tableRows) fd.tableRows = {};
    const insp = AppState.currentInspection || {};
    const panelName = insp.equipment_name || 'Ana Pano Topraklama Barası';
    if (mode === 'na') {
        fd.tableRows.topic_3_4 = [{
            '2f743a60-497c-41bc-84aa-a499220310a3': 'Uygulaması Yok',
            '7a977dd5-098c-4a56-a047-f1fe69cc7ed2': '-',
            '0cee7c0e-d915-4069-825a-b0984512cd08': '-',
            '4980b506-7bc6-423e-898e-6f89536754f3': '-',
            'b4af8cc0-2dad-4768-8fc3-5393757675af': '-',
            'b21fd22e-6cd7-431c-8949-b67fdc46613c': 'Uygulaması Yok'
        }];
    } else {
        fd.tableRows.topic_3_4 = [{
            '2f743a60-497c-41bc-84aa-a499220310a3': `${panelName} - Gövde / Toprak Barası`,
            '7a977dd5-098c-4a56-a047-f1fe69cc7ed2': '16',
            '0cee7c0e-d915-4069-825a-b0984512cd08': '0,08',
            '4980b506-7bc6-423e-898e-6f89536754f3': '6',
            'b4af8cc0-2dad-4768-8fc3-5393757675af': '0,12',
            'b21fd22e-6cd7-431c-8949-b67fdc46613c': 'Uygun'
        }];
    }
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(mode === 'na' ? '6.2 Potansiyel Dengeleme: Uygulaması Yok seçildi' : '6.2 Potansiyel Dengeleme standart değerlerle dolduruldu');
}
window.applyQuickPotentialEquipotentialPreset = applyQuickPotentialEquipotentialPreset;

function applyQuickFloorInsulationPreset(mode = 'standard') {
    const fd = AppState.currentFormData;
    if (!fd) return;
    if (!fd.tableRows) fd.tableRows = {};
    const insp = AppState.currentInspection || {};
    const panelName = insp.equipment_name || 'Pano Önü';
    if (mode === 'na') {
        fd.tableRows.topic_3_5 = [{
            'd0096971-113c-4f4c-ac4e-31ba59227c0b': 'Uygulaması Yok',
            '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': '-',
            '0f614ecc-406f-46b3-8d63-a759c3e119e7': '-',
            '33143091-c517-439e-b79d-6bde5d06143f': '-',
            '1114914a-a154-4859-93f9-19b22fddc098': 'Uygulaması Yok'
        }];
    } else if (mode === 'missing') {
        fd.tableRows.topic_3_5 = [{
            'd0096971-113c-4f4c-ac4e-31ba59227c0b': `${panelName} Önü`,
            '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': 'X',
            '0f614ecc-406f-46b3-8d63-a759c3e119e7': 'X',
            '33143091-c517-439e-b79d-6bde5d06143f': 'X',
            '1114914a-a154-4859-93f9-19b22fddc098': 'Uygun Değil'
        }];
        if (fd.answers) fd.answers['q_98379425-05fc-4db3-8285-c74176c9365d'] = 'Uygun Değil';
    } else {
        fd.tableRows.topic_3_5 = [{
            'd0096971-113c-4f4c-ac4e-31ba59227c0b': `${panelName} Önü`,
            '8b095f55-b0a3-41c4-b8d9-6a4f4b7c9026': '1,0',
            '0f614ecc-406f-46b3-8d63-a759c3e119e7': '1,0',
            '33143091-c517-439e-b79d-6bde5d06143f': '>50',
            '1114914a-a154-4859-93f9-19b22fddc098': 'Uygun'
        }];
    }
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(mode === 'missing' ? '6.3 Zemin İzolasyonu: Uygun Değil (X) işaretlendi' : mode === 'na' ? '6.3 Zemin İzolasyonu: Uygulaması Yok seçildi' : '6.3 Zemin İzolasyonu standart değerlerle dolduruldu');
}
window.applyQuickFloorInsulationPreset = applyQuickFloorInsulationPreset;



function renderDynamicTableTopic(area, topic, subNum, tKey) {

    const fd = AppState.currentFormData;

    if (!fd.tableRows[tKey] || !fd.tableRows[tKey].length) {

        fd.tableRows[tKey] = [createDefaultTopicRow(area, topic, 1)];

    }

    const rows = fd.tableRows[tKey];

    const isThermalSection = (area.index === 1 && topic.index === 0);

    const mgr = window.MeasuringDevicesManager || null;

    const isLockedThermal = Boolean(isThermalSection && mgr && typeof mgr.isCloudManaged === 'function' && mgr.isCloudManaged());

    const isSection64 = area.index === 3 && topic.index === 3;

    const isSection65 = area.index === 3 && topic.index === 4;

    const isSection66 = area.index === 3 && topic.index === 5;



    // Geniş ve ferah grid düzeni:
    let gridClass = 'grid-cols-1 sm:grid-cols-2 gap-3';

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    const isAccordionTable = (isSection64 || isSection65 || isSection66);
    if (isAccordionTable && AppState.expandedTableRows[tKey] === undefined) {
        // Tek boş satır varsa otomatik aç, dolu/çoklu satırlarda tümü kompakt kapalı başlasın
        const onlyEmptyRow = rows.length === 1 && !Object.values(rows[0] || {}).some(v => String(v || '').trim());
        AppState.expandedTableRows[tKey] = onlyEmptyRow ? 0 : null;
    }
    const expandedIdx = isAccordionTable ? AppState.expandedTableRows[tKey] : null;

    if (isSection64) {
        gridClass = 'grid-cols-3 sm:grid-cols-4 gap-2';
    } else if (isSection65 || isSection66) {
        gridClass = 'grid-cols-2 gap-2.5';
    } else {
        gridClass = 'grid-cols-2 gap-2';
    }

    const panelIk3ForAccordion = isSection64
        ? parseElectricalNumber(AppState.currentFormData?.answers?.[`q_${ELEC_61_GUIDS.IK3}`])
        : NaN;

    const getCompactFieldLabel = (q, fallbackLabel) => {
        if (!isSection64) return fallbackLabel;
        const t = q.question || '';
        if (t.includes('Pano/Tablo')) return 'Linye / Pano Adı';
        if (t.includes('Açma eğrisi')) return 'Eğri';
        if (t.includes('Kutup')) return 'Kutup';
        if (t.includes('Nominal akımı')) return 'In (A)';
        if (t.includes('kesme')) return 'Icu (kA)';
        if (t.includes('Faz kesiti')) return 'Faz (mm²)';
        if (t.includes('N/PEN')) return 'N/PEN';
        if (t.includes('PE Koruma')) return 'PE (mm²)';
        if (t.includes('Yük/Tasarım') || t.includes('İşletme')) return 'Ib (A)';
        if (t.includes('taşıma')) return 'Iz (A)';
        if (t.includes('IΔ') || t.includes('açma akımı')) return 'IΔ (mA)';
        if (t.includes('TΔ') || t.includes('açma süresi')) return 'TΔ (ms)';
        return fallbackLabel;
    };

    const getRowSummaryParts = (rowObj, rIdx) => {
        const lastQ = topic.questions[topic.questions.length - 1];
        const rawRes = (lastQ && lastQ.type === 'YesNo') ? String(rowObj[lastQ.guid] || '').trim() : '';

        if (isSection64) {
            const name = String(rowObj['405e297d-cea7-45ec-9c1e-6e2116cfb541'] || '').trim() || `Linye #${rIdx + 1}`;
            const curve = String(rowObj['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').trim();
            const poles = String(rowObj['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] || '').trim();
            const inA = String(rowObj['bd17d9ca-3087-4406-9f16-867d10642df6'] || '').trim();
            const phase = String(rowObj['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] || '').trim();
            const ib = String(rowObj['16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437'] || '').trim();
            const iz = String(rowObj['d3bb692d-56ca-4b1b-b609-81198be785b0'] || '').trim();

            const ev = evaluateLinyeRowStatus(rowObj, panelIk3ForAccordion);
            // Eski taslaklarda tutarsızlık varsa PDF ile eşit olması için override yoksa satır sonucunu senkronize et
            if (ev.hasAutoFail && !ev.isManualOverride && rowObj[TOPIC_3_3_RES_GUID] !== 'Uygun Değil') {
                rowObj[TOPIC_3_3_RES_GUID] = 'Uygun Değil';
            }

            const chips = [];
            if (curve || poles) chips.push(`${curve}${poles ? (curve ? ' ' : '') + poles + 'P' : ''}`);
            if (inA) chips.push(`${inA}A`);
            if (phase) chips.push(`${phase}mm²`);
            if (ib || iz) chips.push(`${ib || '-'}/${iz || '-'}A`);
            return {
                title: name,
                meta: chips.join(' · '),
                status: ev.effectiveStatus,
                coordFail: ev.hasAutoFail && !ev.isManualOverride,
                evalInfo: ev
            };
        }
        if (isSection65) {
            const name = String(rowObj['2f743a60-497c-41bc-84aa-a499220310a3'] || '').trim() || `Satır #${rIdx + 1}`;
            const sec = String(rowObj[topic.questions[1]?.guid] || '').trim();
            const cont = String(rowObj[topic.questions[2]?.guid] || '').trim();
            const meta = [sec ? `${sec}mm²` : '', cont ? `${cont}Ω` : ''].filter(Boolean).join(' · ');
            return { title: name, meta, status: rawRes, coordFail: false, evalInfo: null };
        }
        if (isSection66) {
            const name = String(rowObj['d0096971-113c-4f4c-ac4e-31ba59227c0b'] || '').trim() || `Satır #${rIdx + 1}`;
            const w = String(rowObj[topic.questions[1]?.guid] || '').trim();
            const l = String(rowObj[topic.questions[2]?.guid] || '').trim();
            const r = String(rowObj[topic.questions[3]?.guid] || '').trim();
            const meta = [(w && l) ? `${w}×${l}m` : '', r ? `${r}kΩ` : ''].filter(Boolean).join(' · ');
            return { title: name, meta, status: rawRes, coordFail: false, evalInfo: null };
        }
        const firstVal = String(rowObj[topic.questions[0]?.guid] || '').trim() || `Satır #${rIdx + 1}`;
        return { title: firstVal, meta: '', status: rawRes, coordFail: false, evalInfo: null };
    };

    const isMultiSelect = isSection64 && Boolean(AppState.linyeMultiSelectMode);
    if (!AppState.selectedLinyeRows) AppState.selectedLinyeRows = [];
    if (!AppState.expandedLinyeGroups) AppState.expandedLinyeGroups = {};

    const summaries = rows.map((rowObj, rIdx) => getRowSummaryParts(rowObj, rIdx));

    // Aynı özellikteki ardışık 3+ satırı grupla (çoklu seçim kapalıyken; farklı pano grupları karışmaz)
    const groupMap = {};
    const expandedGroupStart = {};
    const expandedGroupEnd = {};
    const expandedGroupMembers = new Set();
    const skipIndices = new Set();
    if (isSection64 && !isMultiSelect) {
        let i = 0;
        while (i < rows.length) {
            const s = summaries[i];
            const gid = String(rows[i]?._linyeGroupId || '');
            if (s.title) {
                const sig = `${gid}|||${s.title}|||${s.meta}|||${s.status}`;
                let j = i + 1;
                while (j < rows.length) {
                    const sj = summaries[j];
                    const gj = String(rows[j]?._linyeGroupId || '');
                    if (`${gj}|||${sj.title}|||${sj.meta}|||${sj.status}` === sig) j++;
                    else break;
                }
                const runLen = j - i;
                if (runLen >= 3) {
                    const gKey = `${tKey}_g_${i}_${j - 1}`;
                    const hasExpandedChild = (expandedIdx !== null && expandedIdx >= i && expandedIdx < j);
                    const grpObj = { start: i, end: j - 1, count: runLen, summary: s, gKey };
                    if (AppState.expandedLinyeGroups[gKey] || hasExpandedChild) {
                        expandedGroupStart[i] = grpObj;
                        expandedGroupEnd[j - 1] = grpObj;
                        for (let k = i; k < j; k++) expandedGroupMembers.add(k);
                    } else {
                        groupMap[i] = grpObj;
                        for (let k = i + 1; k < j; k++) skipIndices.add(k);
                    }
                }
                i = j;
            } else {
                i++;
            }
        }
    }

    const escJsArg = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');

    const rowHtmlArr = rows.map((rowObj, rIdx) => {

        if (skipIndices.has(rIdx)) return '';

        const grp = groupMap[rIdx];
        if (grp) {
            const s = grp.summary;
            const gBad = s.status === 'Uygun Değil' || s.status === 'X';
            const gOk = !gBad && (s.status === 'Uygun' || s.status === '✓');
            const gBadge = gBad
                ? `<span class="w-5 h-5 rounded-md bg-rose-100 text-rose-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✕</span>`
                : gOk
                    ? `<span class="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✓</span>`
                    : `<span class="w-5 h-5 rounded-md bg-slate-100 text-slate-500 font-bold text-[10px] inline-flex items-center justify-center shrink-0">-</span>`;
            const safeGrpTitle = escJsArg(s.title);
            return `
                <div onclick="toggleLinyeGroupExpand('${grp.gKey}', '${tKey}', ${grp.start}, ${grp.end})"
                    class="px-3 py-2.5 flex items-center gap-2 cursor-pointer hover:bg-slate-100/80 active:bg-slate-100 transition ${gBad ? 'bg-rose-50/40' : 'bg-slate-50/80'}">
                    <span class="font-mono text-[11px] font-bold text-slate-700 shrink-0 tabular-nums">#${grp.start + 1}–#${grp.end + 1}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-baseline gap-1.5 min-w-0">
                            <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(s.title)}</span>
                            <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">×${grp.count}</span>
                            ${s.meta ? `<span class="font-mono text-[10px] text-slate-600 tabular-nums truncate">${escapeHtml(s.meta)}</span>` : ''}
                        </div>
                    </div>
                    ${gBadge}
                    <button type="button" onclick="event.stopPropagation(); removeLinyeRowRange('${tKey}', ${grp.start}, ${grp.end}, '${safeGrpTitle}')"
                        class="h-6 px-1.5 rounded-md bg-white hover:bg-rose-50 active:scale-95 text-rose-600 border border-rose-200 text-[10px] font-bold inline-flex items-center justify-center shrink-0 transition"
                        title="${grp.count} satırlık grubu toplu sil">
                        <i class="fa-regular fa-trash-can text-[10px]"></i>
                    </button>
                    <i class="fa-solid fa-angles-down text-[10px] text-slate-500 shrink-0 ml-0.5" title="Grubu aç"></i>
                </div>
            `;
        }

        const expGrpStart = expandedGroupStart[rIdx];
        const expGrpEnd = expandedGroupEnd[rIdx];
        const isInExpandedGroup = expandedGroupMembers.has(rIdx);

        const expGroupHeaderHtml = expGrpStart ? `
            <div onclick="toggleLinyeGroupExpand('${expGrpStart.gKey}', '${tKey}', ${expGrpStart.start}, ${expGrpStart.end})"
                class="px-3 py-2 flex items-center gap-2 cursor-pointer bg-slate-100/80 hover:bg-slate-200/70 active:bg-slate-200/80 transition">
                <span class="font-mono text-[11px] font-bold text-slate-800 shrink-0 tabular-nums">#${expGrpStart.start + 1}–#${expGrpStart.end + 1}</span>
                <div class="min-w-0 flex-1 flex items-baseline gap-1.5">
                    <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(expGrpStart.summary.title)}</span>
                    <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0">×${expGrpStart.count}</span>
                </div>
                <button type="button" onclick="event.stopPropagation(); removeLinyeRowRange('${tKey}', ${expGrpStart.start}, ${expGrpStart.end}, '${escJsArg(expGrpStart.summary.title)}')"
                    class="h-6 px-2 rounded-md bg-white hover:bg-rose-50 active:scale-95 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                    title="${expGrpStart.count} satırlık grubu toplu sil">
                    <i class="fa-regular fa-trash-can text-[10px]"></i>
                    <span>Sil</span>
                </button>
                <span class="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 shrink-0" title="Grubu daralt">
                    <span>Daralt</span>
                    <i class="fa-solid fa-angles-up text-[10px]"></i>
                </span>
            </div>
        ` : '';

        const expGroupFooterHtml = (expGrpEnd && expGrpEnd.count >= 6) ? `
            <div onclick="toggleLinyeGroupExpand('${expGrpEnd.gKey}', '${tKey}', ${expGrpEnd.start}, ${expGrpEnd.end})"
                class="px-3 py-1.5 flex items-center justify-center gap-1.5 cursor-pointer bg-slate-50 hover:bg-slate-100 active:bg-slate-200/70 text-[11px] font-semibold text-slate-600 transition">
                <i class="fa-solid fa-angles-up text-[10px]"></i>
                <span>#${expGrpEnd.start + 1}–#${expGrpEnd.end + 1} grubunu daralt (×${expGrpEnd.count})</span>
            </div>
        ` : '';

        const summary = summaries[rIdx];
        const ev = summary.evalInfo;
        const isExpanded = !isAccordionTable || (!isMultiSelect && expandedIdx === rIdx);

        const isStatusBad = summary.status === 'Uygun Değil' || summary.status === 'X';
        const isStatusOk = !isStatusBad && (summary.status === 'Uygun' || summary.status === '✓');
        const isStatusNa = !isStatusBad && (summary.status === 'Uygulaması Yok' || summary.status === 'N');

        const overridePillHtml = (ev && ev.isManualOverride)
            ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-bold shrink-0">Elle onaylandı</span>`
            : '';

        const statusBadgeHtml = isStatusBad
            ? `<span class="w-5 h-5 rounded-md bg-rose-100 text-rose-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✕</span>`
            : isStatusOk
                ? `<span class="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 font-bold text-[10px] inline-flex items-center justify-center shrink-0">✓</span>`
                : isStatusNa
                    ? `<span class="w-5 h-5 rounded-md bg-slate-200 text-slate-600 font-bold text-[10px] inline-flex items-center justify-center shrink-0">N</span>`
                    : `<span class="w-5 h-5 rounded-md bg-slate-100 text-slate-400 font-bold text-[10px] inline-flex items-center justify-center shrink-0">-</span>`;

        // KAPALI KOMPAKT SATIR (~44px): Yüzlerce linye tek bakışta taranır, dokununca sadece bu açılır!
        if (isAccordionTable && !isExpanded) {
            const isChecked = isMultiSelect && AppState.selectedLinyeRows.includes(rIdx);
            const standaloneCardCls = !isSection64
                ? 'rounded-xl border border-slate-300 shadow-xs'
                : (isInExpandedGroup ? 'border-l-2 border-slate-300' : '');
            return `
                ${expGroupHeaderHtml}
                <div onclick="${isMultiSelect ? `toggleLinyeRowSelect(${rIdx})` : `toggleTopicTableRowExpand('${tKey}', ${rIdx})`}"
                    class="px-3 py-2.5 flex items-center gap-2 cursor-pointer hover:bg-slate-50 active:bg-slate-100 transition ${standaloneCardCls} ${isChecked ? 'bg-sky-50/70' : (isStatusBad ? 'bg-rose-50/40' : 'bg-white')}">
                    ${isMultiSelect ? `
                        <input type="checkbox" ${isChecked ? 'checked' : ''} onclick="event.stopPropagation(); toggleLinyeRowSelect(${rIdx});"
                            class="w-4 h-4 rounded border-slate-400 accent-slate-900 shrink-0">
                    ` : ''}
                    <span class="${!isSection64 ? 'px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-700 font-mono text-[10px] font-bold shrink-0 tabular-nums' : 'font-mono text-[11px] font-semibold text-slate-500 w-7 shrink-0 tabular-nums'}">#${rIdx + 1}</span>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-baseline gap-1.5 min-w-0">
                            <span class="font-semibold text-xs ${isStatusBad ? 'text-rose-900' : 'text-slate-900'} truncate">${escapeHtml(summary.title)}</span>
                            ${summary.meta ? `<span class="font-mono text-[10px] text-slate-600 tabular-nums truncate">${escapeHtml(summary.meta)}</span>` : ''}
                        </div>
                    </div>
                    ${overridePillHtml}
                    ${statusBadgeHtml}
                    ${isMultiSelect ? '' : `<i class="fa-solid fa-chevron-down text-[10px] text-slate-500 shrink-0 ml-0.5"></i>`}
                </div>
                ${expGroupFooterHtml}
            `;
        }

        const linyeQuickPresetBar = isSection64 ? `
            <div class="relative">
                <div class="flex items-center gap-1 overflow-x-auto py-0.5 pr-8 no-scrollbar">
                    ${QUICK_LINYE_PRESETS.map((pr, pIdx) => {
                        const isPresetActive = (
                            String(rowObj['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').trim() === pr.curve &&
                            String(rowObj['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] || '').trim() === pr.poles &&
                            String(rowObj['bd17d9ca-3087-4406-9f16-867d10642df6'] || '').trim() === pr.inAmp &&
                            String(rowObj['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] || '').trim() === pr.phase
                        );
                        return `
                            <button type="button" onclick="applyQuickLinyePreset(${rIdx}, ${pIdx})"
                                class="h-7 px-2.5 rounded-md active:scale-95 font-mono font-semibold text-[11px] border shrink-0 transition ${
                                    isPresetActive
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                                }">
                                ${pr.label}
                            </button>
                        `;
                    }).join('')}
                </div>
                <div class="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent"></div>
            </div>
        ` : '';

        const fieldsHtml = topic.questions.map((q, qIdx) => {

            const cellVal = rowObj[q.guid] ?? '';

            const labelText = getCompactFieldLabel(q, getShortTopicQuestionLabel(area.index, topic.index, q.question));

            if (q.type === 'YesNo') {

                const effectiveForBtns = isSection64 ? summary.status : cellVal;
                const rowStatusBtns = [
                    { v: 'Uygun', match: ['Uygun', '✓'], lbl: '✓ Uygun', activeCls: 'bg-emerald-600 text-white' },
                    { v: 'Uygun Değil', match: ['Uygun Değil', 'X'], lbl: '✕ Uygun Değil', activeCls: 'bg-rose-600 text-white' },
                    { v: 'Uygulaması Yok', match: ['Uygulaması Yok', 'N'], lbl: 'N Uyg. Yok', activeCls: 'bg-slate-700 text-white' }
                ].map(b => {
                    const isSel = b.match.includes(effectiveForBtns);
                    return `
                        <button type="button"
                            onclick="handleTopicTableCell('${tKey}', ${rIdx}, '${q.guid}', '${b.v}'); paintInspectionEditorUI();"
                            class="flex-1 h-9 px-2 text-[11px] font-bold text-center transition ${
                                isSel ? b.activeCls : 'bg-white hover:bg-slate-50 text-slate-700'
                            }">
                            ${b.lbl}
                        </button>
                    `;
                }).join('');

                const autoFailReasonHtml = (ev && (ev.violations.length > 0 || ev.xCols.length > 0)) ? `
                    <div class="mb-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-start gap-1.5 ${
                        ev.isManualOverride
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                    }">
                        <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0 ${ev.isManualOverride ? 'text-amber-600' : 'text-rose-600'}"></i>
                        <div class="min-w-0 flex-1 leading-snug">
                            ${ev.violations.length > 0 ? `<span>Koordinasyon ihlali: ${escapeHtml(ev.violations.join(' · '))}</span>` : ''}
                            ${ev.xCols.length > 0 ? `<span class="block">Uygunsuz (X): ${escapeHtml(ev.xCols.join(', '))}</span>` : ''}
                            ${ev.isManualOverride ? `<span class="block text-[10px] font-medium text-amber-800 mt-0.5">Kullanıcı tarafından elle onaylandı.</span>` : ''}
                        </div>
                    </div>
                ` : '';

                return `
                    <div class="col-span-full pt-2 mt-0.5 border-t border-slate-200">
                        ${autoFailReasonHtml}
                        <div class="flex rounded-lg border-[1.5px] border-slate-400/80 overflow-hidden divide-x divide-slate-300 bg-white">
                            ${rowStatusBtns}
                        </div>
                    </div>
                `;

            }

            const spanClass = (qIdx === 0) ? 'col-span-full' : '';
            const isXTableCell = (tKey === 'topic_3_3' || tKey === 'topic_3_4' || tKey === 'topic_3_5') && (isElectricalMarkedX(cellVal) || (ev && ev.badGuids.has(q.guid)));
            const cellCls = isLockedThermal
                ? 'border-slate-300 bg-slate-100 text-slate-600 font-medium'
                : isXTableCell
                    ? 'border-rose-500 bg-rose-50/70 text-rose-800 font-bold'
                    : 'border-slate-400/90 bg-white font-semibold text-slate-900 focus:border-slate-900';

            const fieldBoxCls = isSection64
                ? 'p-1.5 rounded-lg bg-slate-50/90 border border-slate-200/90'
                : 'p-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-col justify-between';
            const fieldLabelCls = isSection64
                ? 'block text-[10.5px] font-bold text-slate-800 mb-1 leading-tight truncate'
                : 'block text-[11px] font-bold text-slate-800 mb-1.5 leading-snug';
            const inputHeightCls = isSection64 ? 'h-8' : 'h-9';

            return `

                <div class="${spanClass} ${fieldBoxCls}">

                    <label class="${fieldLabelCls}">${labelText}</label>

                    <input type="text" data-table-cell="${tKey}_${rIdx}_${q.guid}" value="${String(cellVal).replace(/"/g, '&quot;')}" ${isLockedThermal ? 'readonly' : ''}

                        oninput="handleTopicTableCell('${tKey}', ${rIdx}, '${q.guid}', this.value)"

                        class="w-full ${inputHeightCls} border-[1.5px] rounded-md px-2 text-xs ${qIdx > 0 ? 'font-mono tabular-nums' : ''} ${cellCls} focus:outline-none">

                </div>

            `;

        }).join('');

        if (isAccordionTable) {
            const hasNextRow = (rIdx + 1 < rows.length);
            const expandedWrapCls = !isSection64
                ? 'rounded-xl border-[1.5px] border-slate-400 bg-white shadow-sm overflow-hidden'
                : `bg-white border-y border-slate-300 first:border-t-0 ${isInExpandedGroup ? 'border-l-2 border-l-slate-400' : ''}`;
            return `
                ${expGroupHeaderHtml}
                <div class="${expandedWrapCls}">
                    <div onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx})"
                        class="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer border-b border-slate-300 bg-slate-100">
                        <div class="flex items-center gap-1.5 min-w-0 flex-1">
                            <span class="px-1.5 py-0.5 rounded bg-slate-900 text-white font-mono text-[10px] font-bold shrink-0 tabular-nums">#${rIdx + 1}</span>
                            <span class="font-bold text-xs text-slate-900 truncate">${escapeHtml(summary.title)}</span>
                            ${overridePillHtml}
                            ${statusBadgeHtml}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                            <button type="button" onclick="duplicateSpecificTopicRow('${tKey}', ${rIdx})" class="h-7 px-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-md text-[10px] font-semibold flex items-center gap-1">
                                <i class="fa-regular fa-copy text-[10px]"></i>
                                <span>Kopyala</span>
                            </button>
                            ${isSection64 ? `
                                <button type="button" onclick="openMultiplyLinyeRowModal('${tKey}', ${rIdx})" title="Bu satırı birden fazla çoğalt" class="h-7 px-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-md text-[10px] font-semibold">
                                    ×N
                                </button>
                            ` : ''}
                            <span class="w-px h-4 bg-slate-300 mx-0.5"></span>
                            <button type="button" onclick="removeTopicTableRow('${tKey}', ${rIdx})" title="Satırı sil (geri alınabilir)" class="h-7 px-2 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 rounded-md text-[10px] font-semibold">
                                Sil
                            </button>
                            <button type="button" onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx})" aria-label="Daralt" class="h-7 w-7 flex items-center justify-center text-slate-600 hover:text-slate-900">
                                <i class="fa-solid fa-chevron-up text-[10px]"></i>
                            </button>
                        </div>
                    </div>
                    <div class="p-2.5 bg-white space-y-2.5">
                        ${linyeQuickPresetBar}
                        <div class="grid ${gridClass}">
                            ${fieldsHtml}
                        </div>
                        ${hasNextRow ? `
                            <div class="flex justify-end pt-0.5">
                                <button type="button" onclick="toggleTopicTableRowExpand('${tKey}', ${rIdx + 1})"
                                    class="h-7 px-2.5 rounded-md bg-slate-100 hover:bg-slate-200/70 text-slate-800 border border-slate-300 text-[11px] font-semibold flex items-center gap-1 transition">
                                    <span>Sonraki (#${rIdx + 2})</span>
                                    <i class="fa-solid fa-arrow-right text-[10px]"></i>
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </div>
                ${expGroupFooterHtml}
            `;
        }

        return `

            <div class="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">

                <div class="flex items-center justify-between border-b border-slate-200 pb-1.5 gap-2">

                    <span class="font-bold text-xs text-slate-800">Satır #${rIdx + 1}</span>

                    <div class="flex items-center gap-1">

                        <button onclick="duplicateSpecificTopicRow('${tKey}', ${rIdx})" class="h-6 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-md text-[10px] font-semibold">
                            Kopyala
                        </button>

                        <button onclick="removeTopicTableRow('${tKey}', ${rIdx})" class="h-6 px-2 bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 rounded-md text-[10px] font-semibold">
                            Sil
                        </button>

                    </div>

                </div>

                <div class="grid ${gridClass}">

                    ${fieldsHtml}

                </div>

            </div>

        `;

    });

    let cardsHtml = '';
    if (isSection64) {
        const blocks = [];
        let i = 0;
        while (i < rows.length) {
            const gid = String(rows[i]?._linyeGroupId || '').trim();
            if (gid) {
                let j = i + 1;
                while (j < rows.length && String(rows[j]?._linyeGroupId || '').trim() === gid) j++;
                const runLen = j - i;
                if (runLen >= 2) {
                    const fullIdentical = (!isMultiSelect) && (
                        (groupMap[i] && groupMap[i].end === j - 1) ||
                        (expandedGroupStart[i] && expandedGroupStart[i].end === j - 1)
                    );
                    if (fullIdentical) {
                        blocks.push({ type: 'identicalGroup', start: i, end: j - 1 });
                    } else {
                        const gName = String(rows[i]?._linyeGroupName || '').trim() || 'Grup';
                        blocks.push({ type: 'panelGroup', start: i, end: j - 1, name: gName, count: runLen });
                    }
                    i = j;
                    continue;
                }
            }
            if (!isMultiSelect && (groupMap[i] || expandedGroupStart[i])) {
                const grpObj = groupMap[i] || expandedGroupStart[i];
                blocks.push({ type: 'identicalGroup', start: grpObj.start, end: grpObj.end });
                i = grpObj.end + 1;
                continue;
            }
            const lastBlk = blocks[blocks.length - 1];
            if (lastBlk && lastBlk.type === 'singles') {
                lastBlk.indices.push(i);
            } else {
                blocks.push({ type: 'singles', indices: [i] });
            }
            i++;
        }

        cardsHtml = blocks.map(blk => {
            if (blk.type === 'panelGroup') {
                const innerHtml = [];
                for (let k = blk.start; k <= blk.end; k++) {
                    if (rowHtmlArr[k]) innerHtml.push(rowHtmlArr[k]);
                }
                const safeGrpName = escJsArg(blk.name);
                let allSelectedInRange = isMultiSelect;
                if (isMultiSelect) {
                    for (let k = blk.start; k <= blk.end; k++) {
                        if (!AppState.selectedLinyeRows.includes(k)) {
                            allSelectedInRange = false;
                            break;
                        }
                    }
                }
                return `
                    <div class="rounded-xl border border-slate-300 border-l-4 border-l-sky-600 bg-white overflow-hidden">
                        <div class="px-3 py-1.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2">
                            <div class="flex items-center gap-1.5 min-w-0">
                                <span class="font-bold text-[11px] text-slate-900 uppercase tracking-wide truncate">${escapeHtml(blk.name)}</span>
                                <span class="px-1.5 py-0.5 rounded bg-white border border-slate-300 font-mono text-[10px] font-bold text-slate-700 tabular-nums shrink-0">#${blk.start + 1}–#${blk.end + 1} · ${blk.count}</span>
                            </div>
                            ${isMultiSelect ? `
                                <button type="button" onclick="toggleLinyeRowRangeSelect(${blk.start}, ${blk.end})"
                                    class="h-6 px-2 rounded-md border text-[10px] font-bold shrink-0 transition ${
                                        allSelectedInRange
                                            ? 'bg-sky-600 text-white border-sky-600'
                                            : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                                    }">
                                    ${allSelectedInRange ? 'Seçimi Kaldır' : 'Grubu Seç'}
                                </button>
                            ` : `
                                <button type="button" onclick="removeLinyeRowRange('${tKey}', ${blk.start}, ${blk.end}, '${safeGrpName}')"
                                    class="h-6 px-2 rounded-md bg-white hover:bg-rose-50 active:scale-95 text-rose-700 border border-rose-200 text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                                    title="Bu grubu toplu sil">
                                    <i class="fa-regular fa-trash-can text-[10px]"></i>
                                    <span>Grubu Sil</span>
                                </button>
                            `}
                        </div>
                        <div class="divide-y divide-slate-200">
                            ${innerHtml.join('')}
                        </div>
                    </div>
                `;
            }
            if (blk.type === 'identicalGroup') {
                const innerHtml = [];
                for (let k = blk.start; k <= blk.end; k++) {
                    if (rowHtmlArr[k]) innerHtml.push(rowHtmlArr[k]);
                }
                return `
                    <div class="rounded-xl border border-slate-300 border-l-4 border-l-sky-600 bg-white overflow-hidden divide-y divide-slate-200">
                        ${innerHtml.join('')}
                    </div>
                `;
            }
            const innerHtml = blk.indices.map(idx => rowHtmlArr[idx]).filter(Boolean);
            return `
                <div class="rounded-xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-200">
                    ${innerHtml.join('')}
                </div>
            `;
        }).join('');
    } else {
        cardsHtml = rowHtmlArr.join('');
    }



    let thermalToolbarHtml = '';
    let showBodyRows = true;
    if (isThermalSection) {
        const firstGuid = topic.questions?.[0]?.guid;
        const serialGuid = topic.questions?.[1]?.guid;
        const firstVal = String((rows[0] && firstGuid && rows[0][firstGuid]) || '').trim();
        const serialVal = String((rows[0] && serialGuid && rows[0][serialGuid]) || '').trim();
        const isNotApp = firstVal.includes('Uygulaması Yok');
        const hasThermalSelected = Boolean(firstVal);
        showBodyRows = !hasThermalSelected || Boolean(AppState.showThermalManualDetail);

        const activeLabelHtml = isNotApp
            ? `<span class="text-xs font-medium text-slate-500">Uygulaması Yok</span>`
            : firstVal
                ? `<span class="text-xs font-semibold text-slate-900 truncate">${escapeHtml(firstVal)}${serialVal ? ` <span class="font-mono text-[11px] font-normal text-slate-500">(${escapeHtml(serialVal)})</span>` : ''}</span>`
                : `<span class="text-xs font-medium text-amber-700">Termal kamera seçilmedi</span>`;

        thermalToolbarHtml = `
            <div class="px-3 py-2 bg-white ${showBodyRows ? 'border-b border-slate-100' : ''} flex items-center justify-between gap-2 flex-wrap">
                <div onclick="toggleThermalManualDetail()" class="flex items-center gap-1.5 min-w-0 cursor-pointer flex-1">
                    ${activeLabelHtml}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button type="button" onclick="toggleThermalManualDetail()"
                        class="h-7 px-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-semibold rounded-md text-[10px] transition">
                        ${showBodyRows ? 'Gizle' : 'Detay'}
                    </button>
                    ${mgr ? `
                        <button type="button" onclick="openReportThermalSwapModal()"
                            class="h-7 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold rounded-md text-[10px] transition">
                            Değiştir
                        </button>
                    ` : ''}
                    <button type="button" onclick="setThermalCameraNotApplicable('${tKey}')"
                        class="h-7 px-2 border font-semibold rounded-md text-[10px] transition ${
                            isNotApp
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'
                        }">
                        Uyg. Yok
                    </button>
                </div>
            </div>
        `;
    }

    const displayHeaderTitle = isSection64
        ? `Linye Ölçüm ve Test Tablosu (${rows.length})`
        : topic.name;

    const sec65FirstRes = isSection65 && rows[0] ? (rows[0]['b21fd22e-6cd7-431c-8949-b67fdc46613c'] || '') : '';
    const sec65FirstName = isSection65 && rows[0] ? (rows[0]['2f743a60-497c-41bc-84aa-a499220310a3'] || '') : '';
    const isSec65StandardActive = isSection65 && sec65FirstRes === 'Uygun' && Boolean(sec65FirstName.trim());
    const isSec65NaActive = isSection65 && sec65FirstRes === 'Uygulaması Yok';

    const sec66FirstRes = isSection66 && rows[0] ? (rows[0]['1114914a-a154-4859-93f9-19b22fddc098'] || '') : '';
    const sec66FirstName = isSection66 && rows[0] ? (rows[0]['d0096971-113c-4f4c-ac4e-31ba59227c0b'] || '') : '';
    const isSec66StandardActive = isSection66 && sec66FirstRes === 'Uygun' && Boolean(sec66FirstName.trim());
    const isSec66MissingActive = isSection66 && sec66FirstRes === 'Uygun Değil';
    const isSec66NaActive = isSection66 && sec66FirstRes === 'Uygulaması Yok';

    const quickTableActionBtns = isSection65 ? `
        <button type="button" onclick="applyQuickPotentialEquipotentialPreset('standard')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec65StandardActive ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'}">Standart</button>
        <button type="button" onclick="applyQuickPotentialEquipotentialPreset('na')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec65NaActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'}">Uyg. Yok</button>
    ` : isSection66 ? `
        <button type="button" onclick="applyQuickFloorInsulationPreset('standard')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec66StandardActive ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'}">Standart</button>
        <button type="button" onclick="applyQuickFloorInsulationPreset('missing')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec66MissingActive ? 'bg-rose-600 text-white border-rose-600' : 'bg-white hover:bg-rose-50 text-rose-700 border-rose-200'}">Halı Yok</button>
        <button type="button" onclick="applyQuickFloorInsulationPreset('na')" class="h-7 px-2 border font-semibold rounded-md text-[10px] shrink-0 transition ${isSec66NaActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200'}">Uyg. Yok</button>
    ` : '';

    const selectedCount = isMultiSelect ? AppState.selectedLinyeRows.length : 0;
    const bulkToolbarHtml = isMultiSelect ? `
        <div class="px-3 py-2 bg-sky-50 border-b border-sky-200 flex items-center justify-between gap-2 flex-wrap">
            <span class="text-xs font-bold text-slate-900">${selectedCount} satır seçili</span>
            <div class="flex items-center gap-1.5 flex-wrap">
                <button type="button" onclick="selectAllLinyeRows('${tKey}')" class="h-7 px-2 rounded-md bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold">Tümü</button>
                <button type="button" onclick="openBulkEditLinyeModal('${tKey}')" ${selectedCount === 0 ? 'disabled' : ''}
                    class="h-7 px-2.5 rounded-md bg-slate-900 text-white text-[11px] font-semibold disabled:opacity-40">Toplu Düzenle</button>
                <button type="button" onclick="bulkDeleteSelectedLinyeRows('${tKey}')" ${selectedCount === 0 ? 'disabled' : ''}
                    class="h-7 px-2.5 rounded-md bg-rose-600 text-white text-[11px] font-semibold disabled:opacity-40">Toplu Sil</button>
                <button type="button" onclick="toggleLinyeMultiSelectMode()" class="h-7 px-2 rounded-md bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold">Bitti</button>
            </div>
        </div>
    ` : '';

    const loadSchedStatus = isSection64 ? String(fd.loadScheduleStatus || '').trim() : '';
    const ampGrpNum = isSection64 ? CableAmpacityTableManager.getConfig().activeGroup : 3;
    const loadScheduleBarHtml = isSection64 ? `
        <div class="px-3 py-2 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap ${
            loadSchedStatus === 'Uygun Değil'
                ? 'bg-rose-50/70'
                : !loadSchedStatus
                    ? 'bg-amber-50/60'
                    : 'bg-slate-50/80'
        }">
            <div class="flex items-center gap-1.5 min-w-0">
                <span class="text-[11px] font-bold text-slate-800">Yükleme Cetveli</span>
                <button type="button" onclick="CableAmpacityTableManager.openEditorModal()"
                    class="h-6 px-2 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 font-mono text-[10px] font-semibold shrink-0 transition"
                    title="Kablo akım taşıma tablosunu aç">
                    ${ampGrpNum}. Grup Iz
                </button>
            </div>
            <div class="inline-flex rounded-lg border border-slate-300 overflow-hidden divide-x divide-slate-200 bg-white shrink-0">
                <button type="button" onclick="setElectricalLoadScheduleStatus('Uygun')"
                    class="h-7 px-2.5 text-[11px] font-bold transition ${
                        loadSchedStatus === 'Uygun'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                    }">✓ Uygun</button>
                <button type="button" onclick="setElectricalLoadScheduleStatus('Uygun Değil')"
                    class="h-7 px-2.5 text-[11px] font-bold transition ${
                        loadSchedStatus === 'Uygun Değil'
                            ? 'bg-rose-600 text-white'
                            : 'bg-white hover:bg-slate-50 text-slate-700'
                    }">✕ Uygun Değil</button>
            </div>
        </div>
    ` : '';

    return `

        <div class="${isAccordionTable ? 'bg-white border-y border-slate-300 first:border-t-0 last:border-b-0' : 'border border-slate-300/90 rounded-xl overflow-hidden bg-white'}">

            <div class="px-3 py-2.5 bg-slate-200/80 border-b border-slate-300 flex items-center justify-between gap-2 flex-wrap">

                <div class="font-bold text-xs text-slate-900 uppercase tracking-wide leading-snug flex-1 min-w-[140px] flex items-center gap-1.5">
                    <span class="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-900 font-mono text-[10px] font-bold leading-none shrink-0">${subNum}</span>
                    <span>${displayHeaderTitle}</span>
                </div>

                <div class="flex items-center gap-1 flex-wrap">
                    ${quickTableActionBtns}
                    ${isSection64 && rows.length > 1 ? `
                        <button type="button" onclick="toggleLinyeMultiSelectMode()"
                            class="h-7 px-2.5 border font-semibold rounded-md text-[11px] shrink-0 transition ${
                                isMultiSelect ? 'bg-sky-600 text-white border-sky-600' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                            }">
                            ${isMultiSelect ? 'Seçim Açık' : 'Seç'}
                        </button>
                    ` : ''}
                    ${isSection64 ? `
                        <button type="button" onclick="openLinyeGroupBuilderModal('${tKey}')"
                            class="h-7 px-2.5 bg-white hover:bg-slate-100 active:scale-95 text-slate-900 border border-slate-300 font-semibold rounded-md text-[11px] shrink-0 transition inline-flex items-center gap-1"
                            title="Şalter + KAKR + Sigorta seti oluştur">
                            <i class="fa-solid fa-layer-group text-[10px]"></i>
                            <span>+ Grup</span>
                        </button>
                    ` : ''}
                    ${isLockedThermal || isThermalSection ? '' : `
                        <button type="button" onclick="addTopicTableRow('${tKey}', ${area.index}, ${topic.index})" class="h-7 px-2.5 bg-slate-900 hover:bg-slate-800 active:scale-95 text-white font-semibold rounded-md text-[11px] shrink-0 transition">
                            + Ekle
                        </button>
                    `}
                </div>

            </div>

            ${loadScheduleBarHtml}
            ${bulkToolbarHtml}
            ${thermalToolbarHtml}

            ${!showBodyRows ? '' : isSection64 ? `
                <div class="p-2.5 bg-slate-200/70 space-y-3">
                    ${cardsHtml}
                </div>
            ` : isAccordionTable ? `
                <div class="p-2.5 bg-slate-200/70 space-y-2.5">
                    ${cardsHtml}
                </div>
            ` : `
                <div class="p-2.5 space-y-2">
                    ${cardsHtml}
                </div>
            `}

        </div>

    `;

}

function toggleTopicTableRowExpand(tKey, rowIndex) {
    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = (AppState.expandedTableRows[tKey] === rowIndex) ? null : rowIndex;
    paintInspectionEditorUI();
}
window.toggleTopicTableRowExpand = toggleTopicTableRowExpand;

function toggleLinyeGroupExpand(groupKey, tKey, startIdx, endIdx) {
    if (!AppState.expandedLinyeGroups) AppState.expandedLinyeGroups = {};
    const expRow = (tKey && AppState.expandedTableRows) ? AppState.expandedTableRows[tKey] : null;
    const hasExpandedChild = (
        typeof startIdx === 'number' &&
        typeof endIdx === 'number' &&
        expRow !== null &&
        expRow !== undefined &&
        expRow >= startIdx &&
        expRow <= endIdx
    );
    const isCurrentlyOpen = Boolean(AppState.expandedLinyeGroups[groupKey]) || hasExpandedChild;
    if (isCurrentlyOpen) {
        delete AppState.expandedLinyeGroups[groupKey];
        if (hasExpandedChild) {
            AppState.expandedTableRows[tKey] = null;
        }
    } else {
        AppState.expandedLinyeGroups[groupKey] = true;
    }
    paintInspectionEditorUI();
}
window.toggleLinyeGroupExpand = toggleLinyeGroupExpand;

function toggleLinyeMultiSelectMode() {
    AppState.linyeMultiSelectMode = !AppState.linyeMultiSelectMode;
    AppState.selectedLinyeRows = [];
    paintInspectionEditorUI();
}
window.toggleLinyeMultiSelectMode = toggleLinyeMultiSelectMode;

function toggleLinyeRowSelect(rowIndex) {
    if (!AppState.selectedLinyeRows) AppState.selectedLinyeRows = [];
    const pos = AppState.selectedLinyeRows.indexOf(rowIndex);
    if (pos >= 0) AppState.selectedLinyeRows.splice(pos, 1);
    else AppState.selectedLinyeRows.push(rowIndex);
    paintInspectionEditorUI();
}
window.toggleLinyeRowSelect = toggleLinyeRowSelect;

function selectAllLinyeRows(tKey) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    if ((AppState.selectedLinyeRows || []).length === rows.length) {
        AppState.selectedLinyeRows = [];
    } else {
        AppState.selectedLinyeRows = rows.map((_, idx) => idx);
    }
    paintInspectionEditorUI();
}
window.selectAllLinyeRows = selectAllLinyeRows;

function openMultiplyLinyeRowModal(tKey, rowIndex) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const src = rows[rowIndex];
    if (!src) return;
    const baseName = String(src[TOPIC_3_3_NAME_GUID] || '').trim() || `Linye #${rowIndex + 1}`;
    openModal(
        'Satırı Çoklu Çoğalt (×N)',
        `<div class="space-y-3 text-xs text-slate-700">
            <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-900">Kaynak: #${rowIndex + 1} ${escapeHtml(baseName)}</div>
            <div>
                <label class="block text-[11px] font-semibold text-slate-700 mb-1">Kaç adet eklensin? (1–50)</label>
                <input id="multiplyLinyeCountInput" type="number" min="1" max="50" value="5"
                    class="w-full h-9 border border-slate-300 rounded-lg px-2.5 text-sm font-bold text-slate-900">
            </div>
            <label class="flex items-center gap-2 cursor-pointer">
                <input id="multiplyLinyeAutoNum" type="checkbox" checked class="w-4 h-4 accent-slate-900">
                <span>İsimleri otomatik numaralandır (örn. ${escapeHtml(baseName)} 2, 3…)</span>
            </label>
        </div>`,
        `<button type="button" onclick="closeModal()" class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">İptal</button>
         <button type="button" onclick="executeMultiplyLinyeRow('${tKey}', ${rowIndex})" class="px-3 py-2 rounded-lg bg-slate-900 text-white font-bold text-xs">Çoğalt</button>`
    );
}
window.openMultiplyLinyeRowModal = openMultiplyLinyeRowModal;

function executeMultiplyLinyeRow(tKey, rowIndex) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const src = rows[rowIndex];
    if (!src) return;
    const countRaw = parseInt(document.getElementById('multiplyLinyeCountInput')?.value || '1', 10);
    const count = Math.max(1, Math.min(50, isNaN(countRaw) ? 1 : countRaw));
    const autoNum = Boolean(document.getElementById('multiplyLinyeAutoNum')?.checked);
    const baseName = String(src[TOPIC_3_3_NAME_GUID] || '').trim().replace(/\s+\d+$/, '');
    const insertAt = rowIndex + 1;
    const clones = [];
    for (let i = 0; i < count; i++) {
        const copy = JSON.parse(JSON.stringify(src));
        if (autoNum && baseName) {
            copy[TOPIC_3_3_NAME_GUID] = `${baseName} ${i + 2}`;
        }
        clones.push(copy);
    }
    rows.splice(insertAt, 0, ...clones);
    AppState.currentFormData.tableRows[tKey] = rows;
    closeModal();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${count} adet satır eklendi`, 'success', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey].splice(insertAt, count);
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Çoğaltma geri alındı');
        }
    });
}
window.executeMultiplyLinyeRow = executeMultiplyLinyeRow;

function openBulkEditLinyeModal(tKey) {
    const sel = AppState.selectedLinyeRows || [];
    if (!sel.length) return;
    openModal(
        `Toplu Linye Düzenle (${sel.length} satır)`,
        `<div class="space-y-2.5 text-xs text-slate-700">
            <p class="text-[11px] text-slate-600">Yalnızca doldurduğunuz alanlar seçili ${sel.length} satıra uygulanır.</p>
            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">Eğri</label>
                    <input id="bulkLinyeCurve" type="text" placeholder="Örn: C, B, Tmş" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs">
                </div>
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">In (A)</label>
                    <input id="bulkLinyeIn" type="text" placeholder="Örn: 16" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs">
                </div>
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">Faz Kesiti (mm²)</label>
                    <input id="bulkLinyePhase" type="text" placeholder="Örn: 2,5" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs">
                </div>
                <div>
                    <label class="block text-[11px] font-semibold text-slate-700 mb-0.5">Durum</label>
                    <select id="bulkLinyeStatus" class="w-full h-8 border border-slate-300 rounded-lg px-2 text-xs bg-white">
                        <option value="">Değiştirme</option>
                        <option value="Uygun">✓ Uygun</option>
                        <option value="Uygun Değil">✕ Uygun Değil</option>
                        <option value="Uygulaması Yok">N Uyg. Yok</option>
                    </select>
                </div>
            </div>
        </div>`,
        `<button type="button" onclick="closeModal()" class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">İptal</button>
         <button type="button" onclick="applyBulkEditLinye('${tKey}')" class="px-3 py-2 rounded-lg bg-slate-900 text-white font-bold text-xs">Uygula</button>`
    );
}
window.openBulkEditLinyeModal = openBulkEditLinyeModal;

function applyBulkEditLinye(tKey) {
    const rows = AppState.currentFormData?.tableRows?.[tKey] || [];
    const sel = AppState.selectedLinyeRows || [];
    if (!sel.length) return;
    const curve = String(document.getElementById('bulkLinyeCurve')?.value || '').trim();
    const inVal = String(document.getElementById('bulkLinyeIn')?.value || '').trim();
    const phase = String(document.getElementById('bulkLinyePhase')?.value || '').trim();
    const status = String(document.getElementById('bulkLinyeStatus')?.value || '').trim();
    const backup = JSON.parse(JSON.stringify(rows));

    sel.forEach(idx => {
        const r = rows[idx];
        if (!r) return;
        if (curve) r['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] = curve;
        if (inVal) r['bd17d9ca-3087-4406-9f16-867d10642df6'] = inVal;
        if (phase) r['8e43f81a-34b3-4c8e-9baf-e4161f5ba11e'] = phase;
        if (status) r[TOPIC_3_3_RES_GUID] = status;
    });
    closeModal();
    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${sel.length} satır güncellendi`, 'success', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey] = backup;
            if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Toplu düzenleme geri alındı');
        }
    });
}
window.applyBulkEditLinye = applyBulkEditLinye;

function createFallbackLinyeEmptyRow(tKey) {
    const tpl = AppState.electricalTemplate;
    if (tKey === 'topic_3_3') {
        const area = tpl?.areas?.[3];
        const topic = area?.topics?.[3];
        if (topic) return createDefaultTopicRow(area, topic, 1);
    }
    return {};
}

function bulkDeleteSelectedLinyeRows(tKey) {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.[tKey] || [];
    const sel = [...new Set(AppState.selectedLinyeRows || [])].sort((a, b) => b - a);
    if (!sel.length) return;
    const backup = JSON.parse(JSON.stringify(rows));
    sel.forEach(idx => {
        if (idx >= 0 && idx < rows.length) rows.splice(idx, 1);
    });
    if (rows.length === 0) {
        fd.tableRows[tKey] = [createFallbackLinyeEmptyRow(tKey)];
    } else {
        fd.tableRows[tKey] = rows;
    }
    if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
    AppState.expandedLinyeGroups = {};
    AppState.selectedLinyeRows = [];
    AppState.linyeMultiSelectMode = false;
    if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
    } else if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    triggerAutoSave();
    paintInspectionEditorUI();
    showToast(`${sel.length} satır silindi`, 'info', {
        actionLabel: 'Geri al',
        duration: 6000,
        onAction: () => {
            AppState.currentFormData.tableRows[tKey] = backup;
            if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
            AppState.expandedLinyeGroups = {};
            if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
                window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
            } else if (typeof syncAllDefectsToDefectNotes === 'function') {
                syncAllDefectsToDefectNotes();
            }
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Silinen satırlar geri yüklendi');
        }
    });
}
window.bulkDeleteSelectedLinyeRows = bulkDeleteSelectedLinyeRows;

function removeLinyeRowRange(tKey, startIdx, endIdx, label = '') {
    const fd = AppState.currentFormData;
    const rows = fd?.tableRows?.[tKey];
    if (!Array.isArray(rows) || startIdx < 0 || endIdx < startIdx || endIdx >= rows.length) return;
    const delCount = endIdx - startIdx + 1;
    const backup = JSON.parse(JSON.stringify(rows));
    rows.splice(startIdx, delCount);

    if (rows.length === 0) {
        fd.tableRows[tKey] = [createFallbackLinyeEmptyRow(tKey)];
    } else {
        fd.tableRows[tKey] = rows;
    }

    if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
    AppState.expandedLinyeGroups = {};
    AppState.selectedLinyeRows = [];

    if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
        window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
    } else if (typeof syncAllDefectsToDefectNotes === 'function') {
        syncAllDefectsToDefectNotes();
    }
    triggerAutoSave();
    paintInspectionEditorUI();

    const cleanLbl = String(label || '').trim();
    const toastText = cleanLbl
        ? `${cleanLbl} (${delCount} satır) silindi`
        : `${delCount} satırlık grup silindi`;
    showToast(toastText, 'info', {
        actionLabel: 'Geri al',
        duration: 6000,
        onAction: () => {
            if (AppState.currentFormData?.tableRows) {
                AppState.currentFormData.tableRows[tKey] = backup;
                if (AppState.expandedTableRows) AppState.expandedTableRows[tKey] = null;
                AppState.expandedLinyeGroups = {};
                if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
                    window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
                } else if (typeof syncAllDefectsToDefectNotes === 'function') {
                    syncAllDefectsToDefectNotes();
                }
                triggerAutoSave();
                paintInspectionEditorUI();
                showToast('Silinen grup geri yüklendi');
            }
        }
    });
}
window.removeLinyeRowRange = removeLinyeRowRange;

function toggleLinyeRowRangeSelect(startIdx, endIdx) {
    if (!AppState.selectedLinyeRows) AppState.selectedLinyeRows = [];
    let allSelected = true;
    for (let i = startIdx; i <= endIdx; i++) {
        if (!AppState.selectedLinyeRows.includes(i)) {
            allSelected = false;
            break;
        }
    }
    if (allSelected) {
        AppState.selectedLinyeRows = AppState.selectedLinyeRows.filter(idx => idx < startIdx || idx > endIdx);
    } else {
        for (let i = startIdx; i <= endIdx; i++) {
            if (!AppState.selectedLinyeRows.includes(i)) AppState.selectedLinyeRows.push(i);
        }
    }
    paintInspectionEditorUI();
}
window.toggleLinyeRowRangeSelect = toggleLinyeRowRangeSelect;

function createDefaultTopicRow(area, topic, rowNum) {

    const obj = {};

    topic.questions.forEach((q) => {

        obj[q.guid] = '';

    });

    return obj;

}

function duplicateSpecificTopicRow(tKey, rowIndex) {

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    if (!rows[rowIndex]) return;

    const copy = JSON.parse(JSON.stringify(rows[rowIndex]));
    delete copy._linyeGroupId;
    delete copy._linyeGroupName;

    rows.push(copy);

    AppState.currentFormData.tableRows[tKey] = rows;

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = rows.length - 1;

    triggerAutoSave();

    paintInspectionEditorUI();

    showToast(`Satır #${rowIndex + 1} kopyalanıp sona eklendi`);

}



function handleTopicTableCell(tKey, rowIndex, qGuid, value) {

    const rows = AppState.currentFormData.tableRows[tKey];

    if (!rows || !rows[rowIndex]) return;

    rows[rowIndex][qGuid] = value;

    if (tKey === 'topic_1_0') {
        AppState.currentFormData._thermalInitialized = true;
    }

    const is2201 = String(AppState.currentInspection?.template_id) === '2201';
    if (is2201 && (tKey === 'topic_3_3' || tKey === 'topic_3_4' || tKey === 'topic_3_5')) {
        const autoFillCell = (g, v, forceReplace = false) => {
            if (!v) return;
            if (forceReplace || !String(rows[rowIndex][g] || '').trim()) {
                rows[rowIndex][g] = v;
                if (typeof document !== 'undefined') {
                    const el = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${g}"]`);
                    if (el) el.value = v;
                }
            }
        };

        // 6.1 Linye Tablosu: Faz Kesiti girildiğinde ayarlı akım taşıma tablosundan N/PEN, PE, Iz ve Sonuç alanlarını (boşsa) tamamla
        if (tKey === 'topic_3_3' && qGuid === '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e') {
            const mapEntry = CableAmpacityTableManager.lookup(value);
            if (mapEntry) {
                autoFillCell('07697e7d-212a-4c84-be0e-fd64e539b5b0', mapEntry.sec);
                autoFillCell('e16540f3-b6b7-486a-8f40-2722add48bb7', mapEntry.pe);
                if (mapEntry.iz) autoFillCell('d3bb692d-56ca-4b1b-b609-81198be785b0', mapEntry.iz);
                autoFillCell('241bf571-43dd-46d1-836d-ecdff0c7acd2', 'Uygun');
            }
        }

        // 6.1 Linye Tablosu: Eğri/Tip girildiğinde standart Icu (TMŞ: 36 kA, Sigorta/RCD: 6 kA) tamamla
        if (tKey === 'topic_3_3' && qGuid === '7f4bdff7-97bd-47dd-8151-7eacc32f5d8e') {
            const icuGuid = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
            const curIcu = String(rows[rowIndex][icuGuid] || '').trim();
            const cleanCurve = String(value || '').trim().toLowerCase();
            if (isLinyeCurveTms(value)) {
                if (!curIcu || curIcu === '6') autoFillCell(icuGuid, '36', true);
            } else if (['b', 'c', 'd', 'rccb', 'rcbo'].includes(cleanCurve)) {
                if (!curIcu) autoFillCell(icuGuid, '6', false);
            }
        }

        // 6.1 Linye Tablosu: In (A) girildiğinde Yükleme Cetveli Uygunsa boş Ib alanını doldur
        if (tKey === 'topic_3_3' && qGuid === 'bd17d9ca-3087-4406-9f16-867d10642df6' && AppState.currentFormData?.loadScheduleStatus === 'Uygun') {
            const ibGuid = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
            if (!String(rows[rowIndex][ibGuid] || '').trim()) {
                const curCurve = String(rows[rowIndex]['7f4bdff7-97bd-47dd-8151-7eacc32f5d8e'] || '').trim();
                const curPoles = String(rows[rowIndex]['8c397b2d-a229-4bc9-b4ff-5fc78dd5a102'] || '').trim();
                const cleanCurve = curCurve.toLowerCase();
                if (isLinyeCurveTms(curCurve) || cleanCurve === 'rccb' || cleanCurve === 'rcbo') {
                    autoFillCell(ibGuid, getPrevStandardCurrentStep(value));
                } else if (['b', 'c', 'd'].includes(cleanCurve) && (!curPoles || curPoles === '1')) {
                    autoFillCell(ibGuid, computeQuarterLoadCurrent(value));
                }
            }
        }

        if (typeof document !== 'undefined') {
            const cellEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${qGuid}"]`);
            if (cellEl && cellEl.tagName === 'INPUT') {
                if (isElectricalMarkedX(value)) {
                    cellEl.classList.add('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                } else {
                    cellEl.classList.remove('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                }
            }
        }

        const measuredCols = tKey === 'topic_3_3'
            ? TOPIC_3_3_MEASURED_COLS
            : tKey === 'topic_3_4'
                ? TOPIC_3_4_MEASURED_COLS
                : TOPIC_3_5_MEASURED_COLS;
        const resGuid = tKey === 'topic_3_3'
            ? TOPIC_3_3_RES_GUID
            : tKey === 'topic_3_4'
                ? TOPIC_3_4_RES_GUID
                : TOPIC_3_5_RES_GUID;

        if (measuredCols[qGuid] && isElectricalMarkedX(value)) {
            delete rows[rowIndex]._manualOverride;
            rows[rowIndex][resGuid] = 'Uygun Değil';
            if (typeof document !== 'undefined') {
                const resEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${resGuid}"]`);
                if (resEl) {
                    resEl.value = 'Uygun Değil';
                    resEl.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
                    resEl.classList.remove('border-slate-300', 'bg-white', 'text-slate-900');
                }
            }
        } else if (qGuid === resGuid) {
            if (tKey === 'topic_3_3') {
                const panelIk3Now = parseElectricalNumber(AppState.currentFormData?.answers?.[`q_${ELEC_61_GUIDS.IK3}`]);
                const tempRow = { ...rows[rowIndex], _manualOverride: false };
                const autoEv = evaluateLinyeRowStatus(tempRow, panelIk3Now);
                if (autoEv.hasAutoFail && (value === 'Uygun' || value === '✓' || value === 'Uygulaması Yok' || value === 'N')) {
                    rows[rowIndex]._manualOverride = true;
                } else {
                    delete rows[rowIndex]._manualOverride;
                }
            }
            if (typeof document !== 'undefined') {
                const resEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${resGuid}"]`);
                if (resEl) {
                    if (value === 'Uygun Değil' || value === 'X') {
                        resEl.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
                        resEl.classList.remove('border-slate-300', 'bg-white', 'text-slate-900');
                    } else {
                        resEl.classList.remove('border-rose-400', 'bg-rose-50', 'text-rose-700');
                        resEl.classList.add('border-slate-300', 'bg-white', 'text-slate-900');
                    }
                }
            }
        }

        if (tKey === 'topic_3_3') {
            const r = rows[rowIndex];
            const gIn  = 'bd17d9ca-3087-4406-9f16-867d10642df6';
            const gIcu = 'ee0ef618-52cb-4dd9-9361-15200dcee077';
            const gIb  = '16c7e5ea-b08e-4d33-b9f1-49c4ae6c1437';
            const gIz  = 'd3bb692d-56ca-4b1b-b609-81198be785b0';
            if (qGuid === gIn || qGuid === gIcu || qGuid === gIb || qGuid === gIz || qGuid === '8e43f81a-34b3-4c8e-9baf-e4161f5ba11e') {
                delete r._manualOverride;
                const panelIk3 = parseElectricalNumber(AppState.currentFormData?.answers?.[`q_${ELEC_61_GUIDS.IK3}`]);
                const evAfter = evaluateLinyeRowStatus(r, panelIk3);
                if (typeof document !== 'undefined') {
                    [gIn, gIcu, gIb, gIz].forEach(g => {
                        const el = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${g}"]`);
                        if (!el) return;
                        if (evAfter.badGuids.has(g) || isElectricalMarkedX(r[g])) {
                            el.classList.add('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                        } else {
                            el.classList.remove('border-rose-400', 'bg-rose-50/60', 'text-rose-700', 'font-bold');
                        }
                    });
                }
                if (evAfter.violations.length > 0) {
                    r[resGuid] = 'Uygun Değil';
                    if (typeof document !== 'undefined') {
                        const resEl = document.querySelector(`[data-table-cell="${tKey}_${rowIndex}_${resGuid}"]`);
                        if (resEl) {
                            resEl.value = 'Uygun Değil';
                            resEl.classList.add('border-rose-400', 'bg-rose-50', 'text-rose-700');
                            resEl.classList.remove('border-slate-300', 'bg-white', 'text-slate-900');
                        }
                    }
                    if (typeof showToast === 'function') {
                        showToast(`Satır #${rowIndex + 1} koordinasyon uyarısı: ${evAfter.violations.join(', ')}`, 'warning');
                    }
                }
            }
        }

        if (tKey === 'topic_3_3' && typeof window.syncElectrical2201Section22FromTriggers === 'function') {
            window.syncElectrical2201Section22FromTriggers('topic_3_3', true);
        } else if (typeof syncAllDefectsToDefectNotes === 'function') {
            syncAllDefectsToDefectNotes();
        }
    }

    triggerAutoSave();

}



function addTopicTableRow(tKey, areaIdx, topicIdx) {

    const tpl = AppState.electricalTemplate;

    const area = tpl?.areas?.[areaIdx];

    const targetTopic = area?.topics?.[topicIdx];

    if (!targetTopic) return;

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    rows.push(createDefaultTopicRow(area, targetTopic, rows.length + 1));

    AppState.currentFormData.tableRows[tKey] = rows;

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = rows.length - 1;

    triggerAutoSave();

    paintInspectionEditorUI();

}

function cloneLastTopicTableRow(tKey, areaIdx, topicIdx) {

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    if (!rows.length) return addTopicTableRow(tKey, areaIdx, topicIdx);

    const copy = JSON.parse(JSON.stringify(rows[rows.length - 1]));

    rows.push(copy);

    if (!AppState.expandedTableRows) AppState.expandedTableRows = {};
    AppState.expandedTableRows[tKey] = rows.length - 1;

    triggerAutoSave();

    paintInspectionEditorUI();

}

function removeTopicTableRow(tKey, rowIndex) {

    const rows = AppState.currentFormData.tableRows[tKey] || [];

    if (rows.length <= 1) return showToast('En az 1 ölçüm satırı kalmalıdır', 'warning');

    const removed = rows.splice(rowIndex, 1)[0];

    if (AppState.expandedTableRows && AppState.expandedTableRows[tKey] !== undefined && AppState.expandedTableRows[tKey] !== null) {
        if (AppState.expandedTableRows[tKey] === rowIndex) AppState.expandedTableRows[tKey] = null;
        else if (AppState.expandedTableRows[tKey] > rowIndex) AppState.expandedTableRows[tKey]--;
    }

    if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
    triggerAutoSave();
    paintInspectionEditorUI();

    showToast(`Satır #${rowIndex + 1} silindi`, 'info', {
        actionLabel: 'Geri al',
        duration: 5000,
        onAction: () => {
            const curRows = AppState.currentFormData.tableRows[tKey] || [];
            curRows.splice(Math.min(rowIndex, curRows.length), 0, removed);
            AppState.currentFormData.tableRows[tKey] = curRows;
            if (typeof syncAllDefectsToDefectNotes === 'function') syncAllDefectsToDefectNotes();
            triggerAutoSave();
            paintInspectionEditorUI();
            showToast('Satır geri yüklendi');
        }
    });

}



function setThermalCameraNotApplicable(tKey) {

    const tpl = AppState.electricalTemplate;

    const area = tpl?.areas?.[1];

    const topic = area?.topics?.[0];

    if (!topic) return;

    const obj = {};

    topic.questions.forEach((q, idx) => {

        obj[q.guid] = idx === 0 ? 'Uygulaması Yok' : '';

    });

    AppState.currentFormData.tableRows[tKey] = [obj];
    AppState.currentFormData._thermalInitialized = true;
    AppState.currentFormData._thermalSourceId = '';

    // 5.7 Termal Kamera gözle kontrol maddelerini de otomatik Uygulaması Yok (N) yap (PDF Sayfa 2 tutarlılığı)
    if (AppState.currentFormData.answers) {
        [
            '474e7fc2-5975-432c-b2dc-e3d2683e1b16',
            '5524231c-cbf5-45f0-a32b-f925609b99d3',
            '54d69dbf-94c0-41e8-bae8-cc71276f0d1e',
            '759cc2dc-29bf-46b2-a769-1fc4ff7238b8'
        ].forEach(g => {
            AppState.currentFormData.answers[`q_${g}`] = 'Uygulaması Yok';
        });
    }

    triggerAutoSave();

    paintInspectionEditorUI();

    showToast('Termal kamera ve 5.7 Termal Kontrol maddeleri "Uygulaması Yok (N)" yapıldı.');

}



function autofillThermalCamera(tKey) {

    if (window.MeasuringDevicesManager) {
        const thermalDev = window.MeasuringDevicesManager.getAssignedThermalCamera();
        if (thermalDev) {
            window.MeasuringDevicesManager.swapReportThermalCamera(thermalDev.id);
            return;
        }
        if (typeof window.openReportThermalSwapModal === 'function') {
            window.openReportThermalSwapModal();
            return;
        }
    }

    const tpl = AppState.electricalTemplate;

    const area = tpl?.areas?.[1];

    const topic = area?.topics?.[0];

    if (!topic) return;

    AppState.currentFormData.tableRows[tKey] = [createDefaultTopicRow(area, topic, 1)];
    AppState.currentFormData._thermalInitialized = true;

    triggerAutoSave();

    paintInspectionEditorUI();

}



