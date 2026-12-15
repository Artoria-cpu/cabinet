// Only distinct, recognised symbols count. The current clue belongs to the open panel.
export function createFieldLog(validIds, storage) {
  const key = 'cabinet-c017-signs-v1';
  const valid = new Set(validIds);
  const found = new Set();
  try {
    const saved = JSON.parse(storage().getItem(key));
    if (Array.isArray(saved)) {
      for (const id of saved) if (valid.has(id)) found.add(id);
    }
  } catch { /* Storage can be unavailable for a local file or private tab. */ }
  return {
    get total() { return valid.size; },
    get count() { return found.size; },
    get complete() { return valid.size > 0 && found.size === valid.size; },
    record(id) {
      if (!valid.has(id) || found.has(id)) return false;
      found.add(id);
      try { storage().setItem(key, JSON.stringify([...found])); } catch { /* Keep playing in memory. */ }
      return true;
    }
  };
}
