// ============================================================================
// HIZLI RAPOR - 10A-PDF-CORE.JS
// Açıklama: PDF Önizleme/Panzoom, Ortak Antet/Altbilgi, Sayfalama ve E-Posta Motoru
// ============================================================================

function formatSymbolForPrint(val) {

    if (val === 'Uygun' || val === '✓') return '✓';

    if (val === 'Uygun Değil' || val === 'X') return 'X';

    if (val === 'Uygulaması Yok' || val === 'N') return 'N';

    if (val === 'Görülemedi' || val === 'G') return 'G';

    return val ?? '';

}

const IBM_SVG_ICONS = {
    radioOn: `<svg width="10" height="10" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;vertical-align:middle;"><circle cx="6" cy="6" r="4.8" fill="none" stroke="#1f3a5f" stroke-width="1.3"/><circle cx="6" cy="6" r="2.6" fill="#1f3a5f"/></svg>`,
    radioOff: `<svg width="10" height="10" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;vertical-align:middle;"><circle cx="6" cy="6" r="4.8" fill="none" stroke="#94a3b8" stroke-width="1.25"/></svg>`,
    checkOn: `<svg width="10" height="10" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;margin-top:1px;"><rect x="1" y="1" width="10" height="10" rx="2" fill="#1f3a5f"/><path d="M3.2 6.2L5.1 8.1L8.9 4" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    checkOff: `<svg width="10" height="10" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;margin-top:1px;"><rect x="1.2" y="1.2" width="9.6" height="9.6" rx="2" fill="#ffffff" stroke="#94a3b8" stroke-width="1.25"/></svg>`,
    checkBad: `<svg width="10" height="10" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;margin-top:1px;"><rect x="1" y="1" width="10" height="10" rx="2" fill="#b42318"/><path d="M3.5 3.5L8.5 8.5M8.5 3.5L3.5 8.5" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    passTick: `<svg width="9.5" height="9.5" viewBox="0 0 12 12" style="display:block;"><path d="M2.4 6.3L4.9 8.7L9.6 3.4" fill="none" stroke="#1e7b4a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    failCross: `<svg width="8.5" height="8.5" viewBox="0 0 12 12" style="display:block;"><path d="M3 3L9 9M9 3L3 9" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    evalOk: `<svg width="8" height="8" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;"><path d="M2.2 6.3L4.8 8.8L9.8 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    evalBad: `<svg width="7.5" height="7.5" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;"><path d="M3 3L9 9M9 3L3 9" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>`,
    evalNa: `<svg width="7.5" height="7.5" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;"><path d="M2.5 6H9.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    evalWarn: `<svg width="8" height="8" viewBox="0 0 12 12" style="flex-shrink:0;display:inline-block;"><path d="M6 2.5V6.8M6 9.3V9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    verdictOk: `<svg width="11" height="11" viewBox="0 0 16 16" style="display:block;flex-shrink:0;"><path d="M3.2 8.4L6.5 11.6L12.8 4.6" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    verdictFail: `<svg width="10.5" height="10.5" viewBox="0 0 16 16" style="display:block;flex-shrink:0;"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round"/></svg>`,
    eimzaSeal: `<svg width="118" height="36" viewBox="0 0 144 42" style="display:block;flex-shrink:0;"><g transform="translate(2,2)"><path d="M11 25L7 37L13.5 33.5L16 38L17.5 26Z" fill="#b42318"/><path d="M12.5 25.5L9.8 34.2L13.2 32.3L14.8 25.8Z" fill="#f59e0b"/><path d="M21 25L25 37L18.5 33.5L16 38L14.5 26Z" fill="#b42318"/><path d="M19.5 25.5L22.2 34.2L18.8 32.3L17.2 25.8Z" fill="#f59e0b"/><circle cx="16" cy="14.5" r="12" fill="#b42318"/><circle cx="16" cy="14.5" r="9.6" fill="none" stroke="#fbbf24" stroke-width="1.8"/><circle cx="16" cy="14.5" r="7.5" fill="#991b1b"/><path d="M12.6 14.7L15 17.1L19.6 12.1" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g><text x="38" y="19" fill="#b42318" font-size="13.5" font-weight="700" font-family="'IBM Plex Sans', sans-serif" letter-spacing="-0.2">e-imzalıdır</text><text x="38" y="31" fill="#475569" font-size="7.2" font-weight="600" font-family="'IBM Plex Mono', monospace" letter-spacing="0.2">5070 SAYILI KANUN</text></svg>`
};
window.IBM_SVG_ICONS = IBM_SVG_ICONS;

