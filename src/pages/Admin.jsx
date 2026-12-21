import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { apiRequest } from '../utils/api';
import { formatCurrency } from '../utils/currency';
import './Admin.css';

function Admin() {
  const { user, isAuthenticated, isAdmin, authReady, isFirebaseConfigured } = useAuth();
  const { products, refresh } = useProducts();
  const [orders, setOrders] = useState([]);
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingId, setSavingId] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [productResult, orderResult] = await Promise.all([
        apiRequest('/api/admin/products'),
        apiRequest('/api/admin/orders'),
      ]);
      setPrices(Object.fromEntries(productResult.products.map((product) => [
        product.id,
        String(product.price),
      ])));
      setOrders(orderResult.orders);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) loadAdminData();
  }, [isAdmin, loadAdminData]);

  async function savePrice(productId) {
    if (prices[productId] === '' || !Number.isFinite(Number(prices[productId]))) {
      setError('Enter a valid product price in INR.');
      return;
    }
    setSavingId(productId);
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/products', {
        method: 'PUT',
        body: JSON.stringify({ productId, price: Number(prices[productId]) }),
      });
      const catalogRefreshed = await refresh();
      if (!catalogRefreshed) {
        setError('Price was saved, but the live catalog could not be refreshed. Reload the page to check it.');
        return;
      }
      setNotice('Price saved. The updated catalog is now live.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  async function updateOrder(orderId, changes) {
    setSavingId(orderId);
    setError('');
    setNotice('');
    try {
      const { order } = await apiRequest('/api/admin/orders', {
        method: 'PATCH',
        body: JSON.stringify({ orderId, ...changes }),
      });
      setOrders((current) => current.map((item) => item.id === orderId ? order : item));
      setNotice(order.sheetSyncStatus === 'synced'
        ? `Order ${order.number} updated and synced to Google Sheets.`
        : `Order ${order.number} was updated in Firebase; Google Sheets sync is pending.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  async function retrySheetSync(orderId) {
    setSavingId(orderId);
    setError('');
    setNotice('');
    try {
      const { order } = await apiRequest('/api/admin/orders', {
        method: 'PATCH',
        body: JSON.stringify({ orderId, retrySheetSync: true }),
      });
      setOrders((current) => current.map((item) => item.id === orderId ? order : item));
      setNotice(`Order ${order.number} synced to Google Sheets.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingId('');
    }
  }

  if (!authReady) {
    return <main className="admin-page container"><p>Checking your account…</p></main>;
  }

  if (!isAuthenticated) {
    return (
      <main className="admin-page container">
        <section className="admin-panel">
          <h1>Store administration</h1>
          <p>Sign in with the store administrator account to continue.</p>
          {!isFirebaseConfigured && <p role="alert">Firebase is not configured. See the setup steps in README.</p>}
          <Button as={Link} to="/login?redirect=%2Fadmin" variant="dark">Admin sign in</Button>
        </section>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="admin-page container">
        <section className="admin-panel">
          <h1>Admin access required</h1>
          <p>This account does not have the store administrator role.</p>
          <Button as={Link} to="/" variant="dark">Return to the store</Button>
        </section>
      </main>
    );
  }

  const orderStatuses = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

  return (
    <main className="admin-page container">
      <header className="admin-page__header">
        <div>
          <p className="admin-page__eyebrow">J.K Traders and Wood Works</p>
          <h1>Store administration</h1>
          <p>Signed in as {user.email}. Product prices are in Indian rupees.</p>
        </div>
        <Button type="button" variant="outline-dark" onClick={loadAdminData} disabled={loading}>
          Refresh
        </Button>
      </header>

      {error && <p className="admin-message admin-message--error" role="alert">{error}</p>}
      {notice && <p className="admin-message" role="status">{notice}</p>}
      {loading ? <p>Loading store data…</p> : (
        <>
          <section className="admin-panel">
            <h2>Product prices</h2>
            <ul className="admin-product-list">
              {products.map((product) => (
                <li key={product.id} className="admin-product">
                  <img src={product.image} alt="" />
                  <div className="admin-product__name">
                    <strong>{product.name}</strong>
                    <span>Current price: {formatCurrency(product.price)}</span>
                  </div>
                  <label>
                    <span className="sr-only">New price for {product.name}</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={prices[product.id] ?? product.price}
                      onChange={(event) => setPrices((current) => ({
                        ...current,
                        [product.id]: event.target.value,
                      }))}
                    />
                  </label>
                  <Button
                    type="button"
                    variant="dark"
                    disabled={savingId === product.id}
                    onClick={() => savePrice(product.id)}
                  >
                    {savingId === product.id ? 'Saving…' : 'Save price'}
                  </Button>
                </li>
              ))}
            </ul>
          </section>

          <section className="admin-panel">
            <h2>Orders and payments <span>({orders.length})</span></h2>
            {orders.length === 0 ? <p>No customer orders yet.</p> : (
              <ul className="admin-order-list">
                {orders.map((order) => (
                  <li key={order.id} className="admin-order">
                    <div className="admin-order__header">
                      <div>
                        <strong>{order.number}</strong>
                        <span>{order.name} · {order.email}</span>
                        <span>{order.address}</span>
                      </div>
                      <strong>{formatCurrency(order.total)}</strong>
                    </div>
                    <p>
                      {order.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')}
                    </p>
                    {order.transactionId && (
                      <p>UPI payment reference: <strong>{order.transactionId}</strong></p>
                    )}
                    {order.upiTransactionId && (
                      <p>
                        Customer UPI transaction ID / UTR (verify in bank app):{' '}
                        <strong>{order.upiTransactionId}</strong>
                      </p>
                    )}
                    <p>
                      Spreadsheet sync: <strong>
                        {order.sheetSyncStatus === 'synced' ? 'Synced' : 'Pending'}
                      </strong>
                    </p>
                    {order.sheetSyncStatus !== 'synced' && (
                      <Button
                        type="button"
                        variant="outline-dark"
                        disabled={savingId === order.id}
                        onClick={() => retrySheetSync(order.id)}
                      >
                        {savingId === order.id ? 'Syncing…' : 'Retry Sheets sync'}
                      </Button>
                    )}
                    <div className="admin-order__controls">
                      <label>
                        Delivery status
                        <select
                          value={order.status}
                          onChange={(event) => updateOrder(order.id, { status: event.target.value })}
                          disabled={savingId === order.id}
                        >
                          {orderStatuses.map((status) => <option key={status}>{status}</option>)}
                        </select>
                      </label>
                      <div>
                        <span>Payment: <strong>{order.paymentStatus}</strong></span>
                        {order.paymentMethod === 'upi' && order.paymentStatus !== 'Paid' && (
                          <Button
                            type="button"
                            variant="primary-solid"
                            disabled={savingId === order.id}
                            onClick={() => updateOrder(order.id, { paymentStatus: 'Paid' })}
                          >
                            Mark payment verified
                          </Button>
                        )}
                        {order.paymentMethod === 'cod' && order.paymentStatus !== 'Paid' && (
                          <Button
                            type="button"
                            variant="primary-solid"
                            disabled={savingId === order.id}
                            onClick={() => updateOrder(order.id, { paymentStatus: 'Paid' })}
                          >
                            Mark cash collected
                          </Button>
                        )}
                      </div>
                    </div>
                    <small>Verify the payment in your UPI/bank app before marking it paid.</small>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default Admin;
