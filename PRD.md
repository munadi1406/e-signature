# \# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# \# QR Sign: Generator Tanda Tangan Elektronik dengan QR Code (v2)

# 

# \*\*Platform:\*\* Web Application (gratis, tanpa login)

# \*\*Frontend:\*\* Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui

# \*\*Backend:\*\* Next.js Route Handlers / Server Actions

# \*\*Database:\*\* Supabase PostgreSQL

# \*\*Storage:\*\* Supabase Storage (private bucket)

# 

# \---

# 

# \## 1. Ringkasan

# 

# Pengguna mengunggah PDF, mengisi data penandatangan, mengatur posisi QR Code (dan gambar tanda tangan bila ada) di preview, lalu mengunduh PDF final. QR Code mengarah ke halaman verifikasi publik.

# 

# \### Tujuan

# 1\. Menandatangani dokumen tanpa membuat akun.

# 2\. Memungkinkan penerima memeriksa apakah file masih sama dengan yang diterbitkan.

# 3\. Menyimpan data sesedikit mungkin.

# 

# \### Batasan yang wajib dinyatakan

# \- Ini tanda tangan elektronik \*\*tidak tersertifikasi\*\*.

# \- Identitas penandatangan \*\*tidak diverifikasi\*\*. Nama diisi sendiri oleh pembuat.

# \- Sistem hanya membuktikan bahwa file diterbitkan di QR Sign pada waktu tertentu dan belum berubah.

# 

# \---

# 

# \## 2. Pengguna

# 

# | Peran | Kemampuan |

# |---|---|

# | Pembuat (anonim) | Membuat dan mengunduh dokumen, membatalkan lewat link kelola |

# | Verifier (publik) | Memindai QR, melihat metadata, mencocokkan file |

# 

# Panel admin tidak masuk MVP.

# 

# \---

# 

# \## 3. Fitur

# 

# \### 3.1 Upload Dokumen

# \- Format: \*\*PDF saja\*\*.

# \- Maksimal 20 MB, diunggah langsung ke Storage lewat signed upload URL.

# \- Validasi ekstensi, MIME type, dan isi file di server.

# \- PDF terenkripsi atau rusak ditolak dengan pesan yang jelas.

# 

# \### 3.2 Data Penandatanganan

# 

# | Field | Input | Wajib |

# |---|---|---|

# | Nama penandatangan | Text | Ya |

# | Jabatan | Text | Tidak |

# | Tanggal surat | Date | Ya |

# | Tujuan penandatanganan | Textarea | Ya |

# | Gambar tanda tangan | PNG/JPG, maks 1 MB | Tidak |

# | Tanggal dan waktu tanda tangan | \*\*Otomatis oleh sistem\*\* | - |

# 

# \- `signed\_at` dibuat di server saat finalisasi, disimpan dalam UTC.

# \- Ditampilkan dengan zona waktu, default WITA (Asia/Makassar).

# 

# \### 3.3 Preview dan Pengaturan Posisi

# \- Preview PDF di browser dengan navigasi halaman.

# \- QR Code bisa digeser dan diubah ukurannya (rasio terkunci).

# \- Gambar tanda tangan bisa digeser dan diubah ukurannya secara terpisah.

# \- Kotak tidak bisa keluar dari halaman.

# \- Ukuran QR minimal sekitar 2 cm.

# \- Posisi disimpan sebagai rasio 0-1 terhadap halaman, beserta nomor halaman.

# \- Mendukung sentuhan di HP dan lebar layar yang berbeda.

# \- Preview memakai QR contoh. QR asli dibuat saat finalisasi.

# \- Preview menampilkan contoh blok teks nama dan waktu. Waktu final ditentukan server.

# 

# \### 3.4 Finalisasi

# 1\. Pengguna menyetujui syarat penggunaan dan publikasi metadata.

# 2\. CAPTCHA diverifikasi.

# 3\. Server membuat `document\_id` (UUID) dan `signed\_at`.

# 4\. Server menempel QR, blok teks, dan gambar tanda tangan.

# 5\. Server menghitung SHA-256 PDF final.

# 6\. Server menandatangani payload (id, hash, nama, waktu) dengan Ed25519.

# 7\. Pengguna mendapat tombol unduh PDF dan \*\*link kelola rahasia\*\*.

# 

# Dokumen final tidak bisa diedit. Link kelola hanya ditampilkan sekali.

# 

# \### 3.5 Halaman Verifikasi (`/verify/\[id]`)

# Menampilkan:

# \- Status:

# &#x20; - \*\*TERDAFTAR\*\*: data ditemukan. File belum dicocokkan.

# &#x20; - \*\*FILE COCOK\*\*: file yang diunggah sama dengan yang diterbitkan.

# &#x20; - \*\*FILE TIDAK COCOK\*\*

# &#x20; - \*\*DIBATALKAN\*\*

# &#x20; - \*\*TIDAK DITEMUKAN\*\*

# \- Nama, jabatan, tanggal surat, waktu tanda tangan, tujuan.

