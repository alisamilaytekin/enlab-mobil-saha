# -*- coding: utf-8 -*-
import json
import os
import shutil
import subprocess
import sys

MAX_RECOMMENDED_MODULE_LINES = 3000


def _check_js_syntax(js_path):
    node_bin = shutil.which('node')
    if not node_bin:
        print("  [BILGI] 'node' bulunamadi; sozdizimi kontrolu atlandi.")
        return True
    res = subprocess.run(
        [node_bin, '--check', js_path],
        capture_output=True,
        text=True,
        encoding='utf-8'
    )
    if res.returncode != 0:
        print(f"[!] HATA: Sozdizimi kontrolu basarisiz ({js_path}):")
        if res.stderr:
            print(res.stderr.strip())
        elif res.stdout:
            print(res.stdout.strip())
        return False
    print(f"  [OK] Sozdizimi dogrulandi (node --check {os.path.basename(js_path)})")
    return True


def bundle(check_only=False):
    project_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    js_dir = os.path.join(project_dir, 'src', 'js')
    output_app_js = os.path.join(project_dir, 'src', 'app.js')

    if not os.path.exists(js_dir):
        print(f"[!] HATA: '{js_dir}' klasoru bulunamadi!")
        return False

    module_files = sorted([f for f in os.listdir(js_dir) if f.endswith('.js')])
    if not module_files:
        print("[!] HATA: src/js/ icinde JS modulu bulunamadi!")
        return False

    print("=" * 72)
    mode_label = "Kontrol Modu (--check)" if check_only else "Bundle Engine"
    print(f"Hizli Rapor - Modul Paketleyici ({mode_label})")
    print("=" * 72)

    bundled_parts = []
    source_map = []
    total_lines = 0
    oversized_modules = []
    # Line 1 = window.__ENLAB_SOURCE_MAP__ header, line 2 = blank line ("\n\n"), first module starts at line 3
    cur_line = 3

    for mf in module_files:
        mf_path = os.path.join(js_dir, mf)
        with open(mf_path, 'r', encoding='utf-8') as f:
            content = f.read()

        line_count = len(content.splitlines())
        total_lines += line_count
        print(f"  [OK] {mf:42s} : {line_count:5d} satir")
        if line_count > MAX_RECOMMENDED_MODULE_LINES:
            oversized_modules.append((mf, line_count))

        start_line = cur_line
        nl_count = content.count('\n')
        if content.endswith('\n'):
            end_line = start_line + max(nl_count - 1, 0)
        else:
            end_line = start_line + nl_count
        source_map.append({"f": mf, "s": start_line, "e": end_line})
        cur_line = start_line + nl_count + 2
        bundled_parts.append(content)

    for mf, line_count in oversized_modules:
        print(f"  [UYARI] {mf} {MAX_RECOMMENDED_MODULE_LINES} satiri asiyor ({line_count} satir)")

    map_header = "window.__ENLAB_SOURCE_MAP__ = " + json.dumps(source_map, separators=(',', ':')) + ";"
    full_bundle = "\n\n".join([map_header] + bundled_parts)

    if check_only:
        if not os.path.exists(output_app_js):
            print(f"[!] HATA: '{output_app_js}' bulunamadi! 'python3 tools/bundle.py' calistirin.")
            return False
        with open(output_app_js, 'r', encoding='utf-8') as f:
            existing_bundle = f.read()
        if existing_bundle != full_bundle:
            print("-" * 72)
            print("[!] HATA: src/app.js ile src/js/ modulleri senkron degil!")
            print("    Lutfen 'python3 tools/bundle.py' calistirarak yeniden paketleyin.")
            print("=" * 72)
            return False
        print("-" * 72)
        print(f"BASARILI: src/app.js ({len(module_files)} modul) guncel ve senkron.")
        ok = _check_js_syntax(output_app_js)
        print("=" * 72)
        return ok

    with open(output_app_js, 'w', encoding='utf-8') as f:
        f.write(full_bundle)

    output_lines = len(full_bundle.splitlines())
    output_size_kb = len(full_bundle.encode('utf-8')) / 1024

    print("-" * 72)
    print(f"BASARILI: {len(module_files)} modul paketlendi -> src/app.js")
    print(f"  -> Toplam Satir : {output_lines}")
    print(f"  -> Dosya Boyutu : {output_size_kb:.1f} KB")
    ok = _check_js_syntax(output_app_js)
    print("=" * 72)
    return ok


if __name__ == '__main__':
    check_flag = '--check' in sys.argv[1:]
    success = bundle(check_only=check_flag)
    sys.exit(0 if success else 1)
