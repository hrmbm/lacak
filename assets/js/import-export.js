import { getAllLocalFiles, saveLocalFile } from './storage.js';
import {
  base64ToBlob,
  blobToBase64,
  detectDocumentType,
  isLocalFileUrl,
  parseDelimitedRows,
  toCsvCell,
  uid,
  validateUrl,
} from './utils.js';

export class ImportExportManager {
  constructor(options) {
    this.modalEl = document.getElementById('import-modal');
    this.titleEl = document.getElementById('import-modal-title');
    this.closeBtn = document.getElementById('import-modal-close');
    this.fileLabelEl = document.getElementById('import-file-label');
    this.fileInput = document.getElementById('import-file-input');
    this.strategySelect = document.getElementById('import-strategy');
    this.summaryEl = document.getElementById('import-summary');
    this.errorEl = document.getElementById('import-error');
    this.cancelBtn = document.getElementById('import-cancel-btn');
    this.confirmBtn = document.getElementById('import-confirm-btn');

    this.callbacks = options.callbacks;
    this.mode = 'json';
    this.parsedPayload = null;
    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.close());
    this.cancelBtn.addEventListener('click', () => this.close());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.close();
    });

    this.fileInput.addEventListener('change', () => this.handleFileSelected());
    this.confirmBtn.addEventListener('click', () => this.executeImport());
  }

  open(mode) {
    this.mode = mode;
    this.parsedPayload = null;
    this.fileInput.value = '';
    this.confirmBtn.disabled = true;
    this.errorEl.classList.add('hidden');
    this.summaryEl.textContent = '';

    if (mode === 'json') {
      this.titleEl.textContent = 'Restore / Import Backup JSON';
      this.fileLabelEl.textContent = 'Pilih File Backup (.json)';
      this.fileInput.accept = '.json,application/json';
    } else {
      this.titleEl.textContent = 'Import Tabel CSV';
      this.fileLabelEl.textContent = 'Pilih File CSV (.csv)';
      this.fileInput.accept = '.csv,text/csv';
    }
    this.modalEl.classList.remove('hidden');
  }

  close() {
    this.modalEl.classList.add('hidden');
    this.parsedPayload = null;
  }

  showError(msg) {
    this.errorEl.textContent = msg;
    this.errorEl.classList.remove('hidden');
    this.confirmBtn.disabled = true;
  }

  async handleFileSelected() {
    this.errorEl.classList.add('hidden');
    this.confirmBtn.disabled = true;
    this.parsedPayload = null;

    const file = this.fileInput.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      if (this.mode === 'json') {
        const parsed = JSON.parse(text);
        const docs = Array.isArray(parsed) ? parsed : parsed.documents;
        if (!Array.isArray(docs)) {
          this.showError('Format JSON tidak valid: properti "documents" berupa array tidak ditemukan.');
          return;
        }
        const files = Array.isArray(parsed.files) ? parsed.files : [];
        this.parsedPayload = { docs, files };
        this.summaryEl.textContent = `Ditemukan ${docs.length} dokumen dan ${files.length} file lokal terlampir.`;
        this.confirmBtn.disabled = docs.length === 0 && files.length === 0;
      } else {
        const rows = parseDelimitedRows(text);
        if (rows.length < 2) {
          this.showError('File CSV kosong atau tidak memiliki baris data.');
          return;
        }
        const header = rows[0].map((h) => h.toLowerCase());
        const idx = {
          id: header.findIndex((h) => h === 'id'),
          number: header.findIndex((h) => h === 'no' || h === 'nomor' || h === 'number'),
          name: header.findIndex((h) => h.includes('nama') || h === 'dokumen' || h === 'name'),
          group: header.findIndex((h) => h.includes('kelompok') || h === 'group'),
          category: header.findIndex((h) => h.includes('kategori') || h === 'category'),
          type: header.findIndex((h) => h.includes('tipe') || h.includes('jenis') || h === 'documenttype'),
          url: header.findIndex((h) => h.includes('url') || h.includes('link')),
          status: header.findIndex((h) => h === 'status'),
          notes: header.findIndex((h) => h.includes('catatan') || h === 'notes'),
        };
        if (idx.name === -1) {
          this.showError('Kolom "Nama Dokumen" atau "name" tidak ditemukan pada header CSV.');
          return;
        }

        const now = new Date().toISOString();
        const docs = [];
        for (let r = 1; r < rows.length; r += 1) {
          const cols = rows[r];
          const name = (cols[idx.name] || '').trim();
          if (!name) continue;
          const rawUrl = idx.url >= 0 ? (cols[idx.url] || '').trim() : '';
          const urlCheck = validateUrl(rawUrl);
          const cleanUrl = urlCheck.valid ? urlCheck.normalized : rawUrl;
          docs.push({
            id: idx.id >= 0 && cols[idx.id] ? cols[idx.id].trim() : uid('csv'),
            number: idx.number >= 0 ? (cols[idx.number] || '').trim() : '',
            name,
            group: idx.group >= 0 && cols[idx.group] ? cols[idx.group].trim() : 'DAFTAR DOKUMEN',
            category: idx.category >= 0 && cols[idx.category] ? cols[idx.category].trim() : 'Umum',
            documentType:
              idx.type >= 0 && cols[idx.type]
                ? cols[idx.type].trim()
                : detectDocumentType(cleanUrl),
            sourceType: 'url',
            url: cleanUrl,
            localFileId: null,
            localFileName: '',
            localFileSize: 0,
            localFileType: '',
            tags: [],
            classification: 'Internal',
            notes: idx.notes >= 0 ? (cols[idx.notes] || '').trim() : '',
            status: isLocalFileUrl(cleanUrl)
              ? 'needs_migration'
              : idx.status >= 0 && ['active', 'needs_migration', 'draft', 'inactive'].includes(cols[idx.status])
                ? cols[idx.status]
                : 'active',
            isFavorite: false,
            isArchived: false,
            openCount: 0,
            createdAt: now,
            updatedAt: now,
            lastOpenedAt: '',
            order: r,
          });
        }
        if (!docs.length) {
          this.showError('Tidak ada baris dokumen yang valid pada file CSV.');
          return;
        }
        this.parsedPayload = { docs, files: [] };
        this.summaryEl.textContent = `Siap mengimpor ${docs.length} dokumen dari CSV.`;
        this.confirmBtn.disabled = false;
      }
    } catch {
      this.showError('File rusak atau tidak dapat dibaca.');
    }
  }

  async executeImport() {
    if (!this.parsedPayload) return;
    const strategy = this.strategySelect.value;

    if (strategy === 'replace_all') {
      const ok = await this.callbacks.onConfirm(
        'Konfirmasi Ganti Seluruh Data',
        'Tindakan ini akan mengganti seluruh daftar dokumen yang ada saat ini dengan data dari file import. Lanjutkan?',
        'Ya, Ganti Semua'
      );
      if (!ok) return;
    }

    // Restore attached local files if JSON backup contained them
    if (this.parsedPayload.files && this.parsedPayload.files.length > 0) {
      for (const f of this.parsedPayload.files) {
        if (f.id && f.dataUrl) {
          await saveLocalFile({
            id: f.id,
            name: f.name || 'file',
            size: f.size || 0,
            type: f.type || 'application/octet-stream',
            blob: base64ToBlob(f.dataUrl, f.type),
            updatedAt: f.updatedAt || new Date().toISOString(),
          });
        }
      }
    }

    const docsToImport = this.parsedPayload.docs;
    this.close();
    await this.callbacks.onApplyImport(docsToImport, strategy);
  }

  exportCsv(docs) {
    const headers = [
      'id',
      'No',
      'Nama Dokumen',
      'Kelompok',
      'Kategori',
      'Tipe Dokumen',
      'URL',
      'Status',
      'Klasifikasi',
      'Favorit',
      'Arsip',
      'Terakhir Diperbarui',
      'Catatan',
    ];
    const lines = [headers.map(toCsvCell).join(',')];
    for (const d of docs) {
      lines.push(
        [
          d.id,
          d.number,
          d.name,
          d.group,
          d.category,
          d.documentType,
          d.url || (d.localFileName ? `[File Lokal: ${d.localFileName}]` : ''),
          d.status,
          d.classification || 'Internal',
          d.isFavorite ? 'Ya' : 'Tidak',
          d.isArchived ? 'Ya' : 'Tidak',
          d.updatedAt,
          d.notes,
        ]
          .map(toCsvCell)
          .join(',')
      );
    }
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    this.triggerDownload(blob, `lacak-dokumen-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  async exportJsonBackup(docs, prefs) {
    const rawFiles = await getAllLocalFiles();
    const encodedFiles = [];
    for (const f of rawFiles) {
      if (f.blob) {
        const dataUrl = await blobToBase64(f.blob);
        encodedFiles.push({
          id: f.id,
          name: f.name,
          size: f.size,
          type: f.type,
          updatedAt: f.updatedAt,
          dataUrl,
        });
      }
    }

    const backup = {
      app: 'LACAK DOKUMEN',
      version: 1,
      exportedAt: new Date().toISOString(),
      preferences: prefs,
      documents: docs,
      files: encodedFiles,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    this.triggerDownload(blob, `lacak-dokumen-backup-${new Date().toISOString().slice(0, 10)}.json`);
  }

  triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
