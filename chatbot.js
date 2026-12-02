/* =============================================
   BELLA'S KITCHEN — chatbot.js
   Bella Assistant powered by Langflow
   ============================================= */

/* =============================================
   1. KONFIGURASI
   ─────────────────────────────────────────────
   LANGFLOW_URL  : endpoint /api/v1/run/<flow-id>
                   Ganti UUID jika flow di-deploy ulang.

   API_KEY       : Langflow menggunakan header  x-api-key
                   (bukan Authorization: Bearer).
                   Buka Langflow → Settings → API Keys,
                   buat key baru, lalu tempel di sini
                   HANYA di mesin lokal.

   PENTING — sebelum commit ke GitHub:
   • JANGAN menaruh API key asli di sini.
   • Gunakan env.js (sudah masuk .gitignore) atau
     biarkan kosong saat push ke repo publik.
   • Lihat env.example.js untuk panduannya.
   ─────────────────────────────────────────────
   CEK 403:
   Langflow mengembalikan 403 jika salah satu kondisi
   berikut terpenuhi:
     1. Langflow berjalan dengan auth aktif TAPI
        x-api-key tidak dikirim (API_KEY kosong di sini).
     2. API key dikirim tapi key sudah dihapus/expired.
     3. UUID flow di URL sudah tidak cocok (flow dihapus
        atau di-duplicate dengan ID baru).
     4. Browser memblokir request (CORS) — lihat
        console → tab Network untuk memastikan.
   Solusi cepat: nonaktifkan auth Langflow sementara via
   Settings → "Auto Login" ON → restart Langflow.
   ============================================= */

const LANGFLOW_URL = 'http://localhost:7860/api/v1/run/01394247-3d82-4673-a15a-5f7b93c71008';

// Isi dengan API key dari Langflow Settings → API Keys.
// Biarkan kosong ('') jika Langflow dijalankan tanpa autentikasi
// (Auto Login ON atau LANGFLOW_AUTO_LOGIN=true).
// JANGAN commit nilai nyata ke repository publik.
const API_KEY = 'sk-j4lcP5iyjm2j1hf7ZdhD_xGgUcuPzN50R0CQp1wk3nY';

// Session ID unik per kunjungan — menjaga konteks percakapan di Langflow
const SESSION_ID = generateUUID();

/**
 * Buat UUID v4.
 * Prioritas: crypto.randomUUID() → fallback RFC-4122 manual
 * (fallback diperlukan untuk HTTP lokal / browser lama).
 */
function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/* =============================================
   2. GUARD: cegah pengiriman ganda
   ============================================= */

// true selama request ke Langflow sedang berlangsung
let isSending = false;

/* =============================================
   3. DOM REFS
   ============================================= */

const chatToggle   = document.getElementById('chatToggle');
const chatWindow   = document.getElementById('chatWindow');
const chatClose    = document.getElementById('chatClose');
const chatMessages = document.getElementById('chatMessages');
const chatInput    = document.getElementById('chatInput');
const chatSend     = document.getElementById('chatSend');
const chatNotif    = document.querySelector('.chat-notif');
const chatIcon     = document.getElementById('chatIcon');

// Hentikan jika elemen utama tidak ada di halaman
if (!chatToggle || !chatWindow || !chatMessages || !chatInput || !chatSend) {
  console.warn('[Chatbot] Elemen chatbot tidak ditemukan — script dihentikan.');
} else {
  initChatbot();
}

/* =============================================
   4. INISIALISASI — event listener dipasang
      SATU KALI di sini, tidak ada duplikasi
   ============================================= */

function initChatbot() {
  chatToggle.addEventListener('click', toggleChat);

  if (chatClose) {
    chatClose.addEventListener('click', closeChat);
  }

  // Tombol kirim
  chatSend.addEventListener('click', handleSend);

  // Enter tanpa Shift = kirim; Shift+Enter = baris baru (jika textarea)
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });
}

/* =============================================
   5. BUKA / TUTUP CHAT
   ============================================= */

