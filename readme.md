# PROMPT GOOGLE AI STUDIO — DOCUMENT TRACKER DASHBOARD

## 1. PERAN DAN TUJUAN

Bertindaklah sebagai Senior Full-Stack Developer, Software Architect, UI/UX Designer, dan Frontend Performance Engineer.

Saya ingin membangun sebuah aplikasi web profesional bernama **LACAK DOKUMEN**.

Aplikasi ini merupakan pusat kendali untuk melacak, mengelola, mencari, membuka, melihat, mengedit, dan menambahkan berbagai dokumen yang tersimpan di Google Drive maupun sumber penyimpanan lainnya.

Aplikasi ini bukan sekadar kumpulan hyperlink atau dashboard statistik. Saya ingin pengalaman penggunaan seperti aplikasi manajemen dokumen modern dengan kemampuan pengelolaan tabel yang terasa seperti Microsoft Excel atau Google Sheets.

Aplikasi akan terus dikembangkan dengan penambahan fitur di masa mendatang. Oleh karena itu, bangun fondasi aplikasi yang modular, konsisten, ringan, mudah dipelihara, dan mudah dikembangkan.

**Prioritas utama:**
1. Tampilan modern, elegan, profesional, dan nyaman digunakan setiap hari.
2. Pengelolaan dokumen yang fleksibel.
3. Pengalaman tabel seperti Excel.
4. Pencarian, pengurutan, dan filter yang cepat.
5. Dokumen dapat dibuka dan, jika memungkinkan, ditampilkan langsung di dalam aplikasi.
6. Tidak menggunakan backend sama sekali.
7. Sepenuhnya kompatibel dengan GitHub Pages.

---

## 2. ARSITEKTUR TEKNIS — WAJIB DIPATUHI

Gunakan arsitektur:

- Frontend: HTML5, CSS3, JavaScript.
- Hosting: GitHub Pages.
- Backend: TIDAK ADA.
- Database server: TIDAK ADA.
- Authentication server: TIDAK ADA.
- Deployment: Static hosting GitHub Pages.

Gunakan Vanilla JavaScript dengan ES Modules sebagai fondasi utama. Hindari framework besar, proses build yang rumit, atau dependensi yang tidak diperlukan.

Aplikasi harus dapat dijalankan langsung dari GitHub Pages tanpa Node.js server, PHP, Python backend, API server, Supabase, Firebase, Google Apps Script, maupun layanan backend lainnya.

### Penyimpanan data

Gunakan:
- IndexedDB sebagai penyimpanan utama data dokumen dan file lokal.
- localStorage hanya untuk preferensi ringan seperti tema, tampilan tabel, dan konfigurasi UI.
- File JSON sebagai format backup dan restore data.
- CSV sebagai format pertukaran data tabel.

Semua perubahan harus tersimpan otomatis di browser setelah perubahan berhasil dilakukan.

Tampilkan indikator penyimpanan:
- Tersimpan.
- Menyimpan.
- Gagal menyimpan.

PENTING: Jelaskan secara visual bahwa data yang diubah tersimpan di perangkat/browser pengguna. Karena tidak ada backend, data tidak otomatis tersinkronisasi ke perangkat atau pengguna lain dan tidak otomatis mengubah file di GitHub.

Sediakan fitur:
- Export seluruh data menjadi JSON.
- Import data dari JSON.
- Export tabel menjadi CSV.
- Import data CSV.
- Backup dan restore.
- Penanganan konflik ID ketika melakukan import.
- Konfirmasi sebelum mengganti seluruh data yang sudah ada.

Jangan pernah mengklaim bahwa perubahan tersimpan secara global apabila hanya disimpan di browser.

### Struktur file

Susun proyek modular dan terpisah, misalnya:

```text
/
├── index.html
├── assets/
│   ├── css/
│   │   ├── main.css
│   │   ├── layout.css
│   │   ├── components.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── app.js
│   │   ├── data.js
│   │   ├── storage.js
│   │   ├── table.js
│   │   ├── filters.js
│   │   ├── document-preview.js
│   │   ├── document-manager.js
│   │   ├── import-export.js
│   │   └── utils.js
│   └── icons/
└── README.md
```

