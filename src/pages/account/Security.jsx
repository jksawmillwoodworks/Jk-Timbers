import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import './AccountPage.css';

function Security() {
  const { user, logoutEverywhere, deleteAccount } = useAuth();
  const { clear: clearWishlist } = useWishlist();
  const navigate = useNavigate();

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState('');
  const [isWorking, setIsWorking] = useState(false);

  async function signOutEverywhere() {
    setActionError('');
    setIsWorking(true);
    try {
      await logoutEverywhere();
      navigate('/');
    } catch (error) {
      setActionError(error.message || 'Could not sign out all sessions.');
    } finally {
      setIsWorking(false);
    }
  }

  async function handleDelete() {
    setActionError('');
    setIsWorking(true);
    try {
      await deleteAccount();
      clearWishlist();
      navigate('/');
    } catch (error) {
      setActionError(error.message || 'Could not delete the account.');
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <div className="account-stack">
      <section className="account-card" data-reveal>
        <header className="account-card__head">
          <h2 className="account-card__title">Google sign-in</h2>
          <p className="account-card__sub">
            You are signed in as {user.email || 'your Google account'}. Manage your password and account recovery options in your Google Account.
          </p>
        </header>
      </section>

      <section className="account-card" data-reveal>
        <header className="account-card__head">
          <h2 className="account-card__title">Sessions</h2>
          <p className="account-card__sub">
            Revoke refresh tokens for your other devices and sign out on this browser.
          </p>
        </header>
        <div className="account-card__actions">
          <Button type="button" variant="dark" disabled={isWorking} onClick={signOutEverywhere}>
            <LogOut size={16} strokeWidth={2} /> Sign out everywhere
          </Button>
        </div>
      </section>

      <section className="account-card account-card--danger" data-reveal>
        <header className="account-card__head">
          <h2 className="account-card__title">Delete account</h2>
          <p className="account-card__sub">
            Permanently deletes your Firebase sign-in and local profile. Store order records may be retained for business records. This can&rsquo;t be undone.
          </p>
        </header>
        <label className="account-card__confirm">
          <input
            type="checkbox"
            checked={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.checked)}
          />
          I understand this permanently deletes my sign-in and profile; order records may be retained.
        </label>
        <div className="account-card__actions">
          <Button
            type="button"
            variant="dark"
            className="btn--danger"
            disabled={!confirmDelete || isWorking}
            onClick={handleDelete}
          >
            Delete my account
          </Button>
        </div>
      </section>
      {actionError && <p className="account-card__error" role="alert">{actionError}</p>}
    </div>
  );
}

export default Security;
