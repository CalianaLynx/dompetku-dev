#!/usr/bin/env python3
"""Hitung ulang hash script di Content-Security-Policy. Jalankan setiap kali isi <script> di index.html berubah.

  python3 tools/csp.py          perbarui hash
  python3 tools/csp.py --check  hanya periksa (gagal kalau tidak cocok)
"""
import base64, hashlib, pathlib, re, sys

f = pathlib.Path(__file__).resolve().parent.parent / 'index.html'
s = f.read_bytes().decode()
js = re.findall(r'<script>([\s\S]*?)</script>', s)
assert len(js) == 1, f'harus ada satu blok <script>, ketemu {len(js)}'
h = 'sha256-' + base64.b64encode(hashlib.sha256(js[0].encode()).digest()).decode()
new, n = re.subn(r"(script-src 'self' ')[^']+'", lambda m: m.group(1) + h + "'", s, count=1)
assert n == 1, 'CSP tidak ditemukan'
if new == s:
    print('cocok', h)
elif '--check' in sys.argv:
    sys.exit('hash CSP tidak cocok: jalankan python3 tools/csp.py')
else:
    f.write_bytes(new.encode())
    print('diperbarui', h)
