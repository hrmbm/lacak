import { STATUS_META } from './data.js';
import { DocumentManager } from './document-manager.js';
import { DocumentPreview } from './document-preview.js';
import {
  applyViewAndFilters,
  clearAllFilters,
  createInitialFilterState,
  getDistinctValues,
} from './filters.js';
import { ImportExportManager } from './import-export.js';
import {
  addActivityLog,
  deleteDocumentsFromDB,
  deleteLocalFile,
  estimateStorageUsage,
  getAllDocuments,
  loadPreferences,
  onStorageStatus,
  resetToInitialSeed,
  saveAllDocuments,
  saveDocument,
  savePreferences,
} from './storage.js';
import {
  debounce,
  escapeHtml,
  formatDateTime,
  formatFileSize,
  isLocalFileUrl,
  uid,
} from './utils.js';
import { DocumentViews } from './views.js';

const VIEW_TITLES = {
  overview: 'Overview',
  tracker: 'Lacak Dokumen',
  favorites: 'Favorit',
  archive: 'Arsip',
  settings: 'Pengaturan',
};

const state = {
  docs: [],
  prefs: loadPreferences(),
  currentView: 'tracker',
  filterState: createInitialFilterState(),
  undoStack: [],
  redoStack: [],
};

// Elements
const appShell = document.getElementById('app-shell');
const pageTitleEl = document.getElementById('page-title');
const globalSearchInput = document.getElementById('global-search-input');
const globalSearchClear = document.getElementById('global-search-clear');
const storageIndicatorEl = document.getElementById('storage-indicator');
const storageTextEl = document.getElementById('storage-indicator-text');

const viewOverview = document.getElementById('view-overview');
const viewTracker = document.getElementById('view-tracker');
const viewSettings = document.getElementById('view-settings');

const gridContainer = document.getElementById('grid-container');
const listContainer = document.getElementById('list-container');
const workspaceScroll = document.getElementById('workspace-scroll');
const emptyStateEl = document.getElementById('empty-state');
const resultSummaryEl = document.getElementById('result-summary');

const groupTabsEl = document.getElementById('group-tabs');
const filterCategoryEl = document.getElementById('filter-category');
const filterTypeEl = document.getElementById('filter-type');
const filterStatusEl = document.getElementById('filter-status');
const sortSelectEl = document.getElementById('sort-select');
const resetFiltersBtn = document.getElementById('reset-all-filters-btn');
const selectAllCheckbox = document.getElementById('select-all-checkbox');

const bulkActionBar = document.getElementById('bulk-action-bar');
const bulkSelectedCountEl = document.getElementById('bulk-selected-count');

const undoBtn = document.getElementById('undo-btn');
const redoBtn = document.getElementById('redo-btn');

let viewsController;
let previewController;
let docManager;
let ioManager;

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3400);
}

function applyThemeAndPrefs() {
  document.documentElement.classList.toggle('dark', state.prefs.theme === 'dark');
  appShell.classList.toggle('is-sidebar-collapsed', Boolean(state.prefs.sidebarCollapsed));

  const themeSelect = document.getElementById('setting-theme-select');
  const viewModeSelect = document.getElementById('setting-viewmode-select');
  const classifToggle = document.getElementById('setting-classification-toggle');
  if (themeSelect) themeSelect.value = state.prefs.theme;
  if (viewModeSelect) viewModeSelect.value = state.prefs.viewMode === 'list' ? 'list' : 'grid';
  if (classifToggle) classifToggle.checked = Boolean(state.prefs.showClassification);

  document.getElementById('mode-grid-btn').classList.toggle('is-active', state.prefs.viewMode !== 'list');
  document.getElementById('mode-list-btn').classList.toggle('is-active', state.prefs.viewMode === 'list');
}

function pushUndoSnapshot() {
  state.undoStack.push(structuredClone(state.docs));
  if (state.undoStack.length > 30) state.undoStack.shift();
  state.redoStack = [];
  syncUndoRedoButtons();
}

function syncUndoRedoButtons() {
  undoBtn.disabled = state.undoStack.length === 0;
  redoBtn.disabled = state.redoStack.length === 0;
}

async function performUndo() {
  if (!state.undoStack.length) return;
  state.redoStack.push(structuredClone(state.docs));
  state.docs = state.undoStack.pop();
  await saveAllDocuments(state.docs, { replace: true });
  syncUndoRedoButtons();
  refreshAllViews({ rebuildFilters: true });
  showToast('Perubahan dibatalkan (Undo).', 'info');
}

