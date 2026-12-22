import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Button from '../common/Button';
import { STATUS_FLOW, useOrders } from '../../context/OrdersContext';
import { formatCurrency } from '../../utils/currency';

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function OrderCard({ order, onBuyAgain, onCancel, onMarkReceived }) {
  const { submitUpiTransactionId } = useOrders();
  const [open, setOpen] = useState(false);
  const [upiTransactionId, setUpiTransactionId] = useState(order.upiTransactionId || '');
  const [isSubmittingTransaction, setIsSubmittingTransaction] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [invoiceError, setInvoiceError] = useState('');
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const cancelled = order.status === 'Cancelled';
  const canCancel = order.status === 'Processing' || order.status === 'Packed';
  const canConfirm = order.status === 'Shipped';
  const stepIndex = STATUS_FLOW.indexOf(order.status);
  const canSubmitTransaction = order.paymentMethod === 'upi'
    && ['Pending verification', 'Rejected'].includes(order.paymentStatus)
    && !cancelled;
  const invoiceReady = order.paymentMethod === 'cod'
    || Boolean(order.upiTransactionId)
    || order.paymentStatus === 'Paid';

  async function handleSubmitTransaction(event) {
    event.preventDefault();
    setPaymentError('');
    setIsSubmittingTransaction(true);
    try {
      await submitUpiTransactionId(order.id, upiTransactionId.trim());
    } catch (error) {
      setPaymentError(error.message);
    } finally {
      setIsSubmittingTransaction(false);
    }
  }

  async function handleDownloadInvoice() {
    setInvoiceError('');
    setIsDownloadingInvoice(true);
    try {
      const { downloadOrderInvoice } = await import('../../utils/invoice');
      await downloadOrderInvoice(order);
    } catch (error) {
      setInvoiceError(error.message);
    } finally {
      setIsDownloadingInvoice(false);
    }
  }

  return (
    <article className={`order-card${cancelled ? ' order-card--cancelled' : ''}`}>
      <header className="order-card__head">
        <div>
          <p className="order-card__number">{order.number}</p>
          <p className="order-card__date">Placed {formatDate(order.placedAt)}</p>
        </div>
        <span className={`order-card__status order-card__status--${order.status.toLowerCase()}`}>
          {order.status}
        </span>
      </header>

      <div className="order-card__items">
        {order.items.map((item) => (
          <div key={item.id} className="order-card__item">
            <img src={item.image} alt={item.name} className="order-card__thumb" />
            <div className="order-card__item-meta">
              <span className="order-card__item-name">{item.name}</span>
              <span className="order-card__item-qty">
                Qty {item.quantity} &middot; {formatCurrency(item.price)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {!cancelled && (
        <ol className="order-track" aria-label="Order progress">
          {STATUS_FLOW.map((label, i) => (
            <li
              key={label}
              className={`order-track__step${i <= stepIndex ? ' order-track__step--done' : ''}${
                i === stepIndex ? ' order-track__step--current' : ''
              }`}
            >
              <span className="order-track__dot" aria-hidden="true" />
              <span className="order-track__label">{label}</span>
            </li>
          ))}
        </ol>
      )}

      <button
        type="button"
        className="order-card__toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{open ? 'Hide' : 'View'} order details</span>
        <ChevronDown size={16} className={open ? 'order-card__chev order-card__chev--up' : 'order-card__chev'} />
      </button>

      {open && (
        <>
        <dl className="order-card__summary">
          <div>
            <dt>Subtotal</dt>
            <dd>{formatCurrency(order.subtotal)}</dd>
          </div>
          {order.discount > 0 && (
            <div>
              <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
              <dd>-{formatCurrency(order.discount)}</dd>
            </div>
          )}
          <div>
            <dt>Delivery</dt>
            <dd>{order.shipping > 0 ? formatCurrency(order.shipping) : 'Free'}</dd>
          </div>
          {order.address && (
            <div>
              <dt>Ship to</dt>
              <dd>{order.address}</dd>
            </div>
          )}
          {order.payment && (
            <div>
              <dt>Payment</dt>
              <dd>{order.payment}</dd>
            </div>
          )}
          {order.paymentStatus && (
            <div>
              <dt>Payment status</dt>
              <dd>{order.paymentStatus}</dd>
            </div>
          )}
          <div className="order-card__summary-total">
            <dt>Total</dt>
            <dd>{formatCurrency(order.total)}</dd>
          </div>
        </dl>
        {order.paymentUri && canSubmitTransaction && (
          <div className="order-card__payment-qr">
            {!order.upiTransactionId && (
              <>
                <p>Scan to pay {formatCurrency(order.total)} by UPI.</p>
                <QRCodeSVG value={order.paymentUri} size={180} level="M" />
              </>
            )}
            <p>Order payment reference: <strong>{order.transactionId}</strong></p>
            {order.upiTransactionId && (
              <p>Submitted UPI transaction ID / UTR: <strong>{order.upiTransactionId}</strong></p>
            )}
            <small>
              Enter the transaction ID from your UPI app receipt. Payment remains pending until the store verifies it.
            </small>
            <form className="order-card__payment-form" onSubmit={handleSubmitTransaction}>
              <label htmlFor={`upi-transaction-${order.id}`}>UPI transaction ID / UTR</label>
              <input
                id={`upi-transaction-${order.id}`}
                value={upiTransactionId}
                onChange={(event) => setUpiTransactionId(event.target.value)}
                minLength={6}
                maxLength={100}
                autoComplete="off"
                required
              />
              <Button type="submit" variant="dark" disabled={isSubmittingTransaction}>
                {isSubmittingTransaction ? 'Submitting…' : 'Submit payment details'}
              </Button>
              {paymentError && <p className="order-card__error" role="alert">{paymentError}</p>}
            </form>
          </div>
        )}
        {order.upiTransactionId && !canSubmitTransaction && (
          <p>UPI transaction ID / UTR: <strong>{order.upiTransactionId}</strong></p>
        )}
        </>
      )}

      <footer className="order-card__actions">
        <span className="order-card__total-inline">Total {formatCurrency(order.total)}</span>
        <div className="order-card__buttons">
          {invoiceReady && (
            <Button
              type="button"
              variant="outline-dark"
              onClick={handleDownloadInvoice}
              disabled={isDownloadingInvoice}
            >
              {isDownloadingInvoice ? 'Preparing invoice…' : 'Download invoice'}
            </Button>
          )}
          {canConfirm && (
            <Button type="button" variant="primary-solid" onClick={onMarkReceived}>
              Mark as received
            </Button>
          )}
          <Button type="button" variant="dark" onClick={onBuyAgain}>
            Buy again
          </Button>
          {canCancel && (
            <button type="button" className="order-card__cancel" onClick={onCancel}>
              Cancel order
            </button>
          )}
        </div>
      </footer>
      {invoiceError && <p className="order-card__error" role="alert">{invoiceError}</p>}
    </article>
  );
}

export default OrderCard;
