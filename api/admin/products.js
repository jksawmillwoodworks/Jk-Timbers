import { getDatabase, requireUser, sendError } from '../../server/firebaseAdmin.js';

export default async function handler(req, res) {
  const user = await requireUser(req, res, true);
  if (!user) return;

  try {
    const db = getDatabase();
    if (req.method === 'GET') {
      const snapshot = await db.collection('products').get();
      return res.status(200).json({
        products: snapshot.docs.map((document) => ({ id: document.id, ...document.data() })),
      });
    }

    if (req.method === 'PUT') {
      const { productId, price } = req.body || {};
      if (typeof productId !== 'string' || !Number.isFinite(price) || price < 0 || price > 100000000) {
        return res.status(400).json({ error: 'Enter a valid product price in INR.' });
      }
      const product = db.collection('products').doc(productId);
      const snapshot = await product.get();
      if (!snapshot.exists) return res.status(404).json({ error: 'Product not found.' });
      await product.update({ price: Math.round(price * 100) / 100 });
      return res.status(200).json({
        product: { id: snapshot.id, ...snapshot.data(), price: Math.round(price * 100) / 100 },
      });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    return sendError(res, error);
  }
}
