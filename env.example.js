/*
 * env.example.js — CONTOH konfigurasi lokal
 * ─────────────────────────────────────────────
 * File ini AMAN di-commit karena tidak berisi nilai asli.
 *
 * CARA PAKAI (opsional — hanya jika tidak mau isi chatbot.js langsung):
 *   1. Salin file ini →  cp env.example.js env.js
 *   2. Isi BELLA_API_KEY di env.js dengan key asli dari Langflow.
 *   3. Muat env.js di index.html SEBELUM chatbot.js:
 *        <script src="env.js" defer></script>
 *        <script src="chatbot.js" defer></script>
 *   4. Di chatbot.js, ganti baris:
 *        const API_KEY = '';
 *      menjadi:
 *        const API_KEY = (typeof BELLA_API_KEY !== 'undefined') ? BELLA_API_KEY : '';
 *
 * CATATAN AUTENTIKASI LANGFLOW:
 *   • Langflow menggunakan header  x-api-key  — bukan Authorization: Bearer.
 *   • Buka key baru di: Langflow → Settings → API Keys → "Add New Key".
 *   • Jika Langflow berjalan di lokal tanpa auth (Auto Login ON), biarkan
 *     API_KEY kosong ('') — tidak perlu env.js sama sekali.
 *
 * JIKA MASIH 403:
 *   1. Pastikan UUID di LANGFLOW_URL sesuai dengan flow yang aktif.
 *      Cek di: Langflow → klik flow → tombol "API" → salin endpoint.
 *   2. Coba nonaktifkan auth sementara:
 *      Langflow → Settings → "Auto Login" → ON → restart Langflow.
 *   3. Pastikan key belum dihapus di Settings → API Keys.
 *
 * PENTING: env.js sudah masuk .gitignore — jangan hapus baris itu.
 */

// Contoh isi env.js — JANGAN isi nilai nyata di file ini:
// var BELLA_API_KEY = 'sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
