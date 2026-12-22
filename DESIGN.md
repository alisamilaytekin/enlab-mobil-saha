# DESIGN.md — Hızlı Rapor (Saha Periyodik Kontrol & Elektrik Muayene Uygulaması)

## 1. Visual Theme & Atmosphere
- **Mode:** Operate (Precision Field Utility — Mobile-First Android WebView & Web)
- **Aesthetic Direction:** Swiss Industrial Precision & Minimalism — designed for electrical engineers working on factory floors, dimly lit electrical panels, and bright outdoor sites.
- **Core Ethos:** Zero clutter, instant scanability, one-handed thumb operation, zero ambiguity between Pass (Green), Defect (Red), and N/A (Neutral). Every screen looks calm, crisp, and authoritative like an industrial calibration instrument (Fluke / Metrel meets Linear / Swiss grid).

## 2. Color Palette & Semantic Roles
- **Canvas Background:** `#F4F6F9` (Cool Industrial Slate Tint — reduces glare vs pure white, gives crisp separation for white surfaces)
- **Primary Surface (Cards & Sheets):** `#FFFFFF` with `1px solid #E2E8F0` hairline border
- **Elevated / Subtle Surface (Secondary rows, inputs):** `#F8FAFC`
- **Primary Ink (Headings & Measurements):** `#0F172A` (Slate 900 — ≥14:1 contrast)
- **Secondary Ink (Labels & Metadata):** `#475569` (Slate 600 — ≥7:1 contrast)
- **Muted Ink (Placeholders & Hints):** `#64748B` (Slate 500 — ≥4.6:1 contrast)
- **Brand Header / Primary Dark:** `#0F172A` (Deep Navy/Slate) with `#F59E0B` (Safety Amber) bolt accent
- **Primary Action / Focus Blue:** `#0284C7` (Sky 600 — clear action links & focus rings)
- **Pass / Selected / Active State (Green):** `#059669` (Emerald 600, `#FFFFFF` text) with `#ECFDF5` subtle row tint and `#A7F3D0` border
- **Defect / Missing / Critical State (Red):** `#DC2626` (Rose/Red 600, `#FFFFFF` text) with `#FEF2F2` subtle row tint and `#FECACA` border
- **Caution / Unseen / Warning State (Amber):** `#D97706` (Amber 600) with `#FFFBEB` tint

