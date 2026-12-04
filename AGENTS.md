---
description: Aturan kerja otomatis proyek Cashly (auto build, commit, push ke Vercel, dan standar proyek).
---

# Aturan Workspace Cashly

## 1. Wajib Build, Commit, dan Push Setelah Setiap Update UI / Aplikasi
Setiap kali selesai melakukan perubahan UI atau update kode aplikasi, langsung jalankan langkah berikut secara otomatis (tanpa menunggu diminta lagi):

1. **Verifikasi Build:** Jalankan `npm run build` (`tsc && vite build`). Pastikan keluar dengan status sukses (`0 error`). Jika build gagal, perbaiki dulu sebelum lanjut.
2. **Cek Status Git:** Jalankan `git status` untuk memastikan hanya file perubahan yang relevan yang ikut di-commit, dan pastikan `.env` serta file sensitif tidak pernah ter-stage.
3. **Commit:** Jalankan `git add` pada file yang relevan lalu `git commit -m "<pesan commit yang jelas>"`.
4. **Push ke GitHub (`main`):** Jalankan `git push origin main` agar Vercel otomatis men-deploy versi terbaru ke `https://cashly-rose.vercel.app`.
5. **Laporkan Hasil:** Sertakan hash commit yang ter-push dan ingatkan pengguna jika ada perubahan di luar frontend (misalnya `supabase/functions/` atau migrasi SQL) yang perlu diperbarui terpisah di Supabase.

> **Pengecualian:** Lewati langkah commit/push jika pengguna secara eksplisit meminta untuk meninjau dulu, mengaudit tanpa mengubah kode, atau meminta agar tidak di-push terlebih dahulu.

## 2. Standar Desain & Produk Cashly
- Ikuti [DESIGN.md](./DESIGN.md) dan [docs/PRD_Cashly.md](./docs/PRD_Cashly.md) (*calm blue ledger*, Anti-Slop UI).
- Jangan tambahkan ulang halaman onboarding wizard (user login/daftar langsung masuk Dashboard).
- Jangan tampilkan badge `AI` di samping judul transaksi pada halaman riwayat transaksi.
- Pastikan kompatibilitas PWA iPhone tetap terjaga (safe-area Dynamic Island pada header, bottom navigation dock menutup hingga home indicator).
- Jangan pernah menyimpan token/secret di dalam kode atau mengubah remote `origin` menjadi URL yang berisi token.