function toggleChat() {
  const isOpen = chatWindow.classList.toggle('open');
  if (isOpen) {
    if (chatNotif) chatNotif.classList.add('hidden');
    if (chatIcon)  chatIcon.className = 'fas fa-times';
    chatInput.focus();
    // CATATAN: pesan sambutan "Halo! Selamat datang..." sudah ada
    // secara statis di index.html — tidak perlu ditambah ulang di sini
    // agar sapaan tidak muncul berulang setiap kali chat dibuka.
  } else {
    if (chatIcon) chatIcon.className = 'fas fa-comment-dots';
  }
}

function closeChat() {
  chatWindow.classList.remove('open');
  if (chatIcon) chatIcon.className = 'fas fa-comment-dots';
}

/* =============================================
   6. QUICK QUESTION
      Dipanggil dari tombol inline di index.html:
      onclick="sendQuick('...')"
   ============================================= */

function sendQuick(text) {
  // Blok jika sedang menunggu respons
  if (isSending) return;
  appendUserMsg(text);
  sendToLangflow(text);
}

/* =============================================
   7. KIRIM PESAN (dari input field)
   ============================================= */

function handleSend() {
  // Blok jika sedang menunggu respons
  if (isSending) return;

  const text = chatInput.value.trim();
  if (!text) return;

  chatInput.value = '';
  appendUserMsg(text);
  sendToLangflow(text);
}

/* =============================================
   8. KOMUNIKASI KE LANGFLOW
   ============================================= */

/**
 * Validasi dan normalkan API_KEY sekali saat modul dimuat.
 * - Trim spasi tersembunyi yang bisa menyebabkan 401 diam-diam.
 * - Deteksi placeholder agar tidak dikirim ke server.
 * - Log peringatan di console (tanpa mencetak nilai key-nya).
 */
const KNOWN_PLACEHOLDERS = ['your_api_key_here', 'your-api-key', 'isi_api_key_disini', 'placeholder'];

function resolveApiKey() {
  const trimmed = (API_KEY || '').trim();
  if (!trimmed) return '';                                          // kosong = sengaja tanpa auth
  if (KNOWN_PLACEHOLDERS.includes(trimmed.toLowerCase())) {
    console.warn(
      '[Chatbot] API_KEY masih berupa placeholder. ' +
      'Isi dengan key asli dari Langflow Settings → API Keys.'
    );
    return '';                                                      // perlakukan seperti kosong
  }
  return trimmed;
}

const ACTIVE_API_KEY = resolveApiKey();

// Log konfigurasi saat init (tanpa nilai key)
if (ACTIVE_API_KEY) {
  console.info('[Chatbot] API key aktif — panjang:', ACTIVE_API_KEY.length, 'karakter.');
} else {
  console.info('[Chatbot] Berjalan tanpa API key (mode publik / no-auth).');
}