Silakan sesuaikan struktur apabila ada rancangan yang lebih baik, tetapi pertahankan pemisahan tanggung jawab setiap modul.

Hindari satu file JavaScript atau HTML yang terlalu besar.

---

## 3. REFERENSI DATA — WAJIB MENGGUNAKAN FILE TERLAMPIR

Saya melampirkan dua file:

1. `Sheet1.html`: sumber daftar dokumen beserta nama dan hyperlink aslinya.
2. `sheet.css`: stylesheet hasil ekspor Google Sheets, hanya sebagai referensi format sumber.

Pelajari kedua file tersebut.

Gunakan isi `Sheet1.html` sebagai data awal aplikasi. Jangan hanya membuat data dummy.

Pertahankan nama dokumen dan URL secara akurat. Jangan mengarang URL, menghilangkan dokumen, atau mengganti identitas dokumen.

Susun ulang menjadi struktur data yang lebih baik, tetapi jangan mengubah makna maupun hierarki daftar aslinya.

Data awal yang harus dimasukkan:

### UPDATE HARGA 2026
- UPDATE HARGA 2026
  https://docs.google.com/spreadsheets/d/1vXAJ0uvG4w2AGs8IBsJ784Eay2S9ylki9CtZpl6D12Q/edit?gid=1505019716#gid=1505019716
- WEB
  https://sites.google.com/view/systemsalespricing/pricingnetafarm
- UPDATE HARGA ONLINE
  https://docs.google.com/spreadsheets/d/1BbkWjw3C3O6SaDZraNWjVz8xePlpsHBV5m14ymucujE/edit?gid=0#gid=0
- UPDATE HARGA OFFLINE
  https://docs.google.com/spreadsheets/d/1umKYUG9GN1xSpaHI8SJZ1jF2eMxpz60yvqMAVmLzPNw/edit?gid=0#gid=0

### DAFTAR DOKUMEN

