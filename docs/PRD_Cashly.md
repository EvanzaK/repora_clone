# PRD — Cashly.
**Product Requirements Document · v1.0 (Final)**
Tanggal: 1 Desember 2026 · Pemilik produk: Kepin · Status: **Final — Siap Eksekusi (Fase 0)**

> [!NOTE]
> **Ringkasan keputusan final:** fokus **pengguna umum** (modul ShopeeFood/Ojol dihapus); Non-Goal tidak dikerjakan dulu; stack **React + Vite (PWA) + Supabase** (Capacitor untuk Android); AI menggunakan **Groq (utama, ZDR) + Cloudflare Workers AI (cadangan)** dengan **konfirmasi wajib**; tipografi **Plus Jakarta Sans + Space Grotesk**; login email + password dulu (Google & Face ID menyusul); gratis untuk pengguna; Rupiah saja; proyek baru di folder **`Project Cashly`**. Detail lengkap di bagian 11.

---

## 1. Ringkasan

**Cashly.** adalah aplikasi pencatatan & perencanaan keuangan pribadi berbasis web (PWA, mobile-first) untuk **pengguna umum**, sebagai pengganti *Finance Kepin*. Semua operasional yang sebelumnya lewat **Bot Telegram** dipindahkan ke **website**, dengan inti fitur **AI Assistant**: pengguna cukup mengetik pesan bebas (mis. *"makan siang 25rb pakai gopay"*), AI menyiapkan catatan transaksinya, lalu pengguna **mengonfirmasi** sebelum disimpan — untuk pemasukan, pengeluaran, maupun transfer antar dompet.

UI mengacu pada referensi aplikasi *Budggt.* (struktur fitur & layout), dengan **color tone biru yang tenang dan simpel** sesuai gambar referensi warna (kartu gradien navy–biru, latar biru sangat muda, kartu putih lembut).

### 1.1 Latar Belakang
| Kondisi saat ini (Finance Kepin) | Masalah |
|---|---|
| Input via perintah Telegram kaku (`/keluar makan 15000 warteg tunai`) | Harus hafal format, rawan typo |
| Web dashboard hanya untuk melihat & sedikit input | Pengalaman terpecah antara 2 platform |
| Google Sheets + fallback SQLite, login PIN tunggal | Tidak siap multi-user, keamanan & skalabilitas terbatas |
| Fitur dibuat untuk kebutuhan pribadi (log ojol, dana servis motor) | Tidak relevan untuk pengguna umum |
| Belum ada budget, goals, aset, utang, laporan, automasi | Fitur perencanaan kurang |

### 1.2 Tujuan
1. Satu platform (web) untuk semua aktivitas: input, analisis, perencanaan.
2. Input transaksi ≤ 5 detik melalui chat AI berbahasa natural (Indonesia/campuran).
3. Siap dipakai **publik / banyak pengguna** dengan data yang terisolasi & aman.
4. Ringan dijalankan di **Safari iOS** (bisa "Add to Home Screen") dan siap dibungkus jadi **aplikasi Android** tanpa menulis ulang.

### 1.3 Tahapan Rilis Pengguna
| Tahap | Siapa | Keterangan |
|---|---|---|
| **Tahap uji (sekarang)** | Hanya Kepin | Pendaftaran publik ditutup; akun dibuat manual / via allowlist email |
| **Beta terbatas** | Beberapa pengguna undangan | Uji AI, performa, dan keamanan data antar akun |
| **Publik (goal)** | Siapa saja | Pendaftaran dibuka, gratis |

### 1.4 Non-Goal — **Tidak dikerjakan dulu**
> [!IMPORTANT]
> Poin di bawah ini **tidak diterapkan** di semua fase roadmap saat ini. Baru dipertimbangkan setelah aplikasi rilis publik dan stabil.
- Koneksi otomatis ke rekening bank / open banking.
- Fitur sosial, dompet bersama, atau berbagi keuangan antar pengguna (pasangan/keluarga).
- Aplikasi iOS native di App Store (iOS cukup memakai PWA).
- Monetisasi / paket premium.
- Multi-currency (hanya Rupiah).
- Modul khusus profesi (mis. tracker ojol/ShopeeFood).

---

## 2. Target Pengguna & Persona

