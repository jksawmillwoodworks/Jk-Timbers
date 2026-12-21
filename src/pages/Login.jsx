import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import HeroBanner from '../components/common/HeroBanner';
import { useAuth } from '../context/AuthContext';
import './Login.css';

function Login() {
  const { isAuthenticated, authReady, isFirebaseConfigured, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requestedDestination = new URLSearchParams(location.search).get('redirect');
  const destination = ['/checkout', '/admin'].includes(requestedDestination)
    ? requestedDestination
    : '/account/profile';

  if (authReady && isAuthenticated) return <Navigate to={destination} replace />;

  async function handleGoogleSignIn() {
    setError('');
    setIsSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(destination, { replace: true });
    } catch (authError) {
      setError(authError.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <HeroBanner
        title="Welcome Back"
        description="Sign in with Google to continue shopping and keep track of your J.K Traders orders."
        imageAlt="Modern green sofa in a bright living room"
      />

      <section className="login-section container">
        <div className="login-card">
          <p className="login-card__eyebrow">J.K Traders and Wood Works</p>
          <h2 className="login-card__heading">Sign in to your account</h2>
          <p className="login-card__sub">
            Use your Google account for a secure, quick sign-in. New accounts are created on your first sign-in.
          </p>

          {!isFirebaseConfigured && (
            <p className="login-message login-message--notice" role="status">
              Customer login is not configured yet. Follow the Firebase setup steps in README before enabling sign-in.
            </p>
          )}

          <button
            type="button"
            className="login-google"
            onClick={handleGoogleSignIn}
            disabled={!isFirebaseConfigured || isSubmitting}
          >
            <svg className="login-google__mark" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.1 5.1 0 0 1-2.2 3.31v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z" />
              <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88l3.69-2.84Z" />
              <path fill="#EA4335" d="M12 5.37c1.62 0 3.06.56 4.21 1.65l3.15-3.15C17.45 2.1 14.97 1 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z" />
            </svg>
            {isSubmitting ? 'Connecting to Google…' : 'Continue with Google'}
          </button>

          {error && <p className="login-message login-message--error" role="alert">{error}</p>}

          <p className="login-card__foot">
            By continuing, you agree to J.K Traders and Wood Works&rsquo;{' '}
            <Link to="/terms">Terms</Link> &amp; <Link to="/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </section>
    </>
  );
}

export default Login;