| No | Nama Dokumen | URL |
|---|---|---|
| 2 | PROFILING CUSTOMER - WHOLESALE | https://docs.google.com/spreadsheets/d/1R6UMQKioyxGzCTLw83BtXkAt0FZNbXMWpiwBE5tk0NM/edit?gid=0#gid=0 |
| 3 | PROFILING CUSTOMER - CBA | https://docs.google.com/spreadsheets/d/1bDZHt124VjfECl18Bx0hv2Nk29LF8Gj3/edit?gid=674431469#gid=674431469 |
| 4 | DIMENSI PRODUK | https://docs.google.com/spreadsheets/d/1VdiWQJswvoRmjPSqiMDsjAfZTstEpmmj/edit?gid=554820330#gid=554820330 |
| 5 | FORECAST | https://docs.google.com/spreadsheets/d/1UFrp0wsXoVstXwYZqjYpsP00QIOs9DuNMEcJzwP0mdU/edit?gid=1831567704#gid=1831567704 |
| 6 | CBA DATA | https://docs.google.com/spreadsheets/d/1o4aD1_aIQ83XO5QVh9xxrorXtWPYP6k1orHeo4YlIAw/edit?gid=1994812671#gid=1994812671 |
| 7 | PPT WEEKLY - MONTHLY CBA | https://docs.google.com/presentation/d/1nMs_BxQg4K6hTRyiN6LY31MS-DdUugUj3MtMLPMMD_Q/edit?slide=id.h453d138c9c0a013d_3_197#slide=id.h453d138c9c0a013d_3_197 |
| 8 | PENGAJUAN PROMO | https://docs.google.com/spreadsheets/d/1FCmT61hm8b6lwCoWVblX7atAvs9AlxhshgnHVFsmgk4/edit?gid=365344712#gid=365344712 |
| 9 | PENAWARAN BELUM PROSES | https://docs.google.com/spreadsheets/d/1eL3F-ZUqd4TTpKFmnnrMmLDQMl09b1EOElbO_uu8pBQ/edit?gid=0#gid=0 |
| 10 | TIMELINE | file:///C:/Users/Tedy%20The%20Kion/Downloads/Timeline%20Project%20Sales.html |
| 11 | LIST PRODUK BERBAHAYA | https://docs.google.com/spreadsheets/d/1GwcsX8J_D0SoZu4QVBP51Y0Le9Hj-KUyp-4lEsKP-Go/edit?gid=0#gid=0 |
| 12 | LIST CUSTOMER ALL | https://docs.google.com/spreadsheets/d/1tQRTOFXG7TATK0OFaqpR-P8NIuu-XkMwfGj04FnY40I/edit?gid=2121028274#gid=2121028274 |
| 13 | SURVEY KIOS WHOLESALE | https://docs.google.com/spreadsheets/d/1v6ddp7l7S7m8_LDPGbQtCO9zQlrkKBgD1_oBoUFaW6o/edit?gid=0#gid=0 |
| 14 | DATA LIVESTREAM | https://docs.google.com/spreadsheets/d/1CTKyHtlW9TCLxjHYDVfvrsX6BAg8IAUAD4UjDh4PHYM/edit?gid=0#gid=0 |
| 15 | DATA PENJUALAN 2026 | https://docs.google.com/spreadsheets/d/1eCfJtZGPyWdeWET0viPptWcKlWQaDuaG/edit?gid=387307348#gid=387307348 |
| 16 | PENGIRIMAN KILAT | https://docs.google.com/spreadsheets/d/13wS8V7dHtn7cVlwq2rRb81gpl3a9otI2ntC9qTKgngY/edit?gid=1618013448#gid=1618013448 |
| 17 | LOYALTY POINT 2026 | https://docs.google.com/spreadsheets/d/1lPtPob9-VEA8GP3xQTO3otClDReWjoWyGjLpJIZkaZY/edit?gid=733162210#gid=733162210 |
| 18 | SOP | https://docs.google.com/spreadsheets/d/10uqbzCXi15qG3Y2EaGTYBLsinQb7ih4pIi8V0nbq_og/edit?usp=sharing |
| 19 | PPT NETAFARM | https://docs.google.com/presentation/d/1uu4SaKiO6WOhoqBjoSP3N5gh2bbIJ-6NgR8ReM1-fxc/edit?slide=id.h77bbd2bd1c49a340_3_64#slide=id.h77bbd2bd1c49a340_3_64 |
| 20 | JADWAL KONTEN | https://docs.google.com/spreadsheets/d/1XxR-Xmm1_J_A-HxQ7DCX37ZGjOXt4vY-fqbk_y9M26Q/edit?gid=1529683407#gid=1529683407 |
| 21 | LIST SAMPLE | https://docs.google.com/spreadsheets/d/1IXRaihroBEcG99mCVtsQFcshEFfWyyfgttiDHGdI61o/edit?gid=410914647#gid=410914647 |
| 22 | LAPORAN ANOMALI | https://docs.google.com/spreadsheets/d/13fpiwF22FXZ_vpC0qvnZa1ikNxzHsXvB6yyAwAIG8Xg/edit?gid=1663177646#gid=1663177646 |
| 23 | PRICELIST SAMPLE | https://docs.google.com/spreadsheets/d/1jd_pygGkImMRoJLX3zr-M0Wh4A2xVOUvEyPFThy9530/edit?gid=0#gid=0 |
| 24 | LINK TOKO POTENSI | https://docs.google.com/forms/d/1az-UxR94ppZdgZCQvewOW4nxFI846BkoroQeVt6b1u4/edit |
| 25 | LOYALTY POINT 2027 | https://docs.google.com/spreadsheets/d/1v0ZkqKpjnkHyUx8QR53FfIDXJQXoxJrXa_ju1YagzTg/edit?gid=2028075343#gid=2028075343 |
| 26 | PRODUK KATALOG | https://docs.google.com/spreadsheets/d/1HcMkJWi38mXO5-9xM9l50sYinKN-P0i4whb4Abx_x-M/edit?gid=0#gid=0 |
| 27 | DATA SELL - OUT CBA | https://docs.google.com/spreadsheets/d/1uEkbwGspi6Wjoewa74gGHc-C7z6pnqKdns_Npuu02h4/edit?gid=0#gid=0 |
| 28 | UPDATE STOK CBA | https://docs.google.com/spreadsheets/d/1SdXSzeAP4eQzBNtHzR9f_s4_Apl0AT6aZha8d7_AYCY/edit?gid=1166740961#gid=1166740961 |
| 29 | KARTU DATA SALES | https://docs.google.com/spreadsheets/d/1CavvARh9qwiiCNawVv074Tnn51M92uFs2i9ujBTe-Uk/edit?usp=sharing |
| 30 | KARTU DATA MARKETPLACE | https://docs.google.com/spreadsheets/d/1rItHIl7ahy2WIqE-1eI5lmTkt1PIeuwlH_9e_8D4WMs/edit?gid=1007510626#gid=1007510626 |
| 31 | BIAYA MARKETPLACE | https://docs.google.com/spreadsheets/d/17UD_6-Q4rA9b0N_Mtx_ONfUecPqLFolylUKMpcj1khg/edit?gid=1608612685#gid=1608612685 |
| 32 | PERMINTAAN PRODUK KHUSUS | https://docs.google.com/spreadsheets/d/1QByaTbIWSTEzkc7osWzOSObOPXxyRdw9bAGTnIevkk/edit?gid=0#gid=0 |

