import { randomBytes } from 'node:crypto';
import { getDatabase, requireUser, sendError } from '../server/firebaseAdmin.js';
import { syncAndTrackOrder } from '../server/googleSheets.js';

const COUPONS = { JKWOOD10: 0.1, WELCOME5: 0.05 };
const ORDER_STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const PAYEE_UPI_ID = 'kuzhalisitharth@okaxis';
const PAYEE_NAME = 'JK Traders and Wood Works';

function makeReference() {
  return `JKW${Date.now()}${randomBytes(3).toString('hex').toUpperCase()}`;
}

function serializeOrder(document) {
  return { id: document.id, ...document.data() };
}

export default async function handler(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  let db;
  try {
    db = getDatabase();
  } catch (error) {
    return sendError(res, error);
  }

  if (req.method === 'GET') {
    try {
      const snapshot = await db.collection('orders')
        .where('userId', '==', user.uid)
        .get();
      const orders = snapshot.docs
        .map(serializeOrder)
        .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
      return res.status(200).json({ orders });
    } catch (error) {
      return sendError(res, error);
    }
  }

  if (req.method === 'POST') {
    try {
      const { items, name, address, paymentMethod, couponCode } = req.body || {};
      if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
        return res.status(400).json({ error: 'Your cart is empty or contains too many items.' });
      }
      if (typeof name !== 'string' || !name.trim() || typeof address !== 'string' || !address.trim()) {
        return res.status(400).json({ error: 'Enter your name and complete delivery address.' });
      }
      if (!['upi', 'cod'].includes(paymentMethod)) {
        return res.status(400).json({ error: 'Choose UPI QR payment or Cash on Delivery.' });
      }

      const catalog = await Promise.all(items.map(async (item) => {
        if (!item || typeof item.id !== 'string' || !Number.isInteger(item.quantity)
          || item.quantity < 1 || item.quantity > 50) {
          throw new Error('An item or quantity in your cart is invalid.');
        }
        const productSnapshot = await db.collection('products').doc(item.id).get();
        if (!productSnapshot.exists) throw new Error(`The product ${item.id} is no longer available.`);
        const product = productSnapshot.data();
        if (!Number.isFinite(product.price) || product.price < 0) {
          throw new Error(`The price for ${product.name} is not valid.`);
        }
        return {
          id: productSnapshot.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: item.quantity,
        };
      }));

      const subtotal = catalog.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const normalisedCoupon = typeof couponCode === 'string' ? couponCode.trim().toUpperCase() : '';
      const discount = subtotal * (COUPONS[normalisedCoupon] || 0);
      const total = Math.round((subtotal - discount) * 100) / 100;
      const placedAt = new Date().toISOString();
      const reference = makeReference();
      const orderNumber = `JK-${reference.slice(-8)}`;
      const paymentUri = paymentMethod === 'upi'
        ? `upi://pay?${new URLSearchParams({
          pa: PAYEE_UPI_ID,
          pn: PAYEE_NAME,
          tr: reference,
          tn: orderNumber,
          am: total.toFixed(2),
          cu: 'INR',
        }).toString()}`
        : null;
      const order = {
        number: orderNumber,
        transactionId: reference,
        placedAt,
        userId: user.uid,
        email: user.email || '',
        name: name.trim(),
        status: 'Processing',
        paymentMethod,
        paymentStatus: paymentMethod === 'upi' ? 'Pending verification' : 'Cash on delivery',
        payment: paymentMethod === 'upi' ? `UPI QR (${reference})` : 'Cash on Delivery',
        items: catalog,
        subtotal,
        discount,
        shipping: 0,
        total,
        couponCode: COUPONS[normalisedCoupon] ? normalisedCoupon : null,
        address: address.trim(),
        payeeUpiId: paymentMethod === 'upi' ? PAYEE_UPI_ID : null,
        payeeName: paymentMethod === 'upi' ? PAYEE_NAME : null,
        paymentUri,
      };

      const document = db.collection('orders').doc();
      await document.set(order);
      const { order: savedOrder } = await syncAndTrackOrder(document, order);
      return res.status(201).json({ order: savedOrder, paymentUri });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.startsWith('An item') || message.startsWith('The product')
        || message.startsWith('The price')) {
        return res.status(400).json({ error: message });
      }
      return sendError(res, error);
    }
  }

  if (req.method === 'PATCH') {
    try {
      const { orderId, status } = req.body || {};
      if (typeof orderId !== 'string' || !ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'The order update is invalid.' });
      }
      const document = db.collection('orders').doc(orderId);
      const snapshot = await document.get();
      if (!snapshot.exists || snapshot.data().userId !== user.uid) {
        return res.status(404).json({ error: 'Order not found.' });
      }

      const order = snapshot.data();
      const mayCancel = status === 'Cancelled'
        && ['Processing', 'Packed'].includes(order.status);
      const mayConfirmDelivery = status === 'Delivered' && order.status === 'Shipped';
      if (!mayCancel && !mayConfirmDelivery) {
        return res.status(400).json({ error: 'This order cannot be changed to that status.' });
      }

      await document.update({ status });
      const { order: updatedOrder } = await syncAndTrackOrder(document, { ...order, status });
      return res.status(200).json({ order: updatedOrder });
    } catch (error) {
      return sendError(res, error);
    }
  }

  res.setHeader('Allow', 'GET, POST, PATCH');
  return res.status(405).json({ error: 'Method not allowed.' });
}
