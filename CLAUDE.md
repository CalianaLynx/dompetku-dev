# Nata (dulu Dompetku) — panduan untuk Claude

Nata (nama lama: Dompetku, diganti di 0.4) adalah web app pencatat keuangan pribadi (terinspirasi app iOS "Worthful"), dipasang di Home Screen iPhone (iOS 27.3) dan di-host di GitHub Pages. Pemilik: CalianaLynx. Dipakai sendiri + 5 tester.

## Bahasa
- Selalu balas pemilik dalam **bahasa Indonesia santai**.
- Teks di dalam app (label, toast, "Apa yang baru") juga bahasa Indonesia.

## Repo & kanal rilis
| Kanal | Repo | URL | Isi |
|---|---|---|---|
| Dev | `CalianaLynx/nata-dev` | https://calianalynx.github.io/nata-dev/ | Versi uji pemilik |
| Stabil | `CalianaLynx/nata` | https://calianalynx.github.io/nata/ | Untuk 5 tester **dan data asli pemilik** — hati-hati |

- **Alamat pindah (24 Des 2026)**: repo dulu bernama `dompetku-dev` dan `dompetku`. GitHub Pages tidak mengalihkan alamat lama, dan alamatnya membedakan huruf besar/kecil (`/Nata/` ≠ `/nata/`). Mengganti nama repo memutus semua app yang sudah terpasang, jadi jangan diganti lagi.
- `index.html` dan `sw.js` **identik** di kedua repo. Kanal dibedakan otomatis: `CH='dev'` kalau path berisi `-dev` (atau `?ch=dev`).
- Yang beda di repo dev: `manifest.webmanifest` ("Nata Dev", id tetap `dompetku-dev`) dan ikon dengan pita oranye "DEV". **Jangan timpa file-file itu** di repo dev dengan versi stabil, dan sebaliknya.
- `SK(k)` menambah prefix dev pada kunci storage (`dompetku-v1` → `dompetku-dev-v1`), jadi data dev dan stabil terpisah.

- **Nama lama yang sengaja dipertahankan (0.4)**: kunci storage `dompetku-*`, cache `dompetku:`, id manifest, penanda backup `app:'dompetku'`, UID kalender, dan isi template Apps Script (folder Drive `Dompetku PDF`). Jangan diganti, karena data, backup, dan kiriman lama bisa putus. Catatan "What's new" lama juga tetap.
- **Logo**: kawung, empat kelopak (`#1d2a24`, satu `#c8772e`, latar `#f4efe6`), juga digambar di gambar split bill.

## Aturan kerja (WAJIB)
1. **Nama versi**: sebelum menaikkan versi, **tanya pemilik nama versinya** kecuali dia sudah menyebutkannya. Skema: `0.1.9`, `0.1.9.1`, dst. Nama versi lama jangan diubah.
2. **Normalnya hanya kerjakan repo dev** (`nata-dev`). Salin `index.html` + `sw.js` ke repo stabil **hanya kalau pemilik bilang mau rilis ke tester**.
3. **Panduan lengkap & catatan versi** (`docs/`, atau dokumen panduan) hanya diperbarui saat rilis ke tester, bukan tiap update.
4. "Apa yang baru" di dalam app (`WHATSNEW`) **diperbarui di setiap versi**.
5. Jangan pernah commit token, URL Apps Script milik pemilik, password PDF, atau data transaksi asli.

## Checklist setiap versi baru
Semua di `index.html` kecuali disebut lain:
- [ ] `APP_VER` naik 1 (build internal, angka bulat, dipakai untuk perbandingan update).
- [ ] `APP_NAME` = nama versi dari pemilik.
- [ ] `VER_NAMES` ditambah `{build:'nama'}`.
- [ ] `WHATSNEW` ditambah entri `build:[...]` (kalimat pendek, bahasa Indonesia, dari sudut pandang pengguna).
- [ ] `sw.js`: naikkan cache `const V=P+'vNN'` agar sama dengan `APP_VER`.
- [ ] `node --check` lolos untuk isi `<script>` (lihat Tes).
- [ ] **Paling akhir**: `python3 tools/csp.py`. Hash script di CSP harus dihitung ulang setiap kali isi `<script>` berubah, kalau tidak app tidak jalan sama sekali.
- [ ] Commit di branch baru → PR ke `main` repo dev. Judul PR: `Nata <versi>: <ringkasan>`.