### KALKULATOR HARGA

Pertahankan sebagai satu kelompok dengan dua dokumen:

- Online:
  https://docs.google.com/spreadsheets/d/1_xMNALWuOQc5khdryNt1WWFWRbDZXt4QF3RzFNma_MU/edit?gid=1262341400#gid=1262341400
- Offline:
  https://docs.google.com/spreadsheets/d/1GO5BFBOjVucCh8gkJi2fwJvtwobn6yJ8SDT0-dUDoqI/edit?gid=2054388448#gid=2054388448

### DOKUMEN LAINNYA

| No | Nama Dokumen | URL |
|---|---|---|
| 34 | NOTULENSI | https://docs.google.com/spreadsheets/d/16YE2NsliemxneTV0R0fmqg4WssYVOrx3meZzG68OFLs/edit?gid=353711503#gid=353711503 |
| 35 | PASSWORD | https://docs.google.com/spreadsheets/d/1qvBsNKTU9QxNHMKA-eEsat5zAixP5YTeJOrAwsM6m-s/edit?gid=0#gid=0 |

Catatan penting:
- Dokumen TIMELINE menggunakan alamat `file:///C:/...`, yaitu alamat lokal komputer sumber. Alamat ini tidak dapat diakses oleh pengunjung GitHub Pages. Tandai sebagai **Perlu Migrasi**, jangan menganggapnya sebagai URL yang valid. Sediakan fungsi untuk mengganti tautannya atau mengunggah file HTML tersebut.
- Jangan mengarang tautan untuk dokumen yang tidak memiliki URL.
- Pertahankan nomor dan nama dokumen sesuai data sumber.
- Dokumen tambahan harus dapat ditambahkan tanpa perlu mengubah kode sumber.

---

## 4. DESAIN UI/UX

Saya ingin tampilan seperti produk SaaS profesional, bukan tampilan HTML sederhana atau template admin generik.

Referensi nuansa desain:
- Modern enterprise dashboard.
- Minimalis tetapi memiliki karakter.
- Elegan, bersih, dan premium.
- Tipografi rapi dan mudah dibaca.
- Penggunaan ruang yang efisien.
- Tidak terlalu ramai dengan warna.
- Animasi halus dan tidak berlebihan.

Gunakan warna dasar netral seperti putih, abu-abu lembut, charcoal, dengan satu warna aksen profesional.

### Layout utama

Buat sidebar di sebelah kiri dengan navigasi:

1. Overview
2. Lacak Dokumen
3. Favorit
4. Arsip
5. Pengaturan

Nama menu utama yang harus terlihat jelas adalah **Lacak Dokumen**.

Sidebar dapat diciutkan dan diperluas.

Di bagian atas tampilkan:
- Logo/icon aplikasi.
- Judul halaman.
- Global search.
- Tombol tambah dokumen.
- Indikator penyimpanan.
- Menu pengaturan.

### Dashboard Overview

Tampilkan ringkasan yang berasal dari data aktual:

- Total dokumen.
- Jumlah kelompok dokumen.
- Dokumen favorit.
- Dokumen tanpa tautan atau perlu migrasi.
- Dokumen yang terakhir diperbarui.

