# hisnherfinds

Katalog affiliate, dibuat dengan React dan Vite.

## Menjalankan di komputer

Butuh Node 22.12 atau lebih baru.

```
npm install
npm run dev
```

## Produk dan foto

Jangan ubah `src/data/products.json` atau `public/images` manual. Isinya diambil dari Google Sheets oleh workflow **Sync sheet** tiap sekitar 30 menit. Mau langsung? Buka tab Actions, pilih Sync sheet, klik Run workflow.

Sebuah baris tampil di web kalau punya nama, link Shopee di kolom Name, dan foto di kolom Pics. Kategori diisi Her, His, atau Both. Barang Both muncul di tab Her dan His, tapi nggak ikut di bagian Baru ditambahkan di dua tab itu. Kalau kosong, produknya cuma muncul di Semua. Baris yang dilewati dan alasannya tercatat di log workflow.

Workflow butuh secret `SHEET_ID` (bagian antara `/d/` dan `/edit` di alamat sheet), dan sheet-nya harus bisa dibuka lewat link. Untuk sync di komputer, isi `SHEET_ID=...` di file `.env`, lalu jalankan `npm run sync`.
