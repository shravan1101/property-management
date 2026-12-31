import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function readChoice() {
  try {
    return localStorage.getItem('theme') || 'device';
  } catch {
    return 'device';
  }
}

export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(readChoice); // light, dark or device
  const [deviceDark, setDeviceDark] = useState(() => media().matches);
  const theme = choice === 'device' ? (deviceDark ? 'dark' : 'light') : choice;

  useEffect(() => {
    const query = media();
    const update = () => setDeviceDark(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setTheme = (next) => {
    setChoice(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Private browsing: the choice lasts for this visit only.
    }
  };

  return <ThemeContext.Provider value={{ choice, theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
