export function uid(prefix = 'doc') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, wait = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function formatDateShort(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

export function isLocalFileUrl(url) {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  return trimmed.startsWith('file://') || /^[a-z]:[\\/]/.test(trimmed);
}

export function validateUrl(url) {
  if (!url || !url.trim()) return { valid: true, isLocal: false, normalized: '' };
  const trimmed = url.trim();
  if (isLocalFileUrl(trimmed)) {
    return { valid: true, isLocal: true, normalized: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { valid: true, isLocal: false, normalized: parsed.toString() };
    }
    return { valid: false, reason: 'Protokol URL harus http:// atau https://.' };
  } catch {
    return { valid: false, reason: 'Format URL tidak valid. Pastikan diawali https:// atau http://.' };
  }
}

export function detectDocumentType(url, fileName = '', mimeType = '') {
  const u = (url || '').toLowerCase();
  const f = (fileName || '').toLowerCase();
  const m = (mimeType || '').toLowerCase();

  if (u.includes('docs.google.com/spreadsheets')) return 'Google Sheets';
  if (u.includes('docs.google.com/presentation')) return 'Google Slides';
  if (u.includes('docs.google.com/document')) return 'Google Docs';
  if (u.includes('docs.google.com/forms')) return 'Google Forms';
  if (u.includes('sites.google.com')) return 'Google Sites';

  if (m.includes('pdf') || f.endsWith('.pdf') || u.endsWith('.pdf')) return 'PDF';
  if (m.includes('html') || f.endsWith('.html') || f.endsWith('.htm') || u.endsWith('.html')) return 'HTML Lokal';
  if (f.endsWith('.csv') || f.endsWith('.xls') || f.endsWith('.xlsx') || m.includes('csv') || m.includes('spreadsheet')) return 'Excel/CSV';
  if (f.endsWith('.doc') || f.endsWith('.docx') || m.includes('word')) return 'Word';
  if (f.endsWith('.ppt') || f.endsWith('.pptx') || m.includes('presentation')) return 'Presentasi';
  if (m.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(f || u)) return 'Gambar';

  if (u.startsWith('http://') || u.startsWith('https://')) return 'Website';
  return 'Lainnya';
}

export function buildEmbedUrl(doc) {
  const url = (doc?.url || '').trim();
  if (!url || isLocalFileUrl(url)) return null;

  // Google Sheets
  const sheetsMatch = url.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetsMatch) {
    const id = sheetsMatch[1];
    const gidMatch = url.match(/[?&#]gid=(\d+)/);
    const gidQuery = gidMatch ? `?gid=${gidMatch[1]}&widget=true&headers=false` : '?widget=true&headers=false';
    return {
      embedUrl: `https://docs.google.com/spreadsheets/d/${id}/preview${gidQuery}`,
      kind: 'google-sheets',
      note: 'Menampilkan preview Google Sheets. Jika dokumen bersifat privat atau diblokir oleh kebijakan Google Workspace, gunakan tombol Buka Dokumen Asli.',
    };
  }

  // Google Slides
  const slidesMatch = url.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (slidesMatch) {
    const id = slidesMatch[1];
    const slideMatch = url.match(/slide=id\.([a-zA-Z0-9_.-]+)/);
    const slideParam = slideMatch ? `&slide=id.${slideMatch[1]}` : '';
    return {
      embedUrl: `https://docs.google.com/presentation/d/${id}/embed?start=false&loop=false&delayms=5000${slideParam}`,
      kind: 'google-slides',
      note: 'Menampilkan preview Google Slides. Jika akses login diperlukan, gunakan tombol Buka Dokumen Asli.',
    };
  }

  // Google Docs
  const docsMatch = url.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch) {
    const id = docsMatch[1];
    return {
      embedUrl: `https://docs.google.com/document/d/${id}/preview`,
      kind: 'google-docs',
      note: 'Menampilkan preview Google Docs. Jika dibatasi izin akun, gunakan tombol Buka Dokumen Asli.',
    };
  }

  // Google Forms
  const formsMatch = url.match(/docs\.google\.com\/forms\/d\/(?:e\/)?([a-zA-Z0-9_-]+)/);
  if (formsMatch) {
    const base = url.replace(/\/edit.*$/, '/viewform');
    const sep = base.includes('?') ? '&' : '?';
    return {
      embedUrl: `${base}${sep}embedded=true`,
      kind: 'google-forms',
      note: 'Jika formulir berupa mode editor (/edit) yang dibatasi, klik Buka Dokumen Asli untuk membukanya langsung.',
    };
  }

  // Websites & Google Sites
  return {
    embedUrl: url,
    kind: 'website',
    note: 'Sebagian situs eksternal menerapkan kebijakan X-Frame-Options/CSP. Jika layar kosong atau ditolak, klik Buka Dokumen Asli.',
  };
}

export function parseDelimitedRows(text) {
  const lines = (text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const first = lines[0];
  const delimiter = first.includes('\t') ? '\t' : first.includes(';') ? ';' : ',';

  return lines.map((line) => parseCsvLine(line, delimiter));
}

export function parseCsvLine(line, delimiter = ',') {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function toCsvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Gagal membaca file biner.'));
    reader.readAsDataURL(blob);
  });
}

export function base64ToBlob(dataUrl, fallbackType = 'application/octet-stream') {
  const parts = dataUrl.split(',');
  const header = parts[0] || '';
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : fallbackType;
  const binStr = atob(parts[1] || '');
  const len = binStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function renderDocTypeMark(doc, size = 'md') {
  const t = (doc?.documentType || '').toLowerCase();
  const szClass = size === 'sm' ? 'is-sm' : '';
  let typeClass = '';
  let svg = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>';

  if (t.includes('sheet') || t.includes('excel') || t.includes('csv')) {
    typeClass = 'type-sheets';
    svg = '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/>';
  } else if (t.includes('slide') || t.includes('presentasi')) {
    typeClass = 'type-slides';
    svg = '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>';
  } else if (t.includes('doc') || t.includes('word')) {
    typeClass = 'type-docs';
    svg = '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>';
  } else if (t.includes('form')) {
    typeClass = 'type-forms';
    svg = '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>';
  } else if (t.includes('site') || t.includes('web')) {
    typeClass = 'type-sites';
    svg = '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>';
  } else if (t.includes('html') || isLocalFileUrl(doc?.url)) {
    typeClass = 'type-local';
    svg = '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>';
  } else if (t.includes('pdf')) {
    typeClass = 'type-pdf';
  }

  return `<span class="doc-type-mark ${szClass} ${typeClass}" aria-hidden="true">
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>
  </span>`;
}

