import { STATUS_META } from './data.js';
import { formatDateShort } from './utils.js';

export function createInitialFilterState() {
  return {
    globalSearch: '',
    columns: {
      name: '',
      group: '',
      category: '',
      documentType: '',
      url: '',
      status: '',
      notes: '',
      dateFrom: '',
      dateTo: '',
    },
    sort: {
      key: null,
      dir: null, // 'asc' | 'desc' | null
    },
  };
}

export function clearAllFilters(filterState) {
  filterState.globalSearch = '';
  for (const key of Object.keys(filterState.columns)) {
    filterState.columns[key] = '';
  }
}

export function cycleSort(filterState, colKey) {
  if (filterState.sort.key !== colKey) {
    filterState.sort = { key: colKey, dir: 'asc' };
  } else if (filterState.sort.dir === 'asc') {
    filterState.sort = { key: colKey, dir: 'desc' };
  } else {
    filterState.sort = { key: null, dir: null };
  }
}

export function getDistinctValues(docs, field) {
  const set = new Set();
  for (const doc of docs) {
    const val = (doc[field] || '').trim();
    if (val) set.add(val);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'id'));
}

export function applyViewAndFilters(docs, viewName, filterState) {
  let scoped = docs.filter((doc) => {
    if (viewName === 'favorites') return !doc.isArchived && doc.isFavorite;
    if (viewName === 'archive') return Boolean(doc.isArchived);
    return !doc.isArchived;
  });

  const g = (filterState.globalSearch || '').trim().toLowerCase();
  const cols = filterState.columns;

  const filtered = scoped.filter((doc) => {
    if (g) {
      const haystack = [
        doc.number,
        doc.name,
        doc.group,
        doc.category,
        doc.documentType,
        doc.url,
        doc.localFileName,
        doc.notes,
        Array.isArray(doc.tags) ? doc.tags.join(' ') : '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(g)) return false;
    }

    if (cols.name && !doc.name.toLowerCase().includes(cols.name.trim().toLowerCase())) {
      return false;
    }
    if (cols.group && doc.group !== cols.group) {
      return false;
    }
    if (cols.category && doc.category !== cols.category) {
      return false;
    }
    if (cols.documentType && doc.documentType !== cols.documentType) {
      return false;
    }
    if (cols.url) {
      const sourceText = `${doc.url || ''} ${doc.localFileName || ''}`.toLowerCase();
      if (!sourceText.includes(cols.url.trim().toLowerCase())) return false;
    }
    if (cols.status && doc.status !== cols.status) {
      return false;
    }
    if (cols.notes && !(doc.notes || '').toLowerCase().includes(cols.notes.trim().toLowerCase())) {
      return false;
    }
    if (cols.dateFrom || cols.dateTo) {
      const docDate = formatDateShort(doc.updatedAt);
      if (docDate === '—') return false;
      if (cols.dateFrom && docDate < cols.dateFrom) return false;
      if (cols.dateTo && docDate > cols.dateTo) return false;
    }

    return true;
  });

  const { key, dir } = filterState.sort;
  if (!key || !dir) {
    return filtered.slice().sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  }

  const multiplier = dir === 'asc' ? 1 : -1;
  return filtered.slice().sort((a, b) => {
    const va = a[key] ?? '';
    const vb = b[key] ?? '';

    if (key === 'number') {
      return compareDocNumbers(String(va), String(vb)) * multiplier;
    }
    if (key === 'updatedAt') {
      return String(va).localeCompare(String(vb)) * multiplier;
    }
    return String(va).localeCompare(String(vb), 'id', { numeric: true, sensitivity: 'base' }) * multiplier;
  });
}

function compareDocNumbers(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' });
}

export function getActiveFilterChips(filterState) {
  const chips = [];
  if (filterState.globalSearch.trim()) {
    chips.push({ key: 'globalSearch', label: 'Pencarian', value: filterState.globalSearch.trim() });
  }
  const labels = {
    name: 'Nama',
    group: 'Kelompok',
    category: 'Kategori',
    documentType: 'Tipe',
    url: 'Link',
    status: 'Status',
    notes: 'Catatan',
    dateFrom: 'Dari Tgl',
    dateTo: 'Sampai Tgl',
  };
  for (const [key, val] of Object.entries(filterState.columns)) {
    if (val && val.trim()) {
      const displayVal = key === 'status' ? (STATUS_META[val]?.label || val) : val.trim();
      chips.push({ key, label: labels[key] || key, value: displayVal });
    }
  }
  return chips;
}
