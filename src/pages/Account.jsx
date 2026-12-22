import { Link, Navigate, Outlet, useNavigate, useRouteError } from 'react-router-dom';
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

  if (!authReady) {
    return (
      <section className="account-section container">
        <div className="account-loading" role="status" aria-live="polite">
          <h1>Loading your account</h1>
          <p>We’re checking your sign-in. Your profile will appear shortly.</p>
        </div>
      </section>
    );
  }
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

export function AccountRouteError() {
  const error = useRouteError();
  console.error('Account page failed to render:', error);

  return (
    <section className="account-section container">
      <div className="account-loading" role="alert">
        <h1>We couldn’t load your account</h1>
        <p>Please refresh the page. If the problem continues, sign out and sign in again.</p>
        <Link to="/shop">Continue shopping</Link>
      </div>
    </section>
  );
}
