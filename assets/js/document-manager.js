import { deleteLocalFile, getLocalFile, saveLocalFile } from './storage.js';
import {
  detectDocumentType,
  escapeHtml,
  formatFileSize,
  isLocalFileUrl,
  parseDelimitedRows,
  uid,
  validateUrl,
} from './utils.js';

export class DocumentManager {
  constructor(options) {
    this.modalEl = document.getElementById('doc-modal');
    this.titleEl = document.getElementById('doc-modal-title');
    this.closeBtn = document.getElementById('doc-modal-close');
    this.tabsWrap = document.getElementById('doc-modal-tabs');
    this.formEl = document.getElementById('doc-form');
    this.bulkPanelEl = document.getElementById('bulk-paste-panel');

    this.idInput = document.getElementById('doc-id');
    this.sourceTypeInput = document.getElementById('doc-source-type');
    this.nameInput = document.getElementById('doc-name');
    this.numberInput = document.getElementById('doc-number');
    this.groupInput = document.getElementById('doc-group');
    this.categoryInput = document.getElementById('doc-category');
    this.typeSelect = document.getElementById('doc-type');
    this.urlInput = document.getElementById('doc-url');
    this.urlPanel = document.getElementById('source-url-panel');
    this.filePanel = document.getElementById('source-file-panel');
    this.statusSelect = document.getElementById('doc-status');
    this.classifSelect = document.getElementById('doc-classification');
    this.tagsInput = document.getElementById('doc-tags');
    this.notesInput = document.getElementById('doc-notes');
    this.favCheckbox = document.getElementById('doc-favorite');
    this.formErrorEl = document.getElementById('doc-form-error');
    this.cancelBtn = document.getElementById('doc-form-cancel');

    // File upload controls
    this.dropzoneEl = document.getElementById('file-dropzone');
    this.fileInput = document.getElementById('doc-file-input');
    this.filePickBtn = document.getElementById('file-pick-btn');
    this.fileEmptyEl = document.getElementById('file-dropzone-empty');
    this.fileInfoEl = document.getElementById('file-selected-info');
    this.fileNameEl = document.getElementById('file-selected-name');
    this.fileMetaEl = document.getElementById('file-selected-meta');
    this.fileReplaceBtn = document.getElementById('file-replace-btn');
    this.fileRemoveBtn = document.getElementById('file-remove-btn');

    // Bulk paste controls
    this.bulkGroupInput = document.getElementById('bulk-target-group');
    this.bulkCategoryInput = document.getElementById('bulk-target-category');
    this.bulkTextarea = document.getElementById('bulk-paste-textarea');
    this.bulkSummaryEl = document.getElementById('bulk-preview-summary');
    this.bulkTableWrap = document.getElementById('bulk-preview-table-wrap');
    this.bulkTbodyEl = document.getElementById('bulk-preview-tbody');
    this.bulkCancelBtn = document.getElementById('bulk-cancel-btn');
    this.bulkConfirmBtn = document.getElementById('bulk-confirm-btn');

    // Bulk edit modal
    this.bulkEditModal = document.getElementById('bulk-edit-modal');
    this.bulkEditForm = document.getElementById('bulk-edit-form');
    this.bulkEditDesc = document.getElementById('bulk-edit-desc');
    this.bulkEditClose = document.getElementById('bulk-edit-close');
    this.bulkEditCancel = document.getElementById('bulk-edit-cancel');
    this.bulkEditGroup = document.getElementById('bulk-edit-group');
    this.bulkEditCategory = document.getElementById('bulk-edit-category');
    this.bulkEditStatus = document.getElementById('bulk-edit-status');

    // Confirm modal
    this.confirmModal = document.getElementById('confirm-modal');
    this.confirmTitleEl = document.getElementById('confirm-title');
    this.confirmMsgEl = document.getElementById('confirm-message');
    this.confirmCancelBtn = document.getElementById('confirm-cancel-btn');
    this.confirmOkBtn = document.getElementById('confirm-ok-btn');

    this.callbacks = options.callbacks;
    this.pendingFile = null;
    this.existingFileId = null;
    this.removeExistingFile = false;
    this.parsedBulkItems = [];
    this.bulkEditIds = [];
    this.confirmResolver = null;

    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener('click', () => this.closeModal());
    this.cancelBtn.addEventListener('click', () => this.closeModal());
    this.bulkCancelBtn.addEventListener('click', () => this.closeModal());
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) this.closeModal();
    });

    this.tabsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (!btn) return;
      this.switchTab(btn.dataset.tab);
    });

    this.urlInput.addEventListener('input', () => {
      const val = this.urlInput.value.trim();
      if (val) {
        this.typeSelect.value = detectDocumentType(val);
        if (isLocalFileUrl(val)) {
          this.statusSelect.value = 'needs_migration';
        } else if (this.statusSelect.value === 'needs_migration') {
          this.statusSelect.value = 'active';
        }
      }
    });

    // File upload events
    this.filePickBtn.addEventListener('click', () => this.fileInput.click());
    this.fileReplaceBtn.addEventListener('click', () => this.fileInput.click());
    this.fileRemoveBtn.addEventListener('click', () => {
      this.pendingFile = null;
      this.removeExistingFile = true;
      this.fileInput.value = '';
      this.renderFileSelectionState(null);
    });

    this.fileInput.addEventListener('change', () => {
      const file = this.fileInput.files?.[0];
      if (file) this.handlePickedFile(file);
    });

    this.dropzoneEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dropzoneEl.classList.add('is-dragover');
    });
    this.dropzoneEl.addEventListener('dragleave', () => {
      this.dropzoneEl.classList.remove('is-dragover');
    });
    this.dropzoneEl.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dropzoneEl.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) this.handlePickedFile(file);
    });

    this.formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      this.submitForm();
    });

    this.bulkTextarea.addEventListener('input', () => this.updateBulkPreview());
    this.bulkConfirmBtn.addEventListener('click', () => this.submitBulkPaste());

    // Bulk edit modal
    this.bulkEditClose.addEventListener('click', () => this.bulkEditModal.classList.add('hidden'));
    this.bulkEditCancel.addEventListener('click', () => this.bulkEditModal.classList.add('hidden'));
    this.bulkEditForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const patch = {};
      if (this.bulkEditGroup.value.trim()) patch.group = this.bulkEditGroup.value.trim();
      if (this.bulkEditCategory.value.trim()) patch.category = this.bulkEditCategory.value.trim();
      if (this.bulkEditStatus.value) patch.status = this.bulkEditStatus.value;
      this.bulkEditModal.classList.add('hidden');
      if (Object.keys(patch).length > 0) {
        this.callbacks.onBulkEditApply(this.bulkEditIds, patch);
      }
    });

    // Confirmation dialog
    this.confirmCancelBtn.addEventListener('click', () => this.resolveConfirm(false));
    this.confirmOkBtn.addEventListener('click', () => this.resolveConfirm(true));
  }

  refreshDatalists(docs) {
    const groups = Array.from(new Set(docs.map((d) => d.group).filter(Boolean))).sort();
    const cats = Array.from(new Set(docs.map((d) => d.category).filter(Boolean))).sort();
    const groupList = document.getElementById('group-datalist');
    const catList = document.getElementById('category-datalist');
    if (groupList) groupList.innerHTML = groups.map((g) => `<option value="${escapeHtml(g)}"></option>`).join('');
    if (catList) catList.innerHTML = cats.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('');
  }

  switchTab(tab) {
    this.tabsWrap.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.tab === tab);
    });

    if (tab === 'bulk') {
      this.formEl.classList.add('hidden');
      this.bulkPanelEl.classList.remove('hidden');
    } else {
      this.bulkPanelEl.classList.add('hidden');
      this.formEl.classList.remove('hidden');
      this.sourceTypeInput.value = tab;
      this.urlPanel.classList.toggle('hidden', tab !== 'url');
      this.filePanel.classList.toggle('hidden', tab !== 'file');
    }
  }

  openAdd(docs, initialTab = 'url', prefillText = '') {
    this.refreshDatalists(docs);
    this.titleEl.textContent = 'Tambah Dokumen';
    this.tabsWrap.classList.remove('hidden');
    this.formEl.reset();
    this.idInput.value = '';
    this.pendingFile = null;
    this.existingFileId = null;
    this.removeExistingFile = false;
    this.formErrorEl.classList.add('hidden');
    this.statusSelect.value = 'active';
    this.classifSelect.value = 'Internal';
    this.groupInput.value = 'DAFTAR DOKUMEN';
    this.renderFileSelectionState(null);

    this.bulkTextarea.value = prefillText;
    this.updateBulkPreview();

    this.switchTab(initialTab);
    this.modalEl.classList.remove('hidden');
    if (initialTab === 'bulk') {
      this.bulkTextarea.focus();
    } else {
      this.nameInput.focus();
    }
  }

  async openEdit(doc, docs, preferredTab = null) {
    this.refreshDatalists(docs);
    this.titleEl.textContent = `Edit Dokumen — ${doc.name}`;
    this.tabsWrap.classList.remove('hidden');
    this.formErrorEl.classList.add('hidden');

    this.idInput.value = doc.id;
    this.nameInput.value = doc.name || '';
    this.numberInput.value = doc.number || '';
    this.groupInput.value = doc.group || '';
    this.categoryInput.value = doc.category || '';
    this.typeSelect.value = doc.documentType || 'Lainnya';
    this.urlInput.value = doc.url || '';
    this.statusSelect.value = doc.status || 'active';
    this.classifSelect.value = doc.classification || 'Internal';
    this.tagsInput.value = Array.isArray(doc.tags) ? doc.tags.join(', ') : '';
    this.notesInput.value = doc.notes || '';
    this.favCheckbox.checked = Boolean(doc.isFavorite);

    this.pendingFile = null;
    this.existingFileId = doc.localFileId || null;
    this.removeExistingFile = false;

    if (doc.localFileId) {
      const fileRec = await getLocalFile(doc.localFileId);
      if (fileRec) {
        this.renderFileSelectionState({
          name: fileRec.name,
          size: fileRec.size,
          type: fileRec.type,
        });
      } else {
        this.renderFileSelectionState(null);
      }
    } else {
      this.renderFileSelectionState(null);
    }

    const tab = preferredTab || (doc.sourceType === 'file' ? 'file' : 'url');
    this.switchTab(tab);
    this.modalEl.classList.remove('hidden');
    this.nameInput.focus();
  }

  closeModal() {
    this.modalEl.classList.add('hidden');
    this.pendingFile = null;
  }

  handlePickedFile(file) {
    // Soft browser storage safety limit (~25 MB per file)
    if (file.size > 25 * 1024 * 1024) {
      this.showFormError('Ukuran file melebihi batas aman 25 MB untuk penyimpanan IndexedDB browser.');
      return;
    }
    this.formErrorEl.classList.add('hidden');
    this.pendingFile = file;
    this.removeExistingFile = false;
    this.renderFileSelectionState({ name: file.name, size: file.size, type: file.type || 'application/octet-stream' });

    if (!this.nameInput.value.trim()) {
      this.nameInput.value = file.name.replace(/\.[^.]+$/, '');
    }
    this.typeSelect.value = detectDocumentType('', file.name, file.type);
    if (this.statusSelect.value === 'needs_migration') {
      this.statusSelect.value = 'active';
    }
  }

  renderFileSelectionState(meta) {
    if (!meta) {
      this.fileEmptyEl.classList.remove('hidden');
      this.fileInfoEl.classList.add('hidden');
      return;
    }
    this.fileEmptyEl.classList.add('hidden');
    this.fileInfoEl.classList.remove('hidden');
    this.fileNameEl.textContent = meta.name;
    this.fileMetaEl.textContent = `${formatFileSize(meta.size)} · ${meta.type || 'file'}`;
  }

  showFormError(msg) {
    this.formErrorEl.textContent = msg;
    this.formErrorEl.classList.remove('hidden');
  }

  async submitForm() {
    this.formErrorEl.classList.add('hidden');
    const name = this.nameInput.value.trim();
    if (!name) {
      this.showFormError('Nama dokumen wajib diisi.');
      return;
    }

    const sourceType = this.sourceTypeInput.value === 'file' ? 'file' : 'url';
    const rawUrl = this.urlInput.value.trim();
    let localFileId = this.existingFileId;
    let localFileName = '';
    let localFileSize = 0;
    let localFileType = '';
    let finalUrl = rawUrl;
    let finalStatus = this.statusSelect.value;

    if (sourceType === 'url') {
      const check = validateUrl(rawUrl);
      if (!check.valid) {
        this.showFormError(check.reason);
        return;
      }
      finalUrl = check.normalized;
      if (check.isLocal) {
        finalStatus = 'needs_migration';
      }
      if (this.removeExistingFile && this.existingFileId) {
        await deleteLocalFile(this.existingFileId);
        localFileId = null;
      }
    } else {
      if (this.pendingFile) {
        const newFileId = this.existingFileId || uid('file');
        try {
          await saveLocalFile({
            id: newFileId,
            name: this.pendingFile.name,
            size: this.pendingFile.size,
            type: this.pendingFile.type || 'application/octet-stream',
            blob: this.pendingFile,
            updatedAt: new Date().toISOString(),
          });
        } catch {
          this.showFormError('Gagal menyimpan file ke IndexedDB. Kapasitas penyimpanan browser mungkin penuh.');
          return;
        }
        localFileId = newFileId;
        localFileName = this.pendingFile.name;
        localFileSize = this.pendingFile.size;
        localFileType = this.pendingFile.type || '';
        finalUrl = '';
      } else if (this.removeExistingFile || !this.existingFileId) {
        this.showFormError('Silakan pilih file lokal yang akan diunggah.');
        return;
      }
    }

    const tags = this.tagsInput.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      id: this.idInput.value || null,
      number: this.numberInput.value.trim(),
      name,
      group: this.groupInput.value.trim() || 'DAFTAR DOKUMEN',
      category: this.categoryInput.value.trim() || 'Umum',
      documentType: this.typeSelect.value,
      sourceType,
      url: finalUrl,
      localFileId,
      ...(localFileName ? { localFileName, localFileSize, localFileType } : {}),
      tags,
      classification: this.classifSelect.value,
      notes: this.notesInput.value.trim(),
      status: finalStatus,
      isFavorite: this.favCheckbox.checked,
    };

    if (this.removeExistingFile && sourceType === 'url') {
      payload.localFileId = null;
      payload.localFileName = '';
      payload.localFileSize = 0;
      payload.localFileType = '';
    }

    this.closeModal();
    await this.callbacks.onSaveDocument(payload);
  }

  updateBulkPreview() {
    const raw = this.bulkTextarea.value;
    const rows = parseDelimitedRows(raw);
    this.parsedBulkItems = [];

    if (!rows.length) {
      this.bulkSummaryEl.textContent = 'Tempel data di atas untuk melihat preview sebelum disimpan.';
      this.bulkTableWrap.classList.add('hidden');
      this.bulkConfirmBtn.disabled = true;
      return;
    }

    for (const cols of rows) {
      if (cols.length === 0) continue;
      let number = '';
      let name = '';
      let url = '';

      if (cols.length >= 3) {
        number = cols[0];
        name = cols[1];
        url = cols[2];
      } else if (cols.length === 2) {
        if (/^https?:\/\//i.test(cols[1]) || isLocalFileUrl(cols[1])) {
          name = cols[0];
          url = cols[1];
        } else {
          number = cols[0];
          name = cols[1];
        }
      } else {
        name = cols[0];
      }

      if (!name) continue;
      const check = validateUrl(url);
      this.parsedBulkItems.push({
        number,
        name,
        url: check.valid ? check.normalized : url,
        valid: check.valid,
        isLocal: check.isLocal,
        documentType: detectDocumentType(url),
        note: !check.valid ? check.reason : check.isLocal ? 'Perlu Migrasi' : 'Siap',
      });
    }

    if (!this.parsedBulkItems.length) {
      this.bulkSummaryEl.textContent = 'Tidak ditemukan baris dokumen yang valid.';
      this.bulkTableWrap.classList.add('hidden');
      this.bulkConfirmBtn.disabled = true;
      return;
    }

    const validCount = this.parsedBulkItems.filter((i) => i.valid).length;
    this.bulkSummaryEl.textContent = `Terdeteksi ${this.parsedBulkItems.length} baris (${validCount} valid).`;
    this.bulkTbodyEl.innerHTML = this.parsedBulkItems
      .map(
        (item) => `<tr>
          <td class="font-mono">${escapeHtml(item.number || '—')}</td>
          <td>${escapeHtml(item.name)}</td>
          <td>${escapeHtml(item.documentType)}</td>
          <td class="font-mono">${escapeHtml(item.url || '—')}</td>
          <td>${escapeHtml(item.note)}</td>
        </tr>`
      )
      .join('');
    this.bulkTableWrap.classList.remove('hidden');
    this.bulkConfirmBtn.disabled = validCount === 0;
  }

  async submitBulkPaste() {
    const validItems = this.parsedBulkItems.filter((i) => i.valid);
    if (!validItems.length) return;
    const group = this.bulkGroupInput.value.trim() || 'DAFTAR DOKUMEN';
    const category = this.bulkCategoryInput.value.trim() || 'Umum';
    this.closeModal();
    await this.callbacks.onBulkAdd(validItems, group, category);
  }

  openBulkEdit(ids, docs) {
    this.refreshDatalists(docs);
    this.bulkEditIds = ids;
    this.bulkEditDesc.textContent = `Mengubah ${ids.length} dokumen terpilih. Kosongkan kolom yang tidak ingin diubah.`;
    this.bulkEditGroup.value = '';
    this.bulkEditCategory.value = '';
    this.bulkEditStatus.value = '';
    this.bulkEditModal.classList.remove('hidden');
  }

  confirm(title, message, okLabel = 'Ya, Lanjutkan') {
    this.confirmTitleEl.textContent = title;
    this.confirmMsgEl.textContent = message;
    this.confirmOkBtn.textContent = okLabel;
    this.confirmModal.classList.remove('hidden');
    return new Promise((resolve) => {
      this.confirmResolver = resolve;
    });
  }

  resolveConfirm(value) {
    this.confirmModal.classList.add('hidden');
    if (this.confirmResolver) {
      const r = this.confirmResolver;
      this.confirmResolver = null;
      r(value);
    }
  }
}
