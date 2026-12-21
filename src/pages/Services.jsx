import { Link } from 'react-router-dom';
import HeroBanner from '../components/common/HeroBanner';
import Button from '../components/common/Button';
import FeatureItem from '../components/features/FeatureItem';
import ProductGrid from '../components/product/ProductGrid';
import TestimonialCarousel from '../components/testimonial/TestimonialCarousel';
import FeaturedProductShowcase from '../components/common/FeaturedProductShowcase';
import NewsletterSubscribe from '../components/common/NewsletterSubscribe';
import HorizontalScrollRail from '../components/common/HorizontalScrollRail';
import { servicesFeatures } from '../data/features';
import { useProducts } from '../context/ProductsContext';
import { testimonials } from '../data/testimonials';
import './Services.css';

function Services() {
  const { products } = useProducts();
  return (
    <>
      <HeroBanner
        title="Services"
        description="Explore practical furniture, delivery, and woodwork services tailored to your space."
        exploreTo="/services"
      />
      <section className="services-section container services-grid">
        <HorizontalScrollRail>
          <div className="services-grid__items">
            {servicesFeatures.map((f) => (
              <FeatureItem key={f.id} feature={f} variant="service" />
            ))}
          </div>
        </HorizontalScrollRail>
      </section>

      <section className="services-section container crafted">
        <div className="crafted__text">
          <h2>Craftedwith excellent material.</h2>
          <p>
            Donec vitae odio quis nisidapibus malesuada.Nullam acaliquet velit. Aliquam
            vulputata velit imperdiet dolor tempor tristique.
          </p>
          <Button as={Link} to="/shop" variant="dark">
            Explore
          </Button>
        </div>
        <ProductGrid products={products} columns={3} className="explore-product-rail" />
      </section>

      <TestimonialCarousel testimonials={testimonials} />
      <FeaturedProductShowcase />
      <NewsletterSubscribe />
    </>
  );
}

export default Services;