function formatSymbolBadge(sym) {
    if (!sym) return '';
    const activeTheme = (typeof getPdfTheme === 'function') ? getPdfTheme() : '';
    const isIbm = (typeof isIbmTheme === 'function') && isIbmTheme(activeTheme);
    if (isIbm) {
        if (sym === '✓') return `<span class="ibm-svg-badge is-ok" title="Uygun">${IBM_SVG_ICONS.passTick}</span>`;
        if (sym === 'X' || sym === '✕') return `<span class="ibm-svg-badge is-bad" title="Uygun Değil">${IBM_SVG_ICONS.failCross}</span>`;
        if (sym === 'N') return `<span class="ibm-svg-badge is-na" title="Uygulaması Yok">N</span>`;
        if (sym === 'G') return `<span class="ibm-svg-badge is-unseen" title="Görülemedi">G</span>`;
        return `<span class="ibm-svg-badge is-na">${escapeHtml(sym)}</span>`;
    }
    const isRams = (typeof isRamsTheme === 'function') && isRamsTheme(activeTheme);
    if (isRams) {
        if (sym === '✓') {
            return `<span class="tkm-sym-badge tkm-badge-ok" title="Uygun"><svg width="9" height="9" viewBox="0 0 12 12" style="display:block;flex-shrink:0;" aria-hidden="true"><path d="M2.2 6.3L4.9 8.9L9.8 3.2" fill="none" stroke="#14573a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
        }
        if (sym === 'X' || sym === '✕') {
            return `<span class="tkm-sym-badge tkm-badge-bad" title="Uygun Değil"><svg width="8" height="8" viewBox="0 0 12 12" style="display:block;flex-shrink:0;" aria-hidden="true"><path d="M3 3L9 9M9 3L3 9" fill="none" stroke="#7a1812" stroke-width="2.1" stroke-linecap="round"/></svg></span>`;
        }
        if (sym === 'N' || sym === 'G') {
            return `<span class="tkm-sym-badge tkm-badge-neutral">${sym}</span>`;
        }
        return `<span class="tkm-sym-badge tkm-badge-default">${escapeHtml(sym)}</span>`;
    }
    let cls = 'tkm-badge-default';
    if (sym === '✓') cls = 'tkm-badge-ok';
    else if (sym === 'X' || sym === '✕') cls = 'tkm-badge-bad';
    else if (sym === 'N' || sym === 'G') cls = 'tkm-badge-neutral';
    return `<span class="tkm-sym-badge ${cls}">${sym}</span>`;
}

function buildIbmPageHeader(reportMainTitle, pageIdx = 0, ibmMeta = null) {
    const branding = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getSettings() : DEFAULT_COMPANY_BRANDING;
    const logoSrc = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getLogoSrc() : 'assets/tekkomer_logo.png';
    const showTurkak = branding.showTurkakLogo !== false;
    const turkakLogoSrc = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getTurkakLogoSrc() : 'assets/turkak_logo.jpg';
    const accNo = branding.accreditationNo || 'AB-0227-M';
    const safeCompanyFullName = String(branding.companyFullName || 'TEKNİK KONTROL MERKEZİ BELGELENDİRME A.Ş.').replace(/KOMTROL/gi, 'KONTROL');

    const cPhone = String(branding.companyPhone || '').trim();
    const cWeb = String(branding.companyWeb || '').trim();
    const cEmail = String(branding.companyEmail || '').trim();
    const hasCustomContact = Boolean(cPhone || cWeb || cEmail);
    const contactJoined = hasCustomContact
        ? [cPhone, cEmail, cWeb].filter(Boolean).map(escapeHtml).join(' &middot; ')
        : '+90 (216) 526 61 41 &middot; info@tkmkontrol.com &middot; www.tkmkontrol.com';

    const meta = ibmMeta || {};
    const rawTitle = String(meta.cleanTitle || reportMainTitle || 'Periyodik Kontrol Raporu')
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    const fullOfficialTitle = /periyodik\s+kontrol\s+raporu/i.test(rawTitle)
        ? rawTitle
        : `${rawTitle} Periyodik Kontrol Raporu`;

    const rawFormCode = String(meta.formCode || 'ZPKR02').split(',')[0].trim() || 'ZPKR02';
    const docCode = (rawFormCode.includes('318') || rawFormCode.includes('ZPKR02')) ? 'ZPKR02' : rawFormCode;
    const reportNo = meta.reportNo || '';

    // SAYFA 2-N: Kompakt Çalışan Üstbilgi (Altbilgi ile doküman kodu tekrarı kaldırıldı)
    if (pageIdx > 0) {
        return `
            <div class="ibm-running-header">
                <div class="ibm-rh-left">
                    <img src="${logoSrc}" alt="Logo" class="ibm-rh-logo">
                    <div style="min-width:0;">
                        <div class="ibm-rh-company">${escapeHtml(safeCompanyFullName)}</div>
                        <div class="ibm-rh-sub">${escapeHtml(fullOfficialTitle)}</div>
                    </div>
                </div>
                <div class="ibm-rh-right">
                    <div class="ibm-rh-repno">${escapeHtml(reportNo || '—')}</div>
                    <div class="ibm-rh-acc">TÜRKAK ${escapeHtml(accNo)}</div>
                </div>
            </div>
        `;
    }

    // SAYFA 1: Kurumsal Antet + Resmi Başlık + Bakanlık 5 Satırlık Doküman Künyesi (Sıfır Tekrar / Sıfır Telemetri)
    return `
        <div class="ibm-p1-header-wrap">
            <div class="ibm-p1-brand-bar">
                <div class="ibm-p1-brand-left">
                    <img src="${logoSrc}" alt="Logo" class="ibm-p1-logo">
                    <div style="min-width:0;">
                        <div class="ibm-p1-company">${escapeHtml(safeCompanyFullName)}</div>
                        <div class="ibm-p1-contact">${contactJoined}</div>
                    </div>
                </div>
                ${showTurkak ? `<img src="${turkakLogoSrc}" alt="TÜRKAK ${escapeHtml(accNo)}" class="ibm-p1-turkak">` : ''}
            </div>

            <div class="ibm-hero-row">
                <div class="ibm-hero-left">
                    <div class="ibm-hero-title">${escapeHtml(fullOfficialTitle)}</div>
                </div>

                <div class="ibm-doc-meta">
                    <div class="ibm-doc-meta-row"><span>Doküman Kodu</span><span class="ibm-mono">${escapeHtml(docCode)}</span></div>
                    <div class="ibm-doc-meta-row"><span>Yayım Tarihi</span><span class="ibm-mono">18.07.2025</span></div>
                    <div class="ibm-doc-meta-row"><span>Revizyon No</span><span class="ibm-mono">-</span></div>
                    <div class="ibm-doc-meta-row"><span>Revizyon Tarihi</span><span class="ibm-mono">-</span></div>
                    <div class="ibm-doc-meta-row"><span>Yürürlük Tarihi</span><span class="ibm-mono">01.09.2025</span></div>
                </div>
            </div>
        </div>
    `;
}

function buildTkmPageHeader(reportMainTitle, pageIdx = 0, ibmMeta = null) {
    const activeTheme = (typeof getPdfTheme === 'function') ? getPdfTheme() : 'classic';
    if (typeof isIbmTheme === 'function' && isIbmTheme(activeTheme)) {
        return buildIbmPageHeader(reportMainTitle, pageIdx, ibmMeta);
    }

    const branding = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getSettings() : DEFAULT_COMPANY_BRANDING;
    const logoSrc = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getLogoSrc() : 'assets/tekkomer_logo.png';
    const showTurkak = branding.showTurkakLogo !== false;
    const turkakLogoSrc = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getTurkakLogoSrc() : 'assets/turkak_logo.jpg';
    const accNo = branding.accreditationNo || 'AB-0227-M';
    const safeCompanyFullName = String(branding.companyFullName || 'TEKNİK KONTROL MERKEZİ BELGELENDİRME A.Ş.').replace(/KOMTROL/gi, 'KONTROL');

    const cPhone = String(branding.companyPhone || '').trim();
    const cWeb = String(branding.companyWeb || '').trim();
    const cEmail = String(branding.companyEmail || '').trim();
    const hasCustomContact = Boolean(cPhone || cWeb || cEmail);

    const contactLine1 = hasCustomContact
        ? escapeHtml(cPhone)
        : 'T: +90 (216) 526 61 41 &nbsp;&nbsp; F: +90 (216) 526 61 40';
    const contactLine2 = hasCustomContact
        ? [cEmail, cWeb].filter(Boolean).map(escapeHtml).join(' &nbsp;&nbsp; ')
        : 'info@tkmkontrol.com &nbsp;&nbsp; www.tkmkontrol.com';

    return `
        <div class="tkm-header">
            <div style="display:flex;justify-content:center;align-items:center;padding-left:2px;overflow:visible;">
                <img src="${logoSrc}" alt="TEKKOMER Logo" style="width:78px;height:70px;object-fit:contain;object-position:center;display:block;">
            </div>
            <div style="text-align:center;padding:0 6px;">
                <div style="font-size:11.2pt;font-weight:700;color:#222222;letter-spacing:0.2px;margin-bottom:1px;line-height:1.15;">
                    ${escapeHtml(safeCompanyFullName)}
                </div>
                ${contactLine1 ? `<div style="font-size:7.6pt;color:#222222;line-height:1.2;">${contactLine1}</div>` : ''}
                ${contactLine2 ? `<div style="font-size:7.6pt;color:#222222;line-height:1.2;margin-bottom:2px;">${contactLine2}</div>` : ''}
                <div class="tkm-header-title" style="font-size:10.5pt;font-weight:700;color:#222222;line-height:1.12;text-transform:uppercase;">
                    ${reportMainTitle}
                </div>
                <div class="tkm-header-acc" style="font-size:9pt;font-weight:400;color:#333333;margin-top:1px;letter-spacing:0.3px;">
                    PERİYODİK KONTROL RAPORU
                </div>
            </div>
            <div style="display:flex;justify-content:center;align-items:center;">
                ${showTurkak ? `<img src="${turkakLogoSrc}" alt="Akreditasyon ${escapeHtml(accNo)}" style="width:68px;height:84px;object-fit:contain;display:block;">` : `<div style="width:68px;"></div>`}
            </div>
        </div>
    `;
}



function buildTkmPageFooter(formCode, reportNo, pageNum, totalPages) {

    const branding = (typeof CompanySettingsManager !== 'undefined') ? CompanySettingsManager.getSettings() : DEFAULT_COMPANY_BRANDING;
    const safeCompanyFullName = String(branding.companyFullName || 'TEKNİK KONTROL MERKEZİ BELGELENDİRME A.Ş.').replace(/KOMTROL/gi, 'KONTROL');

    const disclaimer = ((branding.footerDisclaimer || DEFAULT_COMPANY_BRANDING.footerDisclaimer))
        .replace(/\{COMPANY_NAME\}/g, safeCompanyFullName)
        .replace(/KOMTROL/gi, 'KONTROL');

    const activeTheme = (typeof getPdfTheme === 'function') ? getPdfTheme() : 'classic';
    const isIbm = (typeof isIbmTheme === 'function') && isIbmTheme(activeTheme);

    if (isIbm) {
        const baseFormCode = String(formCode || 'FR.01').split(',')[0].trim() || 'FR.01';
        const docCode = (baseFormCode.includes('318') || baseFormCode.includes('ZPKR02'))
            ? 'ZPKR02'
            : baseFormCode;
        const isLastPage = Number(pageNum) >= Number(totalPages);
        // Yasal sorumluluk beyanını yalnızca son sayfada göster; ara sayfalarda tek satır temiz altbilgi bırak
        const ibmDisclaimer = disclaimer
            .replace(/\s*Bu rapor elektronik ortamda[^.]*\.\s*/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        return `
            <div class="tkm-footer${isLastPage ? ' has-disclaimer' : ''}">
                ${isLastPage ? `<div class="tkm-footer-disclaimer">${escapeHtml(ibmDisclaimer)}</div>` : ''}
                <div class="tkm-footer-meta ibm-footer-meta">
                    <span style="text-align:left;white-space:nowrap;"><strong>${escapeHtml(docCode)}</strong> &middot; Yayım: 18.07.2025 &middot; Yürürlük: 01.09.2025</span>
                    <span class="ibm-mono" style="text-align:center;font-weight:600;color:#0f172a;white-space:nowrap;">${escapeHtml(reportNo || '—')}</span>
                    <span class="ibm-num" style="text-align:right;font-weight:700;color:#0f172a;white-space:nowrap;">Sayfa ${pageNum} / ${totalPages}</span>
                </div>
            </div>
        `;
    }

    const isRams = (typeof isRamsTheme === 'function') && isRamsTheme(activeTheme);

    if (isRams) {
        const baseFormCode = String(formCode || 'FR.01').split(',')[0].trim() || 'FR.01';
        const docCode = (baseFormCode.includes('318') || baseFormCode.includes('ZPKR02'))
            ? 'ZPKR02'
            : baseFormCode;

        return `

        <div class="tkm-footer">

            <div class="tkm-footer-disclaimer">

                ${escapeHtml(disclaimer)}

            </div>

            <div class="tkm-footer-doc-line">
                <span>Doküman Kodu: <strong>${escapeHtml(docCode)}</strong></span>
                <span class="tkm-fdoc-sep">&middot;</span>
                <span>Yayım Tarihi: <strong>18.07.2025</strong></span>
                <span class="tkm-fdoc-sep">&middot;</span>
                <span>Revizyon No / Tarihi: <strong>- / -</strong></span>
                <span class="tkm-fdoc-sep">&middot;</span>
                <span>Yürürlük Tarihi: <strong>01.09.2025</strong></span>
            </div>

            <div class="tkm-footer-meta">

                <span style="width:33%;text-align:left;"></span>

                <span style="width:34%;text-align:center;">${escapeHtml(reportNo)}</span>

                <span style="width:33%;text-align:right;">${pageNum} / ${totalPages}</span>

            </div>

        </div>

    `;
    }

    const revDefault = branding.defaultRevisionInfo || 'REV.00 / YT: 01.09.2025';

    let displayFormCode = formCode || 'FR.01';

    if (!displayFormCode.includes('REV') && !displayFormCode.includes('RT:')) {

        displayFormCode = `${displayFormCode}, ${revDefault}`;

    }

    return `

        <div class="tkm-footer">

            <div class="tkm-footer-disclaimer">

                ${escapeHtml(disclaimer)}

            </div>

            <div class="tkm-footer-meta">

                <span style="width:38%;text-align:left;">${escapeHtml(displayFormCode)}</span>

                <span style="width:34%;text-align:center;">${escapeHtml(reportNo)}</span>

                <span style="width:28%;text-align:right;">${pageNum} / ${totalPages}</span>

            </div>

        </div>

    `;

}



function buildTkmOnaySection(insp, sectionNumber = '10', customTitle = null) {

    const activeTheme = (typeof getPdfTheme === 'function') ? getPdfTheme() : 'classic';
    const isIbm = (typeof isIbmTheme === 'function') && isIbmTheme(activeTheme);

    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || {

        fullName: 'Ali Şamil Aytekin',

        title: 'Elektrik Mühendisi',

        ministryRegNo: 'K2023224376',

        diplomaNoDate: '249538 / 28.09.2022'

    };

    const inspectorName = (insp && insp.inspector_name) || curUser.fullName || 'Ali Şamil Aytekin';

    const inspectorTitle = (insp && insp.inspector_title) || curUser.title || 'Elektrik Mühendisi';

    const ministryNo = (insp && insp.ministry_reg_no) || curUser.ministryRegNo || 'K2023224376';

    const diplomaNo = (insp && insp.diploma_no) || curUser.diplomaNoDate || '249538 / 28.09.2022';

    const reportNoVal = (insp && insp.report_no) || '';

    if (isIbm) {
        const secNumText = `${String(sectionNumber || '11').replace(/\.$/, '')}.`;
        const headingText = customTitle
            ? String(customTitle).replace(/^\d+\.\s*/, '')
            : 'PERİYODİK KONTROLLERİ YAPMAYA YETKİLİ KİŞİ BİLGİLERİ VE ONAY';

        const qrPayload = (insp && insp.portal_report_url)
            ? insp.portal_report_url
            : `https://tkmkontrol.com/verify/${encodeURIComponent(reportNoVal || 'TKM')}`;
        const svgQrSrc = (typeof window.generateQrDataUrl === 'function')
            ? window.generateQrDataUrl(qrPayload)
            : '';
        const qrSrc = svgQrSrc || ((window.TKM_EMBEDDED_ASSETS && window.TKM_EMBEDDED_ASSETS.qrDefault) || 'assets/qr_default.jpg');
        const verifyDisplay = (insp && insp.portal_verify_code) || reportNoVal || '';
        const verifyShortUrl = String(qrPayload || '')
            .replace(/^https?:\/\//i, '')
            .replace(/\/+$/, '');
        const approvalDateVal = (insp && insp.inspection_date)
            || (typeof AppState !== 'undefined' && AppState.currentFormData && AppState.currentFormData.companyInfo && AppState.currentFormData.companyInfo.reportDate)
            || '';

        const hasCustomSig = Boolean(curUser && curUser.signatureImage && !String(curUser.signatureImage).includes('eimza.jpg'));
        const eimzaMarkup = hasCustomSig
            ? `<img src="${curUser.signatureImage}" alt="e-imzalıdır" style="height:40px;max-width:140px;object-fit:contain;display:block;mix-blend-mode:multiply;">`
            : IBM_SVG_ICONS.eimzaSeal;

        return `
            <div class="ibm-sec-head" style="margin-top:11px !important;"><span class="ibm-sec-num">${escapeHtml(secNumText)}</span><span>${escapeHtml(headingText)}</span></div>
            <div class="ibm-approval-card">
                <table class="ibm-approval-table">
                    <tbody>
                        <tr>
                            <td class="ibm-lbl">Adı Soyadı</td>
                            <td class="ibm-val">${escapeHtml(inspectorName)}</td>
                        </tr>
                        <tr>
                            <td class="ibm-lbl">Mesleği</td>
                            <td class="ibm-val">${escapeHtml(inspectorTitle)}</td>
                        </tr>
                        <tr>
                            <td class="ibm-lbl">Yetkili Kişi Kayıt Numarası</td>
                            <td class="ibm-val ibm-mono">${escapeHtml(ministryNo || '')}</td>
                        </tr>
                        <tr>
                            <td class="ibm-lbl">Diploma No / Tarih</td>
                            <td class="ibm-val ibm-num">${escapeHtml(diplomaNo || '')}</td>
                        </tr>
                    </tbody>
                </table>
                <div class="ibm-ap-sig-col">
                    <div class="ibm-ap-sig-head">İmza ve Onay</div>
                    <div class="ibm-ap-sig-body">
                        ${eimzaMarkup}
                        ${approvalDateVal ? `<div class="ibm-ap-sig-date ibm-num">Onay Tarihi: <strong>${escapeHtml(approvalDateVal)}</strong></div>` : ''}
                    </div>
                </div>
                <div class="ibm-ap-qr-col">
                    <div class="ibm-ap-qr-frame">
                        <img src="${qrSrc}" alt="QR" style="width:74px;height:74px;display:block;image-rendering:pixelated;">
                    </div>
                    ${verifyDisplay ? `<div class="ibm-mono" style="font-size:6pt;font-weight:700;color:#0f172a;margin-top:3.5px;line-height:1.15;">${escapeHtml(verifyDisplay)}</div>` : ''}
                    ${verifyShortUrl ? `<div class="ibm-ap-qr-url">${escapeHtml(verifyShortUrl)}</div>` : ''}
                </div>
            </div>
            <div class="ibm-copy-clause">Bu rapor elektronik ortamda bir (1) nüsha olarak hazırlanmıştır.</div>
        `;
    }

    const hasPortalQr = Boolean(insp && insp.portal_report_url && typeof window.generateQrDataUrl === 'function');

    const qrSrc = hasPortalQr
        ? window.generateQrDataUrl(insp.portal_report_url)
        : ((window.TKM_EMBEDDED_ASSETS && window.TKM_EMBEDDED_ASSETS.qrDefault) || 'assets/qr_default.jpg');

    const verifyCodeHtml = (insp && insp.portal_verify_code)
        ? `<div style="font-size:6pt;font-family:monospace;font-weight:700;color:#111;margin-top:2px;letter-spacing:0.3px;">Doğrulama: ${escapeHtml(insp.portal_verify_code)}</div>`
        : '';

    const qrImgSize = verifyCodeHtml ? '70px' : '76px';

    const eimzaSrc = curUser.signatureImage || (window.TKM_EMBEDDED_ASSETS && window.TKM_EMBEDDED_ASSETS.eimza) || 'assets/eimza.jpg';

    return `

        <div class="tkm-sec-title">${customTitle || `${sectionNumber}. ONAY`}</div>

        <table class="tkm-table">

            <colgroup>

                <col style="width:19%;">

                <col style="width:48%;">

                <col style="width:33%;">

            </colgroup>

            <thead>

                <tr>

                    <th style="border:1px solid #000;"></th>

                    <th style="border:1px solid #000;text-align:center;font-weight:700;">Muayene Personeli</th>

                    <th style="border:1px solid #000;text-align:center;font-weight:700;">Kare Kod</th>

                </tr>

            </thead>

            <tbody>

                <tr>

                    <td style="font-weight:700;text-align:left;">Adı Soyadı / Mesleği</td>

                    <td style="text-align:center;font-weight:bold;">${inspectorName} / ${inspectorTitle}</td>

                    <td rowspan="4" style="text-align:center;vertical-align:middle;padding:4px;">

                        <img src="${qrSrc}" alt="QR Code" style="width:${qrImgSize};height:${qrImgSize};object-fit:contain;display:inline-block;">${verifyCodeHtml}

                    </td>

                </tr>

                <tr>

                    <td style="font-weight:700;text-align:left;">Bakanlık Kayıt No</td>

                    <td style="text-align:center;font-weight:bold;">${ministryNo}</td>

                </tr>

                <tr>

                    <td style="font-weight:700;text-align:left;">Diploma No / Tarih</td>

                    <td style="text-align:center;font-weight:bold;">${diplomaNo}</td>

                </tr>

                <tr style="height:44px;">

                    <td style="font-weight:700;text-align:left;vertical-align:middle;">İmza</td>

                    <td style="text-align:center;vertical-align:middle;padding:3px;">

                        <img src="${eimzaSrc}" alt="e-imzalıdır" style="height:34px;object-fit:contain;display:inline-block;">

                    </td>

                </tr>

            </tbody>

        </table>
        <div style="font-size:6.8pt;color:#333333;margin-top:2px;text-align:left;font-style:italic;">
            Bu rapor elektronik ortamda 1 (bir) nüsha olarak hazırlanmıştır.
        </div>
    `;
}



function triggerBrowserPrint() {

    const insp = AppState.currentInspection;

    const reportNo = (insp && insp.report_no) ? insp.report_no : 'TKM_A4_Rapor';

    const customer = (insp && insp.customer_name) ? insp.customer_name.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '_').slice(0, 28) : 'Rapor';

    const equipment = (insp && insp.equipment_name) ? String(insp.equipment_name).trim().slice(0, 32) : 'Periyodik Kontrol';

    const jobTitle = `${reportNo}_${customer}`;

    // Dinamik PDF /Title metaverisi (Tarayıcı sekmesinde ve PDF özelliklerinde uygulama adı yerine rapor kimliği görünür)
    const prevDocTitle = document.title;
    const pdfMetaTitle = `${reportNo} · ${equipment} · ${(insp && insp.customer_name) || 'Rapor'}`;
    document.title = pdfMetaTitle;
    const restoreTitle = () => {
        document.title = prevDocTitle;
        window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);
    setTimeout(restoreTitle, 6000);

    if (typeof showToast === 'function') {
        showToast('PDF Yazdırma / Kaydetme ekranı açılıyor... Açılan ekranda üstten "PDF Olarak Kaydet"i seçebilirsiniz.', 4500);
    }

    // Native Android WebView PrintManager support (100% Offline A4 PDF export)

    if (window.AndroidBridge && typeof window.AndroidBridge.printA4Report === 'function') {

        try {

            window.AndroidBridge.printA4Report(jobTitle);

            return;

        } catch (err) {

            console.warn('AndroidBridge.printA4Report fallback to window.print:', err);

        }

    }

    window.print();

}

let _emailModalReportsPool = [];

function getResolvedRecipientEmail(wo, insp, ci) {
    return (
        (ci && ci.contactEmail) ||
        (insp && (insp.contact_email || insp.customer_email)) ||
        (wo && (wo.contact_email || wo.customer_email)) ||
        (function() { try { return localStorage.getItem('enlab_last_recipient_email') || ''; } catch (e) { return ''; } })() ||
        ''
    ).trim();
}

function onReportEmailRecipientChange(val) {
    const clean = (val || '').trim();
    try {
        if (clean) localStorage.setItem('enlab_last_recipient_email', clean);
    } catch (e) {}
    if (AppState.currentFormData && AppState.currentFormData.companyInfo) {
        AppState.currentFormData.companyInfo.contactEmail = clean;
    }
    if (AppState.currentInspection) {
        AppState.currentInspection.contact_email = clean;
    }
    const woId = (AppState.currentWorkOrder && AppState.currentWorkOrder.id) || (AppState.currentInspection && AppState.currentInspection.work_order_id);
    if (woId && typeof saveWorkOrderEmailRealtime === 'function') {
        saveWorkOrderEmailRealtime(woId, clean);
    }
}

function renderEmailModalMultiList(reports, preselectedIds) {
    const sec = document.getElementById('reportEmailMultiSection');
    const listEl = document.getElementById('reportEmailMultiList');
    if (!sec || !listEl) return;

    _emailModalReportsPool = Array.isArray(reports) ? reports : [];
    if (_emailModalReportsPool.length <= 1) {
        sec.classList.add('hidden');
        listEl.innerHTML = '';
        return;
    }

    sec.classList.remove('hidden');
    const selectedSet = new Set((preselectedIds || []).map(x => String(x)));
    listEl.innerHTML = _emailModalReportsPool.map((item, idx) => {
        const isChecked = selectedSet.has(String(item.id));
        const eqName = item.equipment_name || 'Periyodik Kontrol Raporu';
        const rNo = item.report_no || `Rapor-${idx + 1}`;
        return `
            <label class="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/90 hover:bg-slate-800/80 border border-slate-800 cursor-pointer transition">
                <div class="flex items-center gap-2 min-w-0">
                    <input type="checkbox" name="emailReportItemCb" value="${item.id}" ${isChecked ? 'checked' : ''}
                        onchange="rebuildEmailTextFromSelection()"
                        class="w-4 h-4 accent-sky-500 rounded shrink-0">
                    <span class="font-bold text-slate-100 text-xs truncate">${escapeHtml(eqName)}</span>
                </div>
                <span class="text-[10px] font-mono text-slate-400 shrink-0">${escapeHtml(rNo)}</span>
            </label>
        `;
    }).join('');
}

function toggleAllEmailReports(selectAll = true) {
    const boxes = document.querySelectorAll('input[name="emailReportItemCb"]');
    const allChecked = Array.from(boxes).every(cb => cb.checked);
    const targetState = selectAll ? !allChecked : false;
    boxes.forEach(cb => { cb.checked = targetState; });
    rebuildEmailTextFromSelection();
}

function rebuildEmailTextFromSelection() {
    const subjectInput = document.getElementById('reportEmailSubject');
    const bodyInput = document.getElementById('reportEmailBody');
    if (!subjectInput || !bodyInput) return;

    const insp = AppState.currentInspection || {};
    const fd = AppState.currentFormData || {};
    const ci = fd.companyInfo || {};
    const woId = insp.work_order_id || (AppState.currentWorkOrder && AppState.currentWorkOrder.id) || (_emailModalReportsPool[0] && _emailModalReportsPool[0].work_order_id);
    const dbWo = woId && window.OfflineDB?.state?.workOrders
        ? window.OfflineDB.state.workOrders.find(w => String(w.id) === String(woId))
        : null;
    const wo = dbWo || AppState.currentWorkOrder || {};

    const checkedIds = Array.from(document.querySelectorAll('input[name="emailReportItemCb"]:checked')).map(cb => String(cb.value));
    let selectedReports = _emailModalReportsPool.filter(r => checkedIds.includes(String(r.id)));

    if (selectedReports.length === 0 && _emailModalReportsPool.length > 0) {
        selectedReports = [_emailModalReportsPool[0]];
    }

    // Refresh selected report objects from OfflineDB if available so freshly uploaded portal URLs are included
    selectedReports = selectedReports.map(r => {
        const fresh = (r && r.id && window.OfflineDB?.state?.inspections)
            ? window.OfflineDB.state.inspections.find(x => String(x.id) === String(r.id))
            : null;
        return fresh ? Object.assign({}, r, fresh) : r;
    });

    const customer = (
        (selectedReports[0] && (selectedReports[0].customer_name || selectedReports[0].company_name)) ||
        wo.customer_name ||
        wo.company_name ||
        insp.customer_name ||
        ci.firmName ||
        'Firmanız'
    ).trim();

    const pdfBtnLabel = document.getElementById('btnDownloadSelectedPdfLabel');
    if (pdfBtnLabel) {
        pdfBtnLabel.textContent = selectedReports.length > 1
            ? `Seçili ${selectedReports.length} Raporu Tek PDF Olarak Kaydet / İndir`
            : 'Seçili Raporu PDF Olarak Kaydet / İndir';
    }

    const portalFolderUrl = wo.portal_folder_url || (selectedReports.find(r => r && r.portal_folder_url) || {}).portal_folder_url || '';
    const portalPin = wo.portal_pin || '';
    const portalUsername = wo.portal_customer_username || '';
    const portalPassword = wo.portal_customer_password || '';
    const portalSiteUrl = (typeof CloudPortal !== 'undefined' && CloudPortal.getConfig) ? CloudPortal.getConfig().portalUrl : 'https://hizli-rapor-portal.vercel.app';

    if (selectedReports.length <= 1) {
        const r = selectedReports[0] || insp;
        const reportNo = r.report_no || ci.reportNo || 'TKM-RAPOR';
        const equipment = r.equipment_name || ci.equipmentName || 'Periyodik Kontrol';
        const safeCust = customer.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '_').slice(0, 25);
        const pdfFileName = `${reportNo}_${safeCust}.pdf`;

        const portalBlockLines = [];
        if (portalFolderUrl || r.portal_report_url || portalUsername) {
            portalBlockLines.push('İNTERNET ÜZERİNDEN RAPOR GÖRÜNTÜLEME (Yalnızca firmanıza özeldir):');
            if (portalUsername) {
                portalBlockLines.push(`- Portal Giriş Adresi: ${portalSiteUrl}`);
                portalBlockLines.push(`- Müşteri Kullanıcı Adı: ${portalUsername}`);
                if (portalPassword) portalBlockLines.push(`- Müşteri Şifresi: ${portalPassword}`);
            }
            if (portalFolderUrl) portalBlockLines.push(`- Müşteri Klasörü: ${portalFolderUrl}`);
            if (portalPin) portalBlockLines.push(`- Ek Erişim PIN Şifresi: ${portalPin}`);
            if (r.portal_report_url) {
                portalBlockLines.push(`- Doğrudan Rapor Linki: ${r.portal_report_url}${r.portal_verify_code ? ` (Doğrulama Kodu: ${r.portal_verify_code})` : ''}`);
            }
        }
        const portalSection = portalBlockLines.length ? `\n\n${portalBlockLines.join('\n')}` : '';

        subjectInput.value = `Periyodik Kontrol Raporu - ${customer} (${equipment})`;
        bodyInput.value =
`Sayın Yetkili,

${customer} firmasında gerçekleştirilen periyodik kontrol çalışmasına ait ${equipment} (${reportNo}) raporu hazırlanmış olup ekte (${pdfFileName}) bilgilerinize sunulmuştur.${portalSection}

İyi çalışmalar dileriz.
ENLAB / TEKKOMER Periyodik Kontrol Muayene Kuruluşu`;
    } else {
        const listLines = selectedReports.map((r, i) => {
            const eq = r.equipment_name || 'Periyodik Kontrol Raporu';
            const rNo = r.report_no ? ` (${r.report_no})` : '';
            const rLink = r.portal_report_url ? `\n   Link: ${r.portal_report_url}${r.portal_verify_code ? ` · Kod: ${r.portal_verify_code}` : ''}` : '';
            return `${i + 1}. ${eq}${rNo}${rLink}`;
        }).join('\n');
        const safeCust = customer.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '_').slice(0, 25);
        const pdfFileName = `Periyodik_Kontrol_Raporlari_${selectedReports.length}_Adet_${safeCust}.pdf`;

        const portalHeaderLines = [];
        if (portalFolderUrl || portalUsername) {
            portalHeaderLines.push('İNTERNET ÜZERİNDEN RAPOR KLASÖRÜ (Yalnızca firmanıza özeldir):');
            if (portalUsername) {
                portalHeaderLines.push(`- Portal Giriş Adresi: ${portalSiteUrl}`);
                portalHeaderLines.push(`- Müşteri Kullanıcı Adı: ${portalUsername}`);
                if (portalPassword) portalHeaderLines.push(`- Müşteri Şifresi: ${portalPassword}`);
            }
            if (portalFolderUrl) portalHeaderLines.push(`- Müşteri Klasörü: ${portalFolderUrl}`);
            if (portalPin) portalHeaderLines.push(`- Ek Erişim PIN Şifresi: ${portalPin}`);
        }
        const portalSection = portalHeaderLines.length ? `\n\n${portalHeaderLines.join('\n')}` : '';

        subjectInput.value = `Periyodik Kontrol Raporları (${selectedReports.length} Adet) - ${customer}`;
        bodyInput.value =
`Sayın Yetkili,

${customer} firmasında gerçekleştirilen periyodik kontrol çalışmalarına ait aşağıdaki raporlar hazırlanmış olup ekte (${pdfFileName}) bilgilerinize sunulmuştur:

${listLines}${portalSection}

İyi çalışmalar dileriz.
ENLAB / TEKKOMER Periyodik Kontrol Muayene Kuruluşu`;
    }
}

