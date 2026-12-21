import LegalPage from './LegalPage';

const sections = [
  { heading: 'Information we collect', body: 'When you create an account or place an order, we process your email address, account details, delivery address, order contents, order status, and payment reference. Cart and some profile preferences are also stored in your browser.' },
  { heading: 'How information is used and stored', body: 'Account sign-in is provided by Firebase Authentication. The catalogue and order records are stored in Firebase Firestore and handled through server functions hosted by Vercel. We use these details to manage customer accounts, fulfil and track orders, verify payments manually, and respond to support requests.' },
  { heading: 'UPI payments', body: 'For UPI checkout, the site creates a QR code containing the store UPI address, order amount, and a unique transaction reference. The QR does not send payment confirmation to this website. The store checks the UPI/bank account and updates payment status manually. Your UPI app and bank process the payment under their own privacy policies.' },
  { heading: 'Payment card information', body: 'This site does not process card payments or collect full card numbers or security codes. Do not enter card details into the UPI payment flow.' },
  { heading: 'Service providers and records', body: 'Firebase and Vercel provide the authentication, database, and hosting services needed to operate the site. Order records may be retained after account deletion when needed for store operations or legal obligations. Google Sheets is not connected at this time.' },
  { heading: 'Your choices', body: 'You can update profile preferences or request account deletion from the account pages. Deleting your sign-in removes the Firebase account and local profile, but store order records may be retained. Contact J.K Traders and Wood Works with questions about your information.' },
];

function Privacy() {
  return <LegalPage title="Privacy Policy" intro="Your privacy matters to J.K Traders and Wood Works. This policy explains what information we use and the choices available to you." sections={sections} />;
}

export default Privacy;
