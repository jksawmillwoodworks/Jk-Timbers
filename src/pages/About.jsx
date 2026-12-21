import HeroBanner from '../components/common/HeroBanner';
import FeatureItem from '../components/features/FeatureItem';
import TeamMemberCard from '../components/team/TeamMemberCard';
import TestimonialCarousel from '../components/testimonial/TestimonialCarousel';
import FeaturedProductShowcase from '../components/common/FeaturedProductShowcase';
import NewsletterSubscribe from '../components/common/NewsletterSubscribe';
import HorizontalScrollRail from '../components/common/HorizontalScrollRail';
import { features } from '../data/features';
import { teamWithBio } from '../data/team';
import { testimonials } from '../data/testimonials';
import './About.css';

const whyChooseImg = '/why-choose-us.png';

function About() {
  return (
    <>
      <HeroBanner
        title="About Us"
        description="Quality furniture and woodwork solutions for homes and businesses in Kanyakumari District."
        exploreTo="/services"
      />

      <section className="about-section container why-choose">
        <div className="why-choose__text">
          <h2>Why Choose Us</h2>
          <p>
            Donec vitae odio quis nisidapibus malesuada. Nullam acaliquet velit. Aliquam
            vulputata velit imperdiet dolor tempor tristique.
          </p>
          <div className="why-choose__features">
            {features.map((f) => (
              <FeatureItem key={f.id} feature={f} />
            ))}
          </div>
        </div>
        <div className="why-choose__media">
          <img src={whyChooseImg} alt="Modern living room styling" />
        </div>
      </section>

      <section className="about-section container team-grid">
        <HorizontalScrollRail>
          <div className="team-grid__items">
            {teamWithBio.map((member) => (
              <TeamMemberCard key={member.id} member={member} />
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

export default About;
