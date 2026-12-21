import { Link } from 'react-router-dom';
import { Package, Truck, Heart, ArrowRight, ShoppingCart } from 'lucide-react';
import { useOrders } from '../../context/OrdersContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';

function AccountOverview({ user }) {
  const { orders } = useOrders();
  const { items: wishlistItems, count: wishlistCount, remove: removeWishlistItem } = useWishlist();
  const { count: cartCount, addItem } = useCart();

  const inProgress = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
  ).length;

  const memberSince = user.memberSince
    ? new Date(user.memberSince).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      })
    : null;

  const stats = [
    { label: 'Total orders', value: orders.length, to: '/account/orders', icon: Package },
    { label: 'In progress', value: inProgress, to: '/account/orders', icon: Truck },
    { label: 'Wishlist', value: wishlistCount, to: '/account/wishlist', icon: Heart },
  ];

  const missing = [];
  if (!user.phone) missing.push({ label: 'Add a phone number', to: '/account/profile' });
  if (!user.address) missing.push({ label: 'Add a delivery address', to: '/account/address' });

  return (
    <section className="account-overview" data-reveal>
      <div className="account-overview__intro">
        <h2 className="account-overview__title">
          Welcome back{user.firstName ? `, ${user.firstName}` : ''}
        </h2>
        <p className="account-overview__sub">
          {memberSince ? `J.K Traders and Wood Works member since ${memberSince}.` : 'Your J.K Traders and Wood Works account at a glance.'}
        </p>
      </div>

      <div className="account-overview__stats">
        {stats.map(({ label, value, to, icon: Icon }) => (
          <Link key={label} to={to} className="account-stat">
            <span className="account-stat__icon">
              <Icon size={18} strokeWidth={1.75} />
            </span>
            <span className="account-stat__value">{value}</span>
            <span className="account-stat__label">{label}</span>
          </Link>
        ))}
      </div>

      {missing.length > 0 && (
        <div className="account-overview__todo">
          <p className="account-overview__todo-title">Finish setting up your account</p>
          <ul>
            {missing.map((m) => (
              <li key={m.label}>
                <Link to={m.to}>
                  {m.label}
                  <ArrowRight size={15} strokeWidth={2} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="account-overview__saved">
        <div className="account-overview__saved-head">
          <div>
            <p className="account-overview__saved-title">Saved for later</p>
            <p className="account-overview__saved-sub">
              {cartCount ? `${cartCount} piece${cartCount === 1 ? '' : 's'} in your cart.` : 'Keep your favourite chairs close.'}
            </p>
          </div>
          <Link to="/account/wishlist" className="account-overview__saved-link">
            View wishlist <ArrowRight size={15} strokeWidth={2} />
          </Link>
        </div>
        {wishlistItems.length > 0 ? (
          <ul className="account-overview__saved-list">
            {wishlistItems.slice(0, 3).map((item) => (
              <li key={item.id} className="account-overview__saved-item">
                <img src={item.image} alt="" />
                <span>{item.name}</span>
                <button
                  type="button"
                  className="account-overview__saved-cart"
                  aria-label={`Add ${item.name} to cart`}
                  onClick={() => {
                    addItem(item);
                    removeWishlistItem(item.id);
                  }}
                >
                  <ShoppingCart size={15} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Link to="/shop" className="account-overview__saved-empty">
            Browse chairs <ArrowRight size={15} strokeWidth={2} />
          </Link>
        )}
      </div>
    </section>
  );
}

export default AccountOverview;