Prioritas utama: **pengguna umum**. Kebutuhan pribadi pemilik (ojol, dana servis motor) tidak dijadikan fitur khusus; jika dibutuhkan cukup memakai fitur umum (kategori, kantong dompet, goals, automasi).

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| **Pekerja muda (utama)** | Usia 20–35, gaji bulanan, punya 2–5 dompet (bank, e-wallet, tunai) | Tahu uang habis ke mana, budget bulanan, nabung untuk goal |
| **Mahasiswa / first jobber** | Uang saku/gaji kecil, sering transaksi kecil via e-wallet | Input super cepat, batas pengeluaran harian |
| **Freelancer / pekerja lepas** | Pemasukan tidak tetap dari beberapa sumber | Lacak pemasukan per sumber, dana darurat, laporan bulanan |

Kebutuhan bersama semua persona: onboarding cepat, input mudah lewat chat, merasa **datanya aman & privat**.

---

## 3. Konsep Utama: AI Assistant (pengganti Telegram)

### 3.1 Alur Pencatatan via Chat
```mermaid
sequenceDiagram
    participant U as Pengguna
    participant W as Cashly Web
    participant S as Server (Edge Function)
    participant AI as AI Provider (Groq / Cloudflare)
    participant DB as Database
    U->>W: "beli bensin 20rb pake bri, terus parkir 2rb cash"
    W->>S: kirim pesan + konteks (daftar dompet & kategori user)
    S->>AI: prompt + skema JSON (function calling)
    AI-->>S: [{keluar, Bensin, 20000, BRI}, {keluar, Parkir, 2000, Tunai}]
    S-->>W: draf transaksi (belum disimpan)
    W->>U: Kartu konfirmasi (bisa edit / batal)
    U->>W: Konfirmasi
    W->>DB: simpan transaksi
    W->>U: "Tercatat ✅ Sisa budget harian Rp185.000"
```

### 3.2 Kemampuan AI
| Kemampuan | Contoh pesan | Prioritas |
|---|---|---|
| Catat pengeluaran | "kopi 18k gopay" | P0 |
| Catat pemasukan | "gajian 4,5jt masuk bri" | P0 |
| Transfer antar dompet | "setor tunai 200rb ke bri" | P0 |
| Multi-transaksi dalam 1 pesan | "makan 15rb, bensin 20rb, parkir 2rb tunai" | P0 |
| Tanggal relatif | "kemarin beli pulsa 50rb" | P0 |
| Format nominal Indonesia | "15rb", "1,5jt", "2 juta", "50k", "seratus ribu" | P0 |
| Tanya data | "pengeluaran makan bulan ini berapa?" | P1 |
| Saran/advisor | "aku boros di mana bulan ini?", "bisa nabung berapa buat goal rumah?" | P1 |
| Edit/hapus via chat | "hapus transaksi kopi tadi" (tetap lewat konfirmasi) | P2 |
| Foto struk (OCR) | upload foto nota → draf transaksi | P2 |
| Input suara | rekam suara → transkrip → draf transaksi | P2 |

### 3.3 Aturan Perilaku AI
- **Konfirmasi wajib**: setiap hasil AI tampil sebagai *kartu konfirmasi* (Simpan / Edit / Batal). Tidak ada mode simpan otomatis.
- Jika dompet/kategori tidak disebut → pakai **dompet default** & kategori tebakan, ditandai (badge "cek lagi") di kartu konfirmasi.
- Jika ambigu (mis. nominal tidak jelas) → AI bertanya balik, tidak menebak.
- AI **tidak pernah** menulis langsung ke DB; AI hanya menghasilkan JSON, validasi & penyimpanan dilakukan server setelah konfirmasi.
- API key AI hanya di server; tidak pernah dikirim ke browser.
- Karena aplikasi gratis, ada **batas wajar pemakaian AI** per user (mis. 50 pesan/hari) untuk menjaga kuota; input manual selalu tanpa batas.
- **Fallback jika AI gagal/limit penuh**: sistem otomatis berpindah dari Groq ke Cloudflare Workers AI. Jika keduanya gagal atau offline, tampilkan pesan ramah + tombol **"Catat Manual"** yang otomatis mengisi teks pesan ke kolom catatan agar user tidak mengetik ulang.
- Data pengguna tidak dipakai untuk melatih model AI.

---

## 4. Fitur & Kebutuhan Fungsional

Navigasi bawah (mengikuti referensi): **Dashboard · Dompet · (+) · Transaksi · Profil**.
Tombol **(+)** tengah membuka pilihan: 💬 *Chat AI* (default) · ✍️ *Input manual* · 🔁 *Transfer*.
Header: logo **Cashly.**, ikon 📖 Panduan, 📢 Pengumuman/Notifikasi, ⋯ Menu.
Ikon 🔒 di setiap halaman = **Mode Privasi** (sembunyikan nominal).

