import { Link } from 'react-router';
import Brand from '../components/Brand.jsx';
import Message from '../components/Message.jsx';
import { usePageTitle } from '../components/usePageTitle.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function NotFound() {
  usePageTitle('Page not found');
  const { user } = useAuth();
  const message = (
    <Message
      level="h1"
      title="Page not found"
      mark={<span className="plate lg"><span>404</span></span>}
      action={<Link className="btn" to={user ? '/' : '/login'}>{user ? 'Go to dashboard' : 'Go to login'}</Link>}
    >
      Nothing lives at this address. The link may be old or mistyped.
    </Message>
  );
  // Signed in, it sits inside the app shell. Signed out, it stands alone.
  return user ? message : <main className="doc"><Brand to="/login" />{message}</main>;
}
