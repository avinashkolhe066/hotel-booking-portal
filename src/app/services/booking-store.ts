export interface SavedRef {
  reference: string;
  email: string;
}

const KEY = 'stayeasy.bookings';

export function getSavedRefs(): SavedRef[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list.filter((x) => x && typeof x.reference === 'string' && typeof x.email === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveRef(ref: SavedRef): void {
  try {
    const list = getSavedRefs().filter((x) => x.reference !== ref.reference);
    list.unshift(ref);
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    // storage unavailable (private mode etc.): the list just won't persist
  }
}

export function removeRef(reference: string): void {
  try {
    const list = getSavedRefs().filter((x) => x.reference !== reference);
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}