Tambahkan bagian:
- Recently Added.
- Recently Updated.
- Frequently Accessed (jika tersedia datanya).
- Quick Access.

Jangan mengisi statistik dengan angka dummy. Semuanya harus dihitung dari data aktual.

---

## 5. FITUR UTAMA — LACAK DOKUMEN

Ini adalah fitur paling penting dalam aplikasi.

Tampilan utama berupa tabel data interaktif dengan pengalaman menyerupai Excel.

### Kolom tabel

Buat kolom awal:

1. No.
2. Nama Dokumen.
3. Kelompok.
4. Kategori.
5. Tipe Dokumen.
6. Link.
7. Status.
8. Terakhir Diperbarui.
9. Catatan.
10. Aksi.

Struktur kolom harus dapat dikembangkan di masa mendatang.

### A. Sort pada setiap header

Semua kolom yang relevan harus memiliki kemampuan sorting.

Ketika header diklik:
- Klik pertama: ascending.
- Klik kedua: descending.
- Klik ketiga: kembali ke urutan awal.

Tampilkan indikator arah sorting.

### B. Filter dan search pada setiap header

WAJIB.

Setiap kolom harus memiliki fitur filter yang relevan dengan tipe datanya.

Contoh:
- Nama Dokumen: pencarian teks.
- Kelompok: dropdown kelompok.
- Kategori: dropdown kategori.
- Tipe Dokumen: dropdown.
- Status: dropdown.
- Tanggal: rentang tanggal.
- Catatan: pencarian teks.

Fitur filter harus dapat bekerja bersamaan.

Jangan hanya membuat satu global search lalu menganggap fitur filtering selesai.

Tambahkan:
- Global search.
- Search per kolom.
- Clear filter.
- Reset seluruh filter.
- Indikator jumlah data hasil pencarian.
- Chip filter aktif.
- Pencarian tidak membedakan huruf besar dan kecil.

### C. Excel-like editing

Saya ingin pengguna merasa sedang bekerja pada spreadsheet.

Implementasikan:

- Klik sel untuk memilih.
- Double click atau tekan Enter untuk mengedit sel.
- Enter untuk menyimpan.
- Tab untuk menyimpan dan berpindah ke sel berikutnya.
- Esc untuk membatalkan edit.
- Navigasi sel menggunakan keyboard.
- Copy dan paste data tab-separated dari Excel/Google Sheets jika memungkinkan.
- Edit beberapa data tanpa harus membuka form satu per satu.
- Tambah baris baru.
- Hapus baris dengan konfirmasi.
- Duplicate row.
- Undo/redo untuk perubahan tabel apabila dapat diimplementasikan secara stabil.

Berikan visual selection pada sel aktif dan baris aktif.

Jangan membuat tabel yang hanya terlihat seperti Excel tetapi tidak benar-benar bisa diedit.

### D. Pengelolaan kolom

Sediakan:
- Sort kolom.
- Filter kolom.
- Show/hide column.
- Resize column.
- Reorder column bila memungkinkan.
- Sticky header ketika tabel di-scroll.
- Freeze kolom No. dan Nama Dokumen jika memungkinkan.

Preferensi tampilan tabel dapat disimpan di browser pengguna.

### E. Pengelolaan baris

Sediakan:
- Tambah dokumen.
- Edit dokumen.
- Hapus dokumen.
- Duplikasi dokumen.
- Pindah kelompok.
- Ubah urutan.
- Tambahkan ke favorit.
- Pindah ke arsip.
- Pulihkan dari arsip.

Untuk penghapusan, selalu tampilkan konfirmasi.

---

## 6. MENAMBAHKAN DOKUMEN SECARA FLEKSIBEL

Sediakan tombol **+ Tambah Dokumen** yang mudah ditemukan.

Form tambah dokumen harus memiliki:

- Nama dokumen.
- Nomor.
- Kelompok.
- Kategori.
- Jenis dokumen.
- URL/link.
- Catatan.
- Tag.
- Status.
- Pilihan favorit.

Tambahkan opsi sumber dokumen:

**A. Link URL**
Pengguna dapat menambahkan link Google Sheets, Google Docs, Google Slides, Google Forms, Google Sites, maupun link website lainnya.

**B. Upload File**
Pengguna dapat memilih file dari komputer.

