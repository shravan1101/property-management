import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TextField } from './Field.jsx';

// Types freely and reports the text after a short pause. Without onSearch,
// nothing is reported until the form is sent.
export function useTypedSearch(value, onSearch) {
  const [typed, setTyped] = useState(value);
  const [seen, setSeen] = useState(value);
  // Follow the value when it changes elsewhere: a chip, the top bar, Back.
  if (value !== seen) {
    setSeen(value);
    if (value !== typed.trim()) setTyped(value);
  }

  useEffect(() => {
    if (!onSearch || typed.trim() === value) return undefined;
    const timer = setTimeout(() => onSearch(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed, value, onSearch]);

  return [typed, setTyped];
}

export default function SearchBox({ value, onSearch, placeholder }) {
  const [typed, setTyped] = useTypedSearch(value, onSearch);
  return <TextField label="Search" type="search" name="q" icon={Search} placeholder={placeholder} value={typed} onChange={(event) => setTyped(event.target.value)} />;
}
