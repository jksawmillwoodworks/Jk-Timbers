# J.K Traders and Wood Works

A React + Vite storefront using the existing furniture theme, with Firebase Authentication, Firestore-backed catalog and orders, Vercel API functions, and per-order UPI QR checkout.

## Stack and commands

- React 19, Vite, React Router, plain CSS
- Firebase Authentication (Google sign-in only) and Firestore
- Vercel serverless functions in `api/` for catalog, order, and admin operations
- `npm run dev` — Vite frontend and local middleware for the Vercel API functions
- `npm run build` — production frontend build
- `npm run lint` — Oxlint

The local Vite server runs the API handlers in `api/` as well as the frontend, so checkout does not return the frontend JavaScript for `/api/orders`. Keep `.env.local` configured with the server-only Firebase and Sheets variables. Local checkout uses the configured Firebase project and can create real Firestore orders or write to the configured Sheet; use a test account and test order when validating it.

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
3. Use Node.js `24.x` for the Vercel project runtime; the repository pins this version for the API functions.
4. `package.json` overrides Firebase Admin's JWKS dependency to a CommonJS-compatible version because the newer dependency's `require()` of ESM-only `jose` fails in Vercel functions.
5. Add the four `VITE_FIREBASE_*` values and `FIREBASE_SERVICE_ACCOUNT_BASE64` in the Vercel project's Environment Variables. The service-account variable must be available to server functions only.
6. Redeploy after setting environment variables. Test customer signup/login, catalog loading, checkout, and the admin panel before sharing the URL.

Vercel plan limits and permitted usage can change. Check the current plan terms and quotas for a commercial storefront before relying on a free plan. Firebase/Firestore quotas also apply.

## Orders, payment, and admin

- A customer must sign in before checkout. Authentication is handled by Firebase.
- Catalog and order prices are stored in INR. Checkout re-reads current prices on the server; changing the browser cart cannot set the charged order total.
- UPI checkout creates an order payment reference and QR for `kuzhalisitharth@okaxis`. After paying, the customer submits the actual UPI transaction ID/UTR from their payment app; the order stays **Pending verification** until the admin verifies it against the bank/UPI account.
- Customers can download an order invoice PDF after submitting a UPI transaction ID, or immediately for Cash on Delivery (marked due on delivery). The invoice uses the supplied J.K Traders business name, address, and phone numbers and states that GST is not charged. It is an order invoice, not a GST tax invoice.
- The protected `/admin` page requires a Firebase custom claim set by `npm run set-admin`. It can update product prices and order/payment statuses.
- Orders are saved to Firestore first and then synced to the `Orders` tab in Google Sheets through a server-side Apps Script web app. If Sheets is unavailable or not configured, checkout still confirms the Firebase order and marks its sheet sync as pending. Admins can retry pending syncs from `/admin`. Admin order/payment status changes are also synced to the row.
- To connect the spreadsheet:
  1. Open the target spreadsheet, go to **Extensions → Apps Script**, and paste [`scripts/google-sheets/Code.gs`](./scripts/google-sheets/Code.gs) into the script editor.
  2. In Apps Script **Project Settings → Script Properties**, add `WEBHOOK_SECRET` with a long random value. Use the same value for `GOOGLE_SHEETS_WEBHOOK_SECRET` in Vercel; do not put it in a `VITE_` variable or commit it.
  3. Deploy the script as a **Web app**, execute as yourself, and set access to **Anyone** so the Vercel server can reach it. The script checks the shared secret before writing. Copy the deployed URL ending in `/exec`.
  4. Set `GOOGLE_SHEETS_WEB_APP_URL` and `GOOGLE_SHEETS_WEBHOOK_SECRET` in Vercel's server environment variables, then redeploy. For local API testing, add the same server-only variables to `.env.local`.
  5. The script uses the `Orders` tab and expected headers: `index`, `Order ID`, `Order Number`, `Order Date`, `Customer Name`, `Customer Email`, `Delivery Address`, `Items`, `Subtotal`, `Discount`, `Total`, `Payment Method`, `UPI Payment Reference`, `UPI Transaction ID`, `Payment Status`, and `Order Status`. It creates these headers if the tab is empty and adds the new transaction-ID column when it sees the previous header layout. Each Firestore order ID updates its existing row on retries, avoiding duplicate rows.
- No email receipt or automatic payment verification service is configured.

## Storefront routes

`/`, `/shop`, `/products/:productId`, `/about`, `/services`, `/blog`, `/contact`, `/cart`, `/checkout`, `/login`, `/account/*`, `/admin`

Product photography lives in `public/`. Placeholder catalog data is in `src/data/products.js`; the first successful `/api/products` request seeds the Firestore catalog from that list.
