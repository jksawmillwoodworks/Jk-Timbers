import { Link } from 'react-router-dom';
import { FacebookIcon, InstagramIcon } from '../common/SocialIcons';
import './Footer.css';

const FOOTER_COLUMNS = [
  {
    heading: 'Company',
    links: [
      { label: 'Home', to: '/' },
      { label: 'About Us', to: '/about' },
      { label: 'Services', to: '/services' },
      { label: 'Blog', to: '/blog' },
      { label: 'Contact Us', to: '/contact' },
    ],
  },
  {
    heading: 'Shopping',
    links: [
      { label: 'Shop', to: '/shop' },
      { label: 'Cart', to: '/cart' },
      { label: 'Nordic Chair', to: '/products/nordic-chair' },
      { label: 'Kruzo Chair', to: '/products/kruzo-chair' },
      { label: 'Ergonomic Chair', to: '/products/ergonomic-chair' },
    ],
  },
  {
    heading: 'Account',
    links: [
      { label: 'Profile', to: '/account/profile' },
      { label: 'Orders', to: '/account/orders' },
      { label: 'Saved Addresses', to: '/account/address' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Terms & Conditions', to: '/terms' },
      { label: 'Privacy Policy', to: '/privacy' },
    ],
  },
];

const SOCIAL_LINKS = [
  { label: 'Facebook', Icon: FacebookIcon, href: '#' },
  { label: 'Instagram', Icon: InstagramIcon, href: 'https://www.instagram.com/jktraderswoodworks/' },
];

function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <Link to="/" className="footer__logo">
              <img src="/jktraderswoodworks-logo.png" alt="J.K Traders and Wood Works" />
            </Link>
            <p className="footer__blurb">
              J.K Traders and Wood Works<br />
              Opposite Nayara Petrol Pump<br />
              Muttaikadu, Kanyakumari District<br />
              9600715191 | 9442038481
            </p>
            <ul className="footer__social">
              {SOCIAL_LINKS.map(({ label, Icon, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    aria-label={label}
                    className="footer__social-link"
                    target={href === '#' ? undefined : '_blank'}
                    rel={href === '#' ? undefined : 'noopener noreferrer'}
                  >
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav className="footer__columns" aria-label="Footer">
            {FOOTER_COLUMNS.map((col) => (
              <ul key={col.heading} className="footer__column">
                <li className="footer__column-heading">{col.heading}</li>
                {col.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
        </div>

        <div className="footer__bottom">
          <p>Copyright @2026 J.K Traders and Wood Works. All Rights Reserved.</p>
          <div className="footer__legal">
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/privacy">Privacy Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