async function sendToLangflow(userMessage) {
  isSending = true;
  setSendingUI(true);

  const typingEl = appendTyping();

  // Langflow menggunakan header  x-api-key  (bukan Authorization: Bearer).
  // Header hanya disertakan jika ACTIVE_API_KEY tersedia — mengirim header
  // kosong/undefined sama buruknya dengan tidak mengirim sama sekali.
  const headers = { 'Content-Type': 'application/json' };
  if (ACTIVE_API_KEY) {
    headers['x-api-key'] = ACTIVE_API_KEY;
  }

  const body = JSON.stringify({
    input_type:  'chat',
    output_type: 'chat',
    input_value: userMessage,
    session_id:  SESSION_ID,
  });

  try {
    const response = await fetch(LANGFLOW_URL, {
      method:  'POST',
      headers: headers,
      body:    body,
    });

    if (!response.ok) {
      // Baca body error Langflow sebelum dibuang — biasanya berisi { detail: "..." }
      let errDetail = '';
      try {
        const errJson = await response.json();
        errDetail = errJson?.detail || errJson?.message || JSON.stringify(errJson);
      } catch (_) {
        errDetail = await response.text().catch(() => '');
      }

      // Log terstruktur — TIDAK mencetak nilai API key
      console.error(
        `[Chatbot] ❌ HTTP ${response.status} dari Langflow`,
        '\n  URL    :', LANGFLOW_URL,
        '\n  Detail :', errDetail || '(body kosong)',
        '\n  Header x-api-key dikirim :', !!ACTIVE_API_KEY,
      );

      // Tambahan log khusus 403 — bantu user diagnosa tanpa perlu buka Network tab
      if (response.status === 403) {
        console.error(
          '[Chatbot] 🔍 Checklist 403:\n' +
          '  1. Apakah API_KEY di chatbot.js sudah diisi?\n' +
          '  2. Apakah key masih aktif di Langflow → Settings → API Keys?\n' +
          '  3. Apakah UUID flow di LANGFLOW_URL masih benar?\n' +
          '     UUID saat ini: ' + LANGFLOW_URL.split('/').pop() + '\n' +
          '  4. Coba nonaktifkan auth: Langflow → Settings → Auto Login ON → restart.'
        );
      }

      const err = new Error(`HTTP ${response.status}: ${response.statusText}`);
      err.status = response.status;
      err.detail = errDetail;
      throw err;
    }

    const data = await response.json();
    const replyText = extractReply(data);

    typingEl.remove();
    // replyText adalah teks mentah dari Langflow — pipeline format dijalankan di appendBotMsg
    appendBotMsg(replyText, false);

  } catch (err) {
    // Hanya log di sini untuk error jaringan (belum di-log di atas)
    if (!err.status) {
      console.error('[Chatbot] ❌ Error jaringan:', err.message || err);
    }
    typingEl.remove();
    // getFallbackMessage sudah mengembalikan HTML aman
    appendBotMsg(getFallbackMessage(err), true);

  } finally {
    isSending = false;
    setSendingUI(false);
  }
}

/**
 * Nonaktifkan / aktifkan tombol kirim dan input saat loading.
 * Memberi feedback visual dan mencegah klik ulang.
 */
function setSendingUI(loading) {
  chatSend.disabled  = loading;
  chatInput.disabled = loading;
  chatSend.style.opacity = loading ? '0.55' : '';
  if (!loading) chatInput.focus();
}

/* =============================================
   9. EKSTRAK BALASAN DARI JSON LANGFLOW
      Mendukung beberapa variasi struktur respons
      Langflow v1 secara aman (optional chaining).
   ============================================= */

function extractReply(data) {
  try {
    const out = data?.outputs?.[0]?.outputs?.[0];

    // Path paling umum Langflow v1
    if (out?.results?.message?.text)    return out.results.message.text;
    if (out?.messages?.[0]?.message)    return out.messages[0].message;
    if (out?.artifacts?.message)        return out.artifacts.message;
    if (typeof data?.result === 'string') return data.result;
  } catch (_) {
    // silent — lanjut ke fallback
  }
  return 'Maaf, respons tidak valid dari server. Silakan coba lagi.';
}

/* =============================================
   10. PESAN FALLBACK (singkat, tanpa sapaan ulang)
   ============================================= */

