# Cashly. | Aplikasi Keuangan Pribadi & Asisten Chat (PWA)

Aplikasi pencatatan dan perencanaan keuangan pribadi berbasis **React + Vite + TypeScript + Tailwind CSS (PWA)** dan **Supabase (PostgreSQL + RLS + Edge Functions)** dengan **AI Assistant** berbasis **Cloudflare Workers AI** (gratis, *No Training* & *Zero Data Retention*), dengan dukungan opsional **Groq**.

Dokumen spesifikasi lengkap ada di [docs/PRD_Cashly.md](./docs/PRD_Cashly.md) dan panduan desain di [DESIGN.md](./DESIGN.md).

---

## Menjalankan Secara Lokal (Langsung Bisa Dicoba)

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.
Jika `.env` belum diisi kredensial Supabase, **Cashly.** otomatis berjalan di **Mode Lokal (Preview)** dengan penyimpanan browser + parser bahasa Indonesia lokal sehingga seluruh fitur langsung bisa dicoba.

---

## Menghubungkan ke Supabase & Cloudflare Workers AI

### 1. Buat Proyek Supabase (Gratis)
1. Buka [supabase.com](https://supabase.com) lalu klik **New Project**.
2. Buka **SQL Editor -> New query**, salin dan jalankan seluruh isi file `supabase/migrations/001_initial_schema.sql`.
3. Ambil kredensial API:
   - **Project URL:** di **Project Settings -> Data API** (format `https://xxxx.supabase.co`), atau lewat tombol **Connect -> App Frameworks -> React (Vite)**.
   - **Publishable Key:** di **Project Settings -> API Keys -> Publishable key** (`sb_publishable_...`). *(Jangan pakai Secret key di frontend).*

### 2. Isi `.env` di Folder `Project Cashly`
Salin `.env.example` menjadi `.env`, lalu isi:

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxxxxxx
```

*(Untuk tahap uji coba pribadi agar bisa daftar tanpa menunggu email verifikasi: di Supabase buka **Authentication -> Providers -> Email**, matikan sementara **Confirm email**, lalu klik **Save**.)*

### 3. Buat Akun Cloudflare & Ambil `Account ID` + `API Token` (Gratis, Tanpa Kartu Kredit)

#### A. Daftar Akun Cloudflare
1. Buka [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up).
2. Masukkan **Email** dan **Password** (atau klik daftar dengan Google/Apple), lalu klik **Sign up**.
3. Buka kotak masuk emailmu dan klik link **verifikasi email** dari Cloudflare.
4. Jika muncul layar onboarding seperti *"Add a site / domain"* atau *"Get started with Cloudflare"*, **lewati saja** (klik logo Cloudflare di kiri atas untuk masuk ke dashboard utama). Kita **tidak perlu** menambahkan domain atau memasukkan kartu kredit.

#### B. Ambil `Account ID` dan Buat `Workers AI API Token` (Cara Tercepat)
1. Di sidebar kiri dashboard Cloudflare, klik menu **AI** -> **Workers AI** *(di beberapa tampilan baru letaknya di **Compute (Workers) -> Workers AI**)*.
2. Jika diminta memilih paket Workers, pilih **Free Plan** (gratis, 10.000 Neurons/hari).
3. Klik tombol **Use REST API**.
4. Di halaman tersebut langsung tersedia dua hal yang kita butuhkan:
   - **Account ID:** deretan 32 karakter huruf/angka (contoh `a1b2c3d4...`) -> klik **Copy** dan simpan.
   - **API Token:** klik tombol **Create a Workers AI API Token** -> token langsung dibuat otomatis -> klik **Copy** dan simpan *(token hanya muncul satu kali)*.

#### C. Alternatif Jika Tombol "Create a Workers AI API Token" Tidak Muncul
1. Klik ikon **Profil** (kanan atas) -> **My Profile** -> tab **API Tokens** -> klik **Create Token**.
2. Gulir ke bawah, pilih **Create Custom Token** -> klik **Get started**.
3. Isi **Token name**: `Cashly Workers AI`.
4. Pada bagian **Permissions**, pilih:
   - Kolom 1: `Account`
   - Kolom 2: `Workers AI`
   - Kolom 3: `Edit` *(atau `Read` jika hanya tersedia Read/Run)*
5. Klik **Continue to summary** -> **Create Token** -> salin tokennya.
6. Untuk **Account ID**, klik menu **Workers & Pages** di sidebar kiri lalu salin **Account ID** di panel sebelah kanan.

> *(Opsional)* Jika suatu saat ingin menambahkan **Groq** sebagai provider utama pendamping, buat API key di [console.groq.com](https://console.groq.com), aktifkan **Zero Data Retention (ZDR)** di *Settings -> Data Controls*, lalu tambahkan secret `GROQ_API_KEY`.

### 4. Pasang Secret & Deploy Edge Function `ai-assistant` di Supabase

#### Cara 1: Langsung dari Dashboard Supabase (Disarankan, Tanpa CLI)
1. Di sidebar kiri Supabase, buka **Edge Functions -> Secrets**.
2. Tambahkan 2 secret:
   - `CF_ACCOUNT_ID` = *(Account ID dari Langkah 3)*
   - `CF_API_TOKEN` = *(API Token dari Langkah 3)*
3. Klik **Save**.
4. Buka **Edge Functions** -> **Deploy a new function** -> **Via Editor**.
5. Beri nama persis: `ai-assistant`.
6. Hapus kode bawaan, tempel seluruh isi `supabase/functions/ai-assistant/index.ts`, lalu klik **Deploy function**.
7. Di tab **Settings** function `ai-assistant`, pastikan **Verify JWT with legacy secret** dalam posisi **OFF** (karena verifikasi sesi user sudah ditangani langsung di kode `index.ts`).

#### Cara 2: Via Supabase CLI (Opsional)
```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase secrets set CF_ACCOUNT_ID=... CF_API_TOKEN=...
npx supabase functions deploy ai-assistant --no-verify-jwt
```

### 5. Deploy Frontend ke Internet Secara Gratis (Vercel)

Cashly sudah dilengkapi [vercel.json](./vercel.json) (SPA rewrite dan HTTP security headers), jadi kamu tidak perlu konfigurasi server tambahan.

#### A. Persiapan Repository di GitHub
1. Buat repository baru di [github.com/new](https://github.com/new) (misalnya nama `cashly-app`, bisa **Public** atau **Private**). Jangan centang *Add a README* agar repo kosong dan langsung siap di-push.
2. Pastikan file `.env` **tidak ikut ter-upload** ke GitHub (sudah otomatis diabaikan oleh `.gitignore`).
3. Push folder `Project Cashly` ke repository GitHub tersebut:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial deploy Cashly"
   git remote add origin https://github.com/<username-github>/<nama-repo>.git
   git push -u origin main
   ```

#### B. Impor & Deploy di Vercel
1. Buka [vercel.com](https://vercel.com) lalu masuk menggunakan akun GitHub (**Continue with GitHub**).
2. Di dashboard Vercel, klik **Add New... -> Project**.
3. Pilih repository `cashly-app` dari daftar GitHub lalu klik **Import**.
4. Pastikan pengaturan proyek berikut sudah sesuai (Vercel biasanya mendeteksi otomatis):
   - **Framework Preset:** `Vite`
   - **Root Directory:** `./` *(biarkan kosong jika isi `Project Cashly` langsung ada di root repo)*
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
5. Buka bagian **Environment Variables**, lalu tambahkan 2 variabel berikut (pilih target **Production & Preview** atau **All Environments**):
   - `VITE_SUPABASE_URL` = `https://xxxx.supabase.co` *(Project URL dari Supabase)*
   - `VITE_SUPABASE_ANON_KEY` = `sb_publishable_xxxxxxxxxxxxxxxx` *(Publishable Key dari Supabase)*
6. Klik tombol **Deploy** dan tunggu sekitar 1 sampai 2 menit hingga build selesai.
7. Setelah selesai, Vercel akan memberi link live seperti `https://cashly-app.vercel.app`. Klik **Visit** untuk membuka aplikasi.

> *(Catatan Node.js)* Di Vercel **Project Settings -> General -> Node.js Version**, pastikan memakai versi default terbaru (**20.x** atau **22.x**).

#### C. Langkah Wajib di Supabase Setelah Domain Vercel Aktif
Agar login, verifikasi email, reset password, dan Chat AI berjalan aman di domain publik:
1. **Atur URL Auth Supabase:**
   - Buka Supabase Dashboard -> **Authentication -> URL Configuration**.
   - Isi **Site URL** dengan domain live Vercel kamu (contoh: `https://cashly-app.vercel.app`).
   - Di bagian **Redirect URLs**, klik **Add URL** lalu tambahkan `https://cashly-app.vercel.app/**`.
   - Klik **Save**.
2. **Kunci CORS Edge Function `ai-assistant`:**
   - Buka **Edge Functions -> Secrets**.
   - Tambahkan secret baru: `ALLOWED_ORIGINS` = `https://cashly-app.vercel.app` *(jika memakai custom domain, pisahkan dengan koma: `https://cashly-app.vercel.app,https://cashly.domainmu.com`)*.
   - Klik **Save**, lalu buka **Edge Functions -> `ai-assistant` -> Code** dan klik **Deploy** ulang agar secret terbaca.
3. **Aktifkan Verifikasi Email (untuk rilis publik):**
   - Jika sebelumnya kamu mematikan verifikasi email saat uji coba lokal, aktifkan kembali **Confirm email** di **Authentication -> Providers -> Email** lalu klik **Save**.

#### D. Uji Cepat Setelah Live & Update Otomatis
- **Uji di HP:** Buka link Vercel di Chrome Android / Safari iPhone -> coba daftar/masuk -> tambah 1 dompet -> catat transaksi lewat Chat AI -> refresh halaman `/transaksi` (pastikan tidak 404) -> pilih **Add to Home Screen / Install App** untuk memasang Cashly sebagai PWA.
- **Update di masa depan:** Setiap kali kamu menjalankan `git push` ke branch `main`, Vercel otomatis membangun ulang dan mempublikasikan versi terbaru tanpa perlu deploy manual.
- **Custom Domain (Opsional):** Masuk ke Vercel **Project Settings -> Domains -> Add**, masukkan domain milikmu, lalu ikuti instruksi DNS (A record / CNAME) dari Vercel.

#### E. Troubleshooting Singkat Deploy Vercel
- **Aplikasi tampil "Mode Lokal (Preview)" setelah deploy:** Variabel `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` belum diisi di Vercel Environment Variables. Tambahkan keduanya, lalu klik **Deployments -> ... -> Redeploy**.
- **Chat AI gagal dengan error 403 (`Origin tidak diizinkan`):** Domain Vercel belum masuk di secret `ALLOWED_ORIGINS` Supabase (cek tidak ada tanda `/` di akhir URL, misalnya `https://cashly-app.vercel.app`).
- **Link verifikasi email atau reset password mengarah ke `localhost`:** Ubah **Site URL** di Supabase **Authentication -> URL Configuration** menjadi domain live Vercel.