async function performRedo() {
  if (!state.redoStack.length) return;
  state.undoStack.push(structuredClone(state.docs));
  state.docs = state.redoStack.pop();
  await saveAllDocuments(state.docs, { replace: true });
  syncUndoRedoButtons();
  refreshAllViews({ rebuildFilters: true });
  showToast('Perubahan diterapkan kembali (Redo).', 'info');
}

function updateNavCounts() {
  const activeCount = state.docs.filter((d) => !d.isArchived).length;
  const favCount = state.docs.filter((d) => !d.isArchived && d.isFavorite).length;
  const archCount = state.docs.filter((d) => d.isArchived).length;
  document.getElementById('nav-count-tracker').textContent = String(activeCount);
  document.getElementById('nav-count-favorites').textContent = String(favCount);
  document.getElementById('nav-count-archive').textContent = String(archCount);
}

function getScopedBaseDocs() {
  return state.docs.filter((doc) => {
    if (state.currentView === 'favorites') return !doc.isArchived && doc.isFavorite;
    if (state.currentView === 'archive') return Boolean(doc.isArchived);
    return !doc.isArchived;
  });
}

function renderFilterControls() {
  const scoped = getScopedBaseDocs();

  // Group tabs
  const groupCounts = new Map();
  for (const d of scoped) {
    const g = d.group || 'Lainnya';
    groupCounts.set(g, (groupCounts.get(g) || 0) + 1);
  }
  const activeGroup = state.filterState.columns.group;
  const tabsHtml = [
    `<button class="group-tab-btn ${!activeGroup ? 'is-active' : ''}" type="button" data-group-tab="">
      <span>Semua</span>
      <span class="group-tab-count">${scoped.length}</span>
    </button>`,
    ...Array.from(groupCounts.entries()).map(
      ([g, count]) => `<button class="group-tab-btn ${activeGroup === g ? 'is-active' : ''}" type="button" data-group-tab="${escapeHtml(g)}">
        <span>${escapeHtml(g)}</span>
        <span class="group-tab-count">${count}</span>
      </button>`
    ),
  ].join('');
  groupTabsEl.innerHTML = tabsHtml;

  // Category & Type dropdown options
  const cats = getDistinctValues(scoped, 'category');
  const types = getDistinctValues(scoped, 'documentType');

  filterCategoryEl.innerHTML = `<option value="">Semua Kategori</option>${cats
    .map((c) => `<option value="${escapeHtml(c)}" ${state.filterState.columns.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`)
    .join('')}`;

  filterTypeEl.innerHTML = `<option value="">Semua Tipe</option>${types
    .map((t) => `<option value="${escapeHtml(t)}" ${state.filterState.columns.documentType === t ? 'selected' : ''}>${escapeHtml(t)}</option>`)
    .join('')}`;

  filterStatusEl.value = state.filterState.columns.status || '';
}

function hasActiveFilters() {
  const c = state.filterState.columns;
  return Boolean(
    state.filterState.globalSearch.trim() ||
      c.group ||
      c.category ||
      c.documentType ||
      c.status ||
      state.filterState.sort.key
  );
}

function switchView(viewName) {
  state.currentView = viewName;
  appShell.classList.remove('is-mobile-nav-open');

  document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === viewName);
  });

  pageTitleEl.textContent = VIEW_TITLES[viewName] || 'Lacak Dokumen';

  viewOverview.classList.toggle('hidden', viewName !== 'overview');
  viewSettings.classList.toggle('hidden', viewName !== 'settings');
  const isWorkspace = viewName === 'tracker' || viewName === 'favorites' || viewName === 'archive';
  viewTracker.classList.toggle('hidden', !isWorkspace);

  if (viewName === 'overview') {
    renderOverview();
  } else if (viewName === 'settings') {
    renderStorageStats();
  } else {
    viewsController.selectedIds.clear();
    syncBulkActionBar();
    refreshWorkspace({ rebuildFilters: true });
  }
}

function refreshAllViews({ rebuildFilters = false } = {}) {
  updateNavCounts();
  if (state.currentView === 'overview') {
    renderOverview();
  } else if (state.currentView === 'settings') {
    renderStorageStats();
  } else {
    refreshWorkspace({ rebuildFilters });
  }
}