> Semua fitur di bawah masuk cakupan produk dan dikerjakan **bertahap** sesuai roadmap (bagian 9).

### 4.1 Onboarding (pengguna baru)
- Daftar dengan email + password, verifikasi email.
- Wizard singkat: nama panggilan → tambah dompet pertama + saldo → pilih tanggal gajian/awal periode → atur persentase budget (default 50/30/20, bisa diubah).
- Kategori default bawaan (Makan & Minum, Transportasi, Belanja, Tagihan, Hiburan, Kesehatan, Gaji, dll.) yang bisa diubah.
- Tur singkat cara memakai Chat AI.

### 4.2 Dashboard
- **Kartu "Sekilas Hari Ini"** (kartu gradien navy-biru):
  - **Budget harian tersisa** = `(Total budget periode berjalan − Total pengeluaran periode berjalan) ÷ Sisa hari dalam periode` (jika budget belum diatur, tampilkan total saldo kas tersedia).
  - Pemasukan & pengeluaran hari ini, progress bar harian, dan pesan motivasi singkat.
- **Menu Utama** (grid 8 ikon, bisa diatur ulang): Budget, Goals, Aset, Investasi, Utang, AI Assistant, Laporan, Automasi.
- **Progres Pengeluaran**: hari ke-X dari N periode; bar *Kebutuhan / Keinginan / Tabungan* sesuai persentase pilihan user, dengan status "Masih aman / Hampir habis / Lewat batas".
- **Aktivitas Bulan Ini**: kalender heatmap, tiap tanggal menampilkan total netto (merah keluar, hijau masuk); klik tanggal → daftar transaksi hari itu.
- **Transaksi Terbaru** (5 terakhir).

### 4.3 Dompet
- Grup **Saldo & Tabungan** (Bank, E-Wallet, Tunai) dengan total.
- Grup **Kartu Kredit & Cicilan** (tagihan terpakai dicatat sebagai liabilitas; mengurangi *Kekayaan Bersih* di halaman Aset, tidak dihitung sebagai saldo kas likuid).
- Tambah/edit/hapus dompet: nama, tipe, logo/ikon, saldo awal, warna, dompet default.
- **Kantong/sub-pos** dalam satu dompet (mis. *Tabungan – Dana Darurat*, *Tabungan – Liburan*).
- Penyesuaian saldo (rekonsiliasi dengan saldo m-Banking).

### 4.4 Transaksi
- Pencarian teks ("Cari catatan…").
- Filter: Waktu, Dompet, Kategori, Tipe (masuk/keluar/transfer).
- Daftar dikelompokkan per tanggal + subtotal harian.
- Item: ikon kategori, judul, chip kategori, nominal berwarna.
- Detail transaksi: edit, hapus, duplikat, tautkan ke Goal, lampiran foto.
- Ekspor CSV/Excel, dan **ekspor/sinkron ke Google Sheets (opsional)**.

### 4.5 Budget
- Kelompok **Kebutuhan, Keinginan, Tabungan**; **persentase bebas diatur user** (default 50/30/20, total harus 100%), atau nominal tetap.
- Per kategori: batas bulanan, terpakai, progress bar, sisa.
- Periode budget fleksibel (mis. tanggal gajian 25 – 24).
- Notifikasi saat mencapai 80% dan 100%.

### 4.6 Goals
- Nama, ikon, target nominal, tanggal target, progress melingkar (%).
- Tautkan transaksi/dompet/investasi ke goal.
- Rekomendasi setoran per bulan agar target tercapai.

### 4.7 Aset
- **Kekayaan bersih** = Dompet + Aset likuid + Aset tetap − Utang.
- "Setara pengeluaran X bulan" (aset likuid ÷ rata-rata pengeluaran bulanan).
- Level kekayaan (mis. Rintis → Stabil → Mapan → Bebas) dengan target level berikutnya & progress.
- Input aset tetap (kendaraan, properti, emas) dengan nilai manual.

### 4.8 Investasi
- Catat portofolio (reksa dana, saham, emas, crypto, deposito): modal, nilai saat ini (manual di awal), untung/rugi.
- Bisa ditautkan ke Goal.

