// Gestus – takes are kept on the device in IndexedDB (nothing is uploaded).
const DB = 'gestus-takes', STORE = 'takes';

function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
  });
}
export const saveTake = (take) => tx('readwrite', (s) => s.put(take));
export const getTake = (id) => tx('readonly', (s) => s.get(id));
export const deleteTake = (id) => tx('readwrite', (s) => s.delete(id));
export async function listTakes() {
  const all = (await tx('readonly', (s) => s.getAll())) || [];
  return all.sort((a, b) => b.created - a.created);
}

// the user's own character (one at a time), kept in its own database
function openChars() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('gestus-chars', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('chars', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function ctx(mode, fn) {
  const db = await openChars();
  return new Promise((res, rej) => {
    const t = db.transaction('chars', mode); const out = fn(t.objectStore('chars'));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined); t.onerror = () => rej(t.error);
  });
}
export const saveChar = (c) => ctx('readwrite', (s) => s.put({ id: 'current', ...c }));
export const getChar = () => ctx('readonly', (s) => s.get('current'));
export const deleteChar = () => ctx('readwrite', (s) => s.delete('current'));
