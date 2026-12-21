import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { apiRequest } from '../utils/api';

const OrdersContext = createContext(null);

const STATUS_FLOW = ['Processing', 'Packed', 'Shipped', 'Delivered'];

export function OrdersProvider({ children }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!user) {
      setOrders([]);
      setError('');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    apiRequest('/api/orders')
      .then(({ orders: loadedOrders }) => {
        if (!Array.isArray(loadedOrders)) {
          throw new Error('The server did not return a valid order list.');
        }
        if (active) setOrders(loadedOrders);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.uid]);

  const placeOrder = useCallback(async (draft) => {
    const { order, paymentUri } = await apiRequest('/api/orders', {
      method: 'POST',
      body: JSON.stringify(draft),
    });
    if (!order || typeof order !== 'object') {
      throw new Error('The server did not return a valid order confirmation.');
    }
    const placedOrder = { ...order, paymentUri };
    setOrders((prev) => [placedOrder, ...prev]);
    return placedOrder;
  }, []);

  const updateOrder = useCallback(async (id, patch) => {
    const { order } = await apiRequest('/api/orders', {
      method: 'PATCH',
      body: JSON.stringify({ orderId: id, ...patch }),
    });
    setOrders((prev) => prev.map((item) => (item.id === id ? order : item)));
    return order;
  }, []);

  const submitUpiTransactionId = useCallback(
    (id, upiTransactionId) => updateOrder(id, { upiTransactionId }),
    [updateOrder]
  );
  const cancelOrder = useCallback((id) => updateOrder(id, { status: 'Cancelled' }), [updateOrder]);
  const advanceStatus = useCallback((id) => updateOrder(id, { status: 'Delivered' }), [updateOrder]);
  const clearOrders = useCallback(() => setOrders([]), []);

  const value = useMemo(
    () => ({
      orders,
      count: orders.length,
      loading,
      error,
      placeOrder,
      submitUpiTransactionId,
      advanceStatus,
      cancelOrder,
      clearOrders,
    }),
    [orders, loading, error, placeOrder, submitUpiTransactionId, advanceStatus, cancelOrder, clearOrders]
  );

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrders must be used within an OrdersProvider');
  return ctx;
}

export { STATUS_FLOW };