### 4.9 Utang & Piutang
- Daftar utang (saya berutang) & piutang (orang berutang ke saya), jatuh tempo, cicilan, status lunas.
- Pembayaran cicilan otomatis tercatat sebagai transaksi.

### 4.10 Laporan
- Ringkasan bulanan: pemasukan, pengeluaran, selisih, rasio tabungan.
- Grafik: tren harian/bulanan, pie per kategori, perbandingan bulan lalu.

### 4.11 Automasi
- Transaksi berulang (gaji, sewa, langganan, cicilan) — harian/mingguan/bulanan, tetap dengan notifikasi konfirmasi.
- Pengingat mencatat harian (push notification).
- Aturan alokasi otomatis (mis. setiap pemasukan gaji, sisihkan 10% ke kantong Dana Darurat).

### 4.12 Profil & Pengaturan
- Akun (nama, email, foto), ganti password, reset password via email.
- Login: **email + password** (sekarang) → **Google** & **Face ID** (menyusul, lihat 6.5).
- Persentase budget, awal periode, kategori kustom, dompet default.
- Ekspor/hapus seluruh data & akun (hak pengguna).
- Tema terang (awal), tema gelap (menyusul).

---

## 5. Desain & Brand

### 5.1 Identitas
- Nama: **Cashly.** (dengan titik, seperti gaya *Budggt.*).
- Karakter: simpel, tenang, ramah, terpercaya.
- Bahasa UI: Indonesia santai (mis. "Uangmu lari ke mana aja?", "Mimpi besar, mulai dari recehan.").
- Mata uang: **Rupiah (IDR)** saja, format `Rp1.250.000`.

### 5.2 Palet Warna (dari gambar referensi warna)
| Token | Hex | Penggunaan |
|---|---|---|
| `primary-900` (Navy) | `#0F2747` | Kartu hero, teks judul |
| `primary-700` | `#1E4E8C` | Gradien kartu, ikon aktif |
| `primary-500` (Biru utama) | `#2F7BE5` | Tombol, FAB (+), link |
| `primary-300` | `#8DB8F2` | Progress bar, border aktif |
| `primary-100` | `#DCE9FA` | Tile ikon menu, chip |
| `bg` | `#F2F7FD` | Latar aplikasi |
| `surface` | `#FFFFFF` | Kartu |
| `income` | `#22A06B` | Nominal pemasukan |
| `expense` | `#E5484D` | Nominal pengeluaran |
| `warning` | `#F5A524` | Budget hampir habis |
| `text-muted` | `#6B7A90` | Label sekunder |

- Kartu hero: gradien `#0F2747 → #1E4E8C` dengan efek kilau halus (glass).
- Tile menu: latar `primary-100`, ikon biru, sudut membulat 16–20px, bayangan lembut.
- Ikon: Lucide (garis), emoji untuk kategori.

### 5.3 Tipografi (Ditetapkan)
**Keputusan: 1 font utama untuk teks + 1 font khusus angka agar berkarakter modern namun tetap tenang. Font tidak bisa dikustomisasi oleh user.**

| Peran | Font | Dipakai untuk |
|---|---|---|
| Utama (Teks UI) | **Plus Jakarta Sans** (weight 400, 500, 600, 700) | Semua teks UI: judul, label, tombol, isi chat, kategori |
| Khusus Angka | **Space Grotesk** (weight 500, 600, 700, `tabular-nums`) | Nominal uang (saldo hero, total dompet, daftar transaksi, budget, persentase) |

Alasan pemilihan karakter:
- **Plus Jakarta Sans** bersih, lembut, dan mudah dibaca untuk teks berbahasa Indonesia.
- **Space Grotesk** memiliki bentuk angka geometris modern yang memberi ciri khas *aplikasi finansial* (terinspirasi referensi *Budggt.* yang membedakan font nominal, tetapi tetap tenang dan tidak sekaku font coding/monospace). Dengan `font-variant-numeric: tabular-nums`, semua nominal pada daftar transaksi & dompet tetap sejajar vertikal.
- **Tetap ringan di Safari iOS**: maksimal 2 keluarga font, format WOFF2, dan di-*self-host* bersama aplikasi (±120–160KB total) sehingga tetap tampil saat offline (PWA).
- **User tidak memilih font**, cukup tersedia **pengaturan ukuran teks** (Kecil / Normal / Besar) demi aksesibilitas.

Skala ukuran (mobile): Judul halaman 24px/700 · Judul kartu 18px/600 · Teks isi 15px/400 · Label kecil 12px/500 (huruf kapital, *letter-spacing* lebar seperti "KEBUTUHAN") · Nominal transaksi 15px/600 · Nominal hero 32px/700.

