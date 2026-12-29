# Baca Mushaf Madinah (v1.0.0)

Proyek PWA terpisah total dari `Baca_quran_ai`.

## Isolasi Penuh
- Repo / Scope: `/Baca-mushaf-madinah/`
- Cache Service Worker: `bmm-madinah-v1.0.0` dan `bmm-pages-v1`
- localStorage prefix: `bmm_*`
- IndexedDB: `bmm_madinah_db_v1`

## Format Penamaan File Lembaran Madinah
Gunakan 3 digit zero-padded (`001` sampai `604`) di folder `./pages/` atau folder lokal HP:
- Paling direkomendasikan: `page-001.webp` ... `page-604.webp` (paling ringan & tajam)
- Juga otomatis dikenali dari folder HP: `page-001.jpg`, `page-001.png`, `001.webp`, `001.jpg`, `001.png`