## Arsitektur
- **Satu file**: `index.html` berisi HTML, CSS, dan JS. JS ada dalam satu blok `<script>{ … }</script>`, jadi fungsi **tidak global** — tes harus lewat UI (Playwright), bukan memanggil fungsi langsung.
- File lain: `sw.js` (service worker, network-first, cache `dompetku:<scope>:vNN`, hanya menghapus cache miliknya sendiri), `manifest.webmanifest`, `icon-180/192/512.png`.
- **Data**: `S[k]` adalah `Map` per jenis; `KINDS=['tx','cards','bills','budgets','goals','assets','cats','settings','inbox','recur','payees','rcodes','pockets','events']`. Disimpan ke `localStorage` (batas ±5 MB dalam UTF-16 ≈ 2,5 juta karakter ≈ ±13.000 transaksi). Rencana jangka panjang: pindah ke IndexedDB.
- **Mutasi data**: pakai `put(k,o,quiet)` / `del(k,id,quiet)` / `delU` (dengan undo). Kalau mengubah `S.tx` langsung, **wajib panggil `saveLocal()`** — ini menaikkan `DV` (versi data) yang dipakai cache.
- **Cache performa (0.1.9)** — jangan dirusak:
  - `td()` di-cache 2 detik; `fD()` memakai `Intl.DateTimeFormat` + cache.
  - `balIdx()`: satu kali pindai semua transaksi per `DV` → saldo (`acctVal`) dan pending (`pendOf`) semua akun. Jangan menulis loop baru yang memindai semua transaksi per akun.
  - Pencarian memakai `HAY` (WeakMap) — dikosongkan saat `cards`/`cats` berubah.
  - Daftar transaksi: `txPaint(l,tot,key)` + `txMore()` menyusun 60 baris per langkah (IntersectionObserver).
  - Render memo: setter `innerHTML` di `#heroBody`, `#homeGrid`, `#budGrid`, `#walGrid` tidak menulis ulang DOM jika HTML sama (`#billGrid` sengaja tidak).
  - `saveLocal()` debounce 250 ms; `flushSave()` saat `pagehide`/app disembunyikan, hanya kalau `DIRTY`.