function getSelectedEmailReportsList() {
    const checkedIds = Array.from(document.querySelectorAll('input[name="emailReportItemCb"]:checked')).map(cb => String(cb.value));
    let selectedReports = _emailModalReportsPool.filter(r => checkedIds.includes(String(r.id)));
    if (selectedReports.length === 0) {
        if (_emailModalReportsPool.length > 0) selectedReports = [_emailModalReportsPool[0]];
        else if (AppState.currentInspection) selectedReports = [AppState.currentInspection];
    }
    return selectedReports;
}

function loadInspectionFormDataObject(inspObj) {
    if (!inspObj) return {};
    let baseData = {};
    try {
        baseData = typeof inspObj.data_json === 'string' ? JSON.parse(inspObj.data_json || '{}') : (inspObj.form_data || {});
    } catch (e) {}
    let localData = null;
    try {
        const localRaw = localStorage.getItem(`enlab_insp_${inspObj.id}`);
        if (localRaw) localData = JSON.parse(localRaw);
    } catch (e) {}
    const formData = Object.assign({}, baseData || {}, localData || {});
    if (!formData.answers) formData.answers = {};
    if (!formData.tableRows) formData.tableRows = {};
    if (!formData.specializedFields) formData.specializedFields = {};
    if (!formData.specializedChecks) formData.specializedChecks = {};
    if (!formData.specializedRows) formData.specializedRows = [];
    if (!formData.photos) formData.photos = [];
    if (formData.defectNotes === undefined) formData.defectNotes = '';
    if (formData.generalNotes === undefined) formData.generalNotes = '';
    if (!formData.overallResult) formData.overallResult = 'UYGUN';
    if (!formData.grounding) formData.grounding = { details: {}, detected: {}, method: 'Çevrim empedansı', points: [], selectivity: [] };
    if (!formData.generator) formData.generator = { info: {}, equipment: {}, checks: {}, potential: {}, measurements: {}, battery: {}, devices: [] };
    if (window.MeasuringDevicesManager && typeof window.MeasuringDevicesManager.applyDefaultsToFormData === 'function') {
        window.MeasuringDevicesManager.applyDefaultsToFormData(formData, inspObj.template_id, false);
    }
    if (String(inspObj.template_id) === '2205' && Array.isArray(formData.measuringDevices) && formData.measuringDevices.length && (!formData.generator.devices || !formData.generator.devices.length)) {
        formData.generator.devices = formData.measuringDevices;
    }
    return formData;
}