function refreshWorkspace({ rebuildFilters = false } = {}) {
  if (rebuildFilters) {
    renderFilterControls();
  }

  const rows = applyViewAndFilters(state.docs, state.currentView, state.filterState);
  const totalInScope = getScopedBaseDocs().length;

  resultSummaryEl.textContent =
    rows.length === totalInScope
      ? `${rows.length} dokumen`
      : `${rows.length} dari ${totalInScope} dokumen`;

  resetFiltersBtn.classList.toggle('hidden', !hasActiveFilters());

  selectAllCheckbox.checked = rows.length > 0 && rows.every((r) => viewsController.selectedIds.has(r.id));

  const isEmpty = rows.length === 0;
  emptyStateEl.classList.toggle('hidden', !isEmpty);

  if (isEmpty) {
    gridContainer.classList.add('hidden');
    listContainer.classList.add('hidden');
    const titleEl = document.getElementById('empty-state-title');
    const descEl = document.getElementById('empty-state-desc');
    if (totalInScope === 0 && state.currentView === 'favorites') {
      titleEl.textContent = 'Belum ada dokumen favorit';
      descEl.textContent = 'Tandai dokumen penting dengan ikon bintang agar mudah diakses di menu Favorit.';
    } else if (totalInScope === 0 && state.currentView === 'archive') {
      titleEl.textContent = 'Arsip kosong';
      descEl.textContent = 'Dokumen yang diarsipkan akan tampil di sini dan dapat dipulihkan kapan saja.';
    } else {
      titleEl.textContent = 'Tidak ada dokumen yang cocok';
      descEl.textContent = 'Ubah kata kunci pencarian atau reset filter untuk melihat dokumen.';
    }
  } else {
    const grouped = !state.filterState.sort.key && !state.filterState.columns.group;
    viewsController.render(rows, { grouped });
  }

  syncBulkActionBar();
}

function renderOverview() {
  const activeDocs = state.docs.filter((d) => !d.isArchived);
  const groupsMap = new Map();
  for (const d of activeDocs) {
    const g = d.group || 'Lainnya';
    groupsMap.set(g, (groupsMap.get(g) || 0) + 1);
  }
  const favDocs = activeDocs.filter((d) => d.isFavorite);
  const attentionDocs = activeDocs.filter(
    (d) => d.status === 'needs_migration' || isLocalFileUrl(d.url) || (!d.url && !d.localFileId)
  );
  const latestUpdatedDoc = activeDocs
    .slice()
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];

  const kpiEl = document.getElementById('overview-kpi-strip');
  kpiEl.innerHTML = `
    <div class="kpi-cell">
      <div class="kpi-label">Total Dokumen Aktif</div>
      <div class="kpi-value">${activeDocs.length}</div>
      <div class="kpi-sub">${state.docs.filter((d) => d.isArchived).length} di arsip</div>
    </div>
    <div class="kpi-cell">
      <div class="kpi-label">Kelompok Dokumen</div>
      <div class="kpi-value">${groupsMap.size}</div>
      <div class="kpi-sub">Terstruktur</div>
    </div>
    <div class="kpi-cell">
      <div class="kpi-label">Dokumen Favorit</div>
      <div class="kpi-value">${favDocs.length}</div>
      <div class="kpi-sub">Akses cepat</div>
    </div>
    <div class="kpi-cell">
      <div class="kpi-label">Perlu Migrasi / Tanpa URL</div>
      <div class="kpi-value" style="${attentionDocs.length ? 'color:var(--status-warning);' : ''}">${attentionDocs.length}</div>
      <div class="kpi-sub">Butuh tindakan</div>
    </div>
    <div class="kpi-cell">
      <div class="kpi-label">Pembaruan Terakhir</div>
      <div class="kpi-value is-sm">${latestUpdatedDoc ? escapeHtml(latestUpdatedDoc.name) : '—'}</div>
      <div class="kpi-sub">${latestUpdatedDoc ? formatDateTime(latestUpdatedDoc.updatedAt) : '—'}</div>
    </div>
  `;

  document.getElementById('overview-attention-count').textContent = `${attentionDocs.length} item`;
  document.getElementById('overview-attention-list').innerHTML = attentionDocs.length
    ? attentionDocs
        .map(
          (d) => `<div class="panel-row">
            <div class="panel-row-main">
              <div class="panel-row-title">${d.number ? `${escapeHtml(d.number)}. ` : ''}${escapeHtml(d.name)}</div>
              <div class="panel-row-sub">${escapeHtml(d.group)} &middot; ${isLocalFileUrl(d.url) ? 'Link lokal (file:///)' : 'Belum ada tautan'}</div>
            </div>
            <div class="panel-row-actions">
              <button class="btn btn-primary btn-xs" type="button" data-ov-action="migrate" data-doc-id="${d.id}">Migrasi / Upload</button>
            </div>
          </div>`
        )
        .join('')
    : '<div class="panel-empty">Semua dokumen aktif sudah memiliki tautan web atau file lokal yang valid.</div>';

  document.getElementById('overview-quick-count').textContent = `${favDocs.length} item`;
  document.getElementById('overview-quick-list').innerHTML = favDocs.length
    ? favDocs
        .slice(0, 6)
        .map(
          (d) => `<div class="panel-row">
            <div class="panel-row-main">
              <div class="panel-row-title">${d.number ? `${escapeHtml(d.number)}. ` : ''}${escapeHtml(d.name)}</div>
              <div class="panel-row-sub">${escapeHtml(d.group)} &middot; ${escapeHtml(d.documentType)}</div>
            </div>
            <div class="panel-row-actions">
              <button class="btn btn-secondary btn-xs" type="button" data-ov-action="preview" data-doc-id="${d.id}">Preview</button>
            </div>
          </div>`
        )
        .join('')
    : '<div class="panel-empty">Belum ada dokumen favorit. Klik ikon bintang pada dokumen untuk akses cepat.</div>';

  const recentUpdated = activeDocs
    .slice()
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .slice(0, 5);
  document.getElementById('overview-updated-list').innerHTML = recentUpdated
    .map(
      (d) => `<div class="panel-row">
        <div class="panel-row-main">
          <div class="panel-row-title">${escapeHtml(d.name)}</div>
          <div class="panel-row-sub">${escapeHtml(d.group)} &middot; ${formatDateTime(d.updatedAt)}</div>
        </div>
        <div class="panel-row-actions">
          <button class="btn btn-secondary btn-xs" type="button" data-ov-action="preview" data-doc-id="${d.id}">Preview</button>
        </div>
      </div>`
    )
    .join('');

  const accessed = activeDocs
    .filter((d) => (d.openCount || 0) > 0 || d.lastOpenedAt)
    .sort((a, b) => (b.openCount || 0) - (a.openCount || 0) || String(b.lastOpenedAt).localeCompare(String(a.lastOpenedAt)))
    .slice(0, 5);
  document.getElementById('overview-frequent-list').innerHTML = accessed.length
    ? accessed
        .map(
          (d) => `<div class="panel-row">
            <div class="panel-row-main">
              <div class="panel-row-title">${escapeHtml(d.name)}</div>
              <div class="panel-row-sub">Dibuka ${d.openCount || 1}x &middot; ${formatDateTime(d.lastOpenedAt)}</div>
            </div>
            <div class="panel-row-actions">
              <button class="btn btn-secondary btn-xs" type="button" data-ov-action="preview" data-doc-id="${d.id}">Preview</button>
            </div>
          </div>`
        )
        .join('')
    : '<div class="panel-empty">Belum ada riwayat pembukaan dokumen di sesi browser ini.</div>';

  document.getElementById('overview-groups-count').textContent = `${groupsMap.size} kelompok`;
  document.getElementById('overview-groups-list').innerHTML = Array.from(groupsMap.entries())
    .map(
      ([groupName, count]) => `<button class="group-summary-item" type="button" data-ov-group="${escapeHtml(groupName)}">
        <span class="group-summary-name">${escapeHtml(groupName)}</span>
        <span class="group-summary-count">${count}</span>
      </button>`
    )
    .join('');
}