## 3. Typography & Hierarchy
- **Primary UI Font:** `Inter` / `Plus Jakarta Sans` / System Sans (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`)
- **Technical / Measurement Font:** `JetBrains Mono` / `Fira Code` / Monospace with `font-variant-numeric: tabular-nums` for Report Nos, Serial Nos, Voltages (`230/400 V`), Impedance (`Zx Ω`), Current (`In A`), and RCD trip times (`mA / ms`).
- **Type Scale (Mobile 360px–430px):**
  - Page / Company Title: `16px` (`1.25rem`), Bold (`700`), tight tracking (`-0.02em`)
  - Section Header: `13px`, ExtraBold (`800`), uppercase subtle tracking (`0.03em`)
  - Field Label: `12px`, SemiBold (`600`), `#334155`
  - Input / Button Text: `13px`, Bold (`700`) — never smaller than `11px` for readable touch buttons
  - Compact Metadata / Badges: `11px`, SemiBold (`600`)

## 4. Layout, Spacing & Touch Ergonomics
- **Touch Target Floor:** All interactive buttons, segmented pills, and status toggles must be at least `40px–44px` tall, and Section 5 visual-check buttons (`✓ ✕ N G`) must be at least `48px × 48px` (`min-w-[48px] min-h-[48px]`) for gloved field operation.
- **No Nested Cards or Nested Scroll:** Avoid boxes inside boxes and avoid scrollable textareas inside a scrollable page. Defect descriptions render as individual cards (with jump-to-source, edit, and 5-second Undo remove) or auto-expanding raw text.
- **Scroll-Collapsing Top Context + Sticky Bottom Action Bar:**
  - Scrolling collapses the top editor header into a single-line compact bar (`← Geri · Pano Adı · PDF`, total sticky height with step tabs `≤ 112px`).
  - Manual "Kaydet" buttons are omitted in favor of real-time autosave with a relative status badge (`Kaydediliyor…` → `Az önce kaydedildi` → `2 dk önce`).
  - 5-step horizontal progress tabs (`Genel`, `Gözle`, `Ölçüm`, `Foto`, `Sonuç`) display clear defect badges (`3 ✕`) without pink tab backgrounds.
  - Sticky bottom navigation (`← Önceki | durum/ilerleme | Sonraki →` / `A4 PDF Al`) stays within thumb reach and hides automatically when the virtual keyboard opens.
- **No Raw Emojis as UI Icons:** Use crisp vector line icons (FontAwesome / Lucide SVG) with consistent stroke weight.

## 5. Component Patterns
- **Unified Color Language (Single Semantic Rule):**
  - **Neutral selections** (`TT/TN-S`, `Temel`, `Endüstri`, `Periyodik/İlk`, phase conductors, breaker/RCD chips) always use solid Slate (`#0F172A`) fill with white text.
  - **Emerald Green (`#059669`)** is reserved exclusively for "pass / good" states (`✓`, `UYGUN`, and the positive answer of polarized Yes/No questions such as `Proje: Var` or `Kapsamlı değişiklik: Yok`).
  - **Crimson Red (`#DC2626`)** is reserved exclusively for "defect / fail" states (`✕`, `UYGUN DEĞİL`, `Uygunsuz`, and the negative answer of polarized Yes/No questions).
- **Chip + "Diğer…" Input Pattern:** For voltages, main breaker type/amps, and RCD settings, quick-tap chips end with a `Diğer…` chip. The custom text input is hidden while a preset chip is active (eliminating duplicate value display) and opens only when `Diğer…` is selected or a non-preset value exists. Non-numeric presets (`Toroid`, `-`) suppress unit suffixes (`A`, `mA`, `ms`). The `İş Emri Hafızası` badge is preserved on remembered RCD fields.
- **Visual Check Rows (Section 5):** Criterion text with `48×48px` tactile `[✓] [✕] [N] [G]` cluster, `Sadece kusurlar` filter, floating `Sonraki kusur ↓` jump button, and inline `Fotoğraf ekle` linking directly to Section 8 + PDF `[5.x-X]` captions.
- **Linye Table (Section 6.1):** Single-source evaluation (`evaluateLinyeRowStatus`) guarantees header badge and inner status buttons never contradict, displays coordination violation reasons (`In > Iz`, `Ib > In`, `Ik3 > Icu`) and `Elle onaylandı` override badges, groups 3+ consecutive identical closed rows (`#4–#18 ... ×15`), and supports `×N` multiply, multi-select bulk edit, and 5-second Undo delete.
- **Draft List Cards (Folder View):** Clean card showing Panel Name, Template Category, Live Status Pill (`✓ UYGUN` / `✕ UYGUN DEĞİL (1)`), and 3 clear primary actions (`Doldur`, `PDF`, `Yükle`) + secondary quick tools (`Çoğalt`, `Ad Değiştir`, `Sil`).

## 6. Accessibility & Field Resilience
- High daylight contrast (`≥4.5:1`, minimum `#475569` on labels/hints) with 3 selectable field themes (`Açık`, `Güneş Modu` high-contrast, `Koyu Tema`) persisted in `localStorage` and forced to white paper on `@media print`.
- Clear focus ring (`0 0 0 3px rgba(2, 132, 199, 0.22)`) on inputs, Web Speech API (`tr-TR`) voice dictation on note fields when supported, and 5-second Undo toasts for destructive actions (`Sil`, `Temizle`, `Sıfırla`).
- Offline-first indicator and relative autosave status badge without jarring layout shifts.

## 7. Official A4 PDF Print System (`ibm_carbon` — Swiss Metrology Print v2.0)
- **Visual Direction:** Accredited Swiss Metrology & Editorial Print (IBM Plex Sans + IBM Plex Mono `tnum` embedded 100% offline in `src/vendor/fonts/`, McKinsey sharp `0–2px` geometry, Fluke/Metrel scanability, 100% aligned with mobile `DESIGN.md` Slate `#0F172A` + Steel Navy `#1E3A5F` + Emerald `#047857` + Crimson `#B91C1C` + Amber `#B45309`).
- **Strict 5-Step Typographic Scale (Zero Arbitrary Sizes):** `13.5pt` Hero Title · `8.5pt` Monospace-Indexed Section Heads (`01`–`11`) · `7.5pt` Body (`1.32–1.34` leading) · `7.25pt` Sub-bars, Labels & Technical Mono (`tnum`) · `6.5pt` Legal Disclaimers, Legends & Footers (`1.28–1.32` leading).
- **Safe Laser Print Geometry:** `210mm × 297mm` A4 with `9.5mm` top, `12mm` left/right, `8.5mm` bottom padding (`186mm` effective content width) and zero print `box-shadow`.
- **Semantic Honesty & B&W Laser Durability:**
  - Neutral choices (`TT`, `İlk Kontrol`, `Var/Yok`, `Evet/Hayır`, `Mevcut Değil`) use pure inline SVG monochrome radio dots (`●` `#0F172A` / `○` `#CBD5E1`) — **never blue pill boxes or `✓ Hayır` checkmarks**.
  - Direct-contact protection checklists use pure SVG rounded squares (`☑`/`☐`/`☒`).
  - Pass/Fail matrix badges encode **polarity + shape**: Pass (`✓`) uses light emerald `#ECFDF5` + `#047857` SVG check; Fail (`✕`) uses **solid dark `#B91C1C` fill + crisp white SVG `✕`** so defects jump off even grayscale B&W laser printouts.
- **Purposeful 4-Page Balance (Zero Orphan Pages):**
  - Page 1: Institutional Header + Hero + Verdict Passport + 4-Column Live Executive Telemetry Strip + `01` Firma + `02` Ekipman (`2.1`, `2.2`).
  - Page 2: Compact Running Header (`ZPKR02 · TÜRKAK AB-0227-M`) + `03` Thermal Camera + `04` Deduplicated Measuring Instruments + `05` 29-Item Visual Check Matrix with live `5.1` summary & legend bar.
  - Page 3: Dedicated `06` Functional Tests & Measurements (`6.1` Panel Entry + `6.1.1` Decluttered 14-Column Linye Table with `Ib ≤ In ≤ Iz` legend + `6.2` Potential Bonding + `6.3` Floor Insulation `> 50 kΩ`).
  - Page 4: Unified Closing Page (`07` Defects + `08` Photos & `09` Notes + `10` Active Verdict Banner + Separated `#F8FAFC` Regulatory Reference & `C1/C2/C3` Strip + `11` Unified Approval Card with transparent inline SVG `e-imzalıdır` seal and 1200-DPI inline SVG QR).