Format yang perlu didukung:
- HTML.
- PDF.
- XLS/XLSX.
- DOC/DOCX.
- PPT/PPTX.
- CSV.
- Gambar.

Gunakan IndexedDB untuk menyimpan file lokal yang diunggah.

Tampilkan nama file, ukuran, dan jenisnya.

Berikan kemampuan untuk mengganti file atau menghapus file.

**C. Tambah Banyak Dokumen Sekaligus**

Sediakan fitur paste beberapa baris dari Excel/Google Sheets atau import CSV.

Sistem harus bisa membaca kolom nama dokumen dan URL dari data yang ditempel, memberikan preview, kemudian meminta pengguna mengonfirmasi sebelum memasukkannya.

Pengguna juga harus dapat membuat kelompok dokumen baru secara fleksibel.

Jangan membatasi aplikasi hanya pada 35 dokumen awal.

---

## 7. DOCUMENT PREVIEW — TAMPILKAN DOKUMEN DI DALAM UI

Ini merupakan salah satu fitur yang sangat penting.

Ketika pengguna mengklik dokumen, jangan selalu langsung membuka tab baru.

Buat panel preview atau modal besar dengan tampilan profesional.

Konsepnya seperti document workspace:

- Daftar dokumen di bagian kiri.
- Preview dokumen di bagian kanan.
- Toolbar di bagian atas.
- Tombol Open Original.
- Tombol Refresh Preview.
- Tombol Fullscreen.
- Tombol Close.

Panel preview harus memanfaatkan area layar secara maksimal.

### A. Google Sheets

Kenali URL Google Sheets.

Coba tampilkan menggunakan URL preview/embed Google Sheets, dengan mempertahankan ID spreadsheet dan parameter gid yang relevan.

### B. Google Slides

Kenali Google Slides dan buat URL embed yang sesuai.

### C. Google Docs

Coba tampilkan menggunakan mekanisme preview/embed yang sesuai.

### D. Google Forms

Usahakan menyediakan preview form di dalam aplikasi apabila izin dan mekanisme embed memungkinkan.

### E. Google Sites dan website lain

Coba tampilkan di dalam iframe.

### F. HTML

Untuk dokumen HTML yang diunggah, sediakan HTML preview langsung di dalam panel aplikasi.

Gunakan iframe terisolasi/sandbox agar konten HTML tidak dapat memengaruhi aplikasi utama.

### G. PDF

Tampilkan PDF menggunakan browser PDF viewer atau PDF.js apabila diperlukan.

### H. Format lain

Untuk DOCX, XLSX, PPTX, dan format yang tidak dapat dirender langsung, berikan pilihan download atau buka menggunakan aplikasi eksternal.

### PENTING MENGENAI PREVIEW

Tidak semua website atau Google Workspace mengizinkan halaman ditampilkan melalui iframe.

Jangan membuat aplikasi rusak ketika browser menolak embed karena pembatasan keamanan, login, izin dokumen, atau kebijakan situs.

Implementasikan fallback:

Jika preview gagal:
1. Tampilkan pesan yang menjelaskan bahwa dokumen tidak dapat ditampilkan di dalam aplikasi.
2. Sediakan tombol **Buka Dokumen Asli**.
3. Tetap pertahankan nama dokumen dan informasi lainnya.
4. Jangan membuat iframe kosong tanpa informasi.

Seluruh URL eksternal harus ditangani dengan aman.

Gunakan `target="_blank"` dan `rel="noopener noreferrer"` untuk tautan eksternal.

Jangan pernah menganggap sebuah dokumen dapat diakses hanya karena URL-nya terdaftar.

---

## 8. SISTEM DATA YANG TERSTRUKTUR

Bangun struktur data yang fleksibel dan mudah diperluas.

Setiap dokumen minimal memiliki atribut:

```javascript
{
  id: "unique-id",
  number: "1",
  name: "UPDATE HARGA 2026",
  group: "UPDATE HARGA 2026",
  category: "",
  documentType: "Google Sheets",
  sourceType: "url",
  url: "https://...",
  localFileId: null,
  tags: [],
  description: "",
  notes: "",
  status: "active",
  isFavorite: false,
  isArchived: false,
  createdAt: "",
  updatedAt: "",
  lastOpenedAt: "",
  order: 1
}
```