async function renderStorageStats() {
  const el = document.getElementById('settings-storage-stats');
  const est = await estimateStorageUsage();
  const localFileDocs = state.docs.filter((d) => d.sourceType === 'file' && d.localFileId).length;
  if (est && typeof est.usage === 'number') {
    el.textContent = `Total ${state.docs.length} dokumen (${localFileDocs} file lokal tersimpan). Penggunaan kuota browser: ${formatFileSize(est.usage)} dari ${formatFileSize(est.quota)}.`;
  } else {
    el.textContent = `Total ${state.docs.length} dokumen (${localFileDocs} file lokal tersimpan di IndexedDB).`;
  }
}

function syncBulkActionBar() {
  const count = viewsController.selectedIds.size;
  bulkActionBar.classList.toggle('hidden', count === 0);
  bulkSelectedCountEl.textContent = `${count} dipilih`;

  const isArchiveView = state.currentView === 'archive';
  document.getElementById('bulk-archive-btn').classList.toggle('hidden', isArchiveView);
  document.getElementById('bulk-restore-btn').classList.toggle('hidden', !isArchiveView);
}

async function handleDocumentAction(action, docId) {
  const doc = state.docs.find((d) => d.id === docId);
  if (!doc) return;

  if (action === 'preview') {
    previewController.open(doc, state.docs);
  } else if (action === 'edit') {
    await docManager.openEdit(doc, state.docs, isLocalFileUrl(doc.url) ? 'file' : null);
  } else if (action === 'favorite') {
    pushUndoSnapshot();
    doc.isFavorite = !doc.isFavorite;
    doc.updatedAt = new Date().toISOString();
    await saveDocument(doc);
    refreshAllViews();
    showToast(doc.isFavorite ? 'Ditambahkan ke Favorit.' : 'Dihapus dari Favorit.', 'success');
  } else if (action === 'duplicate') {
    pushUndoSnapshot();
    const now = new Date().toISOString();
    const copy = {
      ...structuredClone(doc),
      id: uid('doc'),
      name: `${doc.name} (Salinan)`,
      localFileId: null,
      localFileName: '',
      localFileSize: 0,
      sourceType: doc.sourceType === 'file' ? 'url' : doc.sourceType,
      createdAt: now,
      updatedAt: now,
      openCount: 0,
      lastOpenedAt: '',
      order: (doc.order ?? state.docs.length) + 0.5,
    };
    const idx = state.docs.findIndex((d) => d.id === docId);
    state.docs.splice(idx + 1, 0, copy);
    renumberOrder();
    await saveAllDocuments(state.docs);
    refreshAllViews({ rebuildFilters: true });
    showToast('Dokumen berhasil diduplikasi.', 'success');
  } else if (action === 'archive' || action === 'restore') {
    pushUndoSnapshot();
    doc.isArchived = action === 'archive';
    doc.updatedAt = new Date().toISOString();
    await saveDocument(doc);
    refreshAllViews({ rebuildFilters: true });
    showToast(doc.isArchived ? 'Dokumen dipindahkan ke Arsip.' : 'Dokumen dipulihkan dari Arsip.', 'success');
  } else if (action === 'delete') {
    const ok = await docManager.confirm(
      'Hapus Dokumen',
      `Apakah Anda yakin ingin menghapus "${doc.name}" secara permanen?`,
      'Ya, Hapus'
    );
    if (!ok) return;
    pushUndoSnapshot();
    if (doc.localFileId) await deleteLocalFile(doc.localFileId);
    state.docs = state.docs.filter((d) => d.id !== docId);
    await deleteDocumentsFromDB([docId]);
    viewsController.selectedIds.delete(docId);
    refreshAllViews({ rebuildFilters: true });
    showToast('Dokumen dihapus.', 'success');
  }
}

