import { RefreshCw, TriangleAlert } from 'lucide-react';
import Message from './Message.jsx';

export default function LoadError({ title, level, onRetry }) {
  return (
    <Message icon={TriangleAlert} level={level} error title={title} action={<button type="button" className="btn secondary" onClick={onRetry}><RefreshCw className="icon" />Retry</button>}>
      Check that the main PC is on and connected to the same Wi-Fi, then retry.
    </Message>
  );
}