- **Akun arsip (0.3.4)**: `cards()` hanya akun aktif (pilihan & pencocokan); pakai `cardsAll()` untuk total/kekayaan bersih. `optsOf()` menambah akun arsip yang sudah dipakai suatu data ke daftar pilihannya.
- **Tagihan per bulan (0.3.4)**: `b.mon[key]={amt,on,skip}`, pause sementara `pzFrom/pzTo`. Baca lewat `billOcc/billAmt/billsIn`, jangan langsung `b.amt`.
- **Pengulangan tagihan (0.4.3)**: `b.freq` = `w2` (tiap 2 minggu, dihitung dari `b.on`, kunci = tanggal, bisa beberapa kali sebulan), `monthly`, `m3`, `m6` (`b.month` = salah satu bulannya), `yearly`, `once`. `billDays()` = tanggal rencana, `billOcc()` = semua jatuh tempo dalam satu bulan (termasuk yang di-skip).
- **Koreksi saldo (0.4.3)**: `cvAdj()` mode `fix` hanya menggeser `c.start` (pinjaman kebalikannya), tanpa transaksi.
- **Pengingat backup (0.4.3)**: `BK={at,snooze}` di `dompetku-bk`, di luar data. Jarak hari di `settings.main.bkN` (0 = mati).
- **Backup Google Drive (0.4.4)**: lewat Apps Script pengguna. `GD` di `dompetku-drive` (di luar data), kunci dari PIN di IndexedDB `dompetku-key` (tidak bisa diekspor, PIN tidak disimpan). `gdAuto()` maksimal sekali sehari kalau isi berubah (`GD.sum`). Seluruh file dikunci (`kind:'backup-locked'`). `gdCheck()` wajib sebelum kirim, karena script lama akan mencatat backup sebagai notifikasi kosong. Script hanya menambah file, tidak pernah mengirim isi backup kembali: jangan tambah pembacaan backup lewat token.
- **Perkiraan tagihan kartu (0.4.1, 0.4.2)**: `cardEst()` = utang kartu per jatuh tempo, dipakai Home, Bills, dan layar kartu. Urutan: tagihan e-statement (`b.card`, `once`) dalam 14 hari menggantikan perkiraan; kalau tidak ada, belanja setelah tanggal cetak `c.cut` pindah ke jatuh tempo berikutnya; kalau `c.cut` kosong, pembayaran kartu dalam 18 hari sebelum jatuh tempo dianggap melunasi tagihan itu. Sejak 0.4.2.1: `c.cut` yang kurang dari 13 hari sebelum jatuh tempo diabaikan, pembayaran yang sama dengan utang kartu di hari sebelumnya (`billPaid`) juga melunasi tagihan itu, sisa sampai 2% dianggap pembulatan, dan `c.paidDue` = jatuh tempo yang ditandai lunas oleh pengguna. Jumlah semua baris harus tetap sama dengan utang kartu. Jangan tampilkan `acctVal` kartu langsung sebagai tagihan.
- **Saldo awal kartu (0.4.2)**: `c.start` = saldo awal, bukan tagihan sekarang. `t.ob` = belanja yang sudah termasuk saldo awal: dihitung pengeluaran, tidak menambah utang. `cvMatch()` menyamakan kartu dengan bank lewat `c.start` dan `c.limAdj` tanpa mencatat transaksi, lalu mengisi `c.matchAt`; baris e-statement sampai tanggal itu masuk dengan `ob`.
- **Sembunyikan nominal (0.4.5)**: `HIDE` dari tombol mata di header. `fm`/`fmC` menjadi titik-titik saat aktif. Pakai `fmR`/`fmRC` untuk teks yang disimpan (`o.why`), dibagikan, diekspor, atau di form yang sedang diisi. Teks tersimpan yang memuat nominal ditampilkan lewat `hideT()`.
- **Saran tagihan bulanan (0.4.5)**: `subFind()` (cache per `DV`) mencari pembayaran dengan jarak 26-35 hari, minimal 3 kali, atau 2 kali kalau `SUB_RE`/kategori langganan. Yang ditolak disimpan di `settings.main.subNo`.
- **Filter Activity (0.4.5)**: `fC` (kategori) dan `fA` (akun) lewat `fHit()`, kosong lagi saat keluar dari Activity. `flowPanel()` = Money flow di Home, transfer antar akun sendiri tidak dihitung.
- **Budget acara (0.3.4)**: `S.events`, transaksi menunjuk lewat `t.ev` (`evA` = masuk otomatis karena tanggal). **Uang pinjaman**: transfer `cat:'borrow'`/`'payback'` dengan `who`, dihitung `owes()`.
- **Warna (0.3.5.1)**: merah (`--exp`) hanya untuk masalah atau angka negatif, dan `--acc` bukan merah (sama dengan `--ink`). Bar kategori memakai warna kategori (`.bar i.cb`). Teks di mode terang wajib kontras minimal 4,5:1.
- **Logo kategori**: `LOGOS` = `[grup,[[kunci,nama,kata cari Indonesia,gambar]]]`; pilihan pengguna disimpan sebagai kunci di `c.icon`, jadi kunci jangan diganti nama. Gambar lewat `icoOf()`/`catDot()`: logo sendiri, lalu logo induk, lalu huruf pertama.
- **Tampilan (0.3.7)**: Home dibuka dengan jatah aman per hari (`.hc`) lalu ringkasan pengeluaran (`.hc2`). Budget yang lewat diurutkan ke atas, `.bmk s` = garis batas hari ini. Activity: `txMore()` membuat satu kartu `.dayc` per hari. Form: field uang dengan `big:1` tampil besar di tengah. Semua field uang memakai `t:'money'` (titik ribuan); `neg:1` untuk saldo yang boleh minus. `t:'num'` hanya untuk hitungan dan harga satuan.
- **Render**: `render()` hanya menggambar layar aktif (`rHome`, `rTx`, `rBud`, `rWal`, `rBill`). Diawali `postRecur()` (transaksi berulang + `matchRecur`) dan `settleHolds()`.
- **Animasi**: kurva pegas `SPR`/`SPRB`, FLIP saat buka kartu, `moving()` mematikan blur saat animasi. Blur (`backdrop-filter`) hanya di nav bar, sheet, toast, selection bar, nav pill, update bar.
- **Update app**: `checkUpdate()` membandingkan `APP_VER` dari `index.html` terbaru (no-store), menampilkan bar "Versi X tersedia · Perbarui".

