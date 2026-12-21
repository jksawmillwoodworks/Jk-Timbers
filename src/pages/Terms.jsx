import LegalPage from './LegalPage';

const sections = [
  { heading: 'Using J.K Traders and Wood Works', body: 'J.K Traders and Wood Works provides an online furniture catalogue and ordering service. Please provide accurate account and delivery details and use the site lawfully.' },
  { heading: 'Orders and payment', body: 'Submitting checkout saves an order request with the product prices and delivery details shown at that time. UPI checkout displays a QR code with the order amount and a unique order payment reference. After paying, customers can submit the transaction ID/UTR shown by their UPI app. This customer-submitted ID is not proof of payment; UPI orders remain pending until the store manually verifies the received payment. An order invoice PDF is available after the transaction ID is submitted. Cash on Delivery is also available; its invoice shows payment due on delivery.' },
  { heading: 'Invoices and taxes', body: 'Order invoices show the order, customer, item, delivery, and payment-submission details supplied during checkout. GST is not charged. These documents are order invoices and are not GST tax invoices.' },
  { heading: 'Prices and order management', body: 'Prices are displayed in Indian rupees and may be updated by the store. The price used for a submitted order is recalculated from the current store catalogue when checkout is processed. Delivery timing and fulfilment details are confirmed by the store.' },
  { heading: 'Delivery and returns', body: 'Delivery timing and return eligibility depend on the product and destination. Please contact our team through the Contact page before returning an item so we can guide you through the appropriate process.' },
  { heading: 'Product information', body: 'We work to keep product names, images, dimensions, materials, and prices accurate. Small differences in color or finish may occur because of screen settings and natural material variation.' },
  { heading: 'Contact', body: 'Questions about these terms, payment verification, or an order can be sent through our contact form. We will use the details you provide to respond and help resolve your request.' },
];

function Terms() {
  return <LegalPage title="Terms & Conditions" intro="These terms explain how the J.K Traders and Wood Works website, catalogue, cart, checkout, and customer services work together." sections={sections} />;
}

export default Terms;
