// The four slots at the start of the game. Each one holds one career on this
// device, and nothing in one slot is ever written from another.

export const SLOTS = 4;
const KEY = 'rockstar.saves';

function read() {
  const empty = [null, null, null, null];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return empty;
    return empty.map((_, i) => data[i] ?? null);
  } catch {
    return empty;
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage is full or private: the career still runs in memory.
  }
}

export function slotList() {
  return read();
}

export function slotAt(index) {
  return read()[index] ?? null;
}

export function writeSlot(index, payload) {
  const list = read();
  list[index] = { ...payload, savedAt: Date.now() };
  write(list);
}

export function clearSlot(index) {
  const list = read();
  list[index] = null;
  write(list);
}