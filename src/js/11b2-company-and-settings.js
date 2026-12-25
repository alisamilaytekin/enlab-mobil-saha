// ============================================================================
// HIZLI RAPOR - 11B2-COMPANY-AND-SETTINGS.JS
// Açıklama: Şirket/Marka Ayar Modalları ve Merkezi Uygulama Ayarları Sayfası
// ============================================================================

// ============================================================================

// COMPANY & REPORT BRANDING UI MODAL HANDLERS

// ============================================================================

function openCompanySettingsModal() {

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    if (curUser && curUser.isCloudManaged) {

        showToast('Firma ve rapor antet bilgileri yalnızca firma yöneticisi web panelinden değiştirilebilir.', 'warning');

        return;

    }

    const s = CompanySettingsManager.getSettings();

    const currentLogo = CompanySettingsManager.getLogoSrc();

    const currentTurkak = CompanySettingsManager.getTurkakLogoSrc();

    

    window._pendingBrandLogos = {

        companyLogo: s.customCompanyLogo,

        turkakLogo: s.customTurkakLogo,

        clearedCompanyLogo: false,

        clearedTurkakLogo: false

    };



    openModal(

        '<i class="fa-solid fa-building-shield mr-2 text-sky-400"></i>Şirket, Logo & Rapor Şablon Ayarları',

        `

        <div class="space-y-4 text-xs">

            <!-- LOGO AYARLARI -->

            <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">

                <div class="font-bold text-slate-800 text-xs flex items-center gap-1.5">

                    <i class="fa-solid fa-image text-amber-500"></i>

                    <span>Şirket Kurumsal Logosu</span>

                </div>

                

                <div class="flex items-center gap-4">

                    <div class="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 bg-white p-1.5 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">

                        <img id="previewCompanyLogo" src="${currentLogo}" alt="Logo" class="max-w-full max-h-full object-contain">

                    </div>

                    <div class="space-y-1.5 flex-1 min-w-0">

                        <label class="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 active:scale-95 text-white rounded-lg font-bold text-[11px] cursor-pointer transition shadow-xs">

                            <i class="fa-solid fa-cloud-arrow-up"></i>

                            <span>Yeni Logo Yükle (PNG/JPG)</span>

                            <input type="file" accept="image/*" class="hidden" onchange="handleBrandLogoSelected(this, 'company')">

                        </label>

                        <button type="button" onclick="revertBrandLogo('company')" class="block text-[11px] text-slate-500 hover:text-rose-600 font-semibold underline">

                            Varsayılan Logoya Dön

                        </button>

                    </div>

                </div>

            </div>



            <!-- FİRMA RESMİ BİLGİLERİ -->

            <div class="space-y-2.5">

                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Firma Tam Ticari Unvanı (Rapor Başlığı) *</label>

                    <input type="text" id="cfgCompanyFullName" value="${escapeHtml(s.companyFullName)}"

                        class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold text-slate-900 bg-white">

                </div>



                <div class="grid grid-cols-2 gap-2">

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Firma Kısa Adı (Üst Başlık)</label>

                        <input type="text" id="cfgCompanyShortName" value="${escapeHtml(s.companyShortName)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-semibold bg-white">

                    </div>

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Adres / Şehir</label>

                        <input type="text" id="cfgCompanyAddress" value="${escapeHtml(s.companyAddress)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">

                    </div>

                </div>



                <div class="grid grid-cols-2 gap-2">

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Telefon / Faks</label>

                        <input type="text" id="cfgCompanyPhone" value="${escapeHtml(s.companyPhone)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">

                    </div>

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">E-Posta & Web</label>

                        <input type="text" id="cfgCompanyWeb" value="${escapeHtml(s.companyWeb)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">

                    </div>

                </div>

            </div>



            <!-- AKREDİTASYON (TÜRKAK VB.) AYARLARI -->

            <div class="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">

                <div class="flex items-center justify-between">

                    <label class="font-bold text-slate-800 text-xs flex items-center gap-2 cursor-pointer">

                        <input type="checkbox" id="cfgShowTurkak" ${s.showTurkakLogo ? 'checked' : ''} class="w-4 h-4 accent-sky-600 rounded">

                        <span>Raporda Akreditasyon Logosu Göster</span>

                    </label>

                </div>



                <div class="flex items-center gap-4 pt-1">

                    <div class="w-16 h-20 rounded-xl border border-slate-300 bg-white p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">

                        <img id="previewTurkakLogo" src="${currentTurkak}" alt="TÜRKAK" class="max-w-full max-h-full object-contain">

                    </div>

                    <div class="space-y-1.5 flex-1 min-w-0">

                        <label class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 active:scale-95 text-sky-300 rounded-lg font-bold text-[10px] cursor-pointer transition">

                            <i class="fa-solid fa-cloud-arrow-up"></i>

                            <span>Özel Akreditasyon Logosu</span>

                            <input type="file" accept="image/*" class="hidden" onchange="handleBrandLogoSelected(this, 'turkak')">

                        </label>

                        <button type="button" onclick="revertBrandLogo('turkak')" class="block text-[10px] text-slate-500 hover:text-rose-600 underline">

                            Varsayılan TÜRKAK Logosuna Dön

                        </button>

                    </div>

                </div>



                <div class="grid grid-cols-2 gap-2 pt-1">

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Akreditasyon No</label>

                        <input type="text" id="cfgAccreditationNo" value="${escapeHtml(s.accreditationNo)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white">

                    </div>

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Standart Kodu</label>

                        <input type="text" id="cfgAccreditationStandard" value="${escapeHtml(s.accreditationStandard)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white">

                    </div>

                </div>

            </div>



            <!-- RAPOR KODLARI VE DİPNOT FERAGATNAME -->

            <div class="space-y-2.5">

                <div class="grid grid-cols-2 gap-2">

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Rapor No Ön Eki</label>

                        <input type="text" id="cfgReportNoPrefix" value="${escapeHtml(s.reportNoPrefix)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white" placeholder="Örn: TKM-">

                    </div>

                    <div>

                        <label class="block font-bold text-slate-700 mb-0.5">Form Revizyon Bilgisi</label>

                        <input type="text" id="cfgDefaultRevision" value="${escapeHtml(s.defaultRevisionInfo)}"

                            class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono bg-white">

                    </div>

                </div>



                <div>

                    <label class="block font-bold text-slate-700 mb-0.5">Rapor Altı Yasal Uyarı (Feragatname Metni)</label>

                    <textarea id="cfgFooterDisclaimer" rows="3"

                        class="w-full border border-slate-300 rounded-lg p-2 text-slate-800 text-[11px] leading-relaxed bg-white focus:outline-none focus:border-sky-500">${escapeHtml(s.footerDisclaimer)}</textarea>

                    <div class="text-[10px] text-slate-400 mt-0.5"><code>{COMPANY_NAME}</code> = Şirket adı</div>

                </div>

            </div>

        </div>

        `,

        `

        <button type="button" onclick="resetCompanySettingsSubmit()" class="px-3 py-2 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-xs rounded-lg transition mr-auto">

            <i class="fa-solid fa-rotate-left mr-1"></i>Varsayılana Sıfırla

        </button>

        <button type="button" onclick="closeModal()" class="px-3.5 py-2 bg-slate-200 text-slate-800 font-bold text-xs rounded-lg">İptal</button>

        <button type="button" onclick="saveCompanySettingsSubmit()" class="px-4 py-2 bg-sky-600 hover:bg-sky-500 active:scale-95 text-white font-bold text-xs rounded-lg shadow-sm transition">

            <i class="fa-solid fa-floppy-disk mr-1"></i>Ayarları Kaydet

        </button>

        `

    );

}



