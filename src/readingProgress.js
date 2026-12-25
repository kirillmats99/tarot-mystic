// Store only deck indices and the draft in this tab. The server supplies
// the authorized list of claims on each login. Cache entries cannot grant access.
export function readProgress(claim, deckSize, storage) {
  try {
    const data = JSON.parse((storage ?? sessionStorage).getItem(progressKey(claim)));
    const valid = (indices, size) => Array.isArray(indices)
      && new Set(indices).size === indices.length
      && indices.every(i => Number.isInteger(i) && i >= 0 && i < size);
    if (!data || !valid(data.order, deckSize) || data.order.length !== claim.spread.count ||
        !valid(data.open, data.order.length) || data.open.length >= data.order.length ||
        typeof data.question !== 'string' || data.question.length > 500) return null;
    return data;
  } catch {
    return null;
  }
}

function progressKey({ owner, claimToken }) {
  return `lunora:draw:${owner}:${claimToken}`;
}

export function storeProgress(claim, draft, storage) {
  try {
    const cache = storage ?? sessionStorage;
    if (draft) cache.setItem(progressKey(claim), JSON.stringify(draft));
    else cache.removeItem(progressKey(claim));
  } catch { /* The reservation can still be opened from the server. */ }
}

export function restoreClaim(row, owner, spreads, deckSize, storage) {
  if (!row?.claimToken || !owner || ![50, 99, 149].includes(row.tier)) return null;
  let spread = spreads.find(item => item.id === row.spreadId && item.id !== 'daily');
  if (!spread && row.spreadId?.startsWith('custom_') && Array.isArray(row.positions)
      && row.positions.length >= 2 && row.positions.length <= 10) {
    spread = { id: row.spreadId, title: row.title, positions: row.positions, count: row.positions.length };
  }
  if (!spread) return null;
  const claim = { owner, spread, tier: row.tier, claimToken: row.claimToken, paymentPayload: row.paymentPayload };
  return { ...claim, draft: readProgress(claim, deckSize, storage) };
}

export function drawOrder(size, count) {
  const indices = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, count);
}

export function todaysReading(items, now = new Date()) {
  return items.find(item => {
    if (item.spread !== 'daily' || !item.cards?.length) return false;
    const time = item.createdAt ?? (typeof item.id === 'number' ? item.id : undefined);
    return new Date(time).toDateString() === now.toDateString();
  });
}
