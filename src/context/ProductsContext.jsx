import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { products as starterProducts } from '../data/products';
import { apiRequest } from '../utils/api';

const ProductsContext = createContext(null);

function makeShopProducts(products) {
  if (!products.length) return [];
  return Array.from({ length: 8 }, (_, index) => {
    const product = products[index % products.length];
    return { ...product, id: `${product.id}-${index}` };
  });
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(starterProducts);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { products: catalog } = await apiRequest('/api/products');
      if (!Array.isArray(catalog)) {
        throw new Error('The server did not return a valid product catalog.');
      }
      setProducts(catalog);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ products, shopProducts: makeShopProducts(products), loading, error, refresh }),
    [products, loading, error, refresh]
  );
  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const context = useContext(ProductsContext);
  if (!context) throw new Error('useProducts must be used within a ProductsProvider');
  return context;
}
