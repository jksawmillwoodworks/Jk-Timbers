import { jsPDF } from 'jspdf';

const SELLER = {
  name: 'J.K Traders and Wood Works',
  address: 'Opposite Nayara Petrol Pump, Muttaikadu, Kanyakumari District',
  phones: '9600715191 | 9442038481',
};

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const MARGIN = 16;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const GREEN = [48, 91, 69];
const LIGHT_GREEN = [237, 244, 239];
const TEXT = [39, 49, 43];
const MUTED = [102, 113, 106];
const LOGO_PATH = '/jktraderswoodworks-logo.png';

function invoiceAmount(value) {
  const amount = Number(value) || 0;
  return `INR ${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function safeText(value) {
  return value == null || value === '' ? '-' : String(value);
}

function addWrappedText(document, value, x, y, width, lineHeight = 4.5) {
  const lines = document.splitTextToSize(safeText(value), width);
  document.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function drawTableHeading(document, y) {
  document.setFillColor(...GREEN);
  document.roundedRect(MARGIN, y, CONTENT_WIDTH, 10, 1.5, 1.5, 'F');
  document.setFont('helvetica', 'bold');
  document.setFontSize(8);
  document.setTextColor(255, 255, 255);
  document.text('ITEM DESCRIPTION', MARGIN + 4, y + 6.5);
  document.text('QTY', 112, y + 6.5, { align: 'center' });
  document.text('UNIT PRICE', 151, y + 6.5, { align: 'right' });
  document.text('AMOUNT', PAGE_WIDTH - MARGIN - 4, y + 6.5, { align: 'right' });
}

async function loadStoreLogo() {
  const response = await fetch(LOGO_PATH);
  if (!response.ok) {
    throw new Error('The store logo could not be loaded for the invoice.');
  }

  const blob = await response.blob();
  const logo = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('The store logo could not be prepared for the invoice.'));
    };
    reader.onerror = () => reject(new Error('The store logo could not be prepared for the invoice.'));
    reader.readAsDataURL(blob);
  });
  return logo;
}

function addWatermark(document, logo) {
  document.saveGraphicsState();
  document.setGState(document.GState({ opacity: 0.09 }));
  document.addImage(logo, 'PNG', 67, 108, 76, 76);
  document.restoreGraphicsState();
}

function addInvoiceHeader(document, order, logo) {
  document.setFillColor(...GREEN);
  document.rect(0, 0, PAGE_WIDTH, 39, 'F');
  document.addImage(logo, 'PNG', MARGIN, 5, 28, 28);
  document.setTextColor(255, 255, 255);
  document.setFont('helvetica', 'bold');
  document.setFontSize(13);
  document.text(SELLER.name, 48, 13);
  document.setFont('helvetica', 'normal');
  document.setFontSize(8);
  document.text(SELLER.address, 48, 20);
  document.text(`Phone: ${SELLER.phones}`, 48, 26);

  document.setFont('helvetica', 'bold');
  document.setFontSize(12);
  document.text('ORDER INVOICE', PAGE_WIDTH - MARGIN, 13, { align: 'right' });
  document.setFont('helvetica', 'normal');
  document.setFontSize(8);
  document.text(`Invoice: ${safeText(order.number)}`, PAGE_WIDTH - MARGIN, 20, { align: 'right' });
  document.text(`Date: ${new Date(order.placedAt).toLocaleDateString('en-IN')}`, PAGE_WIDTH - MARGIN, 26, { align: 'right' });
}

function addFooter(document) {
  const pageCount = document.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    document.setPage(page);
    document.setDrawColor(224, 230, 226);
    document.line(MARGIN, PAGE_HEIGHT - 15, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 15);
    document.setFont('helvetica', 'normal');
    document.setFontSize(7);
    document.setTextColor(...MUTED);
    document.text(
      'Order invoice - GST not charged. Payment is confirmed only after store verification.',
      MARGIN,
      PAGE_HEIGHT - 9
    );
    document.text(`Page ${page} of ${pageCount}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 9, {
      align: 'right',
    });
  }
}