### 5.4 Prinsip UI
- Mobile-first (lebar 375–430px), tetap rapi di desktop (layout 2 kolom).
- Target sentuh ≥ 44px, aman untuk *safe-area* iPhone (notch & home bar).
- Skeleton loading, animasi ringan (≤ 200ms).

---

## 6. Teknologi (Ditetapkan)

### 6.1 Stack
| Lapisan | Pilihan | Alasan |
|---|---|---|
| Frontend | **React + Vite + TypeScript + Tailwind CSS** (PWA) | Ringan (bundle ±150–250KB gzip), cepat di Safari iOS, ekosistem komponen besar |
| State & data | TanStack Query + Supabase JS SDK | Cache data, sinkron otomatis |
| Backend | **Supabase** (PostgreSQL, Auth, Storage, Edge Functions) | Tanpa server sendiri, Auth + keamanan per user bawaan |
| AI | **AI Adapter: Groq (utama) + Cloudflare Workers AI (cadangan)** via Supabase Edge Function | Gratis, super cepat, No-Training & Zero Data Retention; adapter memudahkan ganti provider kapan saja (lihat 6.6) |
| Grafik | Recharts / Chart.js | Ringan |
| Hosting frontend | **Vercel** (atau Netlify / Cloudflare Pages) | Gratis, HTTPS otomatis, subdomain gratis (lihat 6.7) |
| Android (fase akhir) | **Capacitor** | Membungkus kode React yang sama menjadi APK |
| Google Sheets | Fitur **ekspor opsional** | Untuk user yang ingin data di spreadsheet |

### 6.2 Kenapa Database Pindah dari Google Sheets ke Supabase
| Aspek | Google Sheets | Supabase (PostgreSQL) |
|---|---|---|
| Kapasitas | Maks 10 juta sel/spreadsheet; makin lambat saat data besar | Ratusan juta baris, tetap cepat dengan index |
| Kecepatan | 300–1500ms per request API | 10–50ms per query |
| Batas API | ±60 request/menit/user, 300/menit/project | Tidak ada batas ketat seperti itu |
| Integritas data | Tidak ada transaksi/relasi; bisa rusak jika diedit manual | ACID, foreign key, constraint |
| Multi-user | 1 sheet per user (butuh OAuth + verifikasi Google) atau semua data di sheet pemilik (pemilik bisa melihat data semua orang) | **Row Level Security**: user hanya bisa membaca datanya sendiri |
| Rasa aman pengguna | Rendah | Tinggi — standar aplikasi profesional |

> [!WARNING]
> Supabase tier gratis akan *pause* proyek jika 7 hari tanpa aktivitas. Selama tahap uji cukup dibuka lagi dari dashboard; saat rilis publik pertimbangkan paket Pro (US\$25/bulan) atau cron ping.

### 6.3 Arsitektur Target
```mermaid
flowchart LR
    A["PWA Cashly (React) - Safari iOS / Browser"] -->|"Supabase JS SDK"| B["Supabase Auth"]
    A -->|"Query + RLS"| C[("PostgreSQL")]
    A -->|"Chat"| D["Edge Function: ai-assistant"]
    D -->|"JSON / Function calling"| E["Groq API (utama) / Cloudflare AI (fallback)"]
    D --> C
    F["Edge Function: cron automasi"] --> C
    A2["Android App (Capacitor)"] --> B
    A2 --> C
    A2 --> D
    C -.->|"Ekspor opsional"| G["Google Sheets"]
```

### 6.4 Model Data (ringkas)
| Tabel | Kolom utama |
|---|---|
| `profiles` | id (=auth user), nama, awal_periode, dompet_default_id, persen_kebutuhan, persen_keinginan, persen_tabungan |
| `wallets` | id, user_id, nama, tipe (bank/ewallet/tunai/kartu_kredit), parent_id (kantong), saldo_awal, ikon, warna |
| `categories` | id, user_id, nama, ikon, tipe (masuk/keluar), kelompok (kebutuhan/keinginan/tabungan) |
| `transactions` | id, user_id, tanggal, tipe (masuk/keluar/transfer), nominal, wallet_id, wallet_tujuan_id, category_id, catatan, sumber (ai/manual/automasi), goal_id, lampiran_url |
| `budgets` | id, user_id, periode, category_id / kelompok, batas |
| `goals` | id, user_id, nama, ikon, target, tanggal_target |
| `assets` / `investments` | id, user_id, nama, jenis, nilai_modal, nilai_kini, likuid |
| `debts` | id, user_id, pihak, arah (utang/piutang), total, sisa, jatuh_tempo |
| `recurring_rules` | id, user_id, template transaksi, frekuensi, berikutnya |
| `ai_messages` | id, user_id, role, isi, hasil_json, status (draf/dikonfirmasi/batal), created_at |
| `ai_usage` | user_id, tanggal, jumlah_pesan (untuk batas harian) |