function renumberOrder() {
  state.docs.forEach((d, idx) => {
    d.order = idx + 1;
  });
}

async function init() {
  if (state.prefs.viewMode !== 'grid' && state.prefs.viewMode !== 'list') {
    state.prefs.viewMode = 'grid';
  }
  applyThemeAndPrefs();

  onStorageStatus((mode, text) => {
    storageIndicatorEl.classList.toggle('is-saving', mode === 'saving');
    storageIndicatorEl.classList.toggle('is-error', mode === 'error');
    storageTextEl.textContent = text;
  });

  try {
    state.docs = await getAllDocuments();
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat IndexedDB. Pastikan browser mengizinkan penyimpanan lokal.', 'error');
  }

  viewsController = new DocumentViews({
    gridEl: gridContainer,
    listEl: listContainer,
    scrollEl: workspaceScroll,
    prefs: state.prefs,
    callbacks: {
      onSelectionChange: () => {
        const rows = applyViewAndFilters(state.docs, state.currentView, state.filterState);
        selectAllCheckbox.checked = rows.length > 0 && rows.every((r) => viewsController.selectedIds.has(r.id));
        syncBulkActionBar();
      },
      onAction: (action, docId) => handleDocumentAction(action, docId),
      onPasteTabular: (tsvText) => docManager.openAdd(state.docs, 'bulk', tsvText),
    },
  });
  viewsController.bindEvents();

  previewController = new DocumentPreview({
    callbacks: {
      onEdit: (doc, tab) => docManager.openEdit(doc, state.docs, tab),
      onDocumentOpened: async (docId) => {
        const doc = state.docs.find((d) => d.id === docId);
        if (!doc) return;
        doc.openCount = (doc.openCount || 0) + 1;
        doc.lastOpenedAt = new Date().toISOString();
        await saveDocument(doc);
        await addActivityLog({ action: 'open', docId: doc.id, docName: doc.name });
      },
    },
  });

  docManager = new DocumentManager({
    callbacks: {
      onSaveDocument: async (payload) => {
        pushUndoSnapshot();
        const now = new Date().toISOString();
        if (payload.id) {
          const existing = state.docs.find((d) => d.id === payload.id);
          if (existing) {
            Object.assign(existing, payload, { updatedAt: now });
            await saveDocument(existing);
            showToast('Perubahan dokumen tersimpan.', 'success');
          }
        } else {
          const newDoc = {
            ...payload,
            id: uid('doc'),
            isArchived: false,
            openCount: 0,
            createdAt: now,
            updatedAt: now,
            lastOpenedAt: '',
            order: state.docs.length + 1,
          };
          state.docs.push(newDoc);
          await saveDocument(newDoc);
          showToast('Dokumen baru ditambahkan.', 'success');
        }
        refreshAllViews({ rebuildFilters: true });
      },
      onBulkAdd: async (items, group, category) => {
        pushUndoSnapshot();
        const now = new Date().toISOString();
        let nextOrder = state.docs.length + 1;
        const created = items.map((item) => ({
          id: uid('doc'),
          number: item.number || '',
          name: item.name,
          group,
          category,
          documentType: item.documentType || 'Lainnya',
          sourceType: 'url',
          url: item.url || '',
          localFileId: null,
          localFileName: '',
          localFileSize: 0,
          localFileType: '',
          tags: [],
          classification: 'Internal',
          notes: '',
          status: item.isLocal ? 'needs_migration' : 'active',
          isFavorite: false,
          isArchived: false,
          openCount: 0,
          createdAt: now,
          updatedAt: now,
          lastOpenedAt: '',
          order: nextOrder++,
        }));
        state.docs.push(...created);
        await saveAllDocuments(created);
        refreshAllViews({ rebuildFilters: true });
        showToast(`${created.length} dokumen berhasil ditambahkan.`, 'success');
      },
      onBulkEditApply: async (ids, patch) => {
        pushUndoSnapshot();
        const now = new Date().toISOString();
        const updated = [];
        for (const id of ids) {
          const doc = state.docs.find((d) => d.id === id);
          if (doc) {
            Object.assign(doc, patch, { updatedAt: now });
            updated.push(doc);
          }
        }
        await saveAllDocuments(updated);
        refreshAllViews({ rebuildFilters: true });
        showToast(`${updated.length} dokumen diperbarui.`, 'success');
      },
    },
  });

  ioManager = new ImportExportManager({
    callbacks: {
      onConfirm: (title, msg, okLabel) => docManager.confirm(title, msg, okLabel),
      onApplyImport: async (incomingDocs, strategy) => {
        pushUndoSnapshot();
        const existingMap = new Map(state.docs.map((d) => [d.id, d]));

        if (strategy === 'replace_all') {
          state.docs = incomingDocs.map((d, i) => ({ ...d, order: i + 1 }));
          await saveAllDocuments(state.docs, { replace: true });
        } else {
          for (const item of incomingDocs) {
            const hasConflict = existingMap.has(item.id);
            if (!hasConflict) {
              state.docs.push(item);
              existingMap.set(item.id, item);
            } else if (strategy === 'merge_overwrite') {
              const idx = state.docs.findIndex((d) => d.id === item.id);
              state.docs[idx] = { ...state.docs[idx], ...item };
            } else if (strategy === 'merge_new_id') {
              state.docs.push({ ...item, id: uid('imp') });
            }
          }
          renumberOrder();
          await saveAllDocuments(state.docs, { replace: true });
        }

        refreshAllViews({ rebuildFilters: true });
        showToast(`Import selesai (${incomingDocs.length} baris diproses).`, 'success');
      },
    },
  });

  bindGlobalEvents();
  updateNavCounts();
  switchView('tracker');
}

