import { DEFAULT_PREFS, createInitialDocuments } from './data.js';

const DB_NAME = 'lacak_dokumen_db';
const DB_VERSION = 1;
const STORE_DOCS = 'documents';
const STORE_FILES = 'files';
const STORE_ACTIVITY = 'activity';
const PREFS_KEY = 'lacak_dokumen_prefs_v2';

let dbInstance = null;
let statusListener = null;

export function onStorageStatus(cb) {
  statusListener = cb;
}

function emitStatus(state, text) {
  if (typeof statusListener === 'function') {
    statusListener(state, text);
  }
}

export function loadPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return structuredClone(DEFAULT_PREFS);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_PREFS),
      ...parsed,
      columns: Array.isArray(parsed.columns) && parsed.columns.length
        ? parsed.columns
        : structuredClone(DEFAULT_PREFS.columns),
    };
  } catch {
    return structuredClone(DEFAULT_PREFS);
  }
}

export function savePreferences(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.warn('Gagal menyimpan preferensi localStorage:', err);
  }
}

export function openDatabase() {
  if (dbInstance) return Promise.resolve(dbInstance);

  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_DOCS)) {
        const docStore = db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
        docStore.createIndex('order', 'order', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ACTIVITY)) {
        db.createObjectStore(STORE_ACTIVITY, { keyPath: 'id' });
      }
    };

    req.onsuccess = () => {
      dbInstance = req.result;
      resolve(dbInstance);
    };

    req.onerror = () => {
      emitStatus('error', 'Gagal menyimpan');
      reject(req.error || new Error('Gagal membuka IndexedDB.'));
    };
  });
}

function runTx(storeName, mode, operation) {
  return openDatabase().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        let result;
        try {
          result = operation(store, tx);
        } catch (err) {
          reject(err);
          return;
        }
        tx.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
        tx.onerror = () => reject(tx.error || new Error('Transaksi IndexedDB gagal.'));
        tx.onabort = () => reject(tx.error || new Error('Transaksi IndexedDB dibatalkan.'));
      })
  );
}

export async function getAllDocuments() {
  const docs = await runTx(STORE_DOCS, 'readonly', (store) => store.getAll());
  if (!docs || docs.length === 0) {
    const seeded = createInitialDocuments();
    await saveAllDocuments(seeded, { silent: true });
    return seeded;
  }
  return docs.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
}

export async function saveDocument(doc) {
  emitStatus('saving', 'Menyimpan...');
  try {
    await runTx(STORE_DOCS, 'readwrite', (store) => store.put(doc));
    emitStatus('saved', 'Tersimpan');
    return doc;
  } catch (err) {
    emitStatus('error', 'Gagal menyimpan');
    throw err;
  }
}

export async function saveAllDocuments(docs, { replace = false, silent = false } = {}) {
  if (!silent) emitStatus('saving', 'Menyimpan...');
  try {
    await runTx(STORE_DOCS, 'readwrite', (store) => {
      if (replace) store.clear();
      for (const doc of docs) {
        store.put(doc);
      }
    });
    if (!silent) emitStatus('saved', 'Tersimpan');
  } catch (err) {
    emitStatus('error', 'Gagal menyimpan');
    throw err;
  }
}

export async function deleteDocumentsFromDB(ids) {
  emitStatus('saving', 'Menyimpan...');
  try {
    await runTx(STORE_DOCS, 'readwrite', (store) => {
      for (const id of ids) {
        store.delete(id);
      }
    });
    emitStatus('saved', 'Tersimpan');
  } catch (err) {
    emitStatus('error', 'Gagal menyimpan');
    throw err;
  }
}

export async function saveLocalFile(fileRecord) {
  emitStatus('saving', 'Menyimpan...');
  try {
    await runTx(STORE_FILES, 'readwrite', (store) => store.put(fileRecord));
    emitStatus('saved', 'Tersimpan');
    return fileRecord;
  } catch (err) {
    emitStatus('error', 'Gagal menyimpan');
    throw err;
  }
}

export async function getLocalFile(fileId) {
  if (!fileId) return null;
  return runTx(STORE_FILES, 'readonly', (store) => store.get(fileId));
}

export async function getAllLocalFiles() {
  return runTx(STORE_FILES, 'readonly', (store) => store.getAll());
}

export async function deleteLocalFile(fileId) {
  if (!fileId) return;
  emitStatus('saving', 'Menyimpan...');
  try {
    await runTx(STORE_FILES, 'readwrite', (store) => store.delete(fileId));
    emitStatus('saved', 'Tersimpan');
  } catch (err) {
    emitStatus('error', 'Gagal menyimpan');
    throw err;
  }
}

export async function clearAllFiles() {
  return runTx(STORE_FILES, 'readwrite', (store) => store.clear());
}

export async function addActivityLog(entry) {
  try {
    const record = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    await runTx(STORE_ACTIVITY, 'readwrite', (store) => store.put(record));
  } catch {
    // Non-critical activity log failure should not block user workflow
  }
}

export async function resetToInitialSeed() {
  emitStatus('saving', 'Mereset...');
  try {
    await clearAllFiles();
    const seeded = createInitialDocuments();
    await saveAllDocuments(seeded, { replace: true, silent: true });
    emitStatus('saved', 'Tersimpan');
    return seeded;
  } catch (err) {
    emitStatus('error', 'Gagal menyimpan');
    throw err;
  }
}

export async function estimateStorageUsage() {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      return await navigator.storage.estimate();
    } catch {
      return null;
    }
  }
  return null;
}
