import { Analytics } from '@vercel/analytics/react';
import AppRouter from './router/AppRouter';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { OrdersProvider } from './context/OrdersContext';
import { ProductsProvider } from './context/ProductsContext';
import './styles/variables.css';
import './styles/global.css';

function App() {
  return (
    <AuthProvider>
      <OrdersProvider>
        <ProductsProvider>
          <WishlistProvider>
            <CartProvider>
              <AppRouter />
              <Analytics />
            </CartProvider>
          </WishlistProvider>
        </ProductsProvider>
      </OrdersProvider>
    </AuthProvider>
  );
}

export default App;
