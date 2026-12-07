const DB_NAME = 'blockforge';
const DB_VERSION = 1;
const STORE = 'projects';
const LS_KEY = 'bf_projects_v1';

let dbPromise = null;
let fallback = false;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB недоступен')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Не удалось открыть IndexedDB'));
    req.onblocked = () => reject(new Error('Хранилище заблокировано'));
  });
  return dbPromise;
}

function tx(mode) {
  return openDB().then((db) => db.transaction(STORE, mode).objectStore(STORE));
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function lsAll() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function lsWrite(all) {
  localStorage.setItem(LS_KEY, JSON.stringify(all));
}

export async function storageReady() {
  if (fallback) return 'localstorage';
  try {
    await openDB();
    return 'indexeddb';
  } catch (err) {
    console.warn('IndexedDB unavailable, using localStorage', err);
    fallback = true;
    return 'localstorage';
  }
}

export async function listProjects() {
  if (fallback) {
    return Object.values(lsAll()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  try {
    const store = await tx('readonly');
    const all = await reqToPromise(store.getAll());
    return (all || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch (err) {
    console.warn('listProjects failed', err);
    fallback = true;
    return Object.values(lsAll()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
}

export async function saveProject(project) {
  const record = { ...project, updatedAt: Date.now() };
  if (fallback) {
    const all = lsAll();
    all[record.id] = record;
    lsWrite(all);
    return record;
  }
  try {
    const store = await tx('readwrite');
    await reqToPromise(store.put(record));
    return record;
  } catch (err) {
    console.warn('saveProject failed, switching fallback', err);
    fallback = true;
    const all = lsAll();
    all[record.id] = record;
    lsWrite(all);
    return record;
  }
}

export async function loadProject(id) {
  if (fallback) return lsAll()[id] || null;
  try {
    const store = await tx('readonly');
    return await reqToPromise(store.get(id));
  } catch (err) {
    console.warn('loadProject failed', err);
    fallback = true;
    return lsAll()[id] || null;
  }
}

export async function deleteProject(id) {
  if (fallback) {
    const all = lsAll();
    delete all[id];
    lsWrite(all);
    return;
  }
  try {
    const store = await tx('readwrite');
    await reqToPromise(store.delete(id));
  } catch (err) {
    console.warn('deleteProject failed', err);
    const all = lsAll();
    delete all[id];
    lsWrite(all);
  }
}

export function lastProjectId() {
  try { return localStorage.getItem('bf_last_project') || ''; } catch { return ''; }
}

export function setLastProjectId(id) {
  try {
    if (id) localStorage.setItem('bf_last_project', id);
    else localStorage.removeItem('bf_last_project');
  } catch { /* ignore */ }
}
