// Only a local namespace. API authorization always uses signed initData.
// Unowned legacy data stays intact and is never uploaded to a guessed account.
export function accountKey(base, app = globalThis.Telegram?.WebApp) {
  const id = app?.initDataUnsafe?.user?.id;
  return base + ':' + (Number.isSafeInteger(id) && id > 0 ? id : 'guest');
}

export function cacheValue(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function mergeHistory(local, remote) {
  // Temporary readings have numeric timestamps. Server IDs are strings.
  return [...local.filter(item => typeof item?.id === 'number'), ...remote];
}
