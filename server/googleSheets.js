const SHEETS_TIMEOUT_MS = 10000;

function getSheetOrder(orderId, order) {
  return {
    id: orderId,
    number: order.number,
    placedAt: order.placedAt,
    name: order.name,
    email: order.email,
    address: order.address,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    total: order.total,
    paymentMethod: order.paymentMethod,
    paymentReference: order.transactionId || '',
    upiTransactionId: order.upiTransactionId || '',
    paymentStatus: order.paymentStatus,
    status: order.status,
  };
}

export async function syncOrderToSheet(orderId, order) {
  const endpoint = process.env.GOOGLE_SHEETS_WEB_APP_URL;
  const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET;
  if (!endpoint || !secret) {
    throw new Error('Google Sheets sync is not configured.');
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, order: getSheetOrder(orderId, order) }),
    signal: AbortSignal.timeout(SHEETS_TIMEOUT_MS),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Google Sheets returned an invalid response.');
  }
  if (!response.ok || result?.success !== true) {
    throw new Error(typeof result?.error === 'string'
      ? result.error
      : 'Google Sheets could not save the order.');
  }

  return new Date().toISOString();
}

export async function syncAndTrackOrder(document, order) {
  const attemptedAt = new Date().toISOString();
  try {
    const syncedAt = await syncOrderToSheet(document.id, order);
    const syncFields = {
      sheetSyncStatus: 'synced',
      sheetSyncAttemptedAt: attemptedAt,
      sheetSyncedAt: syncedAt,
    };
    await document.update(syncFields);
    return { order: { id: document.id, ...order, ...syncFields }, synced: true };
  } catch (error) {
    console.error(`Google Sheets sync failed for order ${document.id}:`, error.message);
    const syncFields = {
      sheetSyncStatus: 'pending',
      sheetSyncAttemptedAt: attemptedAt,
    };
    try {
      await document.update(syncFields);
    } catch (trackingError) {
      console.error(`Could not record Sheets sync status for order ${document.id}:`, trackingError.message);
    }
    return { order: { id: document.id, ...order, ...syncFields }, synced: false };
  }
}
