// Payment options currently available at checkout.
export const availablePaymentMethods = [
  {
    id: 'upi',
    name: 'UPI QR code',
    kind: 'wallet',
    blurb: 'A unique order QR; payment is verified manually by the store.',
  },
  {
    id: 'cod',
    name: 'Cash on Delivery',
    kind: 'cod',
    blurb: 'Pay in cash when your furniture arrives.',
  },
];

/** Detect the card brand from the leading digits of a card number. */
export function detectCardBrand(number) {
  const n = number.replace(/\D/g, '');
  if (/^4/.test(n)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'Mastercard';
  if (/^3[47]/.test(n)) return 'American Express';
  if (/^6(011|5)/.test(n)) return 'Discover';
  return 'Card';
}

/** Group digits for display: 4-4-4-4, or 4-6-5 for Amex. */
export function formatCardNumber(value) {
  const n = value.replace(/\D/g, '').slice(0, 16);
  const amex = /^3[47]/.test(n);
  const groups = amex ? [4, 6, 5] : [4, 4, 4, 4];
  const out = [];
  let i = 0;
  for (const size of groups) {
    if (i >= n.length) break;
    out.push(n.slice(i, i + size));
    i += size;
  }
  return out.join(' ');
}
