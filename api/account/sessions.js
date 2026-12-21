import { getAuth } from 'firebase-admin/auth';
import { getAdminApp, requireUser, sendError } from '../../server/firebaseAdmin.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  try {
    await getAuth(getAdminApp()).revokeRefreshTokens(user.uid);
    return res.status(200).json({ success: true });
  } catch (error) {
    return sendError(res, error);
  }
}
