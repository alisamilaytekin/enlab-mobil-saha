---
name: enlab-mobil-saha-dev
description: Architecture map, bundling rules, Android WebView/APK invariants, Portal/Studio parity guidelines, and code quality guardrails for the Hızlı Rapor (alisamilaytekin/enlab-mobil-saha) repository.
---

# Hızlı Rapor (`enlab-mobil-saha`) Development & Audit Guide

Use this skill whenever editing, auditing, bundling, or building the Hızlı Rapor mobile app, Android WebView shell, Web Template Studio, or Portal APIs.

## 1. Repository Architecture & Module Map

- **Source of truth for the mobile app:** `src/js/*.js` (27 modules, concatenated alphabetically by `tools/bundle.py` into `src/app.js`).
  - **NEVER edit `src/app.js` directly.** Always edit the corresponding module in `src/js/` and re-run `python3 tools/bundle.py`.
  - Split module layout:
    - `00-constants.js`, `00b-devices-manager.js` — constants and device catalog.
    - `01a-core-state-and-branding.js`, `01b-core-ui-router-home.js` — AppState, normalizers, white-label branding, UI helpers, theme/voice, router, home page, quick field job creator.
    - `02-work-orders.js`, `03-inspections.js`, `04-editor-common.js` — work orders, inspections, shared editor controls.
    - `05a-editor-electrical-rules.js` — 2201 link rules, 2.2/6.1 auto-calc, `WorkOrderRcdMemoryManager`, smart defaults.
    - `05b-editor-electrical-ui.js` — 2201 editor UI, section cards, question inputs.
    - `05c-editor-electrical-tables.js` — cable ampacity table, quick presets, dynamic table editor.
    - `05d-editor-electrical-group-builder.js` — Panel Group Builder (6.1 linye sets, SVG, manual chips).
    - `06-editor-specialized.js`, `06b-universal-schema-registry.js` — specialized & universal schema editors (`normalizeSpecializedRowsArray` lives in `06-editor-specialized.js`).
    - `07-defects-library.js`, `08-editor-grounding.js`, `09-editor-generator.js` — defects library, grounding, generator editors.
    - `09b-studio-runtime.js` — Web Studio runtime bridge (**IIFE — do not split across files without preserving closure scope**).
    - `10a-pdf-core.js`, `10b1-pdf-2201-ibm-carbon.js`, `10b2-pdf-2201-electrical.js`, `10c-pdf-2202-grounding.js`, `10d-pdf-2205-generator.js`, `10e-pdf-universal.js` — A4 PDF engines.
    - `11a-backup-and-field-tools.js`, `11b1-auth-manager.js`, `11b2-company-and-settings.js` — backups, photo annotator, field tools, offline auth, company/settings modals.
    - `12-cloud-portal.js` — cloud portal sync client (**IIFE — do not split across files without preserving closure scope**).
- **Offline DB & Templates:** `src/offline-db.js`, `src/offline-data.js`, `src/templates.js`, `src/index.html`.
- **Web Portal & Studio:** `portal/*.html`, `portal/studio.js` (IIFE), `portal/studio-office.js` (IIFE), `portal/api/*.js` (Vercel + Supabase), `portal/local_server.py` (SQLite mirror).
- **Android Shell & Tools:** `tools/android_src/com/tkm/enlab/saha/MainActivity.java`, `android/AndroidManifest.xml`, `android/classes.dex`, `tools/build_apk.py`, `tools/patch_android_manifest.py`, `tools/bundle.py`, `tools/verify_codebase.py`, `tools/test_universal_pdf_engine.py`.

## 2. Mandatory Verification Workflow

After any change to `src/js/`, `src/`, `portal/`, or `tools/`:

1. If `src/js/` was modified, regenerate `src/app.js`:
   ```bash
   python3 tools/bundle.py
   ```
2. Run the full repository health check:
   ```bash
   python3 tools/verify_codebase.py
   ```
   This verifies:
   - `python3 tools/bundle.py --check` (`src/app.js` matches `src/js/` byte-for-byte)
   - `node --check` on core `src/*.js`, `portal/studio*.js`, and all `portal/api/**/*.js`
   - `python3 -m py_compile` on `tools/*.py` and `portal/local_server.py`
   - `python3 tools/test_universal_pdf_engine.py`

When refactoring/splitting `src/js/` files, also compare `HEAD:src/app.js` vs the newly bundled `src/app.js` to confirm identical top-level `function` declarations, `window.*` exports, and non-comment code lines.

## 3. Android APK & WebView Invariants

- `tools/build_apk.py` executes: `patch_android_manifest.py` -> `bundle.py` -> APK zip (with `resources.arsc` and `ic_launcher.png` stored uncompressed) -> `uber-apk-signer.jar` -> `dist/Hizli_Rapor_vX.Y.apk` -> bumps `version.json`.
- Available `AndroidBridge` methods in `MainActivity.java`:
  - `setSystemBarsTheme(String)`
  - `printA4Report(String)`
  - `savePhotoToGallery(String base64Data, String fileName)`
  - `saveDatabase(String jsonContent)`
  - `loadDatabase()`
  - `shareJsonBackup(String fileName, String jsonContent)`
  - `exportBackupFile(String jsonContent, String fileName)`
  - `logDiagnostic(String jsonLine)`
  - `getDiagnostics()`
  - `nativeFetchAsync(String reqId, String urlStr, String method, String headersJson, String bodyData, boolean isBase64, int timeoutMs)`
- `<a download href="blob:...">` does **not** work inside Android WebView without a `DownloadListener` or native `AndroidBridge` save/share handler.
- `AndroidManifest.xml` intentionally omits `android.permission.CAMERA` so `MediaStore.ACTION_IMAGE_CAPTURE` delegates to the system camera app without runtime camera permission prompts.
- Keep `saveDatabase()` writes atomic (write temp file + rename) and close streams in `finally` blocks when modifying `MainActivity.java`.
- Avoid passing large JSON backups (with base64 photos) through `Intent.EXTRA_TEXT` (hits Android's ~1 MB Binder IPC limit / `TransactionTooLargeException`).
- Never commit release keystores or hardcoded keystore passwords to public repositories.

## 4. Portal & Studio Invariants

- Keep `portal/api/*.js` (Vercel + Supabase PostgREST) aligned in request/response shape with `portal/local_server.py` (SQLite).
- Always URL-encode user/dynamic values inside PostgREST query filters with `encodeURIComponent(...)` (including values passed to `in.(...)`).
- Enforce tenant isolation (`tenant_id`) on `saas_template_versions` and `portal_folders` endpoints; avoid returning cross-tenant published templates on unauthenticated endpoints.
- Guard `portal/api/*.js` handlers with top-level `try/catch` returning sanitized JSON error responses.
- Keep `portal/studio.js` and `portal/studio-office.js` synchronized with `portal/studio.html` DOM IDs and `src/js/09b-studio-runtime.js`.

## 5. Code Quality Guardrails

- Keep individual `src/js/` modules under `3,000` lines (`tools/bundle.py` warns if exceeded).
- Never duplicate top-level `const`/`let`/`function` declarations or `window.*` assignments across `src/js/`.
- Guard `localStorage.setItem(...)` (for `QuotaExceededError` / storage restrictions) and `JSON.parse(...)` with `try/catch`.
- Escape dynamic/user-provided values interpolated into inline `onclick` / `onchange` / `oninput` attributes.
- Ensure every inline HTML handler function referenced in `src/index.html`, `src/js/`, and `portal/` exists in global scope.
