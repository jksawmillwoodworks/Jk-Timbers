import HeroBanner from '../components/common/HeroBanner';
import BlogCard from '../components/blog/BlogCard';
import TestimonialCarousel from '../components/testimonial/TestimonialCarousel';
import FeaturedProductShowcase from '../components/common/FeaturedProductShowcase';
import NewsletterSubscribe from '../components/common/NewsletterSubscribe';
import HorizontalScrollRail from '../components/common/HorizontalScrollRail';
import { blogPosts } from '../data/blogPosts';
import { testimonials } from '../data/testimonials';
import './Blog.css';

function Blog() {
  return (
    <>
      <HeroBanner
        title="Blog"
        description="Furniture ideas, wood care tips, and design inspiration from J.K Traders and Wood Works."
        exploreTo="/services"
      />
      <section className="blog-section container blog-grid">
        <HorizontalScrollRail>
          <div className="blog-grid__items">
            {blogPosts.map((post) => (
              <BlogCard key={post.id} post={post} />
            ))}
          </div>
        </HorizontalScrollRail>
      </section>

      <TestimonialCarousel testimonials={testimonials} />
      <FeaturedProductShowcase />
      <NewsletterSubscribe />
    </>
  );
}

export default Blog;