## Pencatatan otomatis
- Sumber: notifikasi iPhone (via Shortcuts) dan email bank (via Google Apps Script yang dibuat tiap pengguna sendiri; template ada di fungsi `appsScript(token)`, dengan daftar `SENDERS`).
- Token harus sama di 3 tempat: Apps Script `TOKEN`, Shortcuts, Dompetku. Apps Script di-deploy dengan akses "Anyone", dilindungi token.
- Alur: `processItem` → `parseText` (`RULES`, lalu `generic`) → pilih akun (`last4`, `srcTail`, `A.map[key]`) → deteksi duplikat (`findDup`, ±1 hari; Apple ±4 hari) → simpan.
- **Status & tes (0.4.3)**: `A.seen[kunci]=[waktu,nama,e|n]` = kiriman terakhir per sumber. `SY` (`dompetku-sync`) = sinkronisasi gagal; panel di Home kalau token ditolak atau gagal lebih dari 24 jam. `connTest()` mengirim pesan dari app `Nata test` lalu mengambilnya lagi, tidak pernah dicatat. `appAlias()` menyamakan nama app yang sedikit beda. Satu automation untuk semua app memakai alamat tanpa `app=` dan field JSON `app`, `title`, `body`.
- **Penerima transfer** (0.1.8.2–0.1.8.4): `RULES` "myBCA Transaction Journal" + `payeeScan()` umum untuk bank lain. Prioritas pengelompokan: aturan penerima dengan syarat berita → `remarkRule()` (kode berita `rcodes`, nama akun, kata kunci `Q_CATS`) → aturan penerima biasa (`payees`) → panel "Penerima transfer baru". Notifikasi dan email saling melengkapi tanpa dobel (`paired`).
- Catat cepat: `quickParse`, `qCat`/`qCatOf`, `Q_CATS` (target `n:nama|nama>fallback` = cocokkan ke kategori buatan pengguna).
- **Dana ditahan Gojek/Grab (0.3.5.1)**: tanpa akun, notifikasi hold masuk "Needs review" (`o.hq`, `holdQ()`); ajakan tip (`TIP_RE`) atau "selesai" menandai `ended`, jadi hold berikutnya dicatat sebagai perjalanan baru.
- **Pembaca struk (0.4.5)**: satu struk = satu transaksi. `scanKind()` = struk atau daftar (daftar punya tanggal per baris/kelompok). Struk dipotong dan diluruskan dari foto (`scBox`, `scCut`), dibaca lagi (`scanPrep`, lalu `scanPrep2` kalau masih ragu), lalu `scMerge()` menggabungkan semua bacaan. `scTot()` memilih total dari label total, baris bayar, tunai dikurangi kembalian, dan jumlah item; `sure` hanya kalau buktinya cocok. `siVote()` = suara terbanyak per baris item dan diskon.
- Lainnya yang sudah ada: hold/dana ditahan (auto-settle 2 jam), rekonsiliasi e-statement, struk Apple, cicilan, koreksi limit kartu, transaksi berulang ("Menunggu" + `matchRecur` ±7 hari ±5%), prakiraan saldo, kalender pengeluaran, anggaran per akun & per subkategori.