function getFallbackMessage(err) {
  const msg    = (err?.message || '').toLowerCase();
  const status = err?.status;
  const detail = err?.detail || '';

  // --- Koneksi gagal (Langflow tidak berjalan) ---
  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('err_connection_refused') ||
    msg.includes('err_connection_reset')
  ) {
    return 'Tidak bisa terhubung ke server. Pastikan Langflow sudah berjalan di <code>localhost:7860</code>, lalu coba lagi. 😔';
  }

  // --- Autentikasi gagal ---
  if (status === 401 || msg.includes('http 401')) {
    const hint = !ACTIVE_API_KEY
      ? ' Sepertinya <code>API_KEY</code> di <code>chatbot.js</code> masih kosong — isi dengan key aktif dari Langflow.'
      : ' Periksa apakah <code>API_KEY</code> di <code>chatbot.js</code> sudah sesuai dengan key yang aktif di Langflow Settings → API Keys.';
    return `Autentikasi gagal (401).${hint} 🔑`;
  }

  // --- Akses ditolak ---
  if (status === 403 || msg.includes('http 403')) {
    // Bedakan tiga skenario 403 yang paling umum
    if (!ACTIVE_API_KEY) {
      return (
        'Akses ditolak (403). ' +
        '<code>API_KEY</code> di <code>chatbot.js</code> masih kosong, ' +
        'tapi Langflow memerlukan autentikasi. ' +
        'Isi <code>API_KEY</code> dengan key dari ' +
        'Langflow → Settings → API Keys, atau aktifkan Auto Login. 🔑'
      );
    }
    const flowId = LANGFLOW_URL.split('/').pop();
    return (
      'Akses ditolak (403). Kemungkinan penyebab:<br/>' +
      '① API key sudah dihapus atau expired di Langflow → Settings → API Keys.<br/>' +
      `② UUID flow tidak cocok — cek UUID: <code>${escapeHtml(flowId)}</code>.<br/>` +
      '③ Coba nonaktifkan auth sementara: Langflow → Settings → Auto Login ON → restart. 🔑'
    );
  }

  // --- Rate limit ---
  if (status === 429 || msg.includes('http 429')) {
    return 'Terlalu banyak permintaan — mohon tunggu sebentar lalu coba lagi. ⏳';
  }

  // --- Server error (5xx) ---
  if ((status >= 500 && status < 600) || /http 5\d\d/.test(msg)) {
    return 'Server Langflow sedang mengalami gangguan. Silakan coba lagi sebentar. 🛠️';
  }

  // --- Error HTTP lainnya dengan detail ---
  if (status && detail) {
    return `Terjadi kesalahan (${status}). Detail: ${escapeHtml(detail.slice(0, 120))}`;
  }

  // --- Fallback umum ---
  return 'Terjadi kesalahan. Hubungi kami via WhatsApp: <strong>+62 812-3456-7890</strong> 😊';
}

/* =============================================
   11. FORMAT & BERSIHKAN TEKS BALASAN BOT
   ─────────────────────────────────────────────
   Urutan pipeline per balasan dari Langflow:
     1. stripGreeting  — buang sapaan pembuka jika
                         pesan bukan yang pertama
     2. escapeHtml     — escape karakter HTML dari
                         teks mentah (cegah XSS)
     3. formatBotText  — konversi Markdown sederhana
                         ke HTML aman
   ============================================= */

/**
 * Pola sapaan pembuka yang sering diulang Langflow.
 * Dicocokkan di awal teks (case-insensitive) setelah di-trim.
 * Hanya dipangkas jika ini BUKAN pesan bot pertama di sesi.
 */
const GREETING_PATTERNS = [
  /^halo[!,.]?\s*/i,
  /^hai[!,.]?\s*/i,
  /^hi[!,.]?\s*/i,
  /^selamat\s+datang\b[^!.]*[!.]?\s*/i,
  /^halo[!,.]?\s*selamat\s+datang\b[^!.]*[!.]?\s*/i,
  /^saya\s+bella\s+assistant[^.]*\.\s*/i,
  /^bella\s+assistant\s+di\s+sini[^.]*\.\s*/i,
];

/**
 * Hapus sapaan pembuka berulang dari teks balasan Langflow.
 * @param {string} text  — teks mentah dari Langflow
 * @returns {string}     — teks tanpa sapaan di depan
 */
function stripGreeting(text) {
  // Hitung pesan bot yang sudah ada (selain typing indicator)
  const existingBotMsgs = chatMessages.querySelectorAll(
    '.chat-msg.bot:not(.typing-indicator)'
  ).length;

  // Jika ini balasan bot pertama (pesan sambutan HTML statis di index.html
  // tidak dihitung karena bukan .chat-msg.bot yang dibuat JS), tetap tampilkan
  // apa adanya — Langflow boleh menyapa di pesan pertama.
  if (existingBotMsgs === 0) return text;

  // Pesan lanjutan: pangkas sapaan pembuka jika ada
  let result = text.trim();
  let changed = true;
  while (changed) {
    changed = false;
    for (const pattern of GREETING_PATTERNS) {
      const before = result;
      result = result.replace(pattern, '').trim();
      if (result !== before) changed = true;
    }
  }
  return result || text.trim(); // jika hasil kosong, kembalikan aslinya
}

