import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, ClipboardList, Download, ShoppingCart, Truck, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import HeroBanner from '../components/common/HeroBanner';
import FormInput from '../components/common/FormInput';
import Button from '../components/common/Button';
import QuantityStepper from '../components/cart/QuantityStepper';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrdersContext';
import './Checkout.css';

function Checkout() {
  const { items, increase, decrease, remove, subtotal, discount, total, coupon, clear } = useCart();
  const { user, isFirebaseConfigured } = useAuth();
  const { placeOrder, submitUpiTransactionId } = useOrders();

  const [form, setForm] = useState({
    email: user?.email || '',
    name: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
    address: user?.address || '',
    city: '',
    postcode: '',
  });
  const [payment, setPayment] = useState('upi');
  const [placedOrder, setPlacedOrder] = useState(null);
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [invoiceDownloaded, setInvoiceDownloaded] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [paymentSubmitError, setPaymentSubmitError] = useState('');
  const [invoiceError, setInvoiceError] = useState('');
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);
    try {
      const order = await placeOrder({
        items: items.map((item) => ({ id: item.id, quantity: item.quantity })),
        name: form.name,
        couponCode: coupon?.code || null,
        address: [form.address, form.city, form.postcode].filter(Boolean).join(', '),
        paymentMethod: payment,
      });
      setPlacedOrder(order);
      clear();
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePaymentReferenceSubmit(e) {
    e.preventDefault();
    setPaymentSubmitError('');
    setIsSubmittingPayment(true);
    try {
      const updatedOrder = await submitUpiTransactionId(
        placedOrder.id,
        upiTransactionId.trim()
      );
      setPlacedOrder(updatedOrder);
      setUpiTransactionId(updatedOrder.upiTransactionId || '');
    } catch (error) {
      setPaymentSubmitError(error.message);
    } finally {
      setIsSubmittingPayment(false);
    }
  }

  async function handleDownloadInvoice() {
    setInvoiceError('');
    setIsDownloadingInvoice(true);
    try {
      const { downloadOrderInvoice } = await import('../utils/invoice');
      await downloadOrderInvoice(placedOrder);
      setInvoiceDownloaded(true);
    } catch (error) {
      setInvoiceError(error.message);
    } finally {
      setIsDownloadingInvoice(false);
    }
  }

  function formatOrderDate(value) {
    return new Date(value).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function renderOrderConfirmation() {
    const hasSubmittedTransactionId = Boolean(placedOrder.upiTransactionId);
    const invoiceAvailable = placedOrder.paymentMethod === 'cod'
      || hasSubmittedTransactionId
      || placedOrder.paymentStatus === 'Paid';

    if (invoiceDownloaded) {
      return (
        <div className="checkout-confirmation checkout-confirmation--complete" data-reveal>
          <div className="checkout-confirmation__mark"><Check size={48} strokeWidth={2.5} /></div>
          <h2>Order completed</h2>
          <p className="checkout-confirmation__intro">
            Invoice downloaded for order <strong>{placedOrder.number}</strong>.
          </p>
          <p role="status">
            {placedOrder.paymentMethod === 'upi'
              ? 'Your UPI transaction ID was submitted. Payment is pending manual verification by the store.'
              : 'Your order is recorded. Cash payment is due when it is delivered.'}
          </p>
          <div className="checkout-confirmation__actions">
            <Button as={Link} to="/account/orders" variant="primary-solid">
              <ClipboardList size={17} /> View my orders
            </Button>
            <Button as={Link} to="/shop" variant="outline-dark">
              Continue Shopping <ArrowRight size={17} />
            </Button>
          </div>
        </div>
      );
    }

    const featuredItem = placedOrder.items[0];
    const statusIndex = ['Processing', 'Packed', 'Shipped', 'Delivered'].indexOf(placedOrder.status);
    const progress = ['Order placed', 'Processing', 'Shipped', 'Delivered'];

    return (
      <div className="checkout-confirmation" data-reveal>
        <div className="checkout-confirmation__mark"><Check size={48} strokeWidth={2.5} /></div>
        <h2>Order placed successfully</h2>
        <p className="checkout-confirmation__intro">
          Order <strong>{placedOrder.number}</strong> is saved. Complete the payment step below to download your invoice.
        </p>
        {placedOrder.sheetSyncStatus !== 'synced' && (
          <p role="status">
            Your order is saved, but its spreadsheet sync is pending. Our store team can retry it from the admin page.
          </p>
        )}

        <section className="checkout-confirmation__card">
          <div className="checkout-confirmation__product">
            <img src={featuredItem.image} alt={featuredItem.name} />
            <span>{placedOrder.items.length > 1 ? `+${placedOrder.items.length - 1} more item${placedOrder.items.length > 2 ? 's' : ''}` : featuredItem.name}</span>
          </div>
          <div className="checkout-confirmation__order-info">
            <span className="checkout-confirmation__label">Order number</span>
            <strong>{placedOrder.number}</strong>
            <span className="checkout-confirmation__date"><CalendarDays size={18} /> Placed on {formatOrderDate(placedOrder.placedAt)}</span>
          </div>
          <div className="checkout-confirmation__progress">
            <div className="checkout-confirmation__receipt">
              <Truck size={21} />
              <span>
                <strong>{placedOrder.paymentStatus}</strong>
                <small>
                  {placedOrder.paymentMethod === 'upi'
                    ? 'A transaction ID is not proof of payment; the store will verify it.'
                    : 'Cash payment is due when your order is delivered.'}
                </small>
              </span>
            </div>
            <ol>
              {progress.map((label, index) => (
                <li key={label} className={index <= statusIndex ? 'is-done' : ''}>
                  <span>{index <= statusIndex ? <Check size={14} /> : ''}</span>
                  <small>{label}</small>
                </li>
              ))}
            </ol>
          </div>
          {placedOrder.paymentUri && !hasSubmittedTransactionId && (
            <div className="checkout-payment-qr">
              <h3>Scan to pay by UPI</h3>
              <QRCodeSVG value={placedOrder.paymentUri} size={220} level="M" />
              <p>Pay {formatCurrency(placedOrder.total)} to {placedOrder.payeeUpiId}.</p>
              <p>Order payment reference: <strong>{placedOrder.transactionId}</strong></p>
              <small>This is the order reference, not the transaction ID from your UPI app.</small>
              <form className="checkout-payment-submit" onSubmit={handlePaymentReferenceSubmit}>
                <label htmlFor="checkout-upi-transaction-id">UPI transaction ID / UTR</label>
                <input
                  id="checkout-upi-transaction-id"
                  value={upiTransactionId}
                  onChange={(event) => setUpiTransactionId(event.target.value)}
                  minLength={6}
                  maxLength={100}
                  autoComplete="off"
                  required
                />
                <small>After paying, copy the transaction ID from the successful payment receipt in your UPI app.</small>
                <Button type="submit" variant="dark" disabled={isSubmittingPayment}>
                  {isSubmittingPayment ? 'Submitting…' : 'Submit payment details'}
                </Button>
                {paymentSubmitError && <p className="checkout-form__error" role="alert">{paymentSubmitError}</p>}
              </form>
            </div>
          )}
          {hasSubmittedTransactionId && (
            <div className="checkout-payment-qr">
              <h3>Payment details submitted</h3>
              <p>UPI transaction ID / UTR: <strong>{placedOrder.upiTransactionId}</strong></p>
              <small>Payment is still pending until our store verifies the transaction.</small>
            </div>
          )}
          {placedOrder.paymentMethod === 'cod' && (
            <div className="checkout-payment-qr">
              <h3>Cash on Delivery</h3>
              <p>Payment of {formatCurrency(placedOrder.total)} is due when your order is delivered.</p>
            </div>
          )}
        </section>

        <div className="checkout-confirmation__actions">
          {invoiceAvailable && (
            <Button
              type="button"
              variant="dark"
              onClick={handleDownloadInvoice}
              disabled={isDownloadingInvoice}
            >
              <Download size={17} /> {isDownloadingInvoice ? 'Preparing invoice…' : 'Download invoice PDF'}
            </Button>
          )}
          <Button as={Link} to="/account/orders" variant="primary-solid"><ClipboardList size={17} /> View my orders</Button>
          <Button as={Link} to="/shop" variant="outline-dark"><ShoppingCart size={17} /> Continue Shopping <ArrowRight size={17} /></Button>
        </div>
        {!invoiceAvailable && (
          <p className="checkout-confirmation__thanks">
            Submit the transaction ID from your UPI payment receipt to unlock your invoice.
          </p>
        )}
        {invoiceError && <p className="checkout-form__error" role="alert">{invoiceError}</p>}
        <p className="checkout-confirmation__thanks">We appreciate your support! <span aria-hidden="true">♥</span></p>
      </div>
    );
  }

  return (
    <>
      <HeroBanner
        title="Checkout"
        description="Review your order and enter your delivery details to place the order."
        exploreTo="/services"
      />

      <section className="checkout-section container">
        {placedOrder ? (
          renderOrderConfirmation()
        ) : items.length === 0 ? (
          <div className="checkout-done" data-reveal>
            <h2>Your cart is empty</h2>
            <p>Add a few pieces before checking out.</p>
            <Button as={Link} to="/shop" variant="dark">
              Browse the Shop
            </Button>
          </div>
        ) : !user ? (
          <div className="checkout-done" data-reveal>
            <h2>Sign in to place your order</h2>
            <p>Your orders are saved to your account so you can track them later.</p>
            {!isFirebaseConfigured && (
              <p role="alert">Firebase login is not configured. See the Firebase setup steps in README.</p>
            )}
            <Button
              as={Link}
              to={`/login?redirect=${encodeURIComponent('/checkout')}`}
              variant="dark"
            >
              Sign in or create account
            </Button>
          </div>
        ) : (
          <div className="checkout-grid">
            <form id="checkout-form" className="checkout-main" onSubmit={handleSubmit}>
              <div className="checkout-step" data-reveal>
                <span className="checkout-step__num">1</span>
                <div className="checkout-step__body">
                  <h2 className="checkout-step__title">Contact</h2>
                  <FormInput
                    id="checkout-email"
                    label="Email Address"
                    type="email"
                    value={form.email}
                    onChange={set('email')}
                    autoComplete="email"
                    readOnly
                    required
                  />
                </div>
              </div>

              <div className="checkout-step" data-reveal>
                <span className="checkout-step__num">2</span>
                <div className="checkout-step__body">
                  <h2 className="checkout-step__title">Delivery Address</h2>
                  <FormInput
                    id="checkout-name"
                    label="Full Name"
                    value={form.name}
                    onChange={set('name')}
                    autoComplete="name"
                    required
                  />
                  <FormInput
                    id="checkout-address"
                    label="Street Address"
                    value={form.address}
                    onChange={set('address')}
                    autoComplete="street-address"
                    required
                  />
                  <div className="checkout-step__row">
                    <FormInput
                      id="checkout-city"
                      label="City"
                      value={form.city}
                      onChange={set('city')}
                      required
                    />
                    <FormInput
                      id="checkout-postcode"
                      label="Postcode"
                      value={form.postcode}
                      onChange={set('postcode')}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="checkout-step" data-reveal>
                <span className="checkout-step__num">3</span>
                <div className="checkout-step__body">
                  <h2 className="checkout-step__title">Payment</h2>
                  <fieldset className="checkout-pay">
                    <legend className="checkout-pay__legend">Choose how to pay</legend>

                    <label className="checkout-pay__option">
                      <input
                        type="radio"
                        name="payment"
                        value="upi"
                        checked={payment === 'upi'}
                        onChange={() => setPayment('upi')}
                      />
                      <span className="checkout-pay__label">
                        UPI QR code
                        <span className="checkout-pay__hint">A unique QR and transaction reference will be created for this order.</span>
                      </span>
                    </label>

                    <label className="checkout-pay__option">
                      <input
                        type="radio"
                        name="payment"
                        value="cod"
                        checked={payment === 'cod'}
                        onChange={() => setPayment('cod')}
                      />
                      <span className="checkout-pay__label">
                        Cash on Delivery
                        <span className="checkout-pay__hint">Pay in cash when your order arrives.</span>
                      </span>
                    </label>
                  </fieldset>

                  <p className="checkout-step__note">
                    UPI payments are verified manually by the store admin. The QR does not confirm payment automatically.
                  </p>
                </div>
              </div>
            </form>

            <aside className="checkout-order" data-reveal>
              <h2 className="checkout-order__heading">Order Summary</h2>

              <ul className="checkout-order__items">
                {items.map((item) => (
                  <li key={item.id} className="checkout-order__item">
                    <img src={item.image} alt={item.name} className="checkout-order__thumb" />
                    <div className="checkout-order__meta">
                      <span className="checkout-order__name">{item.name}</span>
                      <QuantityStepper
                        quantity={item.quantity}
                        onIncrease={() => increase(item.id)}
                        onDecrease={() => decrease(item.id)}
                      />
                    </div>
                    <span className="checkout-order__line">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                    <button
                      type="button"
                      className="checkout-order__remove"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => remove(item.id)}
                    >
                      <X size={15} />
                    </button>
                  </li>
                ))}
              </ul>

              <dl className="checkout-order__totals">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div>
                    <dt>Discount{coupon ? ` (${coupon.code})` : ''}</dt>
                    <dd>-{formatCurrency(discount)}</dd>
                  </div>
                )}
                <div className="checkout-order__total">
                  <dt>Total</dt>
                  <dd>{formatCurrency(total)}</dd>
                </div>
              </dl>

              <Button
                type="submit"
                form="checkout-form"
                variant="primary-solid"
                className="checkout-order__submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving order…' : 'Place Order'}
              </Button>
              {submitError && <p className="checkout-form__error" role="alert">{submitError}</p>}
            </aside>
          </div>
        )}
      </section>
    </>
  );
}

export default Checkout;