## Keamanan & privasi
- **CSP (0.4.4)**: hanya script dengan hash yang cocok dan library jsdelivr berversi tetap yang boleh jalan. Jangan pakai `onclick=`/`onload=` di HTML atau `eval`. Alamat server baru harus ditambah ke `connect-src`. Library CDN dimuat lewat `cdnScript()` dengan SRI; ganti versi = ganti hash. Tes yang memakai `eval` butuh `bypassCSP`.
- **Dua kunci (0.4.4)**: `A.token` (Shortcuts, hanya mengirim) dan `A.rt` = `READ_KEY` di Apps Script (app membaca, PDF, backup). Baca lewat `inGet()`, yang tetap jalan dengan script lama. Shortcuts tidak pernah memakai `A.rt`.
- **Email (0.4.4)**: alamat pengirim dicocokkan utuh lewat `mailKnown()`/`MAIL_OK`; pengirim yang tidak dikenal masuk "Needs review".
- **Restore (0.4.4)**: setiap data lewat `recOk()`. Field baru yang wajib berformat tertentu ditambahkan di sana. Backup manual juga dikunci utuh (`backup-locked`).
- **Kunci app (0.4.4)**: PIN disimpan PBKDF2 (`p2:...`), hash lama ditingkatkan saat dibuka. Jeda salah PIN ada di `dompetku-lk`.
- Password PDF hanya disimpan di HP; file cadangan (sejak 0.3.2) berisi semua data dan setting. `dump()` membuang yang rahasia (URL inbox, token, `pdfPw`, kunci app); `secrets()` + `seal()` menaruhnya di `j.sec`, dienkripsi PIN (PBKDF2 + AES-GCM). PIN tidak bisa dipulihkan. Setting auto-log ada di `j.auto`, bukan `j.settings.auto`, supaya versi lama tidak menghapus URL-nya sendiri. File cadangan lama tetap harus bisa dipulihkan.
- Jangan pernah mengirim URL Apps Script bersama token di teks mana pun. URL dari "Salin URL" berisi token.
- Tiap tester membuat Google Sheet + Apps Script sendiri.

## Tes
- Cek sintaks:
  ```bash
  python3 -c "import re;s=open('index.html').read();open('/tmp/app.js','w').write(max(re.findall(r'<script>([\s\S]*?)</script>',s),key=len))" && node --check /tmp/app.js
  ```
- Tes UI dengan Playwright (Chromium) di `python3 -m http.server`: isi `localStorage['dompetku-v1']` lewat `add_init_script`, set `localStorage['dompetku-seen']='999'` agar popup "Apa yang baru" tidak menghalangi klik, blokir request ke luar `localhost`.
- Untuk menunggu app siap, polling `page.evaluate(...)` — `wait_for_function` sempat macet di lingkungan headless.
- Setelah perubahan besar, cek: Grab/Gojek, hold, struk Apple, Catat cepat, anggaran per akun, password PDF, buka/tutup kartu, geser untuk hapus, transaksi berulang, aturan penerima & berita.
- Performa: uji dengan ±10.000 transaksi dan CPU throttle 4× (CDP `Emulation.setCPUThrottlingRate`); target render tiap layar < 20 ms.

## Gaya kode
- Ikuti gaya yang ada: padat, satu file, tanpa framework, tanpa build step, tanpa dependensi baru.
- Teks yang berasal dari pengguna atau bank selalu lewat `esc()` sebelum masuk HTML.
- Fitur baru harus jalan offline dan tidak mengirim data ke server pihak ketiga.