function handleBrandLogoSelected(fileInput, type) {

    const file = fileInput.files && fileInput.files[0];

    if (!file) return;



    compressLogoImage(file, 340, function(dataUrl) {

        if (!window._pendingBrandLogos) window._pendingBrandLogos = {};

        if (type === 'company') {

            window._pendingBrandLogos.companyLogo = dataUrl;

            window._pendingBrandLogos.clearedCompanyLogo = false;

            const preview = document.getElementById('previewCompanyLogo');

            if (preview) preview.src = dataUrl;

            showToast('Şirket logosu seçildi');

        } else if (type === 'turkak') {

            window._pendingBrandLogos.turkakLogo = dataUrl;

            window._pendingBrandLogos.clearedTurkakLogo = false;

            const preview = document.getElementById('previewTurkakLogo');

            if (preview) preview.src = dataUrl;

            showToast('Akreditasyon logosu seçildi');

        }

    });

    fileInput.value = '';

}



function revertBrandLogo(type) {

    if (!window._pendingBrandLogos) window._pendingBrandLogos = {};

    if (type === 'company') {

        window._pendingBrandLogos.companyLogo = null;

        window._pendingBrandLogos.clearedCompanyLogo = true;

        const preview = document.getElementById('previewCompanyLogo');

        if (preview) preview.src = 'assets/tekkomer_logo.png';

        showToast('Varsayılan şirket logosu ayarlandı');

    } else if (type === 'turkak') {

        window._pendingBrandLogos.turkakLogo = null;

        window._pendingBrandLogos.clearedTurkakLogo = true;

        const preview = document.getElementById('previewTurkakLogo');

        if (preview) preview.src = 'assets/turkak_logo.jpg';

        showToast('Varsayılan TÜRKAK logosu ayarlandı');

    }

}



