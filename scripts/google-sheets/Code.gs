const ORDER_HEADERS = [
  'index',
  'Order ID',
  'Order Number',
  'Order Date',
  'Customer Name',
  'Customer Email',
  'Delivery Address',
  'Items',
  'Subtotal',
  'Discount',
  'Total',
  'Payment Method',
  'UPI Payment Reference',
  'UPI Transaction ID',
  'Payment Status',
  'Order Status',
];

const LEGACY_ORDER_HEADERS = [
  'index',
  'Order ID',
  'Order Number',
  'Order Date',
  'Customer Name',
  'Customer Email',
  'Delivery Address',
  'Items',
  'Subtotal',
  'Discount',
  'Total',
  'Payment Method',
  'UPI Reference',
  'Payment Status',
  'Order Status',
];

function doPost(event) {
  try {
    const payload = JSON.parse(event.postData.contents);
    const expectedSecret = PropertiesService.getScriptProperties()
      .getProperty('WEBHOOK_SECRET');
    if (!expectedSecret || payload.secret !== expectedSecret) {
      return jsonResponse({ success: false, error: 'Unauthorized request.' });
    }
    if (!payload.order || typeof payload.order.id !== 'string' || !payload.order.id) {
      return jsonResponse({ success: false, error: 'Invalid order data.' });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Orders');
      if (!sheet) throw new Error('The Orders tab was not found.');

      ensureHeaders(sheet);
      const row = orderToRow(payload.order);
      const orderIdColumn = 2;
      const lastRow = sheet.getLastRow();
      let existingRow = 0;
      if (lastRow > 1) {
        const orderIds = sheet.getRange(2, orderIdColumn, lastRow - 1, 1).getValues();
        const foundIndex = orderIds.findIndex((value) => value[0] === payload.order.id);
        if (foundIndex !== -1) existingRow = foundIndex + 2;
      }

      const targetRow = existingRow || lastRow + 1;
      row[0] = targetRow - 1;
      sheet.getRange(targetRow, 1, 1, ORDER_HEADERS.length).setValues([row]);
      return jsonResponse({ success: true, orderId: payload.order.id });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return jsonResponse({
      success: false,
      error: error && error.message ? error.message : 'Order sync failed.',
    });
  }
}

function ensureHeaders(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, ORDER_HEADERS.length).setValues([ORDER_HEADERS]);
    return;
  }
  const headers = sheet.getRange(1, 1, 1, ORDER_HEADERS.length).getValues()[0];
  if (ORDER_HEADERS.every((header, index) => headers[index] === header)) return;

  const isLegacyLayout = LEGACY_ORDER_HEADERS.every((header, index) => (
    headers[index] === header
  ));
  if (isLegacyLayout) {
    sheet.insertColumnAfter(13);
    sheet.getRange(1, 1, 1, ORDER_HEADERS.length).setValues([ORDER_HEADERS]);
    return;
  }

  throw new Error('The Orders tab headers do not match the expected order columns.');
}

function orderToRow(order) {
  const items = Array.isArray(order.items)
    ? order.items.map((item) => `${item.name} x ${item.quantity}`).join(', ')
    : '';
  return [
    0,
    safeCell(order.id),
    safeCell(order.number),
    safeCell(order.placedAt),
    safeCell(order.name),
    safeCell(order.email),
    safeCell(order.address),
    safeCell(items),
    Number(order.subtotal) || 0,
    Number(order.discount) || 0,
    Number(order.total) || 0,
    safeCell(order.paymentMethod === 'upi' ? 'UPI' : 'Cash on Delivery'),
    safeCell(order.paymentReference),
    safeCell(order.upiTransactionId),
    safeCell(order.paymentStatus),
    safeCell(order.status),
  ];
}

function safeCell(value) {
  const text = value == null ? '' : String(value);
  return /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
}

function jsonResponse(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
