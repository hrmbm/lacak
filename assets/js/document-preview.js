import { STATUS_META } from './data.js';
import { getLocalFile } from './storage.js';
import {
  buildEmbedUrl,
  escapeHtml,
  formatFileSize,
  isLocalFileUrl,
  parseDelimitedRows,
} from './utils.js';

export class DocumentPreview {
  constructor(options) {
    this.modalEl = document.getElementById('preview-modal');
    this.workspaceEl = document.getElementById('preview-workspace');
    this.sidebarEl = document.getElementById('preview-sidebar');
    this.listSearchEl = document.getElementById('preview-list-search');
    this.docListEl = document.getElementById('preview-doc-list');
    this.sidebarCountEl = document.getElementById('preview-sidebar-count');
    this.titleEl = document.getElementById('preview-doc-title');
    this.metaEl = document.getElementById('preview-doc-meta');
    this.stageEl = document.getElementById('preview-stage');
    this.openOrigEl = document.getElementById('preview-open-original');
    this.editBtn = document.getElementById('preview-edit-btn');
    this.refreshBtn = document.getElementById('preview-refresh-btn');
    this.fullscreenBtn = document.getElementById('preview-fullscreen-btn');
    this.closeBtn = document.getElementById('preview-close-btn');
    this.toggleListBtn = document.getElementById('preview-toggle-list-btn');

    this.callbacks = options.callbacks;
    this.allDocs = [];
    this.currentDoc = null;
    this.activeObjectUrl = null;
    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    this.toggleListBtn.addEventListener('click', () => {
      this.sidebarEl.classList.toggle('is-hidden');
    });

    this.fullscreenBtn.addEventListener('click', () => {
      this.workspaceEl.classList.toggle('is-fullscreen');
    });

    this.refreshBtn.addEventListener('click', () => {
      if (this.currentDoc) this.renderStage(this.currentDoc);
    });

    this.editBtn.addEventListener('click', () => {
      if (!this.currentDoc) return;
      const doc = this.currentDoc;
      this.close();
      this.callbacks.onEdit(doc);
    });

    this.listSearchEl.addEventListener('input', () => {
      this.renderSidebarList();
    });

    this.docListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.preview-list-item');
      if (!btn) return;
      const doc = this.allDocs.find((d) => d.id === btn.dataset.docId);
      if (doc) this.open(doc, this.allDocs);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modalEl.classList.contains('hidden')) {
        this.close();
      }
    });
  }

  revokeActiveUrl() {
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  open(doc, allDocs) {
    this.allDocs = allDocs.filter((d) => !d.isArchived);
    this.currentDoc = doc;
    this.modalEl.classList.remove('hidden');

    this.titleEl.textContent = doc.name;
    const statusLabel = STATUS_META[doc.status]?.label || doc.status;
    this.metaEl.textContent = `${doc.group || 'Tanpa Kelompok'} · ${doc.documentType || 'Lainnya'} · ${statusLabel}`;

    if (doc.url && !isLocalFileUrl(doc.url)) {
      this.openOrigEl.href = doc.url;
      this.openOrigEl.classList.remove('hidden');
    } else {
      this.openOrigEl.removeAttribute('href');
      this.openOrigEl.classList.add('hidden');
    }

    this.renderSidebarList();
    this.renderStage(doc);
    this.callbacks.onDocumentOpened(doc.id);
  }

  close() {
    this.revokeActiveUrl();
    this.stageEl.innerHTML = '';
    this.currentDoc = null;
    this.workspaceEl.classList.remove('is-fullscreen');
    this.modalEl.classList.add('hidden');
  }

  renderSidebarList() {
    const q = (this.listSearchEl.value || '').trim().toLowerCase();
    const filtered = this.allDocs.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        (d.group || '').toLowerCase().includes(q) ||
        (d.documentType || '').toLowerCase().includes(q)
    );
    this.sidebarCountEl.textContent = String(filtered.length);
    this.docListEl.innerHTML = filtered
      .map((d) => {
        const active = this.currentDoc && this.currentDoc.id === d.id ? 'is-active' : '';
        return `<button class="preview-list-item ${active}" type="button" data-doc-id="${d.id}">
          <span class="preview-list-name">${d.number ? `${escapeHtml(d.number)}. ` : ''}${escapeHtml(d.name)}</span>
          <span class="preview-list-sub">${escapeHtml(d.group || 'Tanpa kelompok')} · ${escapeHtml(d.documentType || '')}</span>
        </button>`;
      })
      .join('');
  }

  async renderStage(doc) {
    this.revokeActiveUrl();
    this.stageEl.innerHTML = '<div class="preview-fallback-card"><p>Memuat preview dokumen...</p></div>';

    // 1. Local file uploaded into IndexedDB
    if (doc.sourceType === 'file' && doc.localFileId) {
      try {
        const record = await getLocalFile(doc.localFileId);
        if (!record || !record.blob) {
          this.renderFallback(
            doc,
            'File Lokal Tidak Ditemukan',
            'File yang terkait dengan dokumen ini tidak tersedia di IndexedDB browser ini. Silakan unggah ulang file melalui tombol Edit / Migrasi.'
          );
          return;
        }
        await this.renderLocalBlob(doc, record);
      } catch {
        this.renderFallback(
          doc,
          'Gagal Membaca File Lokal',
          'Terjadi kesalahan saat membaca file dari penyimpanan lokal IndexedDB.'
        );
      }
      return;
    }

    // 2. Local file:/// link (e.g., TIMELINE)
    if (isLocalFileUrl(doc.url)) {
      this.stageEl.innerHTML = `<div class="preview-fallback-card">
        <h3>Dokumen Memerlukan Migrasi dari Direktori Lokal</h3>
        <p>Tautan <code>${escapeHtml(doc.url)}</code> merujuk ke hard disk lokal komputer asal dan diblokir oleh keamanan browser serta tidak dapat diakses lewat GitHub Pages.</p>
        <p>Unggah file HTML tersebut ke penyimpanan lokal aplikasi atau ganti tautannya dengan URL web yang valid.</p>
        <div class="preview-fallback-actions">
          <button id="preview-migrate-upload" class="btn btn-primary" type="button">Upload File HTML</button>
          <button id="preview-migrate-url" class="btn btn-secondary" type="button">Ganti dengan URL Web</button>
        </div>
      </div>`;

      this.stageEl.querySelector('#preview-migrate-upload')?.addEventListener('click', () => {
        this.close();
        this.callbacks.onEdit(doc, 'file');
      });
      this.stageEl.querySelector('#preview-migrate-url')?.addEventListener('click', () => {
        this.close();
        this.callbacks.onEdit(doc, 'url');
      });
      return;
    }

    // 3. Empty URL
    if (!doc.url || !doc.url.trim()) {
      this.renderFallback(
        doc,
        'Belum Ada Tautan atau File',
        'Dokumen ini belum memiliki URL atau file terunggah. Tambahkan URL atau unggah file melalui tombol Edit / Migrasi.'
      );
      return;
    }

    // 4. External URL (Google Sheets / Slides / Docs / Forms / Sites / Website)
    const embed = buildEmbedUrl(doc);
    if (!embed) {
      this.renderFallback(doc, 'Preview Tidak Tersedia', 'Format tautan tidak mendukung embed langsung.');
      return;
    }

    this.stageEl.innerHTML = `
      <div class="preview-notice-banner">
        <span>${escapeHtml(embed.note)}</span>
        <div style="display:flex;gap:8px;flex-shrink:0;">
          <button id="preview-show-fallback-btn" class="btn btn-secondary btn-xs" type="button">Tampilan Info &amp; Fallback</button>
          <a class="btn btn-primary btn-xs" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer">Buka Dokumen Asli</a>
        </div>
      </div>
      <iframe id="preview-external-iframe" class="preview-iframe" src="${escapeHtml(embed.embedUrl)}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
    `;

    const iframe = this.stageEl.querySelector('#preview-external-iframe');
    iframe?.addEventListener('error', () => {
      this.renderFallback(
        doc,
        'Preview Ditolak atau Gagal Dimuat',
        'Browser atau penyedia dokumen menolak tampilan dalam iframe karena kebijakan keamanan atau izin akses akun.'
      );
    });

    this.stageEl.querySelector('#preview-show-fallback-btn')?.addEventListener('click', () => {
      this.renderFallback(
        doc,
        'Dokumen Tidak Dapat Ditampilkan dalam Iframe?',
        'Banyak dokumen Google Workspace privat atau situs eksternal memblokir iframe (X-Frame-Options). Klik Buka Dokumen Asli untuk membuka dokumen secara penuh di tab baru.'
      );
    });
  }

  async renderLocalBlob(doc, record) {
    const name = (record.name || doc.localFileName || '').toLowerCase();
    const type = (record.type || doc.localFileType || '').toLowerCase();
    const blob = record.blob;

    const downloadUrl = URL.createObjectURL(blob);
    this.activeObjectUrl = downloadUrl;

    // HTML isolated sandbox iframe
    if (type.includes('html') || name.endsWith('.html') || name.endsWith('.htm')) {
      const htmlText = await blob.text();
      this.stageEl.innerHTML = `
        <div class="preview-notice-banner">
          <span>Preview HTML terisolasi (sandbox) · ${escapeHtml(record.name)} (${formatFileSize(record.size)})</span>
          <a class="btn btn-secondary btn-xs" href="${downloadUrl}" download="${escapeHtml(record.name)}">Download HTML</a>
        </div>
        <iframe class="preview-iframe" sandbox="allow-scripts allow-forms"></iframe>
      `;
      const iframe = this.stageEl.querySelector('iframe');
      iframe.srcdoc = htmlText;
      return;
    }

    // PDF viewer
    if (type.includes('pdf') || name.endsWith('.pdf')) {
      this.stageEl.innerHTML = `
        <div class="preview-notice-banner">
          <span>Dokumen PDF · ${escapeHtml(record.name)} (${formatFileSize(record.size)})</span>
          <a class="btn btn-secondary btn-xs" href="${downloadUrl}" download="${escapeHtml(record.name)}">Download PDF</a>
        </div>
        <iframe class="preview-iframe" src="${downloadUrl}"></iframe>
      `;
      return;
    }

    // Image viewer
    if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(name)) {
      this.stageEl.innerHTML = `
        <div class="preview-notice-banner">
          <span>Gambar · ${escapeHtml(record.name)} (${formatFileSize(record.size)})</span>
          <a class="btn btn-secondary btn-xs" href="${downloadUrl}" download="${escapeHtml(record.name)}">Download Gambar</a>
        </div>
        <div class="preview-image-wrap">
          <img src="${downloadUrl}" alt="${escapeHtml(doc.name)}">
        </div>
      `;
      return;
    }

    // CSV preview table
    if (type.includes('csv') || name.endsWith('.csv')) {
      const text = await blob.text();
      const rows = parseDelimitedRows(text).slice(0, 200);
      const thead = rows[0] ? `<thead><tr>${rows[0].map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>` : '';
      const tbody = rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
      this.stageEl.innerHTML = `
        <div class="preview-notice-banner">
          <span>Preview CSV (maks. 200 baris) · ${escapeHtml(record.name)} (${formatFileSize(record.size)})</span>
          <a class="btn btn-secondary btn-xs" href="${downloadUrl}" download="${escapeHtml(record.name)}">Download CSV</a>
        </div>
        <div class="preview-csv-wrap">
          <table class="mini-table">${thead}<tbody>${tbody}</tbody></table>
        </div>
      `;
      return;
    }

    // Office / non-renderable binary files (DOCX, XLSX, PPTX)
    this.stageEl.innerHTML = `<div class="preview-fallback-card">
      <h3>${escapeHtml(record.name)}</h3>
      <p>Ukuran: ${formatFileSize(record.size)} · Format: ${escapeHtml(record.type || 'File biner')}. Format dokumen Office ini tidak dapat dirender langsung oleh browser tanpa server konversi. Silakan download untuk membukanya dengan aplikasi terkait.</p>
      <div class="preview-fallback-actions">
        <a class="btn btn-primary" href="${downloadUrl}" download="${escapeHtml(record.name)}">Download File</a>
      </div>
    </div>`;
  }

  renderFallback(doc, heading, message) {
    const hasWebUrl = doc.url && !isLocalFileUrl(doc.url);
    this.stageEl.innerHTML = `<div class="preview-fallback-card">
      <h3>${escapeHtml(heading)}</h3>
      <p>${escapeHtml(message)}</p>
      <div class="preview-fallback-actions">
        ${
          hasWebUrl
            ? `<a class="btn btn-primary" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer">Buka Dokumen Asli</a>`
            : ''
        }
        <button id="fallback-edit-btn" class="btn btn-secondary" type="button">Edit / Migrasi Dokumen</button>
      </div>
    </div>`;

    this.stageEl.querySelector('#fallback-edit-btn')?.addEventListener('click', () => {
      this.close();
      this.callbacks.onEdit(doc);
    });
  }
}
