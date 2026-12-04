# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pengguna umum yang ingin menonton siaran IPTV berbasis M3U/HLS langsung dari browser, sekaligus menjadi showcase aplikasi web open-source.

## Product Purpose

Neostream adalah pemutar web IPTV client-side untuk menghubungkan playlist M3U/M3U8 (lewat URL remote atau file lokal), menelusuri ribuan channel beserta jadwal program XMLTV (EPG), dan memutar stream HLS langsung di browser tanpa backend.

## Positioning

Berjalan sepenuhnya di sisi klien tanpa akun atau server aplikasi: parsing M3U dan XMLTV diproses di inline Web Worker agar UI tetap responsif, playlist di-cache di IndexedDB (TTL 1 jam), dan pemutaran dilengkapi kontrol kualitas/audio/subtitle, fine-tuning gambar, serta opsi CORS proxy yang dapat dikonfigurasi.

## Operating Context

Dua alur utama di web (desktop & mobile):
- Halaman koneksi (`/`) untuk memilih sumber playlist URL atau upload file lokal, mengatur CORS proxy, dan memasukkan URL EPG opsional.
- Halaman pemutar (`/player`) untuk browsing daftar channel tervirtualisasi (termasuk Favorites & Recently Watched), menonton stream di video player dengan kontrol lengkap & mini-player/PiP, melihat jadwal EPG aktif/berikutnya, serta mengganti sumber playlist atau menangani error CORS.

## Capabilities and Constraints

- Nama brand **NEOSTREAM** dan seluruh fitur inti harus tetap berfungsi penuh: input M3U URL + upload file lokal (`.m3u`, `.m3u8`, `.txt`), cache IndexedDB TTL 1 jam, parsing via Web Worker, auto-discovery & input manual EPG XMLTV, HLS.js dengan fallback native Safari, selector Quality/Audio/Subtitle, kontrol Brightness/Contrast/Saturation/Aspect Ratio, Mini-Player & native Picture-in-Picture, Favorites & Recently Watched (15 terakhir), CORS proxy toggle + custom URL, serta keyboard shortcuts (`Space`, `F`, `M`, `↑/↓`, `←/→`).
- Struktur layout dan alur UX bebas dirombak secara radikal untuk menghilangkan tampilan generik, selama seluruh fitur di atas tetap utuh.

## Brand Commitments

- Nama produk: **NEOSTREAM**
- Sifat projek: Open-source web player showcase (client-side only).

## Evidence on Hand

- Aplikasi React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + HLS.js 1.6 di `src/`
- Ikon brand di `public/favicon.svg`
- Dokumentasi fitur dan shortcut di `README.md`