function bindGlobalEvents() {
  document.querySelectorAll('.sidebar-nav .nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.getElementById('brand-home-link').addEventListener('click', (e) => {
    e.preventDefault();
    switchView('tracker');
  });
  document.getElementById('overview-goto-tracker').addEventListener('click', () => switchView('tracker'));

  document.getElementById('sidebar-collapse-btn').addEventListener('click', () => {
    state.prefs.sidebarCollapsed = !state.prefs.sidebarCollapsed;
    savePreferences(state.prefs);
    applyThemeAndPrefs();
  });
  document.getElementById('mobile-menu-btn').addEventListener('click', () => {
    appShell.classList.toggle('is-mobile-nav-open');
  });
  document.getElementById('sidebar-backdrop').addEventListener('click', () => {
    appShell.classList.remove('is-mobile-nav-open');
  });

  document.getElementById('theme-toggle-btn').addEventListener('click', () => {
    state.prefs.theme = state.prefs.theme === 'dark' ? 'light' : 'dark';
    savePreferences(state.prefs);
    applyThemeAndPrefs();
  });

  // Settings
  document.getElementById('setting-theme-select').addEventListener('change', (e) => {
    state.prefs.theme = e.target.value;
    savePreferences(state.prefs);
    applyThemeAndPrefs();
  });
  document.getElementById('setting-viewmode-select').addEventListener('change', (e) => {
    state.prefs.viewMode = e.target.value;
    savePreferences(state.prefs);
    applyThemeAndPrefs();
  });
  document.getElementById('setting-classification-toggle').addEventListener('change', (e) => {
    state.prefs.showClassification = e.target.checked;
    savePreferences(state.prefs);
    refreshAllViews();
  });

  document.getElementById('reset-seed-btn').addEventListener('click', async () => {
    const ok = await docManager.confirm(
      'Reset ke Data Awal',
      'Seluruh perubahan lokal dan file yang diunggah di browser ini akan dihapus dan dikembalikan ke 39 dokumen awal dari Sheet1.html. Lanjutkan?',
      'Ya, Reset Data'
    );
    if (!ok) return;
    state.undoStack = [];
    state.redoStack = [];
    syncUndoRedoButtons();
    state.docs = await resetToInitialSeed();
    refreshAllViews({ rebuildFilters: true });
    showToast('Database lokal dikembalikan ke data awal.', 'success');
  });

  // Global search
  const onGlobalSearch = debounce(() => {
    state.filterState.globalSearch = globalSearchInput.value;
    globalSearchClear.classList.toggle('hidden', !globalSearchInput.value);
    if (state.currentView === 'overview' || state.currentView === 'settings') {
      switchView('tracker');
    } else {
      refreshWorkspace({ rebuildFilters: false });
    }
  }, 120);

  globalSearchInput.addEventListener('input', onGlobalSearch);
  globalSearchClear.addEventListener('click', () => {
    globalSearchInput.value = '';
    globalSearchClear.classList.add('hidden');
    state.filterState.globalSearch = '';
    refreshWorkspace({ rebuildFilters: false });
  });

  // Group tabs & filter selects
  groupTabsEl.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-group-tab]');
    if (!tab) return;
    state.filterState.columns.group = tab.dataset.groupTab;
    refreshWorkspace({ rebuildFilters: true });
  });

  filterCategoryEl.addEventListener('change', () => {
    state.filterState.columns.category = filterCategoryEl.value;
    refreshWorkspace({ rebuildFilters: false });
  });
  filterTypeEl.addEventListener('change', () => {
    state.filterState.columns.documentType = filterTypeEl.value;
    refreshWorkspace({ rebuildFilters: false });
  });
  filterStatusEl.addEventListener('change', () => {
    state.filterState.columns.status = filterStatusEl.value;
    refreshWorkspace({ rebuildFilters: false });
  });
  sortSelectEl.addEventListener('change', () => {
    const val = sortSelectEl.value;
    if (val === 'default') {
      state.filterState.sort = { key: null, dir: null };
    } else {
      const [key, dir] = val.split('-');
      state.filterState.sort = { key, dir };
    }
    refreshWorkspace({ rebuildFilters: false });
  });

  const resetAll = () => {
    clearAllFilters(state.filterState);
    state.filterState.sort = { key: null, dir: null };
    sortSelectEl.value = 'default';
    globalSearchInput.value = '';
    globalSearchClear.classList.add('hidden');
    refreshWorkspace({ rebuildFilters: true });
  };
  resetFiltersBtn.addEventListener('click', resetAll);
  document.getElementById('empty-reset-btn').addEventListener('click', resetAll);

  // Select all checkbox
  selectAllCheckbox.addEventListener('change', () => {
    const rows = applyViewAndFilters(state.docs, state.currentView, state.filterState);
    if (selectAllCheckbox.checked) {
      rows.forEach((r) => viewsController.selectedIds.add(r.id));
    } else {
      viewsController.selectedIds.clear();
    }
    refreshWorkspace({ rebuildFilters: false });
  });

  // View mode switcher (Grid default vs List)
  document.getElementById('mode-grid-btn').addEventListener('click', () => {
    state.prefs.viewMode = 'grid';
    savePreferences(state.prefs);
    applyThemeAndPrefs();
    refreshWorkspace({ rebuildFilters: false });
  });
  document.getElementById('mode-list-btn').addEventListener('click', () => {
    state.prefs.viewMode = 'list';
    savePreferences(state.prefs);
    applyThemeAndPrefs();
    refreshWorkspace({ rebuildFilters: false });
  });

  // Add & Paste
  document.getElementById('add-doc-btn').addEventListener('click', () => docManager.openAdd(state.docs, 'url'));
  document.getElementById('empty-add-btn').addEventListener('click', () => docManager.openAdd(state.docs, 'url'));
  document.getElementById('bulk-paste-open-btn').addEventListener('click', () => docManager.openAdd(state.docs, 'bulk'));

  // Undo / Redo
  undoBtn.addEventListener('click', performUndo);
  redoBtn.addEventListener('click', performRedo);

  // Bulk bar
  document.getElementById('bulk-clear-btn').addEventListener('click', () => {
    viewsController.selectedIds.clear();
    refreshWorkspace({ rebuildFilters: false });
  });

  bulkActionBar.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-bulk-action]');
    if (!btn) return;
    const action = btn.dataset.bulkAction;
    const ids = Array.from(viewsController.selectedIds);
    if (!ids.length) return;

    if (action === 'edit') {
      docManager.openBulkEdit(ids, state.docs);
    } else if (action === 'favorite') {
      pushUndoSnapshot();
      const now = new Date().toISOString();
      const updated = state.docs.filter((d) => ids.includes(d.id)).map((d) => ({ ...d, isFavorite: true, updatedAt: now }));
      updated.forEach((u) => {
        const idx = state.docs.findIndex((d) => d.id === u.id);
        state.docs[idx] = u;
      });
      await saveAllDocuments(updated);
      refreshAllViews();
      showToast(`${updated.length} dokumen ditambahkan ke Favorit.`, 'success');
    } else if (action === 'archive' || action === 'restore') {
      pushUndoSnapshot();
      const now = new Date().toISOString();
      const archiveFlag = action === 'archive';
      const updated = state.docs
        .filter((d) => ids.includes(d.id))
        .map((d) => ({ ...d, isArchived: archiveFlag, updatedAt: now }));
      updated.forEach((u) => {
        const idx = state.docs.findIndex((d) => d.id === u.id);
        state.docs[idx] = u;
      });
      await saveAllDocuments(updated);
      viewsController.selectedIds.clear();
      refreshAllViews({ rebuildFilters: true });
      showToast(`${updated.length} dokumen ${archiveFlag ? 'diarsipkan' : 'dipulihkan'}.`, 'success');
    } else if (action === 'delete') {
      const ok = await docManager.confirm(
        'Hapus Dokumen Terpilih',
        `Hapus permanen ${ids.length} dokumen yang dipilih?`,
        'Ya, Hapus Semua'
      );
      if (!ok) return;
      pushUndoSnapshot();
      for (const id of ids) {
        const doc = state.docs.find((d) => d.id === id);
        if (doc?.localFileId) await deleteLocalFile(doc.localFileId);
      }
      state.docs = state.docs.filter((d) => !ids.includes(d.id));
      await deleteDocumentsFromDB(ids);
      viewsController.selectedIds.clear();
      refreshAllViews({ rebuildFilters: true });
      showToast(`${ids.length} dokumen dihapus.`, 'success');
    }
  });

  // Export/Import popover
  const expBtn = document.getElementById('export-menu-btn');
  const expPopover = document.getElementById('export-popover');

  expBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    expPopover.classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    if (!expPopover.contains(e.target) && e.target !== expBtn) expPopover.classList.add('hidden');
  });

  document.addEventListener('click', async (e) => {
    const ioBtn = e.target.closest('[data-io-action]');
    if (!ioBtn) return;
    expPopover.classList.add('hidden');
    const action = ioBtn.dataset.ioAction;

    if (action === 'export-csv') {
      const rows =
        state.currentView === 'tracker' || state.currentView === 'favorites' || state.currentView === 'archive'
          ? applyViewAndFilters(state.docs, state.currentView, state.filterState)
          : state.docs;
      ioManager.exportCsv(rows);
      showToast(`Export CSV berhasil (${rows.length} dokumen).`, 'success');
    } else if (action === 'export-json') {
      await ioManager.exportJsonBackup(state.docs, state.prefs);
      showToast('Backup lengkap JSON berhasil diunduh.', 'success');
    } else if (action === 'import-csv') {
      ioManager.open('csv');
    } else if (action === 'import-json') {
      ioManager.open('json');
    }
  });

  // Overview interactions
  viewOverview.addEventListener('click', (e) => {
    const actBtn = e.target.closest('[data-ov-action]');
    if (actBtn) {
      const doc = state.docs.find((d) => d.id === actBtn.dataset.docId);
      if (!doc) return;
      if (actBtn.dataset.ovAction === 'migrate') {
        docManager.openEdit(doc, state.docs, 'file');
      } else {
        previewController.open(doc, state.docs);
      }
      return;
    }
    const groupBtn = e.target.closest('[data-ov-group]');
    if (groupBtn) {
      clearAllFilters(state.filterState);
      state.filterState.columns.group = groupBtn.dataset.ovGroup;
      switchView('tracker');
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const isMeta = e.ctrlKey || e.metaKey;
    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

    if (isMeta && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      globalSearchInput.focus();
      globalSearchInput.select();
      return;
    }

    if (!isTyping && e.key === '/') {
      e.preventDefault();
      globalSearchInput.focus();
      return;
    }

    if (!isTyping && isMeta && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      performUndo();
      return;
    }

    if (!isTyping && ((isMeta && e.key.toLowerCase() === 'y') || (isMeta && e.shiftKey && e.key.toLowerCase() === 'z'))) {
      e.preventDefault();
      performRedo();
    }
  });
}

init();
