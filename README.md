# J.K Traders and Wood Works

A React + Vite storefront using the existing furniture theme, with Firebase Authentication, Firestore-backed catalog and orders, Vercel API functions, and per-order UPI QR checkout.

## Stack and commands

- React 19, Vite, React Router, plain CSS
- Firebase Authentication (Google sign-in only) and Firestore
- Vercel serverless functions in `api/` for catalog, order, and admin operations
- `npm run dev` — Vite frontend
- `npm run build` — production frontend build
- `npm run lint` — Oxlint

`npm run dev` serves only the frontend. To exercise Firebase-backed API calls locally, link the project with Vercel CLI, pull the required environment variables, and run `vercel dev`.

The Firebase Admin SDK is used only by server-side Vercel functions. Firestore rules deny direct browser access. Do not expose service-account credentials or put them in a `VITE_` variable.

## Firebase setup

1. Create a Firebase project. In **Authentication → Sign-in method**, enable **Google** and set the project support email when prompted. This site uses Google sign-in only; leave **Email/Password** disabled.
2. Create a Firestore database in production mode. In **Firestore → Rules**, publish the contents of [`firestore.rules`](./firestore.rules).
3. In **Project settings → General**, copy the web app values into a local `.env.local` file (use [`.env.example`](./.env.example) as the template):

   ```text
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project
   VITE_FIREBASE_APP_ID=...
   ```

4. Add your deployed Vercel hostname (for example, `your-site.vercel.app`) to **Authentication → Settings → Authorized domains**. Firebase usually includes its default domains; add your Vercel and custom domains before testing Google sign-in.
5. Create a Firebase service-account key in **Project settings → Service accounts**. Keep the downloaded JSON outside the repository. Convert it to base64 and configure it as the server-only `FIREBASE_SERVICE_ACCOUNT_BASE64` environment variable in Vercel. For a local PowerShell session:

   ```powershell
   $env:FIREBASE_SERVICE_ACCOUNT_BASE64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\secure\firebase-service-account.json"))
   ```

   Do not commit the JSON key or the base64 value. The server account has privileged database access and must remain secret.

6. Create a customer account in the deployed site. Find its Firebase Authentication UID, then grant the store-admin role from PowerShell:

   ```powershell
   $env:FIREBASE_ADMIN_UID = "FIREBASE_AUTH_UID"
   npm run set-admin
   Remove-Item Env:FIREBASE_ADMIN_UID
   Remove-Item Env:FIREBASE_SERVICE_ACCOUNT_BASE64
   ```

   Sign out and sign in again after granting the role. Only run this script for the trusted store owner account.

## Deploy to Vercel

1. Import this project into Vercel and connect the repository.
2. Use the Vite defaults: build command `npm run build`, output directory `dist`, and install command `npm install`. Vercel also deploys the Node API functions from `api/`.
3. Add the four `VITE_FIREBASE_*` values and `FIREBASE_SERVICE_ACCOUNT_BASE64` in the Vercel project’s Environment Variables. The service-account variable must be available to server functions only.
4. Redeploy after setting environment variables. Test customer signup/login, catalog loading, checkout, and the admin panel before sharing the URL.

Vercel plan limits and permitted usage can change. Check the current plan terms and quotas for a commercial storefront before relying on a free plan. Firebase/Firestore quotas also apply.

## Orders, payment, and admin

- A customer must sign in before checkout. Authentication is handled by Firebase.
- Catalog and order prices are stored in INR. Checkout re-reads current prices on the server; changing the browser cart cannot set the charged order total.
- UPI checkout creates a new order number and transaction reference, stores the order in Firestore, and displays a QR for `kuzhalisitharth@okaxis`. The payee address is configured in `api/orders.js`.
- The QR only creates a UPI payment request. It does **not** prove money was received. UPI payments remain **Pending verification** until the admin checks the bank/UPI account and marks them paid in `/admin`. Cash on Delivery is also available.
- The protected `/admin` page requires a Firebase custom claim set by `npm run set-admin`. It can update product prices and order/payment statuses.
- Google Sheets and Apps Script are not connected in this phase. Firestore is the current shared data store; add Sheets later through a server-side integration, never by exposing credentials in the browser.
- No email receipt or automatic payment verification service is configured.

## Storefront routes

`/`, `/shop`, `/products/:productId`, `/about`, `/services`, `/blog`, `/contact`, `/cart`, `/checkout`, `/login`, `/account/*`, `/admin`

Product photography lives in `public/`. Placeholder catalog data is in `src/data/products.js`; the first successful `/api/products` request seeds the Firestore catalog from that list.
