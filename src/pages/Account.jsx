import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import AccountSidebar from '../components/account/AccountSidebar';
import { useAuth } from '../context/AuthContext';
import { useOrders } from '../context/OrdersContext';
import { useWishlist } from '../context/WishlistContext';
import './Account.css';

/** Account area layout: persistent sidebar + routed panel (<Outlet />). */
function Account() {
  const { user, isAuthenticated, isAdmin, authReady, logout } = useAuth();
  const { count: orderCount } = useOrders();
  const { count: wishlistCount } = useWishlist();
  const navigate = useNavigate();

  if (!authReady) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const fullName =
    [user.firstName, user.lastName].filter(Boolean).join(' ') || 'J.K Traders and Wood Works Member';

  return (
    <>
      <section className="account-section container">
        <AccountSidebar
          user={{ ...user, name: fullName, isAdmin }}
          badges={{
            orders: orderCount,
            wishlist: wishlistCount,
          }}
          onLogout={() => {
            logout();
            navigate('/');
          }}
        />

        <div className="account-panel">
          <Outlet />
        </div>
      </section>
    </>
  );
}

export default Account;