Semua tabel memiliki `user_id` + kebijakan RLS `user_id = auth.uid()`. Nominal disimpan sebagai `bigint` (Rupiah, tanpa desimal).

### 6.5 Autentikasi & Face ID
**Tahapan login:**
1. **Sekarang:** email + password (Supabase Auth), verifikasi email, reset password.
2. **Menyusul:** login dengan **akun Google** (Supabase Auth Google OAuth — konfigurasi saja, relatif mudah).
3. **Menyusul:** **Face ID / sidik jari**.

**Teknologi Face ID & tingkat kesulitan:**
| Platform | Teknologi | Cara kerja | Kesulitan |
|---|---|---|---|
| Web/PWA di iPhone (Safari) | **WebAuthn / Passkey** (library `@simplewebauthn`) | Browser memanggil Face ID; server menyimpan *public key*, tidak pernah menyimpan data wajah | Sedang |
| Android (Capacitor) | Plugin biometrik native (mis. `capacitor-native-biometric`) | Sidik jari/wajah membuka token login yang tersimpan aman di Keystore | Mudah–sedang |

**Rekomendasi pendekatan:** Face ID dipakai sebagai **kunci aplikasi (app lock)** setelah user pernah login dengan email/password — bukan pengganti login utama. Ini paling sederhana, aman, dan cukup untuk kebutuhan "buka aplikasi pakai wajah". Passkey sebagai login penuh tanpa password bisa menyusul setelahnya.

> [!NOTE]
> Data wajah **tidak pernah** keluar dari perangkat — Face ID diproses oleh iOS/Android; aplikasi hanya menerima hasil "berhasil/gagal". Syarat: harus HTTPS (sudah otomatis di hosting).

### 6.6 Provider AI (Ditetapkan: Groq + Cloudflare Workers AI)
Karena aplikasi menargetkan pengguna umum dengan data keuangan yang sensitif, standar keamanan AI yang dipakai adalah: **(1) data tidak dipakai melatih model (No Training)** dan **(2) Zero Data Retention (ZDR)** — data prompt tidak disimpan setelah respons dikirim.

#### Perbandingan Provider AI (Tier Gratis)
| Provider | Biaya Tier Gratis | Kebijakan Privasi (Tier Gratis) | Kecepatan & Kualitas | Peran di Cashly. |
|---|---|---|---|---|
| **Groq** ⭐ | **Gratis** (±1.000–14.400 req/hari tergantung model Llama/Qwen, dibatasi kuota token harian) | **No Training** di tier gratis; tidak menyimpan data inferensi secara default + tersedia tombol **Zero Data Retention (ZDR)** di Console (*Data Controls*) | Sangat cepat (< 1 detik); model Llama 3.3 70B / Qwen paham bahasa Indonesia santai & JSON mode | **Provider utama** |
| **Cloudflare Workers AI** ⭐ | **Gratis** (10.000 Neurons/hari, reset tiap 00:00 UTC) | **No Training** & **Zero Data Retention** berlaku sama di tier gratis maupun berbayar | Cepat; pilihan model open-source (Llama, Qwen, Mistral) | **Fallback otomatis** jika Groq limit (`HTTP 429`) / error |
| Gemini API (Google AI Studio) | Gratis (kuota harian) | ⚠️ Tier gratis **boleh dipakai Google untuk melatih produk**. Baru **No Training** jika aktifkan billing (*paid tier*, ±Rp1–3/pesan) | Sangat kuat untuk bahasa Indonesia & multimodal (foto struk / suara) | Tidak dipakai di awal (opsi evaluasi di Fase 6 untuk OCR/suara jika perlu) |
| OpenRouter (`:free`) | Gratis (terbatas) | ⚠️ Banyak model gratis mencatat/melatih prompt | Sering antre/limit | Tidak dipakai |
| WebLLM / Ollama | Gratis / bayar GPU | 100% privat | WebLLM 1–4 GB terlalu berat di Safari iOS | Tidak dipakai |

