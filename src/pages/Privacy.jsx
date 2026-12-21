import LegalPage from './LegalPage';

const sections = [
  { heading: 'Information we collect', body: 'When you create an account or place an order, we process your email address, account details, delivery address, order contents, order status, order payment reference, and any UPI transaction ID/UTR you submit. Cart and some profile preferences are also stored in your browser.' },
  { heading: 'How information is used and stored', body: 'Account sign-in is provided by Firebase Authentication. The catalogue and order records are stored in Firebase Firestore and handled through server functions hosted by Vercel. Order details, including submitted payment references, are also copied to the store order spreadsheet when the sync service is available. We use these details to manage customer accounts, fulfil and track orders, verify payments manually, and respond to support requests.' },
  { heading: 'UPI payments', body: 'For UPI checkout, the site creates a QR code containing the store UPI address, order amount, and a unique order payment reference. After paying, you may submit the actual transaction ID/UTR shown by your UPI app. A submitted ID is not proof of receipt: the store checks the UPI/bank account and updates payment status manually. Your UPI app and bank process the payment under their own privacy policies.' },
  { heading: 'Payment card information', body: 'This site does not process card payments or collect full card numbers or security codes. Do not enter card details into the UPI payment flow.' },
  { heading: 'Service providers and records', body: 'Firebase, Vercel, Google Sheets, and Google Apps Script provide the authentication, database, hosting, and order-record services needed to operate the site. Order records may be retained after account deletion when needed for store operations or legal obligations.' },
  { heading: 'Your choices', body: 'You can update profile preferences or request account deletion from the account pages. Deleting your sign-in removes the Firebase account and local profile, but store order records may be retained. Contact J.K Traders and Wood Works with questions about your information.' },
];

function Privacy() {
  return <LegalPage title="Privacy Policy" intro="Your privacy matters to J.K Traders and Wood Works. This policy explains what information we use and the choices available to you." sections={sections} />;
}

export default Privacy;