function downloadSelectedEmailReportsAsPdf() {
    const selectedReports = getSelectedEmailReportsList();
    if (!selectedReports.length) {
        if (typeof showToast === 'function') showToast('Lütfen en az bir rapor seçin.', 'warning');
        return;
    }

    const printArea = document.getElementById('printableReportArea');
    const activePdfTheme = getPdfTheme();

    // Save current editor state so we don't disturb the user's open report
    const savedInsp = AppState.currentInspection;
    const savedFd = AppState.currentFormData;

    const allPagesHtml = [];

    try {
        for (let i = 0; i < selectedReports.length; i++) {
            const r = normalizeInspection(selectedReports[i]);
            let fd = loadInspectionFormDataObject(r);
            if (savedInsp && String(savedInsp.id) === String(r.id) && savedFd) {
                fd = savedFd;
            }
            AppState.currentInspection = r;
            AppState.currentFormData = fd;
            printOfficialReport(false, null, true);
            if (printArea && printArea.innerHTML) {
                allPagesHtml.push(printArea.innerHTML);
            }
        }
    } finally {
        AppState.currentInspection = savedInsp;
        AppState.currentFormData = savedFd;
    }

    if (printArea && allPagesHtml.length > 0) {
        printArea.setAttribute('data-pdf-theme', activePdfTheme);
        printArea.innerHTML = allPagesHtml.join('');
    }

    const first = selectedReports[0];
    const customer = ((first && (first.customer_name || first.company_name)) || 'Rapor').replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '_').slice(0, 25);
    const jobTitle = selectedReports.length > 1
        ? `Periyodik_Kontrol_Raporlari_${selectedReports.length}_Adet_${customer}`
        : `${first.report_no || 'TKM_Rapor'}_${customer}`;

    if (typeof showToast === 'function') {
        showToast('Açılan ekranda üstten "PDF Olarak Kaydet"i seçip telefonunuza kaydedin, ardından E-posta uygulamasında ataç (📎) ikonundan ekleyin.', 5000);
    }

    if (window.AndroidBridge && typeof window.AndroidBridge.printA4Report === 'function') {
        try {
            window.AndroidBridge.printA4Report(jobTitle);
            return;
        } catch (err) {
            console.warn('AndroidBridge.printA4Report error:', err);
        }
    }
    window.print();
}

function openReportEmailModal() {
    const insp = AppState.currentInspection || {};
    const fd = AppState.currentFormData || {};
    const ci = fd.companyInfo || {};
    const woId = insp.work_order_id || (AppState.currentWorkOrder && AppState.currentWorkOrder.id);
    const wo = (window.OfflineDB?.state?.workOrders || []).find(w => String(w.id) === String(woId)) || AppState.currentWorkOrder || {};

    let folderReports = [];
    if (woId && window.OfflineDB?.state?.inspections) {
        folderReports = window.OfflineDB.state.inspections.filter(i => String(i.work_order_id) === String(woId));
    } else if (Array.isArray(AppState.inspectionsCache) && AppState.inspectionsCache.length > 0) {
        folderReports = AppState.inspectionsCache;
    }
    if (folderReports.length === 0 && insp.id) {
        folderReports = [insp];
    }

    const modal = document.getElementById('reportEmailModal');
    if (!modal) return;

    const recipientInput = document.getElementById('reportEmailRecipient');
    if (recipientInput) {
        recipientInput.value = getResolvedRecipientEmail(wo, insp, ci);
    }

    renderEmailModalMultiList(folderReports, [insp.id || (folderReports[0] && folderReports[0].id)]);
    rebuildEmailTextFromSelection();

    modal.classList.remove('hidden');
}

