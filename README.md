# Bella's Kitchen

Website aplikasi restoran **Bella's Kitchen** yang dirancang dengan tampilan modern, minimalis, elegan, dan responsif untuk memperkenalkan restoran, menampilkan katalog menu makanan dan minuman, mengelola pesanan melalui keranjang belanja, melakukan pembayaran, serta membantu pelanggan lewat **Bella Assistant**.

## Fitur Utama
- **Halaman Home & Navigasi:** Navbar responsif (`Home`, `About`, `Menu`, `Contact`, dan tombol keranjang dengan *badge* jumlah item), *hero section* *"Delicious Food, Happy Moments"*, serta tombol **Explore Menu**.
- **About Us:** Informasi singkat mengenai profil Bella's Kitchen yang mengutamakan bahan segar, kualitas rasa, dan pelayanan terbaik.
- **Our Menu & Filter Kategori:** Katalog menu dalam bentuk *card* berisi foto, deskripsi, harga, dan tombol tambah ke keranjang dengan filter kategori (*All Menu*, *Main Course*, *Appetizer*, *Dessert*, dan *Drinks*).
- **Keranjang Belanja & Checkout:** Mengatur jumlah pesanan (`+` / `-`), menghapus item satuan, mengosongkan keranjang, menghitung total harga otomatis, mengisi data pemesan, memilih metode pembayaran (**Cash**, **QRIS**, atau **Transfer Bank**), dan menampilkan ringkasan pesanan.
- **Contact Us:** Informasi alamat restoran, nomor WhatsApp, jam operasional, akun Instagram, serta tombol chat langsung ke WhatsApp.
- **Bella Assistant:** Widget chat interaktif di pojok kanan bawah dengan tombol *quick question* (*Lihat Menu*, *Cek Harga*, *Rekomendasi Makanan*, *Jam Operasional*) dan sistem respons otomatis berbasis *keyword*.

## Struktur Folder
```text
Bella-s-kitchen/
├── index.html      # Struktur halaman utama, katalog menu, modal keranjang/checkout, dan widget chat
├── style.css       # Styling desain (cream, cokelat, putih, orange) dan tata letak responsif
├── script.js       # Logika filter menu, keranjang belanja, checkout, dan Bella Assistant
└── README.md       # Dokumentasi proyek
