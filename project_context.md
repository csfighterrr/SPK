# PROJECT CONTEXT: GDSS Product Pricing Strategy

## 1. Overview & Current Stack
Proyek ini adalah aplikasi Group Decision Support System (GDSS) untuk penentuan harga produk menggunakan algoritma **TOPSIS** dan **Borda Count**.
Saat ini, proyek dibangun sebagai Frontend-Only menggunakan:
* Svelte (dengan Vite), TypeScript, Tailwind CSS
* State management lokal menggunakan Svelte Stores (`src/lib/store.ts`)
* Logika perhitungan berjalan di Client-Side (`src/lib/topsis.ts`, `src/lib/borda.ts`)

## 2. Team Division (MY SCOPE)
Proyek ini dikerjakan secara tim.
* **OUT OF MY SCOPE:** Sistem Authentication (Login/RBAC) dan Real-time Synchronization antar-pengguna sedang dikerjakan oleh rekan setim. Oleh karena itu, simulasi multi-user dengan cara berpindah Tab/UI untuk saat ini DIIZINKAN dan jangan diubah.
* **IN MY SCOPE:** Tanggung jawab saya adalah Data Persistence (Database), Backend API development, dan memindahkan logika kalkulasi ke server.

## 3. The Shortcomings (My To-Do List)
Untuk mengubah aplikasi ini menjadi MVP yang siap rilis dari sisi saya, berikut adalah fitur yang harus dibangun:
* **Database Integration:** Menyimpan data konfigurasi biaya, kriteria, dan skor yang diinput oleh masing-masing DM ke dalam Database (agar data tidak hilang saat browser di-refresh).
* **Backend API (Serverless/REST):** Membuat endpoint API untuk menerima data mentah dari frontend.
* **Server-Side Calculation:** Memindahkan logika matematika dari `src/lib/topsis.ts` dan `src/lib/borda.ts` ke dalam Backend. Frontend hanya akan melakukan "fetch" hasil akhirnya saja.
* **State Management Refactoring:** Mengubah `store.ts` agar tidak lagi menyimpan data statis lokal, melainkan berkomunikasi dengan Backend API (GET/POST).

## 4. Final Goal
Mentransformasi kalkulator frontend statis ini menjadi aplikasi yang memiliki arsitektur Client-Server yang aman, di mana penyimpanan data dan proses agregasi matematis ditangani sepenuhnya oleh Backend.