# \- Nama file, document ID, hash.

# \- Peringatan: identitas penandatangan tidak diverifikasi.

# \- Upload PDF untuk dicocokkan. Hash dihitung di browser, file tidak dikirim ke server.

# \- Tombol "Laporkan dokumen".

# 

# Server memeriksa tanda tangan Ed25519 sebelum menampilkan data.

# 

# \### 3.6 Link Kelola (`/manage/\[id]#token`)

# \- Membatalkan dokumen.

# \- Mengunduh ulang selama file belum dihapus.

# \- Token acak minimal 32 byte, hanya hash-nya yang disimpan.

# 

# \---

# 

# \## 4. Retensi Data

# 

# | Data | Disimpan |

# |---|---|

# | PDF asli dan gambar tanda tangan | Dihapus setelah finalisasi |

# | PDF final | 24 jam |

# | Upload yang tidak diselesaikan | 1 jam |

# | Metadata dan hash | Selama layanan berjalan, atau sampai diminta dihapus |

# 

# Penghapusan dijalankan oleh cron job.

# 

# \---

# 

# \## 5. Database

# 

# \### documents

# | Kolom | Tipe |

# |---|---|

# | id | UUID (PK) |

# | original\_filename | TEXT |

# | signed\_file\_path | TEXT (nullable) |

# | signer\_name | TEXT |

# | signer\_position | TEXT (nullable) |

# | letter\_date | DATE |

# | signing\_purpose | TEXT |

# | signed\_at | TIMESTAMPTZ |

# | signed\_hash | TEXT |

# | payload | TEXT |

# | signature | TEXT |

# | key\_id | TEXT |

# | manage\_token\_hash | TEXT |

# | status | TEXT (DRAFT, PROCESSING, SIGNED, REVOKED, FAILED) |

# | file\_expires\_at | TIMESTAMPTZ |

# | created\_at | TIMESTAMPTZ |

# 

# \### audit\_logs

# `id`, `document\_id`, `action`, `ip\_hash`, `metadata` (JSONB), `created\_at`

# 

# \### reports

# `id`, `document\_id`, `reason`, `created\_at`

# 

# Storage:

# 

# ```text

# documents/

# &#x20; temp/{document\_id}/original.pdf

# &#x20; temp/{document\_id}/signature.png

# &#x20; signed/{document\_id}/signed.pdf

# ```

# 

# \---

# 

# \## 6. Halaman

# 

# | Route | Fungsi |

# |---|---|

# | / | Penjelasan singkat dan tombol mulai |

# | /create | Wizard: Upload, Data, Posisi, Konfirmasi |

# | /verify/\[id] | Verifikasi |

# | /manage/\[id] | Kelola dokumen |

# | /terms | Syarat penggunaan |

# | /privacy | Kebijakan privasi |

# 

# \---

# 

# \## 7. Keamanan

# 

# \- RLS aktif tanpa akses publik. Semua akses lewat server.

# \- Service Role Key dan private key hanya di server.

# \- Private bucket, unduhan lewat signed URL berumur pendek.

# \- Rate limit per IP untuk upload, finalisasi, verifikasi, dan laporan.

# \- CAPTCHA (Cloudflare Turnstile) saat finalisasi.

# \- Validasi posisi, ukuran, dan nomor halaman di server.

# \- IP disimpan sebagai hash ber-secret.

# 

# \---

# 

# \## 8. Library

# 

# `pdf-lib`, `react-pdf`, `react-rnd`, `qrcode`, `zod`, `react-hook-form`, `lucide-react`, Node.js `crypto`

# 

# \---

# 

# \## 9. MVP

# 

# \- \[ ] Upload PDF

# \- \[ ] Form data penandatanganan

# \- \[ ] Upload gambar tanda tangan (opsional)

# \- \[ ] Preview dengan drag dan resize

# \- \[ ] Waktu tanda tangan otomatis

# \- \[ ] Generate QR dan PDF final

# \- \[ ] Verifikasi dan pencocokan file

# \- \[ ] Unduh dan link kelola

# \- \[ ] Rate limit, CAPTCHA, hapus file otomatis

# \- \[ ] Halaman syarat dan privasi

# 

# \### Pengembangan Lanjutan

# DOCX, multi-signature, OTP email, template, panel admin, integrasi PSrE, digital timestamp, bulk signing.

# 

# \---

# 

# \## 10. Kriteria Penerimaan

# 

# 1\. Dokumen bisa dibuat tanpa login.

# 2\. Waktu tanda tangan terisi otomatis dari server.

# 3\. Posisi di PDF final sesuai preview pada A4 dan F4, portrait dan landscape, termasuk halaman yang dirotasi.

# 4\. QR bisa dipindai dengan smartphone.

# 5\. Halaman verifikasi menampilkan data yang benar.

# 6\. File yang diubah terdeteksi tidak cocok.

# 7\. Dokumen bisa dibatalkan lewat link kelola.

# 8\. File terhapus otomatis sesuai retensi.