export async function createInvoiceDocument(order) {
  if (!order || !order.number || !Array.isArray(order.items) || order.items.length === 0) {
    throw new Error('Order details are incomplete; the invoice could not be created.');
  }

  const logo = await loadStoreLogo();
  const document = new jsPDF({ unit: 'mm', format: 'a4' });
  addWatermark(document, logo);
  addInvoiceHeader(document, order, logo);
  document.setTextColor(...TEXT);

  document.setFont('helvetica', 'bold');
  document.setFontSize(9);
  document.text('BILLED TO', MARGIN, 50);
  document.text('PAYMENT', 112, 50);

  document.setFont('helvetica', 'normal');
  document.setFontSize(8);
  let customerY = addWrappedText(document, order.name, MARGIN, 57, 82);
  customerY = addWrappedText(document, order.email, MARGIN, customerY, 82);
  customerY = addWrappedText(document, order.address, MARGIN, customerY, 82);

  let paymentY = addWrappedText(
    document,
    order.paymentMethod === 'upi' ? 'UPI' : 'Cash on Delivery',
    112,
    57,
    82
  );
  const paymentStatus = order.paymentMethod === 'cod'
    ? 'Payment due on delivery'
    : order.paymentStatus === 'Paid'
      ? 'Paid - verified by store'
      : 'Transaction submitted - pending verification';
  paymentY = addWrappedText(document, paymentStatus, 112, paymentY, 82);
  paymentY = addWrappedText(document, `Order status: ${safeText(order.status)}`, 112, paymentY, 82);
  if (order.transactionId) {
    paymentY = addWrappedText(
      document,
      `UPI payment reference: ${order.transactionId}`,
      112,
      paymentY,
      82
    );
  }
  if (order.upiTransactionId) {
    paymentY = addWrappedText(
      document,
      `UPI transaction ID / UTR: ${order.upiTransactionId}`,
      112,
      paymentY,
      82
    );
  }

  let y = Math.max(customerY, paymentY) + 8;
  drawTableHeading(document, y);
  y += 14;

  for (const [index, item] of order.items.entries()) {
    const descriptionLines = document.splitTextToSize(safeText(item.name), 82);
    const rowHeight = Math.max(10, descriptionLines.length * 4 + 4);
    if (y + rowHeight > PAGE_HEIGHT - 57) {
      document.addPage();
      addWatermark(document, logo);
      y = 22;
      drawTableHeading(document, y);
      y += 14;
    }

    if (index % 2 === 0) {
      document.setFillColor(...LIGHT_GREEN);
      document.rect(MARGIN, y - 4, CONTENT_WIDTH, rowHeight, 'F');
    }
    document.setTextColor(...TEXT);
    document.setFont('helvetica', 'normal');
    document.setFontSize(8);
    document.text(descriptionLines, MARGIN + 4, y);
    document.text(String(item.quantity), 112, y, { align: 'center' });
    document.text(invoiceAmount(item.price), 151, y, { align: 'right' });
    document.text(invoiceAmount(item.price * item.quantity), PAGE_WIDTH - MARGIN - 4, y, {
      align: 'right',
    });
    y += rowHeight;
  }

  y += 8;
  if (y + 53 > PAGE_HEIGHT - 19) {
    document.addPage();
    y = 24;
  }

  const summaryX = 112;
  const amountX = PAGE_WIDTH - MARGIN - 4;
  const summaryRows = [['Subtotal', invoiceAmount(order.subtotal)]];
  if (Number(order.discount) > 0) {
    summaryRows.push(['Discount', `-${invoiceAmount(order.discount)}`]);
  }
  summaryRows.push(
    ['Delivery', Number(order.shipping) > 0 ? invoiceAmount(order.shipping) : 'Free'],
    ['GST', 'Not charged']
  );

  document.setFont('helvetica', 'normal');
  document.setFontSize(8);
  for (const [label, value] of summaryRows) {
    document.setTextColor(...MUTED);
    document.text(label, summaryX, y);
    document.setTextColor(...TEXT);
    document.text(value, amountX, y, { align: 'right' });
    y += 6;
  }

  document.setDrawColor(...GREEN);
  document.line(summaryX, y - 2, PAGE_WIDTH - MARGIN, y - 2);
  document.setFont('helvetica', 'bold');
  document.setFontSize(11);
  document.setTextColor(...GREEN);
  document.text('TOTAL', summaryX, y + 5);
  document.text(invoiceAmount(order.total), amountX, y + 5, { align: 'right' });

  y += 18;
  if (y > PAGE_HEIGHT - 28) {
    document.addPage();
    y = 24;
  }
  document.setFont('helvetica', 'normal');
  document.setFontSize(8);
  document.setTextColor(...MUTED);
  addWrappedText(
    document,
    order.paymentMethod === 'cod'
      ? 'Please pay the order total in cash when your order is delivered.'
      : 'The submitted UPI transaction ID is a customer-provided reference. Payment remains pending until verified by the store.',
    MARGIN,
    y,
    CONTENT_WIDTH
  );

  addFooter(document);
  return document;
}

export async function downloadOrderInvoice(order) {
  const document = await createInvoiceDocument(order);
  const filename = `JK-Traders-Invoice-${String(order.number).replace(/[^a-zA-Z0-9-]/g, '')}.pdf`;
  document.save(filename);
}