async function openMultiReportEmailModal(workOrderId) {
    const woId = workOrderId || (AppState.currentWorkOrder && AppState.currentWorkOrder.id);
    let wo = AppState.currentWorkOrder || {};
    let reports = Array.isArray(AppState.inspectionsCache) ? AppState.inspectionsCache : [];

    if (woId) {
        try {
            const res = await fetch(`/api/work-orders/${woId}`);
            const data = await res.json();
            if (data.workOrder) {
                wo = normalizeWorkOrder(data.workOrder);
                AppState.currentWorkOrder = wo;
            }
            if (Array.isArray(data.inspections)) reports = data.inspections.map(normalizeInspection);
        } catch (e) {}
    }

    if (!reports.length) {
        if (typeof showToast === 'function') showToast('Bu klasörde gönderilecek rapor bulunamadı.', 'warning');
        return;
    }

    const modal = document.getElementById('reportEmailModal');
    if (!modal) return;

    const recipientInput = document.getElementById('reportEmailRecipient');
    if (recipientInput) {
        recipientInput.value = getResolvedRecipientEmail(wo, reports[0], null);
    }

    renderEmailModalMultiList(reports, reports.map(r => r.id));
    rebuildEmailTextFromSelection();

    modal.classList.remove('hidden');
}

function closeReportEmailModal() {
    const modal = document.getElementById('reportEmailModal');
    if (modal) modal.classList.add('hidden');
}

function restoreNativeDatabaseImmediately() {
    try {
        if (window.OfflineDB) {
            window.OfflineDB.init();
            window.OfflineDB.save();
        }
    } catch (e) {
        console.warn('Database restore warning:', e);
    }
}

function sendReportEmailDirect() {
    const recipient = (document.getElementById('reportEmailRecipient')?.value || '').trim();
    const subject = (document.getElementById('reportEmailSubject')?.value || 'Periyodik Kontrol Raporu').trim();
    const body = document.getElementById('reportEmailBody')?.value || '';

    if (recipient) {
        onReportEmailRecipientChange(recipient);
        // Copy recipient email to clipboard so user can paste with 1 tap if needed
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(recipient);
            }
        } catch (e) {}
    }

    const fullEmailText = recipient ? `Alıcı: ${recipient}\n\n${body}` : body;

    // 1. Native Android Share / Email Chooser via AndroidBridge
    if (window.AndroidBridge && typeof window.AndroidBridge.shareJsonBackup === 'function') {
        try {
            window.AndroidBridge.shareJsonBackup(subject, fullEmailText);
            // Restore actual offline DB immediately on both JS and UI threads
            restoreNativeDatabaseImmediately();
            setTimeout(restoreNativeDatabaseImmediately, 80);
            setTimeout(restoreNativeDatabaseImmediately, 350);
            setTimeout(restoreNativeDatabaseImmediately, 1000);
            if (typeof showToast === 'function') {
                showToast(recipient ? `E-posta ekranı açılıyor (Alıcı: ${recipient} panoya kopyalandı)` : 'E-posta / Paylaşım ekranı açılıyor...');
            }
            setTimeout(() => closeReportEmailModal(), 400);
            return;
        } catch (err) {
            console.warn('AndroidBridge email launch error:', err);
        }
    }

    // 2. Web Share API fallback
    if (navigator.share) {
        navigator.share({
            title: subject,
            text: fullEmailText
        }).then(() => {
            closeReportEmailModal();
        }).catch(() => {});
        return;
    }

    // 3. Desktop Browser Fallback via mailto:
    const mailtoUrl = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    try {
        const a = document.createElement('a');
        a.href = mailtoUrl;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { if (a.parentNode) document.body.removeChild(a); }, 300);
        if (typeof showToast === 'function') {
            showToast('E-posta uygulaması açılıyor...');
        }
        setTimeout(() => closeReportEmailModal(), 500);
    } catch (err) {
        console.error('Mailto link error:', err);
        copyReportEmailText();
    }
}

function shareReportViaWebShare() {
    sendReportEmailDirect();
}

function copyReportEmailText() {
    const body = document.getElementById('reportEmailBody')?.value || '';
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(body).then(() => {
            if (typeof showToast === 'function') {
                showToast('Rapor metni panoya kopyalandı! Dilediğiniz uygulamaya yapıştırabilirsiniz.', 3500);
            }
        }).catch(() => {
            fallbackCopyText(body);
        });
    } else {
        fallbackCopyText(body);
    }
}

function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand('copy');
        if (typeof showToast === 'function') {
            showToast('Rapor metni panoya kopyalandı!', 3000);
        }
    } catch (e) {
        if (typeof showToast === 'function') {
            showToast('Lütfen metni seçip kopyalayınız.', 3000);
        }
    }
    if (ta.parentNode) document.body.removeChild(ta);
}

window.openReportEmailModal = openReportEmailModal;
window.openMultiReportEmailModal = openMultiReportEmailModal;
window.closeReportEmailModal = closeReportEmailModal;
window.sendReportEmailDirect = sendReportEmailDirect;
window.shareReportViaWebShare = shareReportViaWebShare;
window.copyReportEmailText = copyReportEmailText;
window.onReportEmailRecipientChange = onReportEmailRecipientChange;
window.toggleAllEmailReports = toggleAllEmailReports;
window.rebuildEmailTextFromSelection = rebuildEmailTextFromSelection;
window.downloadSelectedEmailReportsAsPdf = downloadSelectedEmailReportsAsPdf;



AppState.a4Zoom = 1;



// --- AKROBAT / STANDART PDF PANZOOM MOTORU (TİTREMESİZ / SILKY SMOOTH) ---
let pdfViewerState = {
    zoom: 1,
    panX: 16,
    panY: 16,
    minZoom: 0.35,
    maxZoom: 3.2
};

let _rafId = null;

function clampPdfBounds() {
    const scrollContainer = document.getElementById('a4PreviewScrollContainer');
    const pagesContainer = document.getElementById('a4PreviewPagesContainer');
    if (!scrollContainer || !pagesContainer) return;

    const viewportW = scrollContainer.clientWidth || window.innerWidth;
    const viewportH = scrollContainer.clientHeight || window.innerHeight;
    const baseW = 794;
    const pages = pagesContainer.querySelectorAll('.tkm-a4-page');
    const pageCount = pages.length || 1;
    const baseH = pageCount * 1142;

    const scaledW = baseW * pdfViewerState.zoom;
    const scaledH = baseH * pdfViewerState.zoom;

    // YATAY SINIRLAR (SOL VE SAĞ LİMİTLER)
    if (scaledW <= viewportW) {
        // Ekrana tam sığıyorsa ortala
        pdfViewerState.panX = (viewportW - scaledW) / 2;
    } else {
        // En sola gidildiğinde sol kenar 16px payla durur
        // En sağa gidildiğinde sağ kenar 16px payla durur
        const maxPanX = 16;
        const minPanX = viewportW - scaledW - 16;
        pdfViewerState.panX = Math.min(maxPanX, Math.max(minPanX, pdfViewerState.panX));
    }

    // DÜŞEY SINIRLAR (YUKARI VE AŞAĞI LİMİTLER)
    if (scaledH <= viewportH) {
        pdfViewerState.panY = Math.max(16, (viewportH - scaledH) / 2);
    } else {
        // En yukarı gidildiğinde 1. sayfanın üstü 16px payla durur
        // En aşağı gidildiğinde son sayfanın altı 16px payla durur
        const maxPanY = 16;
        const minPanY = viewportH - scaledH - 16;
        pdfViewerState.panY = Math.min(maxPanY, Math.max(minPanY, pdfViewerState.panY));
    }
}

function renderPdfTransform(animate = false) {
    const pagesContainer = document.getElementById('a4PreviewPagesContainer');
    if (!pagesContainer) return;
    clampPdfBounds();
    if (animate) {
        pagesContainer.style.transition = 'transform 0.18s cubic-bezier(0.2, 0, 0, 1)';
    } else {
        pagesContainer.style.transition = 'none';
    }
    // Sub-pixel floating precision avoids pixel snapping jitter
    pagesContainer.style.transform = `translate3d(${pdfViewerState.panX.toFixed(2)}px, ${pdfViewerState.panY.toFixed(2)}px, 0) scale(${pdfViewerState.zoom.toFixed(4)})`;
}

function scheduleRender(animate = false) {
    if (_rafId) return;
    _rafId = requestAnimationFrame(() => {
        _rafId = null;
        renderPdfTransform(animate);
    });
}

function applyA4PreviewZoom() {
    renderPdfTransform(false);
}

function adjustA4PreviewZoom(delta) {
    const scrollContainer = document.getElementById('a4PreviewScrollContainer');
    const vw = (scrollContainer && scrollContainer.clientWidth) || window.innerWidth;
    const vh = (scrollContainer && scrollContainer.clientHeight) || window.innerHeight;
    const focalX = vw / 2;
    const focalY = vh / 2;

    const oldZ = pdfViewerState.zoom;
    const newZ = Math.max(pdfViewerState.minZoom, Math.min(pdfViewerState.maxZoom, oldZ + delta));
    const factor = newZ / oldZ;

    pdfViewerState.panX = focalX - (focalX - pdfViewerState.panX) * factor;
    pdfViewerState.panY = focalY - (focalY - pdfViewerState.panY) * factor;
    pdfViewerState.zoom = newZ;
    AppState.a4Zoom = newZ;

    renderPdfTransform(true);
}

let _touchState = {
    mode: 'none',
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    lastDist: 0,
    lastFocalX: 0,
    lastFocalY: 0,
    lastTapTime: 0
};

