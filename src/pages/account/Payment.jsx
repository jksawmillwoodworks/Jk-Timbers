import { availablePaymentMethods } from '../../data/paymentOptions';
import './AccountPage.css';

function Payment() {
  return (
    <div className="account-card" data-reveal>
      <header className="account-card__head">
        <h2 className="account-card__title">Payment Options</h2>
        <p className="account-card__sub">
          Choose a payment option at checkout. Card payments are not enabled, and this site does not store card details.
        </p>
      </header>

      <ul className="pm-accepted__grid">
        {availablePaymentMethods.map((method) => (
          <li key={method.id} className="pm-accepted__item">
            <span className={`pm-accepted__tag pm-accepted__tag--${method.kind}`}>
              {method.name}
            </span>
            <span className="pm-accepted__blurb">{method.blurb}</span>
          </li>
        ))}
      </ul>

      <p className="account-card__sub">
        UPI orders remain pending until the store checks the payment and confirms it in the order record.
      </p>
    </div>
  );
}

export default Payment;
