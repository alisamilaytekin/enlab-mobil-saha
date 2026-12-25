# -*- coding: utf-8 -*-
"""Hizli, bagimliliksiz kod tabani saglik ve butunluk dogrulama araci."""

import glob
import os
import py_compile
import shutil
import subprocess
import sys

PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def run_step(label, cmd):
    res = subprocess.run(
        cmd,
        cwd=PROJECT_DIR,
        capture_output=True,
        text=True,
        encoding='utf-8'
    )
    if res.returncode == 0:
        print(f"[OK]   {label}")
        return True
    print(f"[FAIL] {label}")
    detail = (res.stderr or res.stdout or '').strip()
    if detail:
        for line in detail.splitlines()[:25]:
            print(f"       {line}")
    return False


def check_bundle_sync():
    return run_step(
        "src/app.js <-> src/js/ senkron kontrolu (bundle.py --check)",
        [sys.executable, os.path.join('tools', 'bundle.py'), '--check']
    )


def check_js_files():
    node_bin = shutil.which('node')
    if not node_bin:
        print("[SKIP] node bulunamadi; JS sozdizimi kontrolleri atlandi.")
        return True

    rel_paths = [
        os.path.join('src', 'app.js'),
        os.path.join('src', 'offline-db.js'),
        os.path.join('src', 'offline-data.js'),
        os.path.join('src', 'templates.js'),
        os.path.join('portal', 'studio.js'),
        os.path.join('portal', 'studio-office.js'),
    ]
    api_js = sorted(
        os.path.relpath(p, PROJECT_DIR)
        for p in glob.glob(os.path.join(PROJECT_DIR, 'portal', 'api', '**', '*.js'), recursive=True)
    )
    rel_paths.extend(api_js)

    all_ok = True
    checked = 0
    for rp in rel_paths:
        abs_p = os.path.join(PROJECT_DIR, rp)
        if not os.path.exists(abs_p):
            continue
        checked += 1
        res = subprocess.run(
            [node_bin, '--check', abs_p],
            cwd=PROJECT_DIR,
            capture_output=True,
            text=True,
            encoding='utf-8'
        )
        if res.returncode != 0:
            all_ok = False
            print(f"[FAIL] node --check {rp}")
            for line in (res.stderr or res.stdout or '').strip().splitlines()[:10]:
                print(f"       {line}")

    if all_ok:
        print(f"[OK]   JS sozdizimi kontrolu ({checked} dosya)")
    return all_ok


def check_python_files():
    py_files = sorted(glob.glob(os.path.join(PROJECT_DIR, 'tools', '*.py')))
    local_server = os.path.join(PROJECT_DIR, 'portal', 'local_server.py')
    if os.path.exists(local_server):
        py_files.append(local_server)

    all_ok = True
    for pf in py_files:
        rp = os.path.relpath(pf, PROJECT_DIR)
        try:
            py_compile.compile(pf, doraise=True)
        except py_compile.PyCompileError as exc:
            all_ok = False
            print(f"[FAIL] py_compile {rp}: {exc.msg}")

    if all_ok:
        print(f"[OK]   Python sozdizimi kontrolu ({len(py_files)} dosya)")
    return all_ok


def check_universal_pdf_engine():
    test_script = os.path.join('tools', 'test_universal_pdf_engine.py')
    return run_step(
        "Evrensel PDF motoru testleri (test_universal_pdf_engine.py)",
        [sys.executable, test_script]
    )


def main():
    print("=" * 72)
    print("Hizli Rapor - Kod Tabani Dogrulama Araci (verify_codebase.py)")
    print("=" * 72)

    results = [
        check_bundle_sync(),
        check_js_files(),
        check_python_files(),
        check_universal_pdf_engine(),
    ]

    print("-" * 72)
    if all(results):
        print("BASARILI: Tum kod tabani kontrolleri gecti.")
        print("=" * 72)
        return 0
    print("BASARISIZ: Yukaridaki hatalari duzeltin.")
    print("=" * 72)
    return 1


if __name__ == '__main__':
    sys.exit(main())