function initA4PinchZoom() {
    const scrollContainer = document.getElementById('a4PreviewScrollContainer');
    if (!scrollContainer || scrollContainer._pinchInitialized) return;
    scrollContainer._pinchInitialized = true;

    scrollContainer.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
            _touchState.mode = 'pan';
            _touchState.startX = e.touches[0].clientX;
            _touchState.startY = e.touches[0].clientY;
            _touchState.startPanX = pdfViewerState.panX;
            _touchState.startPanY = pdfViewerState.panY;

            // Çift Dokunma (Double Tap) ile Yakınlaştırma / Sığdırma
            const now = Date.now();
            if (now - _touchState.lastTapTime < 320) {
                const rect = scrollContainer.getBoundingClientRect();
                const tapX = e.touches[0].clientX - rect.left;
                const tapY = e.touches[0].clientY - rect.top;
                const vw = scrollContainer.clientWidth || window.innerWidth;
                const fitZoom = Math.max(0.35, Math.min(1.0, (vw - 32) / 794));

                if (pdfViewerState.zoom > fitZoom * 1.25) {
                    resetA4PreviewZoom();
                } else {
                    const targetZoom = 1.65;
                    const factor = targetZoom / pdfViewerState.zoom;
                    pdfViewerState.panX = tapX - (tapX - pdfViewerState.panX) * factor;
                    pdfViewerState.panY = tapY - (tapY - pdfViewerState.panY) * factor;
                    pdfViewerState.zoom = targetZoom;
                    AppState.a4Zoom = targetZoom;
                    renderPdfTransform(true);
                }
                _touchState.mode = 'none';
            }
            _touchState.lastTapTime = now;

        } else if (e.touches.length === 2) {
            _touchState.mode = 'pinch';
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const rect = scrollContainer.getBoundingClientRect();
            _touchState.lastDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            _touchState.lastFocalX = ((t1.clientX + t2.clientX) / 2) - rect.left;
            _touchState.lastFocalY = ((t1.clientY + t2.clientY) / 2) - rect.top;
        }
    }, { passive: false });

    scrollContainer.addEventListener('touchmove', (e) => {
        if (_touchState.mode === 'pan' && e.touches.length === 1) {
            e.preventDefault();
            const dx = e.touches[0].clientX - _touchState.startX;
            const dy = e.touches[0].clientY - _touchState.startY;
            pdfViewerState.panX = _touchState.startPanX + dx;
            pdfViewerState.panY = _touchState.startPanY + dy;
            scheduleRender(false);

        } else if (_touchState.mode === 'pinch' && e.touches.length === 2) {
            e.preventDefault();
            const t1 = e.touches[0];
            const t2 = e.touches[1];
            const rect = scrollContainer.getBoundingClientRect();
            const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            const currentFocalX = ((t1.clientX + t2.clientX) / 2) - rect.left;
            const currentFocalY = ((t1.clientY + t2.clientY) / 2) - rect.top;

            if (_touchState.lastDist > 10) {
                const scaleDelta = currentDist / _touchState.lastDist;
                const newZoom = Math.max(pdfViewerState.minZoom, Math.min(pdfViewerState.maxZoom, pdfViewerState.zoom * scaleDelta));
                const actualFactor = newZoom / pdfViewerState.zoom;

                // Odak noktasına göre pürüzsüz ölçekleme
                pdfViewerState.panX = currentFocalX - (currentFocalX - pdfViewerState.panX) * actualFactor;
                pdfViewerState.panY = currentFocalY - (currentFocalY - pdfViewerState.panY) * actualFactor;
                
                // İki parmağın merkezindeki kaymayı da birebir takip et (titremeyi yok eden formül)
                pdfViewerState.panX += (currentFocalX - _touchState.lastFocalX);
                pdfViewerState.panY += (currentFocalY - _touchState.lastFocalY);
                
                pdfViewerState.zoom = newZoom;
                AppState.a4Zoom = newZoom;

                _touchState.lastDist = currentDist;
                _touchState.lastFocalX = currentFocalX;
                _touchState.lastFocalY = currentFocalY;

                scheduleRender(false);
            }
        }
    }, { passive: false });

    scrollContainer.addEventListener('touchend', (e) => {
        if (e.touches.length === 0) {
            _touchState.mode = 'none';
            renderPdfTransform(true);
        } else if (e.touches.length === 1) {
            _touchState.mode = 'pan';
            _touchState.startX = e.touches[0].clientX;
            _touchState.startY = e.touches[0].clientY;
            _touchState.startPanX = pdfViewerState.panX;
            _touchState.startPanY = pdfViewerState.panY;
        }
    }, { passive: true });

    scrollContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.ctrlKey) {
            adjustA4PreviewZoom(e.deltaY < 0 ? 0.15 : -0.15);
        } else {
            pdfViewerState.panY -= e.deltaY;
            pdfViewerState.panX -= (e.deltaX || 0);
            scheduleRender(false);
        }
    }, { passive: false });
}

function resetA4PreviewZoom() {
    const scrollContainer = document.getElementById('a4PreviewScrollContainer');
    const vw = (scrollContainer && scrollContainer.clientWidth) || window.innerWidth || 1024;
    const fitZoom = Math.max(0.35, Math.min(1.0, (vw - 32) / 794));
    pdfViewerState.zoom = fitZoom;
    pdfViewerState.panX = 16;
    pdfViewerState.panY = 16;
    AppState.a4Zoom = fitZoom;
    renderPdfTransform(true);
}

function closeA4PreviewModal() {

    const modal = document.getElementById('a4PreviewModal');

    if (modal) modal.classList.add('hidden');

}

function isIbmTheme(theme) {
    if (!theme) return false;
    return theme === 'ibm_carbon' || theme === 'ibm' || theme === 'carbon' || theme === 'ibm_swiss' || theme === 'swiss_metrology';
}
window.isIbmTheme = isIbmTheme;

function isRamsTheme(theme) {
    if (!theme) return false;
    return theme === 'modern' || theme.startsWith('rams_') || isIbmTheme(theme);
}
window.isRamsTheme = isRamsTheme;

function getPdfTheme() {
    try {
        const saved = localStorage.getItem('tkm_pdf_theme') || 'ibm_carbon';
        const aliasMap = {
            'ibm': 'ibm_carbon',
            'carbon': 'ibm_carbon',
            'ibm_swiss': 'ibm_carbon',
            'swiss_metrology': 'ibm_carbon',
            'modern': 'rams_navy',
            'bureau_veritas': 'rams_navy',
            'isg_emerald': 'rams_emerald',
            'nordic_tech': 'rams_nordic',
            'tuv_modern': 'rams_tuv'
        };
        return aliasMap[saved] || saved;
    } catch (e) {
        return 'ibm_carbon';
    }
}

function updateThemeSelectorUI(theme) {
    const sel = document.getElementById('pdfThemeSelect');
    if (sel && sel.value !== theme) {
        sel.value = theme;
    }
}
window.updateThemeSelectorUI = updateThemeSelectorUI;
window.updateThemeToggleUI = updateThemeSelectorUI;

function setPdfTheme(themeName) {
    const validThemes = ['ibm_carbon', 'classic', 'rams_navy', 'rams_emerald', 'rams_nordic', 'rams_tuv'];
    const aliasMap = {
        'ibm': 'ibm_carbon',
        'carbon': 'ibm_carbon',
        'ibm_swiss': 'ibm_carbon',
        'swiss_metrology': 'ibm_carbon',
        'modern': 'rams_navy',
        'bureau_veritas': 'rams_navy',
        'isg_emerald': 'rams_emerald',
        'nordic_tech': 'rams_nordic',
        'tuv_modern': 'rams_tuv'
    };
    const resolvedTheme = aliasMap[themeName] || themeName;
    const theme = validThemes.includes(resolvedTheme) ? resolvedTheme : 'ibm_carbon';
    try {
        localStorage.setItem('tkm_pdf_theme', theme);
    } catch (e) {}

    updateThemeSelectorUI(theme);

    const previewContainer = document.getElementById('a4PreviewPagesContainer');
    if (previewContainer) {
        previewContainer.setAttribute('data-pdf-theme', theme);
        previewContainer.querySelectorAll('.tkm-a4-page').forEach(el => {
            el.setAttribute('data-pdf-theme', theme);
        });
    }

    const printArea = document.getElementById('printableReportArea');
    if (printArea) {
        printArea.setAttribute('data-pdf-theme', theme);
        printArea.querySelectorAll('.tkm-a4-page').forEach(el => {
            el.setAttribute('data-pdf-theme', theme);
        });
    }

    // Re-render report so pagination and layout (like 2-column visual checks vs 1-column) re-calculate cleanly!
    if (typeof printOfficialReport === 'function') {
        printOfficialReport(false);
    }
}
window.getPdfTheme = getPdfTheme;
window.setPdfTheme = setPdfTheme;

function buildFallbackIbmMeta(reportMainTitle, formCode, reportNo) {
    const insp = (typeof AppState !== 'undefined' && AppState.currentInspection) || {};
    const fd = (typeof AppState !== 'undefined' && AppState.currentFormData) || {};
    const ci = fd.companyInfo || {};
    const rawFirm = String(ci.firmName || insp.customer_name || '').trim();
    const firmDisplay = (rawFirm && rawFirm === rawFirm.toLowerCase()) ? rawFirm.toLocaleUpperCase('tr-TR') : rawFirm;
    return {
        cleanTitle: String(reportMainTitle || 'Periyodik Kontrol Raporu').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').trim(),
        formCode: formCode || insp.template_code || 'ZPKR02',
        reportNo: reportNo || insp.report_no || ci.reportNo || '—',
        standardCode: 'TS HD 60364-6',
        equipmentName: insp.equipment_name || ci.equipmentName || 'Ekipman',
        firmDisplay: firmDisplay,
        inspectionDate: insp.inspection_date || ci.reportDate || '—',
        nextControlDate: fd.nextInspectionDate || ci.nextControlDate || '—',
        isSuitable: fd.overallResult !== 'UYGUN DEĞİL',
        defectGrade: fd.defectGrade || 'C1',
        telemetryItems: null
    };
}