/**
 * Konversi Markdown sederhana ke HTML yang aman.
 * Pipeline: input sudah di-escapeHtml sebelum masuk ke sini,
 * sehingga karakter < > & sudah aman — kita hanya menambah tag.
 *
 * Urutan konversi penting:
 *   1. Bold **...** dan *...* (sebelum bullet agar tidak konflik)
 *   2. Bullet list (* ... atau - ...) → <ul><li>
 *   3. Baris kosong → pemisah paragraf
 *   4. Newline tersisa → <br>
 *
 * @param {string} escaped — teks yang SUDAH di-escapeHtml
 * @returns {string}       — HTML siap masuk innerHTML
 */
function formatBotText(escaped) {
  // --- 1. Bold: **teks** atau __teks__ ---
  let html = escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g,     '<strong>$1</strong>');

  // --- 2. Italic: *teks* atau _teks_ (setelah bold agar ** tidak bentrok) ---
  html = html
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/_([^_\n]+)_/g,   '<em>$1</em>');

  // --- 3. Inline code: `kode` ---
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // --- 4. Bullet list ---
  // Pisahkan teks menjadi segmen: segmen list vs segmen teks biasa
  const lines = html.split('\n');
  const result = [];
  let inList = false;

  for (const line of lines) {
    const bulletMatch = line.match(/^(\s*)[*\-•]\s+(.+)/);
    if (bulletMatch) {
      if (!inList) { result.push('<ul class="bot-list">'); inList = true; }
      result.push(`<li>${bulletMatch[2]}</li>`);
    } else {
      if (inList) { result.push('</ul>'); inList = false; }
      result.push(line);
    }
  }
  if (inList) result.push('</ul>');

  // --- 5. Baris kosong → paragraf baru ---
  html = result.join('\n')
    .replace(/\n{2,}/g, '</p><p>')   // dua+ newline = paragraf baru
    .replace(/\n/g, '<br>');          // satu newline = line break

  // Bungkus dalam paragraf agar spacing konsisten,
  // tapi hanya jika tidak diawali tag blok
  if (!html.startsWith('<ul') && !html.startsWith('<p')) {
    html = `<p>${html}</p>`;
  }

  // Bersihkan paragraf kosong yang mungkin terbentuk
  html = html
    .replace(/<p>\s*<\/p>/g, '')
    .replace(/<p>(<ul)/g, '$1')      // <p> sebelum <ul> tidak perlu
    .replace(/(<\/ul>)<\/p>/g, '$1');

  return html;
}

/* =============================================
   12. RENDER HELPERS
   ============================================= */

function appendUserMsg(text) {
  const div = document.createElement('div');
  div.className = 'chat-msg user';
  div.innerHTML = `<div class="msg-bubble">${escapeHtml(text)}</div>`;
  chatMessages.appendChild(div);
  scrollChat();
}

/**
 * Tambah bubble bot.
 * @param {string} rawText — teks MENTAH dari Langflow (belum di-escape)
 *                           ATAU HTML aman dari getFallbackMessage.
 * @param {boolean} isHtml — true jika input sudah berupa HTML aman
 *                           (dipakai oleh getFallbackMessage).
 */
function appendBotMsg(rawText, isHtml = false) {
  const div = document.createElement('div');
  div.className = 'chat-msg bot';

  let content;
  if (isHtml) {
    // Pesan error/fallback sudah berupa HTML aman — langsung pakai
    content = rawText;
  } else {
    // Teks dari Langflow: strip sapaan → escape → format Markdown
    const cleaned = stripGreeting(rawText);
    const escaped = escapeHtml(cleaned);
    content = formatBotText(escaped);
  }

  div.innerHTML = `<div class="msg-bubble">${content}</div>`;
  chatMessages.appendChild(div);
  scrollChat();
}

/** Tambah indikator typing; kembalikan elemennya agar bisa dihapus setelah respons tiba. */
function appendTyping() {
  const div = document.createElement('div');
  div.className = 'chat-msg bot typing-indicator';
  div.innerHTML = `
    <div class="msg-bubble">
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    </div>`;
  chatMessages.appendChild(div);
  scrollChat();
  return div;
}

function scrollChat() {
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

/** Escape karakter HTML dari teks yang berasal dari input user. */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#039;');
}