#### Arsitektur & Pengamanan AI
1. **Provider-Agnostic Adapter**: Edge Function membungkus pemanggilan AI dalam satu antarmuka generik (`parseTransaction`, `askAdvisor`). Jika hasil uji coba memerlukan ganti model atau provider, cukup ubah *environment variable* tanpa mengubah frontend.
2. **Alur Eksekusi**: request masuk → coba **Groq** (ZDR aktif) → jika `HTTP 429` / timeout → otomatis fallback ke **Cloudflare Workers AI** → jika keduanya gagal → arahkan user ke input manual dengan teks sudah terisi.
3. **Data Minimization**: server **tidak pernah** mengirim nama lengkap, email, nomor HP, atau nomor rekening ke AI. Payload yang dikirim hanyalah teks pesan transaksi + daftar nama dompet & kategori (anonim).
4. **Keamanan Kunci**: API key Groq & token Cloudflare hanya disimpan sebagai *secret* di Supabase Edge Function — tidak pernah terekspos ke browser.

### 6.7 Domain & Hosting
**Domain tidak wajib dibeli sekarang.**

| Tahap | Alamat | Biaya |
|---|---|---|
| Uji (Kepin) & beta | Subdomain gratis, mis. `cashly.vercel.app` | Rp0 |
| Rilis publik (disarankan) | Domain sendiri, mis. `cashly.id` / `getcashly.com` / `cashly.my.id` | ±Rp15rb–Rp500rb/tahun tergantung ekstensi |

Kapan sebaiknya membeli domain:
- Saat rilis publik — domain sendiri menambah kepercayaan & terlihat profesional.
- Untuk email resmi (mis. verifikasi akun dari `noreply@cashly.id`) agar tidak masuk spam; email bawaan Supabase dibatasi jumlahnya per jam.
- Passkey/Face ID (WebAuthn) terikat ke domain — jika domain berganti, user harus daftar Face ID ulang. Jadi **beli domain sebelum mengaktifkan Face ID untuk publik**.

**Checklist Akun & Persiapan Fase 0 (semua gratis):**
- [ ] **GitHub** — repositori kode proyek `Project Cashly`.
- [ ] **Supabase** — proyek baru (catat `Project URL` & `anon key`).
- [ ] **Groq Console** — buat API key + aktifkan **Zero Data Retention (ZDR)** di menu *Data Controls*.
- [ ] **Cloudflare** — catat `Account ID` & buat API token dengan izin *Workers AI: Read/Run*.
- [ ] **Vercel** — hubungkan ke GitHub untuk deploy otomatis (`*.vercel.app`).

> [!NOTE]
> **Batasan teknis yang perlu diantisipasi sebelum Beta/Publik:**
> 1. **Email auth bawaan Supabase** dibatasi ketat (±2 email/jam) di tier gratis — aman untuk uji coba sendiri, tapi sebelum Beta wajib hubungkan SMTP gratis (mis. Resend/Brevo).
> 2. **Push Notification di Safari iOS** hanya berfungsi setelah user menekan *Add to Home Screen* (mode PWA).
> 3. **Kuota gratis Groq + Cloudflare** sangat memadai untuk uji coba & beta; saat rilis publik dengan trafik besar, pantau rasio `429` dan sesuaikan kuota pesan harian per user atau pertimbangkan upgrade.

---

## 7. Kebutuhan Non-Fungsional
| Kategori | Target |
|---|---|
| Performa | First load < 2,5 detik di 4G; respons AI < 4 detik |
| PWA | Installable di iOS/Android, ikon & splash Cashly, cache aset offline, antrean input saat offline (P1) |
| Keamanan | HTTPS, RLS di semua tabel, API key di server, rate-limit AI, verifikasi email |
| Privasi | Data user tidak dipakai melatih AI; ekspor & hapus akun tersedia; halaman Kebijakan Privasi & Syarat Layanan sebelum rilis publik |
| Ketersediaan | Backup harian otomatis |
| Aksesibilitas | Kontras warna AA, ukuran font dapat diperbesar |
| Biaya | Gratis untuk pengguna; biaya operasional ditekan lewat tier gratis + batas AI harian |

---