function paginateBlocksIntoA4Pages(blocksHtmlArray, reportMainTitle, formCode, reportNo, ibmMeta = null) {

    // Create an off-screen A4 measurement sandbox so browser layout engine measures exact pixel heights
    let sandbox = document.getElementById('tkmMeasureSandbox');
    if (sandbox) sandbox.remove();
    sandbox = document.createElement('div');
    sandbox.id = 'tkmMeasureSandbox';
    sandbox.style.cssText = 'position:fixed;left:-10000px;top:0;width:210mm;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(sandbox);

    const activeTheme = getPdfTheme();
    const isIbm = isIbmTheme(activeTheme);
    const resolvedMeta = isIbm ? (ibmMeta || buildFallbackIbmMeta(reportMainTitle, formCode, reportNo)) : null;

    const probePage = document.createElement('div');
    probePage.className = 'tkm-a4-page';
    probePage.setAttribute('data-pdf-theme', activeTheme);
    probePage.innerHTML = `
        <div id="tkmProbeHdrP1">${buildTkmPageHeader(reportMainTitle, 0, resolvedMeta)}</div>
        <div id="tkmProbeHdrNext" style="display:none;">${buildTkmPageHeader(reportMainTitle, 1, resolvedMeta)}</div>
        <div id="tkmProbeBody" style="flex:0 0 auto;display:block;width:100%;"></div>
        <div id="tkmProbeFtrCompact">${buildTkmPageFooter(formCode, reportNo, 1, 2)}</div>
        <div id="tkmProbeFtrLast" style="display:none;">${buildTkmPageFooter(formCode, reportNo, 2, 2)}</div>
    `;
    sandbox.appendChild(probePage);

    const hdrP1El = probePage.querySelector('#tkmProbeHdrP1');
    const hdrNextEl = probePage.querySelector('#tkmProbeHdrNext');
    const ftrCompactEl = probePage.querySelector('#tkmProbeFtrCompact');
    const ftrLastEl = probePage.querySelector('#tkmProbeFtrLast');
    const bodyEl = probePage.querySelector('#tkmProbeBody');

    const cs = window.getComputedStyle(probePage);
    const padTop = parseFloat(cs.paddingTop) || 24;
    const padBottom = parseFloat(cs.paddingBottom) || 22;
    const pageInnerH = (probePage.clientHeight || 1120) - padTop - padBottom;

    const headerP1H = (hdrP1El ? hdrP1El.offsetHeight : 112) + 4;
    hdrNextEl.style.display = 'block';
    const headerNextH = (hdrNextEl ? hdrNextEl.offsetHeight : headerP1H) + 4;
    hdrNextEl.style.display = 'none';

    const footerCompactH = (ftrCompactEl ? ftrCompactEl.offsetHeight : 24) + 6;
    ftrLastEl.style.display = 'block';
    const footerLastH = (ftrLastEl ? ftrLastEl.offsetHeight : 48) + 6;
    ftrLastEl.style.display = 'none';

    // Use compact footer height for intermediate pages; reserve last-page disclaimer buffer on final blocks
    const maxBodyHeightP1 = pageInnerH - headerP1H - footerCompactH - 6;
    const maxBodyHeightNext = pageInnerH - headerNextH - footerCompactH - 6;
    const lastPageFooterExtra = Math.max(0, footerLastH - footerCompactH);

    const packedPages = [];
    const flushPage = () => {
        if (bodyEl.children.length > 0) {
            packedPages.push(bodyEl.innerHTML);
            bodyEl.innerHTML = '';
        }
    };
    const getCurrentMaxH = (isFinalBlock = false) => {
        const base = (packedPages.length === 0) ? maxBodyHeightP1 : maxBodyHeightNext;
        return isFinalBlock ? (base - lastPageFooterExtra) : base;
    };

    const appendSplittableTableBlock = (blockEl, isFinalBlock) => {
        const table = blockEl.querySelector('table[data-ibm-splittable="1"]');
        const tbody = table && table.querySelector('tbody');
        if (!table || !tbody) {
            bodyEl.appendChild(blockEl);
            if (bodyEl.children.length > 1 && bodyEl.offsetHeight > getCurrentMaxH(isFinalBlock)) {
                bodyEl.removeChild(blockEl);
                flushPage();
                bodyEl.appendChild(blockEl);
            }
            return;
        }

        const allRows = Array.from(tbody.querySelectorAll('tr'));
        if (allRows.length === 0) {
            bodyEl.appendChild(blockEl);
            return;
        }

        const origColgroup = table.querySelector('colgroup') ? table.querySelector('colgroup').outerHTML : '';
        const origThead = table.querySelector('thead') ? table.querySelector('thead').outerHTML : '';
        const tableClass = table.className;
        const contTitle = table.getAttribute('data-ibm-cont-title') || '';
        const subBarEl = blockEl.querySelector('.ibm-sub-bar, .tkm-sub-bar');
        const firstSubBarHtml = subBarEl ? subBarEl.outerHTML : '';
        const useTkmContBar = subBarEl ? subBarEl.classList.contains('tkm-sub-bar') : table.classList.contains('tkm-table');
        const tailNodes = Array.from(blockEl.querySelectorAll('[data-ibm-table-tail="1"]'));
        const tailHtml = tailNodes.map(n => n.outerHTML).join('');

        let rowCursor = 0;
        let isFirstSlice = true;

        while (rowCursor < allRows.length) {
            const sliceEl = document.createElement('div');
            sliceEl.className = 'tkm-block';
            const contBarHtml = contTitle
                ? (useTkmContBar
                    ? `<div class="tkm-sub-bar">${escapeHtml(contTitle)}</div>`
                    : `<div class="ibm-sub-bar" style="margin-top:4px;"><span>${escapeHtml(contTitle)}</span></div>`)
                : '';
            const headerBarHtml = isFirstSlice ? firstSubBarHtml : contBarHtml;
            sliceEl.innerHTML = `${headerBarHtml}<table class="${tableClass}">${origColgroup}${origThead}<tbody></tbody></table>`;
            const sliceTbody = sliceEl.querySelector('tbody');
            bodyEl.appendChild(sliceEl);

            const maxH = getCurrentMaxH(false);
            let addedOnThisPage = 0;

            while (rowCursor < allRows.length) {
                const rowClone = allRows[rowCursor].cloneNode(true);
                sliceTbody.appendChild(rowClone);
                if (bodyEl.offsetHeight > maxH) {
                    sliceTbody.removeChild(rowClone);
                    break;
                }
                rowCursor++;
                addedOnThisPage++;
            }

            // If fewer than 3 rows fit below existing content on this page, move the whole slice to the next page cleanly
            if (addedOnThisPage < 3 && rowCursor < allRows.length && bodyEl.children.length > 1) {
                rowCursor -= addedOnThisPage;
                bodyEl.removeChild(sliceEl);
                flushPage();
                continue;
            }

            // Safeguard against a single row taller than an empty page
            if (addedOnThisPage === 0 && rowCursor < allRows.length) {
                sliceTbody.appendChild(allRows[rowCursor].cloneNode(true));
                rowCursor++;
            }

            // Attach trailing legend/footnote only on the final slice
            if (rowCursor >= allRows.length && tailHtml) {
                const tailWrap = document.createElement('div');
                tailWrap.innerHTML = tailHtml;
                while (tailWrap.firstChild) sliceEl.appendChild(tailWrap.firstChild);
                if (bodyEl.offsetHeight > getCurrentMaxH(isFinalBlock) && sliceTbody.children.length > 2) {
                    // Pop last row to next page with the tail so tail never overflows bottom margin
                    const lastTr = sliceTbody.lastElementChild;
                    sliceTbody.removeChild(lastTr);
                    Array.from(sliceEl.querySelectorAll('[data-ibm-table-tail="1"]')).forEach(n => n.remove());
                    rowCursor--;
                    flushPage();
                    isFirstSlice = false;
                    continue;
                }
            }

            if (rowCursor < allRows.length) {
                flushPage();
            }
            isFirstSlice = false;
        }
    };

    for (let i = 0; i < blocksHtmlArray.length; i++) {
        const blockHtml = blocksHtmlArray[i];
        const isFinalBlock = (i === blocksHtmlArray.length - 1);
        const isForceBreak = typeof blockHtml === 'string' && blockHtml.includes('tkm-force-page-break');
        if (isForceBreak && bodyEl.children.length > 0) {
            flushPage();
        }

        const blockEl = document.createElement('div');
        blockEl.className = 'tkm-block';
        blockEl.innerHTML = blockHtml;

        if (blockEl.querySelector('table[data-ibm-splittable="1"]')) {
            appendSplittableTableBlock(blockEl, isFinalBlock);
            continue;
        }

        bodyEl.appendChild(blockEl);
        const currentMaxH = getCurrentMaxH(isFinalBlock);

        if (bodyEl.children.length > 1 && bodyEl.offsetHeight > currentMaxH) {
            bodyEl.removeChild(blockEl);
            flushPage();
            bodyEl.appendChild(blockEl);
        }
    }

    flushPage();
    sandbox.remove();

    const totalPages = packedPages.length || 1;

    return packedPages.map((pageContentHtml, idx) => `
        ${buildTkmPageHeader(reportMainTitle, idx, resolvedMeta)}
        <div class="tkm-page-body">${pageContentHtml}</div>
        ${buildTkmPageFooter(formCode, reportNo, idx + 1, totalPages)}
    `);

}



function renderPdfPhotoBlocks(photosList, secTitle = 'FOTOĞRAFLAR') {
    if (!photosList || photosList.length === 0) return [];
    const validPhotos = photosList.filter(p => {
        if (!p) return false;
        if (typeof p === 'string') return p.length > 10;
        return Boolean(p.dataUrl || p.data || p.url);
    });
    if (validPhotos.length === 0) return [];

    const photoBlocks = [];
    const chunkSize = 2;

    const getSrc = (item) => {
        if (!item) return '';
        if (typeof item === 'string') return item;
        return item.dataUrl || item.data || item.url || '';
    };

    const getCaption = (item, photoNum) => {
        if (!item) return '';
        let text = (item.description || item.caption || '').trim();
        if (!text) return '';
        const lower = text.toLowerCase();
        if (lower === `fotoğraf ${photoNum}`.toLowerCase() ||
            lower.includes('ana dağıtım') ||
            lower === 'adp' ||
            lower.includes('termal kamera')) {
            return '';
        }
        return text;
    };

    for (let i = 0; i < validPhotos.length; i += chunkSize) {
        const pair = validPhotos.slice(i, i + chunkSize);
        const isFirst = (i === 0);
        let blockHtml = '';
        if (isFirst) {
            blockHtml += `<div class="tkm-sec-title">${secTitle}</div>`;
        }

        blockHtml += `
            <div style="display:flex;gap:8px;margin-bottom:6px;width:100%;box-sizing:border-box;">
                ${pair.map((ph, pIdx) => {
                    const src = getSrc(ph);
                    const photoNum = i + pIdx + 1;
                    const caption = getCaption(ph, photoNum);

                    return `
                        <div style="flex:1;border:1px solid #cbd5e1;padding:5px 6px;text-align:center;box-sizing:border-box;background:#fff;">
                            <!-- Fotoğraf Üstü: Sadece Fotoğraf 1, 2, 3... -->
                            <div style="font-weight:700;font-size:7.25pt;margin-bottom:4px;color:#0f172a;">Fotoğraf ${photoNum}</div>
                            <!-- Fotoğraf Görseli -->
                            <div style="height:150px;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#f8fafc;">
                                <img src="${src}" alt="Fotoğraf ${photoNum}" style="max-height:146px;max-width:100%;object-fit:contain;display:block;margin:0 auto;">
                            </div>
                            <!-- Fotoğraf Altı: Açıklama / Not -->
                            ${caption ? `
                                <div style="font-size:6.5pt;color:#475569;border-top:0.5pt solid #e2e8f0;padding-top:3px;margin-top:3px;min-height:13px;line-height:1.25;font-style:italic;">
                                    ${escapeHtml(caption)}
                                </div>
                            ` : ''}
                        </div>
                    `;
                }).join('')}
                ${pair.length === 1 ? `<div style="flex:1;visibility:hidden;"></div>` : ''}
            </div>
        `;
        photoBlocks.push(blockHtml);
    }
    return photoBlocks;
}

function runPdfPreFlightChecks(insp, fd, ci, is2201) {
    const hints = [];
    if (is2201) {
        const zxVal = (fd.answers?.['q_c1229a3e-6354-4c60-a437-3f1b53e90729'] || fd.answers?.['q_6e02fa60-7627-4361-a8d0-0a68162eb123'] || '').trim();
        const vFF = (fd.answers?.['q_38645b9b-e756-4d53-8b3a-e32012f2ba24'] || fd.answers?.['q_314d6833-ba97-4209-9d63-112fc4557cf2'] || '').trim();
        const vLN = (fd.answers?.['q_bfe4eebe-fd77-47fa-a152-df2a70f2c73f'] || fd.answers?.['q_5d61243b-e63f-4fa1-8e9f-cc4853b3a2e6'] || '').trim();
        if (!zxVal && !vFF && !vLN) {
            hints.push('6.1 Pano Empedans/Gerilim boş');
        }
        const linyeRows = fd.tableRows?.['topic_3_3'] || [];
        const hasFilledLinye = linyeRows.some(r => {
            return Object.values(r || {}).some(v => String(v || '').trim().length > 0);
        });
        if (!hasFilledLinye) {
            hints.push('6.1.1 Linye Tablosu boş');
        }
    }
    const curUser = (typeof AuthManager !== 'undefined' && AuthManager.getCurrentUser()) || {};
    const ministryNo = String((insp && insp.ministry_reg_no) || curUser.ministryRegNo || '').trim();
    const diplomaNo = String((insp && insp.diploma_no) || curUser.diplomaNoDate || '').trim();
    if (!ministryNo || ministryNo.length < 5 || /^abc$/i.test(ministryNo) || !diplomaNo || diplomaNo.length < 5 || /^abc$/i.test(diplomaNo)) {
        hints.push('Yetkili Bakanlık/Diploma no eksik veya test değeri');
    }
    return hints;
}

