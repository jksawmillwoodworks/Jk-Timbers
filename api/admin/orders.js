import { getDatabase, requireUser, sendError } from '../../server/firebaseAdmin.js';
import { syncAndTrackOrder } from '../../server/googleSheets.js';

const ORDER_STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = ['Pending verification', 'Paid', 'Cash on delivery', 'Rejected'];

export default async function handler(req, res) {
  const user = await requireUser(req, res, true);
  if (!user) return;

  try {
    const db = getDatabase();
    if (req.method === 'GET') {
      const snapshot = await db.collection('orders').get();
      const orders = snapshot.docs
        .map((document) => ({ id: document.id, ...document.data() }))
        .sort((a, b) => b.placedAt.localeCompare(a.placedAt));
      return res.status(200).json({ orders });
    }

    if (req.method === 'PATCH') {
      const { orderId, status, paymentStatus, retrySheetSync } = req.body || {};
      if (typeof orderId !== 'string') {
        return res.status(400).json({ error: 'The order update is invalid.' });
      }

      const document = db.collection('orders').doc(orderId);
      const snapshot = await document.get();
      if (!snapshot.exists) return res.status(404).json({ error: 'Order not found.' });

      if (retrySheetSync === true) {
        if (status !== undefined || paymentStatus !== undefined) {
          return res.status(400).json({ error: 'Retry Sheets sync separately from order updates.' });
        }
        const result = await syncAndTrackOrder(document, snapshot.data());
        if (!result.synced) {
          return res.status(502).json({
            error: 'The order remains saved in Firebase, but Google Sheets sync is still pending.',
          });
        }
        return res.status(200).json({ order: result.order });
      }

      if ((status !== undefined && !ORDER_STATUSES.includes(status))
        || (paymentStatus !== undefined && !PAYMENT_STATUSES.includes(paymentStatus))) {
        return res.status(400).json({ error: 'The order update is invalid.' });
      }
      if (status === undefined && paymentStatus === undefined) {
        return res.status(400).json({ error: 'Choose an order status or payment status to update.' });
      }

      const changes = {};
      if (status !== undefined) changes.status = status;
      if (paymentStatus !== undefined) changes.paymentStatus = paymentStatus;
      await document.update(changes);
      const updatedOrder = { id: snapshot.id, ...snapshot.data(), ...changes };
      const { order } = await syncAndTrackOrder(document, updatedOrder);
      return res.status(200).json({ order });
    }

    res.setHeader('Allow', 'GET, PATCH');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    return sendError(res, error);
  }
}
