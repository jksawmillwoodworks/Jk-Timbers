import { auth } from '../firebase';

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth?.currentUser) {
    headers.set('Authorization', `Bearer ${await auth.currentUser.getIdToken()}`);
  }

  const response = await fetch(path, { ...options, headers });
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The server returned a non-JSON response. Restart the local dev server or check the Vercel API deployment.');
  }
  if (!response.ok) {
    throw new Error(result.error || `Request failed (${response.status})`);
  }
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('The server returned an invalid response.');
  }
  return result;
}