function saveCompanySettingsSubmit() {

    const nameEl = document.getElementById('cfgCompanyFullName');

    const shortEl = document.getElementById('cfgCompanyShortName');

    const addrEl = document.getElementById('cfgCompanyAddress');

    const phoneEl = document.getElementById('cfgCompanyPhone');

    const webEl = document.getElementById('cfgCompanyWeb');

    const showTurkakEl = document.getElementById('cfgShowTurkak');

    const accNoEl = document.getElementById('cfgAccreditationNo');

    const accStdEl = document.getElementById('cfgAccreditationStandard');

    const repPrefixEl = document.getElementById('cfgReportNoPrefix');

    const revInfoEl = document.getElementById('cfgDefaultRevision');

    const discEl = document.getElementById('cfgFooterDisclaimer');



    const updateObj = {

        companyFullName: (nameEl ? nameEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.companyFullName,

        companyShortName: (shortEl ? shortEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.companyShortName,

        companyAddress: (addrEl ? addrEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.companyAddress,

        companyPhone: (phoneEl ? phoneEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.companyPhone,

        companyWeb: (webEl ? webEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.companyWeb,

        showTurkakLogo: showTurkakEl ? showTurkakEl.checked : true,

        accreditationNo: (accNoEl ? accNoEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.accreditationNo,

        accreditationStandard: (accStdEl ? accStdEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.accreditationStandard,

        reportNoPrefix: (repPrefixEl ? repPrefixEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.reportNoPrefix,

        defaultRevisionInfo: (revInfoEl ? revInfoEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.defaultRevisionInfo,

        footerDisclaimer: (discEl ? discEl.value.trim() : '') || DEFAULT_COMPANY_BRANDING.footerDisclaimer

    };



    if (window._pendingBrandLogos) {

        if (window._pendingBrandLogos.clearedCompanyLogo) {

            updateObj.customCompanyLogo = null;

        } else if (window._pendingBrandLogos.companyLogo) {

            updateObj.customCompanyLogo = window._pendingBrandLogos.companyLogo;

        }



        if (window._pendingBrandLogos.clearedTurkakLogo) {

            updateObj.customTurkakLogo = null;

        } else if (window._pendingBrandLogos.turkakLogo) {

            updateObj.customTurkakLogo = window._pendingBrandLogos.turkakLogo;

        }

    }



    const res = CompanySettingsManager.saveSettings(updateObj);

    if (res.success) {

        closeModal();

        showToast('Şirket ve rapor ayarları güncellendi!');

        if (AppState.currentRoute === 'home') {

            renderHome();

        } else if (AppState.currentRoute === 'settings' && typeof renderSettingsPage === 'function') {

            renderSettingsPage();

        }

    } else {

        showToast(res.message, 'error');

    }

}



function resetCompanySettingsSubmit() {

    if (!confirm('Tüm şirket, logo ve rapor kodlarını varsayılan ayarlara sıfırlamak istediğinize emin misiniz?')) return;

    CompanySettingsManager.resetToDefault();

    closeModal();

    showToast('Tüm ayarlar varsayılana sıfırlandı.');

    if (AppState.currentRoute === 'home') {

        renderHome();

    } else if (AppState.currentRoute === 'settings' && typeof renderSettingsPage === 'function') {

        renderSettingsPage();

    }

}



window.CompanySettingsManager = CompanySettingsManager;

window.compressLogoImage = compressLogoImage;

window.openCompanySettingsModal = openCompanySettingsModal;

window.handleBrandLogoSelected = handleBrandLogoSelected;

window.revertBrandLogo = revertBrandLogo;

window.saveCompanySettingsSubmit = saveCompanySettingsSubmit;

window.resetCompanySettingsSubmit = resetCompanySettingsSubmit;

window.LinyeMemoryManager = LinyeMemoryManager;

window.COMMON_LINYE_SUGGESTIONS = COMMON_LINYE_SUGGESTIONS;

window.renderLinyeDropdownItems = renderLinyeDropdownItems;

window.handleLinyeInputFocus = handleLinyeInputFocus;

window.handleLinyeInputType = handleLinyeInputType;

window.handleLinyeInputBlur = handleLinyeInputBlur;

window.selectLinyeSuggestion = selectLinyeSuggestion;

window.updateGroundingNetworkType = updateGroundingNetworkType;

window.isGroundingPointExpanded = isGroundingPointExpanded;

window.toggleGroundingPointAccordion = toggleGroundingPointAccordion;

window.setAllGroundingPointsExpanded = setAllGroundingPointsExpanded;

window.setGroundingPointBreakerPreset = setGroundingPointBreakerPreset;

window.undoDeleteGroundingPointRow = undoDeleteGroundingPointRow;





// ============================================================================

// MERKEZİ AYARLAR SEKME SAYFASI (Çevrimdışı Çoklu Şirket, Profil, Rapor Kodları & Yedek)

// ============================================================================

function openSettingsSection(section) {
    AppState.settingsSection = section || null;
    renderSettingsPage(AppState.settingsSection);
}

window.openSettingsSection = openSettingsSection;

async function renderSettingsPage(sectionArg) {

    const container = document.getElementById('pageContent');

    if (!container) return;

    container.scrollTop = 0;

    if (sectionArg !== undefined) {
        AppState.settingsSection = sectionArg || null;
    }

    const activeSection = AppState.settingsSection || null;

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || null;

    const isManaged = Boolean(curUser && curUser.isCloudManaged);

    const branding = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getSettings() : DEFAULT_COMPANY_BRANDING;

    const logoSrc = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getLogoSrc() : 'assets/tekkomer_logo.png';

    OfflineDB.init();

    const db = OfflineDB.state || {};

    const workOrderCount = (db.workOrders || []).length;

    const inspectionCount = (db.inspections || []).length;

    const curTheme = typeof getUiTheme === 'function' ? getUiTheme() : 'light';
    const themeShortLabels = { light: 'Açık', sunlight: 'Güneş', dark: 'Koyu' };
    const dtPrefs = (typeof ReportDateTimePrefs !== 'undefined')
        ? ReportDateTimePrefs.get()
        : { fixedStartTime: '', fixedEndTime: '', validityMonths: { '2201': 12, '2202': 12, '2205': 12, 'default': 12 } };
    const timeMeta = (dtPrefs.fixedStartTime || dtPrefs.fixedEndTime)
        ? `${dtPrefs.fixedStartTime || '--:--'}–${dtPrefs.fixedEndTime || '--:--'}`
        : 'Anlık';
    const assignedDevicesCount = (typeof MeasuringDevicesManager !== 'undefined' && typeof MeasuringDevicesManager.getAssignedDevices === 'function')
        ? MeasuringDevicesManager.getAssignedDevices().length
        : 0;
    const activeCableGroup = (typeof CableAmpacityTableManager !== 'undefined' && typeof CableAmpacityTableManager.getConfig === 'function')
        ? CableAmpacityTableManager.getConfig().activeGroup
        : 3;
    const pCfg = (typeof CloudPortal !== 'undefined' && CloudPortal.getConfig)
        ? CloudPortal.getConfig()
        : { portalUrl: 'https://hizli-rapor-portal.vercel.app', customPortalUrl: '', isCustomUrl: false, adminKey: '', defaultPin: '' };

    const sectionTitles = {
        appearance: 'Görünüm',
        datetime: 'Tarih & Saat',
        devices: 'Ölçüm Cihazları',
        cable: 'Kablo Akım Tablosu',
        company: 'Şirket & Rapor Kodları',
        portal: 'Bulut Portal',
        backup: 'Yedekleme & Veri',
        profile: 'Hesap & Profil'
    };

    const renderSubHeader = (title) => `
        <div class="flex items-center justify-between gap-2 px-0.5 pb-1">
            <button type="button" onclick="openSettingsSection(null)"
                class="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 active:scale-95 text-slate-700 border border-slate-200/80 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0">
                <i class="fa-solid fa-chevron-left text-xs"></i>
                <span>Ayarlar</span>
            </button>
            <h1 class="font-bold text-slate-900 text-sm sm:text-base truncate text-right flex-1">
                ${escapeHtml(title)}
            </h1>
        </div>
    `;

    const finishRender = () => {
        if (typeof CompanySettingsManager !== 'undefined') {
            CompanySettingsManager.syncHeaderTitle();
        }
        updateHeaderUserWidget();
    };

    // 1. ANA AYARLAR MERKEZİ (GRUPLANMIŞ MİNİMALİST HUB)
    if (!activeSection) {
        const displayName = curUser && curUser.fullName ? String(curUser.fullName).trim() : 'Muayene Personeli';
        const avatarInitial = displayName ? displayName.charAt(0).toLocaleUpperCase('tr-TR') : 'P';
        const profileSubtitle = (curUser && curUser.email)
            ? curUser.email
            : (curUser ? `${curUser.title || 'Elektrik Mühendisi'}${curUser.emoNo ? ` · ${curUser.emoNo}` : ''}` : 'Muayene Personeli');

        const renderRow = (sectionId, label, meta) => `
            <button type="button" onclick="openSettingsSection('${sectionId}')" class="settings-hub-row">
                <span class="truncate">${escapeHtml(label)}</span>
                <span class="flex items-center gap-2 shrink-0">
                    ${meta ? `<span class="settings-hub-row-meta">${escapeHtml(meta)}</span>` : ''}
                    <i class="fa-solid fa-chevron-right settings-hub-chevron"></i>
                </span>
            </button>
        `;

        container.innerHTML = `
            <div class="max-w-xl mx-auto settings-hub-shell">
                <div class="settings-hub-surface flex-1 flex flex-col justify-between overflow-hidden">
                    <div class="px-1 py-1">
                        <div class="settings-hub-group">
                            <div class="settings-hub-group-title">Tercihler</div>
                            ${renderRow('appearance', 'Görünüm', themeShortLabels[curTheme] || 'Açık')}
                            ${renderRow('datetime', 'Tarih & Saat', timeMeta)}
                        </div>

                        <div class="settings-hub-group">
                            <div class="settings-hub-group-title">Saha &amp; Rapor</div>
                            ${renderRow('devices', 'Ölçüm Cihazları', `${assignedDevicesCount} cihaz`)}
                            ${renderRow('cable', 'Kablo Akım Tablosu', `${activeCableGroup}. Grup`)}
                            ${renderRow('company', 'Şirket & Rapor Kodları', branding.companyShortName || '')}
                        </div>

                        <div class="settings-hub-group">
                            <div class="settings-hub-group-title">Sistem</div>
                            ${renderRow('portal', 'Bulut Portal', pCfg.isCustomUrl ? 'Özel' : 'Aktif')}
                            ${renderRow('backup', 'Yedekleme & Veri', `${workOrderCount} iş`)}
                        </div>
                    </div>

                    <button type="button" onclick="openSettingsSection('profile')" class="settings-hub-profile-bar">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
                                ${escapeHtml(avatarInitial)}
                            </div>
                            <div class="min-w-0">
                                <div class="font-semibold text-sm text-slate-900 truncate">${escapeHtml(displayName)}</div>
                                <div class="text-xs text-slate-500 truncate">${escapeHtml(profileSubtitle)}</div>
                            </div>
                        </div>
                        <i class="fa-solid fa-chevron-right settings-hub-chevron shrink-0"></i>
                    </button>
                </div>
            </div>
        `;
        finishRender();
        return;
    }

    // 2. İNCE AYAR ALT SAYFALARI
    let sectionBodyHtml = '';

    if (activeSection === 'appearance') {
        const headerPrefs = typeof getEditorHeaderPrefs === 'function'
            ? getEditorHeaderPrefs()
            : { showThemeBtn: false, showNotesBtn: false };
        const opts = [
            { id: 'light', icon: 'fa-circle-half-stroke', title: 'Açık Tema', sub: 'Standart saha görünümü' },
            { id: 'sunlight', icon: 'fa-sun', title: 'Güneş Modu', sub: 'Yüksek kontrast' },
            { id: 'dark', icon: 'fa-moon', title: 'Koyu Tema', sub: 'Düşük ışık / gece' }
        ];
        sectionBodyHtml = `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                    <span class="font-extrabold text-[13px] uppercase tracking-[0.03em] text-slate-900">SAHA GÖRÜNÜM MODU</span>
                    <span class="text-[11px] font-semibold text-slate-600">Varsayılan: Açık</span>
                </div>
                <div class="grid grid-cols-3 gap-2">
                    ${opts.map(o => {
                        const isSel = curTheme === o.id;
                        return `
                            <button type="button" onclick="applyUiTheme('${o.id}', true); renderSettingsPage();"
                                class="p-2 rounded-lg border text-left transition active:scale-95 ${
                                    isSel ? 'bg-slate-900 text-white border-slate-900' : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                                }">
                                <div class="font-bold text-xs flex items-center gap-1.5">
                                    <i class="fa-solid ${o.icon} text-[11px]"></i>
                                    <span>${o.title}</span>
                                </div>
                                <div class="text-[10px] ${isSel ? 'text-slate-200' : 'text-slate-600'} mt-0.5">${o.sub}</div>
                            </button>
                        `;
                    }).join('')}
                </div>
                <div class="pt-2 border-t border-slate-200 space-y-1.5">
                    <button type="button" onclick="setEditorHeaderPref('showThemeBtn', ${!headerPrefs.showThemeBtn}); renderSettingsPage();"
                        class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 text-left transition">
                        <span class="text-xs font-semibold text-slate-800">Üst çubukta Tema kısayolu</span>
                        <span class="inline-flex items-center w-9 h-5 rounded-full p-0.5 transition ${headerPrefs.showThemeBtn ? 'bg-slate-900 justify-end' : 'bg-slate-300 justify-start'}">
                            <span class="w-4 h-4 rounded-full bg-white shadow-sm"></span>
                        </span>
                    </button>
                    <button type="button" onclick="setEditorHeaderPref('showNotesBtn', ${!headerPrefs.showNotesBtn}); renderSettingsPage();"
                        class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 text-left transition">
                        <span class="text-xs font-semibold text-slate-800">Rapor ekranında Notlar butonu</span>
                        <span class="inline-flex items-center w-9 h-5 rounded-full p-0.5 transition ${headerPrefs.showNotesBtn ? 'bg-slate-900 justify-end' : 'bg-slate-300 justify-start'}">
                            <span class="w-4 h-4 rounded-full bg-white shadow-sm"></span>
                        </span>
                    </button>
                </div>
            </div>
        `;
    } else if (activeSection === 'datetime') {
        const tpls = Array.isArray(window.ENLAB_REPORT_TEMPLATES) ? window.ENLAB_REPORT_TEMPLATES : [
            { id: '2201', name: 'ELEKTRİK İÇ TESİSATI' },
            { id: '2202', name: 'ALÇAK GERİLİM TOPRAKLAMA' },
            { id: '2205', name: 'JENERATÖR' }
        ];
        sectionBodyHtml = `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-clock text-sky-600"></i>
                        <span>Tarih, Saat &amp; Geçerlilik Süresi</span>
                    </div>
                    <span id="settingsDateTimeSavedBadge" class="hidden text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">Kaydedildi</span>
                </div>

                <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div class="flex items-center justify-between gap-2">
                        <span class="font-bold text-slate-700">Sabit Kontrol Saati</span>
                        <button type="button" onclick="clearFixedReportTimesFromSettings()" class="text-[11px] font-bold text-sky-700 hover:underline">Sıfırla (Anlık Saat)</button>
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Sabit Başlangıç Saati</label>
                            <input type="time" id="settingsFixedStartTime" value="${escapeHtml(dtPrefs.fixedStartTime || '')}"
                                onchange="saveReportDateTimePrefsFromSettings()"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-white">
                        </div>
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 mb-0.5">Sabit Bitiş Saati</label>
                            <input type="time" id="settingsFixedEndTime" value="${escapeHtml(dtPrefs.fixedEndTime || '')}"
                                onchange="saveReportDateTimePrefsFromSettings()"
                                class="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-white">
                        </div>
                    </div>
                </div>

                <div class="space-y-1.5 text-xs">
                    <div class="font-bold text-slate-700">Rapor Geçerlilik Süresi (Ay)</div>
                    <div class="grid grid-cols-1 gap-1.5">
                        ${tpls.map(t => {
                            const tid = String(t.id);
                            const label = (typeof getCleanTemplateTypeLabel === 'function') ? getCleanTemplateTypeLabel(tid, t.code) : (t.name || tid);
                            const val = dtPrefs.validityMonths[tid] ?? dtPrefs.validityMonths['default'] ?? 12;
                            return `
                            <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                                <span class="font-semibold text-slate-800 truncate">${escapeHtml(label)}</span>
                                <div class="flex items-center gap-1.5 shrink-0">
                                    <input type="number" min="1" max="120" value="${escapeHtml(String(val))}"
                                        onchange="saveReportValidityMonthFromSettings('${escapeForJs(tid)}', this.value)"
                                        class="w-16 border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-center bg-white">
                                    <span class="text-[11px] font-bold text-slate-500">Ay</span>
                                </div>
                            </div>`;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    } else if (activeSection === 'devices') {
        sectionBodyHtml = typeof MeasuringDevicesManager !== 'undefined' ? MeasuringDevicesManager.renderSettingsCardHtml() : '';
    } else if (activeSection === 'cable') {
        sectionBodyHtml = typeof CableAmpacityTableManager !== 'undefined' ? CableAmpacityTableManager.renderSettingsCardHtml() : '';
    } else if (activeSection === 'company') {
        sectionBodyHtml = `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-building text-sky-600"></i>
                        <span>Şirket &amp; Marka Bilgileri</span>
                    </div>
                </div>

                <div class="flex items-start gap-3.5 bg-slate-50 border border-slate-200/80 p-3 rounded-xl">
                    <div class="w-14 h-14 rounded-xl bg-white border border-slate-200 p-1 flex items-center justify-center shrink-0 shadow-2xs overflow-hidden">
                        <img src="${logoSrc}" alt="Şirket Logosu" class="max-w-full max-h-full object-contain">
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="font-bold text-xs text-slate-900 leading-snug truncate">
                            ${escapeHtml(branding.companyFullName)}
                        </div>
                        <div class="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                            <span>Kısa Ad: <strong class="text-slate-700">${escapeHtml(branding.companyShortName)}</strong></span>
                            ${branding.showTurkakLogo ? '<span class="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px]"><i class="fa-solid fa-certificate text-[10px]"></i> Akredite</span>' : '<span class="text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full text-[10px]">Özel Şablon</span>'}
                        </div>
                    </div>
                </div>

                ${isManaged ? `
                    <div class="p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 text-center">
                        Firma bilgileri yönetici panelinden gelir.
                    </div>
                ` : `
                    <button onclick="openCompanySettingsModal()" class="w-full py-2.5 btn-craft-primary active:scale-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition">
                        <i class="fa-solid fa-pen-nib"></i>
                        <span>Şirket Adı, Logo ve Akreditasyonu Düzenle</span>
                    </button>
                `}
            </div>

            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-file-invoice text-emerald-600"></i>
                        <span>Rapor Kodları</span>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs">
                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <div class="text-[10px] text-slate-500 font-bold">Rapor No Ön Eki</div>
                        <div class="font-mono font-bold text-slate-800 text-sm mt-0.5">${escapeHtml(branding.reportNoPrefix || 'ENL-')}</div>
                    </div>
                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <div class="text-[10px] text-slate-500 font-bold">Revizyon Formatı</div>
                        <div class="font-mono font-bold text-slate-800 text-xs mt-0.5 truncate">${escapeHtml(branding.defaultRevisionInfo || 'REV.00')}</div>
                    </div>
                </div>
            </div>
        `;
    } else if (activeSection === 'portal') {
        const activeComp = (typeof CloudPortal !== 'undefined' && CloudPortal.getActiveCompanyProfile)
            ? CloudPortal.getActiveCompanyProfile()
            : { companyName: branding.companyShortName || 'Hızlı Rapor', companySlug: 'hizli-rapor', isCustomized: false };
        const activeHost = (pCfg.portalUrl || 'https://hizli-rapor-portal.vercel.app').replace(/^https?:\/\//i, '');
        sectionBodyHtml = `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-globe text-indigo-600"></i>
                        <span>Bulut Müşteri Portalı</span>
                    </div>
                    <code id="settingsPortalActiveHost" class="font-mono text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">${escapeHtml(activeHost)}</code>
                </div>

                <div class="flex items-center justify-between gap-2 flex-wrap text-[11px] text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-2">
                    <span>Aktif Şirket: <strong class="text-slate-900">${escapeHtml(activeComp.companyName)}</strong></span>
                    <span class="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200 text-indigo-700 font-bold">/p/${escapeHtml(activeComp.companySlug)}-...</span>
                    ${!activeComp.isCustomized && !isManaged ? `
                        <button type="button" onclick="openCompanySettingsModal()" class="text-[10px] font-bold text-indigo-700 underline shrink-0">Şirket Adını Düzenle</button>
                    ` : ''}
                </div>

                <div id="settingsPortalStatus" class="hidden"></div>

                <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" onclick="CloudPortal.testPortalFromSettingsPage()" class="py-2 bg-sky-50 hover:bg-sky-100 active:scale-95 text-sky-800 border border-sky-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition">
                        <i class="fa-solid fa-plug-circle-check"></i>
                        <span>Bağlantıyı Test Et</span>
                    </button>
                    <button type="button" onclick="CloudPortal.openPortalSiteFromSettings()" class="py-2 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                        <span>Portal Sitesini Aç</span>
                    </button>
                </div>

                <div class="pt-1 border-t border-slate-100">
                    <button type="button" onclick="document.getElementById('settingsPortalAdvancedWrap')?.classList.toggle('hidden')" class="w-full py-1.5 px-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 font-semibold text-[11px] flex items-center justify-between border border-slate-200/80 transition">
                        <span class="flex items-center gap-1.5"><i class="fa-solid fa-sliders text-slate-400"></i> Gelişmiş Ayarlar</span>
                        <i class="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                    </button>

                    <div id="settingsPortalAdvancedWrap" class="hidden mt-2 space-y-2 text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Özel Alan Adı / Sunucu URL</label>
                            <input type="url" id="settingsPortalUrl" value="${escapeHtml(pCfg.customPortalUrl || '')}"
                                placeholder="https://hizli-rapor-portal.vercel.app (varsayılan)"
                                class="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none">
                        </div>

                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Yönetici Anahtarı</label>
                            <div class="flex items-center gap-1.5">
                                <input type="password" id="settingsPortalKey" value="${escapeHtml(pCfg.adminKey || '')}"
                                    placeholder="Varsayılan bulutta boş bırakın"
                                    class="flex-1 px-3 py-2 border border-slate-200 bg-white rounded-xl font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none">
                                <button type="button" onclick="const el=document.getElementById('settingsPortalKey'); if(el) el.type = el.type==='password' ? 'text' : 'password';"
                                    class="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 text-xs" title="Göster / Gizle">
                                    <i class="fa-regular fa-eye"></i>
                                </button>
                            </div>
                        </div>

                        <div>
                            <label class="block text-[10px] font-bold text-slate-500 uppercase mb-1">Varsayılan Müşteri Klasör PIN</label>
                            <input type="text" id="settingsPortalPin" value="${escapeHtml(pCfg.defaultPin || '')}"
                                placeholder="Örn: 4829"
                                class="w-full px-3 py-2 border border-slate-200 bg-white rounded-xl font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none">
                        </div>

                        <button type="button" onclick="CloudPortal.savePortalSettingsFromPage()" class="w-full py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition">
                            <i class="fa-solid fa-floppy-disk"></i>
                            <span>Gelişmiş Ayarları Kaydet</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    } else if (activeSection === 'backup') {
        sectionBodyHtml = `
            <div class="card-craft-white p-3 space-y-2.5">
                <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <i class="fa-solid fa-database text-amber-500"></i>
                        <span>Veri Yedekleme ve Kurtarma</span>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-2 text-center">
                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <div class="text-base font-black text-slate-800">${workOrderCount}</div>
                        <div class="text-xs font-bold text-slate-700">İş Klasörü</div>
                    </div>
                    <div class="p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                        <div class="text-base font-black text-sky-700">${inspectionCount}</div>
                        <div class="text-xs font-bold text-slate-700">Rapor</div>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button onclick="exportEmergencyBackup()" class="py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition">
                        <i class="fa-solid fa-file-arrow-down"></i>
                        <span>Tam Yedek İndir (JSON)</span>
                    </button>
                    <label class="py-2.5 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer">
                        <i class="fa-solid fa-file-arrow-up text-sky-400"></i>
                        <span>Yedekten Geri Yükle</span>
                        <input type="file" accept=".json,application/json" class="hidden" onchange="importBackupFromFile(this)">
                    </label>
                </div>
            </div>
        `;
    } else if (activeSection === 'profile') {
        sectionBodyHtml = `
            <div class="card-craft-dark text-white p-3 space-y-2.5">
                <div class="flex items-center justify-between gap-2 border-b border-slate-700/60 pb-2">
                    <div class="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <i class="fa-solid fa-user-shield"></i>
                        <span>Muayene Personeli &amp; E-İmza Profili</span>
                    </div>
                    <span class="text-[10px] ${isManaged ? 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40' : 'bg-sky-500/20 text-sky-200 border-sky-400/40'} border px-2 py-0.5 rounded-full font-bold shrink-0">
                        ${isManaged ? 'Bulut + Çevrimdışı' : '%100 Çevrimdışı'}
                    </span>
                </div>

                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 font-black text-lg flex items-center justify-center shrink-0 shadow-sm">
                        <i class="fa-solid fa-user-tie"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="font-bold text-base text-white truncate">
                            ${curUser ? escapeHtml(curUser.fullName) : 'Muayene Personeli Tanımsız'}
                        </div>
                        <div class="text-xs text-slate-300 mt-0.5 truncate">
                            ${curUser ? `${escapeHtml(curUser.title || 'Elektrik Mühendisi')} · Oda Sicil: <span class="text-amber-300 font-mono font-bold">${escapeHtml(curUser.emoNo || '-')}</span>` : ''}
                        </div>
                        ${curUser && curUser.ministryRegNo ? `
                        <div class="text-[11px] text-slate-400 mt-0.5 truncate">
                            Bakanlık Sicil: ${escapeHtml(curUser.ministryRegNo)}
                        </div>
                        ` : ''}
                        ${isManaged && curUser && curUser.tenantName ? `
                        <div class="mt-1">
                            <span class="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                                ${escapeHtml(curUser.tenantName)}
                            </span>
                        </div>
                        ` : ''}
                    </div>
                </div>

                ${isManaged ? `
                    <button type="button" onclick="window.CloudAppSync && window.CloudAppSync.syncNow()" class="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-xs">
                        <i class="fa-solid fa-arrows-rotate"></i>
                        <span>Buluttan Senkronize Et</span>
                    </button>
                ` : ''}

                <div class="grid grid-cols-2 gap-2 pt-1 border-t border-slate-700/60">
                    <button onclick="openUserProfileModal()" class="w-full py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-sky-300 border border-slate-600/80 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-xs">
                        <i class="fa-solid fa-id-card text-amber-400"></i>
                        <span>${isManaged ? 'Profil Bilgilerim' : 'Profilimi Düzenle'}</span>
                    </button>
                    <button onclick="AuthManager.logout()" class="w-full py-2.5 bg-rose-600/90 hover:bg-rose-600 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm">
                        <i class="fa-solid fa-arrow-right-from-bracket"></i>
                        <span>Kullanıcı Değiştir</span>
                    </button>
                </div>
            </div>
        `;
    } else {
        AppState.settingsSection = null;
        return renderSettingsPage(null);
    }

    container.innerHTML = `
        <div class="max-w-2xl mx-auto space-y-3 pb-8">
            ${renderSubHeader(sectionTitles[activeSection] || 'Ayarlar')}
            ${sectionBodyHtml}
        </div>
    `;

    finishRender();
}

window.renderSettingsPage = renderSettingsPage;

function flashSettingsDateTimeSaved() {
    const b = document.getElementById('settingsDateTimeSavedBadge');
    if (b) {
        b.classList.remove('hidden');
        clearTimeout(window._dtSavedTimer);
        window._dtSavedTimer = setTimeout(() => b.classList.add('hidden'), 1800);
    }
}

function saveReportDateTimePrefsFromSettings() {
    if (typeof ReportDateTimePrefs === 'undefined') return;
    const st = document.getElementById('settingsFixedStartTime')?.value || '';
    const et = document.getElementById('settingsFixedEndTime')?.value || '';
    ReportDateTimePrefs.save({ fixedStartTime: st, fixedEndTime: et });
    flashSettingsDateTimeSaved();
}

function clearFixedReportTimesFromSettings() {
    if (typeof ReportDateTimePrefs === 'undefined') return;
    ReportDateTimePrefs.clearFixedTimes();
    const sEl = document.getElementById('settingsFixedStartTime');
    const eEl = document.getElementById('settingsFixedEndTime');
    if (sEl) sEl.value = '';
    if (eEl) eEl.value = '';
    flashSettingsDateTimeSaved();
    showToast('Sabit saat sıfırlandı, anlık giriş saati kullanılacak.');
}

function saveReportValidityMonthFromSettings(templateId, months) {
    if (typeof ReportDateTimePrefs === 'undefined') return;
    ReportDateTimePrefs.setValidityMonth(templateId, months);
    flashSettingsDateTimeSaved();
}

window.saveReportDateTimePrefsFromSettings = saveReportDateTimePrefsFromSettings;
window.clearFixedReportTimesFromSettings = clearFixedReportTimesFromSettings;
window.saveReportValidityMonthFromSettings = saveReportValidityMonthFromSettings;

window.promptSecurityPasswordConfirmation = promptSecurityPasswordConfirmation;

window.executeSecurityPasswordCheck = executeSecurityPasswordCheck;

