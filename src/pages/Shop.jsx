import HeroBanner from '../components/common/HeroBanner';
import ProductGrid from '../components/product/ProductGrid';
import FeaturedProductShowcase from '../components/common/FeaturedProductShowcase';
import NewsletterSubscribe from '../components/common/NewsletterSubscribe';
import { useProducts } from '../context/ProductsContext';
import './Shop.css';

function Shop() {
  const { shopProducts, error: catalogError } = useProducts();
  return (
    <>
      <HeroBanner
        title="Shop"
        description="Discover furniture selected for comfort, durability, and everyday living."
        exploreTo="/services"
      />

      <section className="shop-section container">
        {catalogError && (
          <p role="status">
            Live prices are unavailable; showing the sample catalog. {catalogError}
          </p>
        )}
        <ProductGrid products={shopProducts} columns={4} />
      </section>

      <FeaturedProductShowcase />
      <NewsletterSubscribe />
    </>
  );
}

export default Shop;