function getPrePdfValidationIssues(insp, fd) {
    const issues = [];
    if (!insp || !fd) return issues;
    const ci = fd.companyInfo || {};
    const equipName = String(insp.equipment_name || '').trim();
    const serialCode = String(ci.serialCode || insp.serial_no || '').trim();
    const reportNo = String(ci.reportNo || insp.report_no || '').trim();

    if (equipName.length < 3) {
        issues.push({
            severity: 'error',
            label: 'Pano / Ekipman Adı eksik veya çok kısa (en az 3 karakter)',
            tabIndex: 0,
            focusSelector: '#editorEquipmentNameInput'
        });
    }
    if (!serialCode) {
        issues.push({
            severity: 'warning',
            label: 'Seri No / Pano Kodu boş',
            tabIndex: 0,
            focusSelector: '#editorSerialCodeInput'
        });
    }
    if (!reportNo) {
        issues.push({
            severity: 'error',
            label: 'Rapor No boş',
            tabIndex: 0,
            focusSelector: '#editorReportNoInput'
        });
    }
    if (String(insp.template_id) === '2201' && typeof getElectricalCompletionReport === 'function') {
        const comp = getElectricalCompletionReport(insp, fd);
        if (comp.visualUnanswered > 0) {
            issues.push({
                severity: 'warning',
                label: `Gözle kontrolde ${comp.visualUnanswered} adet işaretlenmemiş madde var`,
                tabIndex: 2
            });
        }
        if (comp.emptyRequiredMeasurements > 0) {
            issues.push({
                severity: 'warning',
                label: `Ölçüm bölümünde ${comp.emptyRequiredMeasurements} adet temel ölçüm boş`,
                tabIndex: 3
            });
        }
    }
    if (typeof getTotalActiveDefectCount === 'function') {
        const activeDef = getTotalActiveDefectCount(fd);
        if (activeDef > 0 && fd.overallResult !== 'UYGUN DEĞİL') {
            issues.push({
                severity: 'warning',
                label: `Formda ${activeDef} kusur işaretli ancak sonuç "UYGUN" seçili`,
                tabIndex: 5
            });
        }
    }
    return issues;
}
window.getPrePdfValidationIssues = getPrePdfValidationIssues;

function jumpToPrePdfIssue(tabIndex, focusSelector = '') {
    if (typeof closeModal === 'function') closeModal();
    if (typeof tabIndex === 'number') {
        AppState.showAllAreas = false;
        AppState.activeAreaIndex = tabIndex;
        if (typeof paintInspectionEditorUI === 'function') paintInspectionEditorUI();
    }
    setTimeout(() => {
        if (focusSelector) {
            const el = document.querySelector(focusSelector);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                try { el.focus(); } catch (e) {}
                return;
            }
        }
        document.getElementById('pageContent')?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 80);
}
window.jumpToPrePdfIssue = jumpToPrePdfIssue;

function printOfficialReport(directPrint = false, customTarget = null, silentRender = false) {

    if (typeof flushPendingAutoSave === 'function') {
        flushPendingAutoSave();
    }

    const insp = AppState.currentInspection;

    const fd = AppState.currentFormData;

    const printArea = document.getElementById('printableReportArea');

    if (!insp || !printArea) return;

    const skipValidation = Boolean(silentRender || (customTarget && customTarget._skipValidation) || window._enlabSkipPrePdfValidationOnce);
    window._enlabSkipPrePdfValidationOnce = false;

    if (!skipValidation && typeof openModal === 'function') {
        const issues = getPrePdfValidationIssues(insp, fd);
        if (issues.length > 0) {
            const rowsHtml = issues.map(item => {
                const safeSel = String(item.focusSelector || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                return `
                <button type="button"
                    onclick="jumpToPrePdfIssue(${item.tabIndex}, '${safeSel}')"
                    class="w-full p-2.5 rounded-lg border text-left flex items-center justify-between gap-2 transition ${
                        item.severity === 'error'
                            ? 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100/70'
                            : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100/70'
                    }">
                    <span class="flex items-start gap-2 text-xs font-semibold leading-snug">
                        <i class="fa-solid ${item.severity === 'error' ? 'fa-circle-exclamation text-rose-600' : 'fa-triangle-exclamation text-amber-600'} mt-0.5 shrink-0"></i>
                        <span>${escapeHtml(item.label)}</span>
                    </span>
                    <span class="text-[11px] font-bold shrink-0 underline">Git →</span>
                </button>
            `;
            }).join('');

            openModal(
                'PDF Öncesi Eksik Kontrolü',
                `<div class="space-y-2">
                    <p class="text-xs text-slate-600">PDF oluşturmadan önce aşağıdaki eksikleri tamamlayabilirsiniz:</p>
                    <div class="space-y-1.5">${rowsHtml}</div>
                </div>`,
                `<button type="button" onclick="closeModal()" class="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold text-xs">Düzenlemeye Dön</button>
                 <button type="button" onclick="closeModal(); window._enlabSkipPrePdfValidationOnce=true; printOfficialReport(${Boolean(directPrint)}, null, false);" class="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs">Yine de PDF Al</button>`
            );
            return;
        }
    }

    if (fd && window.MeasuringDevicesManager && typeof window.MeasuringDevicesManager.applyDefaultsToFormData === 'function') {
        window.MeasuringDevicesManager.applyDefaultsToFormData(fd, insp.template_id, false);
    }

    try {
    const activePdfTheme = getPdfTheme();



    const is2201 = String(insp.template_id) === '2201' && AppState.electricalTemplate && AppState.electricalTemplate.areas;

    const ci = fd.companyInfo || {

        firmName: insp.customer_name || '',

        address: insp.address || '',

        isgKatipNo: '',

        sgkSicilNo: '',

        reportNo: insp.report_no || '',

        reportDate: insp.inspection_date || '',

        startEndTime: '',

        nextControlDate: fd.nextInspectionDate || '',

        serialCode: insp.serial_no || ''

    };



    const reportNo = insp.report_no || ci.reportNo || '';

    const formCode = insp.template_code || 'TKM-FR.318';

    let pagesArray = [];





    const isStudioTemplate = Boolean(window.StudioTemplateManager && window.StudioTemplateManager.isStudioTemplateId(insp.template_id) && typeof window.buildStudioA4Render === 'function');

    if (isStudioTemplate) {
        const studioRender = window.buildStudioA4Render(insp, fd, ci, reportNo, { interactive: false, previewSheet: false });
        const studioPreviewRender = window.buildStudioA4Render(insp, fd, ci, reportNo, { interactive: false, previewSheet: true });
        const effTheme = studioRender.effectiveTheme || activePdfTheme;

        let dynStudioPageStyle = document.getElementById('appDynamicStudioPageStyle');
        if (!dynStudioPageStyle) {
            dynStudioPageStyle = document.createElement('style');
            dynStudioPageStyle.id = 'appDynamicStudioPageStyle';
            document.head.appendChild(dynStudioPageStyle);
        }
        dynStudioPageStyle.textContent = `@page { size: A4 ${studioRender.isLandscape ? 'landscape' : 'portrait'}; margin: 0mm; }`;

        printArea.setAttribute('data-pdf-theme', effTheme);
        printArea.innerHTML = studioRender.pagesOuterHtml;

        if (customTarget && typeof Element !== 'undefined' && customTarget instanceof Element) {
            customTarget.setAttribute('data-pdf-theme', effTheme);
            customTarget.innerHTML = printArea.innerHTML;
        }

        if (silentRender) return;

        const previewContainer = document.getElementById('a4PreviewPagesContainer');
        const previewModal = document.getElementById('a4PreviewModal');
        const previewTitle = document.getElementById('a4PreviewTitle');
        const previewSubtitle = document.getElementById('a4PreviewSubtitle');
        if (previewTitle) {
            previewTitle.textContent = `${reportNo || 'Rapor'} · ${insp.customer_name || 'Müşteri'}`;
        }
        if (previewSubtitle) {
            previewSubtitle.textContent = `${insp.equipment_name || 'Studio Raporu'} (${studioRender.pageCount} Sayfa A4)`;
        }
        if (previewContainer) {
            previewContainer.setAttribute('data-pdf-theme', effTheme);
            previewContainer.innerHTML = studioPreviewRender.pagesOuterHtml;
        }
        if (previewModal && !directPrint) {
            previewModal.classList.remove('hidden');
            resetA4PreviewZoom();
            initA4PinchZoom();
        } else {
            triggerBrowserPrint();
        }
        return;
    }

    const prevDynStudioStyle = document.getElementById('appDynamicStudioPageStyle');
    if (prevDynStudioStyle) prevDynStudioStyle.remove();

    const isGrounding2202 = String(insp.template_id) === '2202';

    const isGenerator2205 = String(insp.template_id) === '2205';



    if (is2201) {
        if (typeof window.ensureElectrical2201SmartRadioAndPanelDefaults === 'function') {
            window.ensureElectrical2201SmartRadioAndPanelDefaults(fd, insp);
        }
        if (typeof window.syncElectrical2201Section22FromTriggers === 'function') {
            window.syncElectrical2201Section22FromTriggers(null, true);
        }
        if (!silentRender && !directPrint) {
            const preFlightHints = runPdfPreFlightChecks(insp, fd, ci, true);
            if (preFlightHints.length > 0 && typeof showToast === 'function') {
                showToast(`Ön Kontrol: ${preFlightHints.join(' · ')}`, 'warning');
            }
        }
        pagesArray = buildPdfPages2201(insp, fd, ci, reportNo, formCode, activePdfTheme);
    } else if (isGrounding2202) {
        pagesArray = buildPdfPages2202(insp, fd, ci, reportNo, activePdfTheme);
    } else if (isGenerator2205) {
        pagesArray = buildPdfPages2205(insp, fd, ci, reportNo, activePdfTheme);
    } else {
        pagesArray = buildPdfPagesSpecialized(insp, fd, ci, reportNo, formCode, activePdfTheme);
    }


    updateThemeSelectorUI(activePdfTheme);

    const themeSelect = document.getElementById('pdfThemeSelect');
    if (themeSelect) themeSelect.value = activePdfTheme;

    // Populate Printable Container (for @media print)
    printArea.setAttribute('data-pdf-theme', activePdfTheme);
    printArea.innerHTML = pagesArray.map(p => `<div class="tkm-a4-page" data-pdf-theme="${activePdfTheme}">${p}</div>`).join('');

    if (customTarget && typeof Element !== 'undefined' && customTarget instanceof Element) {
        customTarget.setAttribute('data-pdf-theme', activePdfTheme);
        customTarget.innerHTML = printArea.innerHTML;
    }

    if (silentRender) {
        return;
    }

    // Populate On-Screen A4 Preview Modal
    const previewContainer = document.getElementById('a4PreviewPagesContainer');
    const previewModal = document.getElementById('a4PreviewModal');
    const previewTitle = document.getElementById('a4PreviewTitle');
    const previewSubtitle = document.getElementById('a4PreviewSubtitle');
    if (previewTitle) {
        previewTitle.textContent = `${reportNo || 'Rapor'} · ${insp.customer_name || 'Müşteri'}`;
    }
    if (previewSubtitle) {
        previewSubtitle.textContent = `${insp.equipment_name || 'Periyodik Kontrol'} (${pagesArray.length} Sayfa A4)`;
    }
    if (previewContainer) {
        previewContainer.setAttribute('data-pdf-theme', activePdfTheme);
        previewContainer.innerHTML = pagesArray.map(p => `<div class="tkm-a4-page tkm-preview-sheet" data-pdf-theme="${activePdfTheme}">${p}</div>`).join('');
    }

    if (previewModal && !directPrint) {

        previewModal.classList.remove('hidden');

        resetA4PreviewZoom();
    initA4PinchZoom();

    } else {

        triggerBrowserPrint();

    }
    } catch (err) {
        try {
            if (window.EnlabDiagnostics && typeof window.EnlabDiagnostics.record === 'function') {
                window.EnlabDiagnostics.record('pdf', err?.message || 'PDF error', { stack: err?.stack || '' });
            }
        } catch (_) {}
        if (typeof showToast === 'function') {
            showToast('PDF oluşturulurken hata oluştu: ' + (err?.message || 'Bilinmeyen hata'), 'error');
        }
    }

}
