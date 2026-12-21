import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export function getAdminApp() {
  if (getApps().length) return getApps()[0];

  const encodedCredentials = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  if (!encodedCredentials) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_BASE64 is not configured on the server.');
  }

  const credentials = JSON.parse(
    Buffer.from(encodedCredentials, 'base64').toString('utf8')
  );
  return initializeApp({ credential: cert(credentials) });
}

export function getDatabase() {
  return getFirestore(getAdminApp());
}

export async function requireUser(req, res, requireAdmin = false) {
  let app;
  try {
    app = getAdminApp();
  } catch (error) {
    sendError(res, error);
    return null;
  }

  const authorization = req.headers.authorization || '';
  const token = authorization.match(/^Bearer (.+)$/i)?.[1];
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return null;
  }

  try {
    const decoded = await getAuth(app).verifyIdToken(token, true);
    if (requireAdmin && decoded.admin !== true) {
      res.status(403).json({ error: 'Admin access is required.' });
      return null;
    }
    return decoded;
  } catch {
    res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
    return null;
  }
}

export function sendError(res, error) {
  console.error(error);
  res.status(500).json({ error: 'The request could not be completed. Check the server setup and try again.' });
}
