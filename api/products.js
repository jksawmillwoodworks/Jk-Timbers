import { getDatabase, sendError } from '../server/firebaseAdmin.js';
import { products as starterProducts } from '../src/data/products.js';

async function loadProducts(db) {
  const collection = db.collection('products');
  const snapshot = await collection.get();
  if (!snapshot.empty) {
    return snapshot.docs.map((document) => ({ id: document.id, ...document.data() }));
  }

  const batch = db.batch();
  for (const product of starterProducts) {
    batch.set(collection.doc(product.id), product);
  }
  await batch.commit();
  return starterProducts;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  try {
    const products = await loadProducts(getDatabase());
    return res.status(200).json({ products });
  } catch (error) {
    return sendError(res, error);
  }
}