## 8. Migrasi dari Finance Kepin
1. Ekspor data dari Google Sheets (`Dompet`, `Transaksi`) & `keuangan.db` milik Kepin.
2. Skrip migrasi → impor ke akun Kepin di Supabase (mapping dompet & kategori).
3. Data `Log_Ojol` **tidak dimigrasikan sebagai modul**; laba ojol yang sudah tercatat sebagai transaksi tetap ikut, sisanya diarsipkan (file CSV).
4. Bot Telegram tetap berjalan selama masa transisi, **dimatikan setelah MVP stabil**.
5. Rotasi/hapus `credentials.json` & token bot lama dari folder proyek/repo.

---

## 9. Roadmap
| Fase | Cakupan | Estimasi |
|---|---|---|
| **0. Fondasi** | Setup proyek React + Vite, design system (warna, komponen), Supabase, Auth email + password, skema DB + RLS | 1 minggu |
| **1. MVP** | Onboarding, Dashboard, Dompet, Transaksi, Input manual, **Chat AI pencatatan dengan konfirmasi**, PWA, migrasi data Kepin → uji oleh Kepin | 2–3 minggu |
| **2. Perencanaan** | Budget (persentase bebas), Goals, Laporan, kalender aktivitas · *matikan Bot Telegram* | 2 minggu |
| **3. Kekayaan** | Aset, Investasi, Utang, AI Advisor (tanya-jawab & saran), Automasi | 2–3 minggu |
| **4. Akun & Mobile** | Login Google, Face ID (app lock), Capacitor Android, push notification | 1–2 minggu |
| **5. Rilis publik** | Beli domain, setup SMTP email resmi, pastikan ZDR AI aktif, kebijakan privasi, buka pendaftaran, monitoring kuota AI | 1 minggu |
| **6. Lanjutan** | OCR struk, input suara, tema gelap, ekspor Google Sheets | berkelanjutan |

---

## 10. Metrik Keberhasilan
- ≥ 80% transaksi tercatat lewat Chat AI.
- Akurasi parsing AI ≥ 95% (transaksi dikonfirmasi tanpa diedit).
- Waktu rata-rata input transaksi ≤ 5 detik.
- Retensi pengguna hari ke-30 ≥ 40% (setelah rilis publik).

---

## 11. Log Keputusan
| # | Topik | Keputusan |
|---|---|---|
| Q1 | Stack | **React + Vite** (PWA), Capacitor untuk Android |
| Q2 | Database | **Supabase**; Google Sheets hanya ekspor opsional |
| Q3 | Modul ShopeeFood/Ojol | **Dihapus** — target pengguna umum |
| Q4 | Akses | Goal: **publik**; sementara diuji oleh Kepin sendiri |
| Q5 | Bot Telegram | Dimatikan **setelah MVP stabil** |
| Q6 | Konfirmasi AI | **Wajib konfirmasi** sebelum disimpan |
| Q7 | Cakupan fitur | **Semua fitur terkait** masuk, dikerjakan bertahap |
| Q8 | Metode budget | Persentase Kebutuhan/Keinginan/Tabungan **bebas diatur user** (default 50/30/20) |
| Q9 | Login | Email + password dulu → Google → Face ID (app lock via WebAuthn / plugin biometrik) |
| Q10 | Monetisasi | **Belum** — gratis untuk pengguna |
| Q11 | Dompet bersama | Tidak di pengembangan awal |
| Q12 | Mata uang | **Rupiah** saja |
| R1 | Provider AI | **Groq (utama, ZDR aktif) + Cloudflare Workers AI (cadangan)** — gratis, No Training & ZDR (6.6) |
| R2 | Lokasi proyek | Folder baru **`Project Cashly`** sejajar dengan `Project Keuangan`; kode lama tetap berjalan sampai Telegram dimatikan |
| R3 | Supabase & domain | Dibuat gratis di Fase 0; domain **dibeli saat rilis publik**, sementara `*.vercel.app` (6.7) |
| R4 | Font | **Plus Jakarta Sans** (teks UI) + **Space Grotesk** `tabular-nums` (angka nominal); user hanya mengatur ukuran teks (5.3) |

> [!NOTE]
> **Nama folder:** Windows tidak mendukung nama folder yang diakhiri titik (`Project Cashly.` akan otomatis menjadi `Project Cashly` atau error di beberapa tools seperti Git/Node). Karena itu folder memakai nama **`Project Cashly`**, sedangkan nama brand di aplikasi tetap **Cashly.** dengan titik.

---

*Semua keputusan utama telah dikunci. Dokumen siap dijadikan acuan eksekusi Fase 0.*