Struktur ini hanya contoh dasar. Silakan sempurnakan.

Pastikan:
- Setiap dokumen memiliki ID unik.
- Nama dokumen tidak harus unik.
- Dokumen dapat dikelompokkan.
- Kelompok dapat memiliki banyak dokumen.
- Kategori dapat ditambahkan dan diubah.
- Status dapat dikembangkan.
- Field tambahan bisa ditambahkan tanpa merombak seluruh aplikasi.

Jangan menjadikan nomor dokumen sebagai ID permanen.

---

## 9. FITUR TAMBAHAN YANG BERGUNA

Tambahkan fitur berikut selama tetap menjaga aplikasi ringan:

- Favorite.
- Recently Opened.
- Recently Added.
- Riwayat pembaruan lokal.
- Tampilan grid/list.
- Tampilan tabel.
- Column visibility.
- Bulk selection.
- Bulk edit untuk beberapa baris.
- Export CSV.
- Import CSV.
- Backup JSON.
- Restore JSON.
- Light mode dan dark mode.
- Responsive desktop, tablet, dan mobile.
- Shortcut keyboard yang relevan.
- Empty state yang informatif.
- Loading state.
- Error state.
- Toast notification.
- Konfirmasi sebelum tindakan destruktif.

Tambahkan konfigurasi klasifikasi dokumen seperti Umum, Internal, dan Rahasia bila berguna.

Namun ingat: klasifikasi tersebut hanya label pengelompokan di frontend, bukan sistem keamanan. Jangan pernah mengklaim bahwa label atau penyembunyian UI melindungi dokumen dari pengguna lain.

Jangan menyimpan password atau credential asli sebagai bagian dari aplikasi.

---

## 10. STANDAR PERFORMANCE

Aplikasi harus cepat dan ringan.

Saya tidak menginginkan dashboard yang berat meskipun jumlah dokumen berkembang menjadi ratusan atau ribuan.

Prioritaskan:
- Vanilla JavaScript.
- Modular architecture.
- Lazy loading untuk preview.
- Tidak memuat iframe sebelum dokumen dipilih.
- Debounce pencarian.
- Efficient DOM updates.
- Event delegation.
- IndexedDB untuk data.
- Hindari render ulang seluruh tabel setiap kali satu sel berubah.
- Minimalkan dependensi pihak ketiga.
- Tidak menggunakan animasi berat.
- Tidak menjalankan proses yang tidak diperlukan di background.

Apabila menggunakan library tabel, gunakan library yang ringan, jelas lisensinya, dan kompatibel dengan static hosting. Pin versi dependensi, jangan memakai versi yang berubah otomatis.

Jangan menambahkan library hanya untuk kebutuhan kecil yang dapat diselesaikan dengan JavaScript biasa.

---

## 11. KEAMANAN DAN KETERBATASAN

Karena aplikasi sepenuhnya frontend dan dipublikasikan melalui GitHub Pages:

- Tidak ada autentikasi yang aman di sisi server.
- Tidak ada otorisasi pengguna.
- Data dalam file JavaScript/HTML dapat dilihat oleh pengunjung.
- Penyimpanan IndexedDB hanya berlaku pada browser/perangkat tersebut.
- Perubahan lokal tidak otomatis tersinkron ke perangkat lain.
- Tautan dokumen tetap mengikuti permission Google Drive atau layanan sumbernya.
- Jangan menanamkan API key, password, token rahasia, atau service credentials.

Berikan pemberitahuan yang wajar di bagian pengaturan bahwa aplikasi bekerja dalam mode penyimpanan lokal.

Jangan menyamarkan keterbatasan tersebut.

---

## 12. STANDAR KUALITAS HASIL

Jangan hanya membuat prototype visual atau dashboard statis.

Semua tombol yang ditampilkan harus mempunyai fungsi nyata.

Jangan membuat:
- Tombol dekoratif yang tidak bekerja.
- Data statistik palsu.
- Filter yang hanya terlihat tetapi tidak berfungsi.
- Sorting yang hanya mengganti ikon.
- Form tambah dokumen yang tidak menyimpan data.
- Preview yang sebenarnya tidak merender apa pun.
- Aksi hapus tanpa konfirmasi.
- Fungsi yang bergantung pada backend padahal arsitekturnya tidak menggunakan backend.

