import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import Message from '../components/Message.jsx';
import { usePageTitle } from '../components/usePageTitle.js';

export default function NoAccess() {
  usePageTitle('No access');
  return (
    <Message icon={Lock} level="h1" title="You don't have access to this page" action={<Link className="btn" to="/">Go to dashboard</Link>}>
      Only admins can open it. Ask an admin if you need something changed.
    </Message>
  );
}
