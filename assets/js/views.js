import { STATUS_META } from './data.js';
import {
  escapeHtml,
  formatDateShort,
  formatFileSize,
  isLocalFileUrl,
  renderDocTypeMark,
} from './utils.js';

export class DocumentViews {
  constructor(options) {
    this.gridEl = options.gridEl;
    this.listEl = options.listEl;
    this.scrollEl = options.scrollEl;
    this.prefs = options.prefs;
    this.callbacks = options.callbacks;
    this.rows = [];
    this.selectedIds = new Set();
    this.bound = false;
  }

  bindEvents() {
    if (this.bound) return;
    this.bound = true;

    const handleContainerClick = (e) => {
      const cb = e.target.closest('.doc-select-checkbox');
      if (cb) {
        const docId = cb.dataset.docId;
        if (cb.checked) this.selectedIds.add(docId);
        else this.selectedIds.delete(docId);
        this.syncSelectionUI();
        this.callbacks.onSelectionChange(this.selectedIds);
        return;
      }

      const actBtn = e.target.closest('[data-doc-action]');
      if (actBtn) {
        e.stopPropagation();
        this.callbacks.onAction(actBtn.dataset.docAction, actBtn.dataset.docId);
        return;
      }

      const previewTrigger = e.target.closest('[data-preview-doc]');
      if (previewTrigger) {
        this.callbacks.onAction('preview', previewTrigger.dataset.previewDoc);
      }
    };

    this.gridEl.addEventListener('click', handleContainerClick);
    this.listEl.addEventListener('click', handleContainerClick);

    // Support Ctrl+V / Cmd+V tabular paste directly in workspace
    this.scrollEl.addEventListener('paste', (e) => {
      const text = e.clipboardData?.getData('text/plain');
      if (text && (text.includes('\n') || text.includes('\t'))) {
        e.preventDefault();
        this.callbacks.onPasteTabular(text);
      }
    });
  }

  render(rows, { grouped = true } = {}) {
    this.rows = rows;
    if (this.prefs.viewMode === 'list') {
      this.gridEl.classList.add('hidden');
      this.listEl.classList.remove('hidden');
      this.renderList(rows);
    } else {
      this.listEl.classList.add('hidden');
      this.gridEl.classList.remove('hidden');
      this.renderGrid(rows, grouped);
    }
    this.syncSelectionUI();
  }

  renderGrid(rows, grouped) {
    if (!grouped) {
      this.gridEl.innerHTML = `<div class="doc-cards-grid">${rows.map((d) => this.renderCard(d)).join('')}</div>`;
      return;
    }

    const groupsMap = new Map();
    for (const doc of rows) {
      const g = doc.group || 'Lainnya';
      if (!groupsMap.has(g)) groupsMap.set(g, []);
      groupsMap.get(g).push(doc);
    }

    this.gridEl.innerHTML = Array.from(groupsMap.entries())
      .map(
        ([groupName, items]) => `
        <section class="grid-group-section">
          <div class="grid-group-header">
            <h2 class="grid-group-title">${escapeHtml(groupName)}</h2>
            <span class="grid-group-count">${items.length} dokumen</span>
          </div>
          <div class="doc-cards-grid">
            ${items.map((d) => this.renderCard(d)).join('')}
          </div>
        </section>`
      )
      .join('');
  }