Pastikan setiap perubahan data benar-benar disimpan di IndexedDB dan tetap tersedia setelah browser direfresh.

Pastikan file yang diunggah masih bisa diakses setelah browser direfresh.

Implementasikan error handling untuk:
- URL tidak valid.
- ID duplikat.
- File gagal dibaca.
- Penyimpanan gagal.
- Import JSON rusak.
- CSV dengan format tidak sesuai.
- Preview gagal.
- File yang melebihi batas penyimpanan browser.

---

## 13. PLAN DAN PROGRESS

Sebelum melakukan implementasi, buat Plan yang menjelaskan:

1. Analisis struktur data dari file sumber.
2. Rancangan arsitektur.
3. Rancangan data model.
4. Rancangan komponen UI.
5. Rancangan sistem penyimpanan lokal.
6. Rancangan tabel dan fitur Excel-like.
7. Rancangan document preview.
8. Strategi optimasi performance.
9. Rencana testing.

Setelah itu, implementasikan aplikasi secara bertahap.

Sediakan Progress yang menunjukkan:
- Modul yang sudah selesai.
- Fitur yang sudah berfungsi.
- Fitur yang belum selesai.
- Error yang ditemukan.
- Hasil pengujian.
- Pekerjaan yang masih membutuhkan perhatian.

Jangan menyatakan fitur sudah selesai apabila baru dibuat tampilannya.

---

## 14. ACCEPTANCE TEST — WAJIB DILAKUKAN

Sebelum menyatakan aplikasi selesai, lakukan pengujian berikut:

1. Semua data awal dari sumber sudah masuk dan tidak ada nama dokumen yang hilang.
2. Semua URL awal dipertahankan secara akurat.
3. TIMELINE ditandai sebagai link lokal yang perlu dimigrasikan.
4. Pengguna bisa menambahkan dokumen baru.
5. Pengguna bisa mengedit nama dan URL langsung dari tabel.
6. Perubahan tersimpan setelah halaman direfresh.
7. Setiap header tabel memiliki sorting.
8. Setiap kolom memiliki fungsi filter/search yang relevan.
9. Beberapa filter dapat diterapkan bersamaan.
10. Global search bekerja.
11. Copy-paste data tabular bekerja dengan baik.
12. Pengguna dapat menghapus dan menduplikasi dokumen.
13. Pengguna dapat mengunggah file HTML dan melihat preview-nya.
14. Preview Google Sheets/Slides dapat dicoba di dalam UI.
15. Jika iframe diblokir, fallback Open Original bekerja.
16. Export dan Import JSON bekerja.
17. Export dan Import CSV bekerja.
18. Favorit dan arsip bekerja.
19. Responsive layout tidak rusak pada layar kecil.
20. Seluruh fitur berfungsi ketika aplikasi di-deploy ke GitHub Pages.

Apabila ada fitur yang tidak mungkin berjalan dengan murni frontend, jelaskan batasannya dan berikan alternatif yang tetap sesuai arsitektur.

---

## 15. HASIL AKHIR YANG SAYA INGINKAN

Hasilkan aplikasi **LACAK DOKUMEN** yang benar-benar siap digunakan, bukan sekadar demonstrasi.

Saya ingin aplikasi terasa seperti produk SaaS document management yang matang:

- Visual menarik.
- Profesional.
- Elegan.
- Interaktif.
- Ringan.
- Mudah digunakan.
- Mudah dikembangkan.
- Dokumentasi teknis jelas.
- Data awal sudah terpasang.
- Seluruh fungsi utama sudah berjalan.

Jangan mengubah arsitektur menjadi menggunakan backend.

Jangan menambahkan fitur di luar kebutuhan inti hanya untuk membuat aplikasi terlihat kompleks.

Utamakan kualitas implementasi, pengalaman pengguna, konsistensi desain, akurasi data, dan stabilitas fungsi.

Mulai dengan menganalisis file sumber yang saya lampirkan, menyampaikan Plan, lalu bangun aplikasi secara menyeluruh.
