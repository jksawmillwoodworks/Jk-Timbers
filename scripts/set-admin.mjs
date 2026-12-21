import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from '../server/firebaseAdmin.js';

const uid = process.env.FIREBASE_ADMIN_UID;
if (!uid) {
  throw new Error('Set FIREBASE_ADMIN_UID to the Firebase Authentication UID to promote.');
}

const adminAuth = getAuth(getAdminApp());
const account = await adminAuth.getUser(uid);
await adminAuth.setCustomUserClaims(uid, {
  ...account.customClaims,
  admin: true,
});
console.log(`Store admin access enabled for ${account.email || uid}. Sign out and sign in again to refresh the role.`);