  renderCard(doc) {
    const statusMeta = STATUS_META[doc.status] || { label: doc.status || 'Aktif', className: 'status-active' };
    const isLocal = isLocalFileUrl(doc.url);
    const hasWebUrl = doc.url && !isLocal;
    const isSelected = this.selectedIds.has(doc.id);
    const archAction = doc.isArchived ? 'restore' : 'archive';
    const archTitle = doc.isArchived ? 'Pulihkan dari arsip' : 'Arsipkan';

    const classif =
      this.prefs.showClassification && doc.classification
        ? `<span class="classification-label">&middot; ${escapeHtml(doc.classification)}</span>`
        : '';

    const sourceSummary =
      doc.sourceType === 'file' && doc.localFileId
        ? `File lokal (${formatFileSize(doc.localFileSize)})`
        : formatDateShort(doc.updatedAt);

    return `<article class="doc-card ${isSelected ? 'is-selected' : ''}" data-doc-id="${doc.id}">
      <div class="doc-card-top">
        <div class="doc-card-identity">
          <input class="doc-select-checkbox" type="checkbox" data-doc-id="${doc.id}" aria-label="Pilih ${escapeHtml(doc.name)}" ${isSelected ? 'checked' : ''}>
          ${renderDocTypeMark(doc, 'md')}
          ${doc.number ? `<span class="doc-card-num">#${escapeHtml(doc.number)}</span>` : ''}
        </div>
        <div class="doc-card-top-actions">
          <button class="row-act-btn ${doc.isFavorite ? 'is-fav' : ''}" type="button" data-doc-action="favorite" data-doc-id="${doc.id}" title="${doc.isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="${doc.isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </button>
          <button class="row-act-btn" type="button" data-doc-action="edit" data-doc-id="${doc.id}" title="Edit detail">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="row-act-btn" type="button" data-doc-action="duplicate" data-doc-id="${doc.id}" title="Duplikasi">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>
          <button class="row-act-btn" type="button" data-doc-action="${archAction}" data-doc-id="${doc.id}" title="${archTitle}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
          </button>
          <button class="row-act-btn is-danger" type="button" data-doc-action="delete" data-doc-id="${doc.id}" title="Hapus">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>

      <div class="doc-card-body">
        <h3 class="doc-card-title" data-preview-doc="${doc.id}" title="${escapeHtml(doc.name)}">${escapeHtml(doc.name)}</h3>
        <div class="doc-card-meta">
          <span>${escapeHtml(doc.category || 'Umum')}</span>
          <span aria-hidden="true">&middot;</span>
          <span>${escapeHtml(doc.documentType || 'Lainnya')}</span>
          <span aria-hidden="true">&middot;</span>
          <span class="tabular-nums">${escapeHtml(sourceSummary)}</span>
        </div>
        ${doc.notes ? `<p class="doc-card-notes" title="${escapeHtml(doc.notes)}">${escapeHtml(doc.notes)}</p>` : ''}
        ${isLocal ? `<div class="doc-card-migration-hint">Link masih lokal (file:///). Klik Migrasi untuk memperbarui.</div>` : ''}
      </div>

      <div class="doc-card-foot">
        <div class="doc-card-foot-left">
          <span class="status-text ${statusMeta.className}">${escapeHtml(statusMeta.label)}</span>
          ${classif}
        </div>
        <div class="doc-card-foot-actions">
          <button class="btn btn-secondary btn-xs" type="button" data-doc-action="preview" data-doc-id="${doc.id}">Preview</button>
          ${
            hasWebUrl
              ? `<a class="btn btn-primary btn-xs" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer">Buka</a>`
              : `<button class="btn btn-primary btn-xs" type="button" data-doc-action="edit" data-doc-id="${doc.id}">${isLocal ? 'Migrasi' : 'Lengkapi'}</button>`
          }
        </div>
      </div>
    </article>`;
  }

  renderList(rows) {
    this.listEl.innerHTML = rows
      .map((doc) => {
        const statusMeta = STATUS_META[doc.status] || { label: doc.status || 'Aktif', className: 'status-active' };
        const isLocal = isLocalFileUrl(doc.url);
        const hasWebUrl = doc.url && !isLocal;
        const isSelected = this.selectedIds.has(doc.id);
        const archAction = doc.isArchived ? 'restore' : 'archive';
        const archTitle = doc.isArchived ? 'Pulihkan dari arsip' : 'Arsipkan';

        const classif =
          this.prefs.showClassification && doc.classification
            ? ` · ${escapeHtml(doc.classification)}`
            : '';

        const subParts = [
          escapeHtml(doc.group || 'Tanpa Kelompok'),
          escapeHtml(doc.category || 'Umum'),
          escapeHtml(doc.documentType || 'Lainnya'),
        ];
        if (doc.sourceType === 'file' && doc.localFileName) {
          subParts.push(`File: ${escapeHtml(doc.localFileName)} (${formatFileSize(doc.localFileSize)})`);
        } else if (doc.notes) {
          subParts.push(escapeHtml(doc.notes));
        }

        return `<div class="doc-list-row ${isSelected ? 'is-selected' : ''}" data-doc-id="${doc.id}">
          <div class="doc-list-main">
            <input class="doc-select-checkbox" type="checkbox" data-doc-id="${doc.id}" aria-label="Pilih ${escapeHtml(doc.name)}" ${isSelected ? 'checked' : ''}>
            <span class="doc-list-num">${escapeHtml(doc.number || '—')}</span>
            ${renderDocTypeMark(doc, 'sm')}
            <div class="doc-list-info">
              <div class="doc-list-title-line">
                <span class="doc-list-title" data-preview-doc="${doc.id}" title="${escapeHtml(doc.name)}">${escapeHtml(doc.name)}</span>
              </div>
              <div class="doc-list-sub">${subParts.join(' · ')}</div>
            </div>
          </div>

          <div class="doc-list-right">
            <span class="status-text ${statusMeta.className}">${escapeHtml(statusMeta.label)}${classif}</span>
            <span class="doc-list-date">${formatDateShort(doc.updatedAt)}</span>
            <div class="doc-list-actions">
              <button class="btn btn-secondary btn-xs" type="button" data-doc-action="preview" data-doc-id="${doc.id}">Preview</button>
              ${
                hasWebUrl
                  ? `<a class="btn btn-primary btn-xs" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer">Buka</a>`
                  : `<button class="btn btn-primary btn-xs" type="button" data-doc-action="edit" data-doc-id="${doc.id}">${isLocal ? 'Migrasi' : 'Edit'}</button>`
              }
              <button class="row-act-btn ${doc.isFavorite ? 'is-fav' : ''}" type="button" data-doc-action="favorite" data-doc-id="${doc.id}" title="Favorit">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="${doc.isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </button>
              <button class="row-act-btn" type="button" data-doc-action="edit" data-doc-id="${doc.id}" title="Edit detail">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              <button class="row-act-btn" type="button" data-doc-action="duplicate" data-doc-id="${doc.id}" title="Duplikasi">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </button>
              <button class="row-act-btn" type="button" data-doc-action="${archAction}" data-doc-id="${doc.id}" title="${archTitle}">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5" rx="1"/><line x1="10" y1="12" x2="14" y2="12"/></svg>
              </button>
              <button class="row-act-btn is-danger" type="button" data-doc-action="delete" data-doc-id="${doc.id}" title="Hapus">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  syncSelectionUI() {
    this.gridEl.querySelectorAll('.doc-card').forEach((card) => {
      card.classList.toggle('is-selected', this.selectedIds.has(card.dataset.docId));
    });
    this.listEl.querySelectorAll('.doc-list-row').forEach((row) => {
      row.classList.toggle('is-selected', this.selectedIds.has(row.dataset.docId));
    });
  }
}
