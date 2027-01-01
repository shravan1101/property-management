import { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function read(key, fallback) {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
}

export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(() => read('theme', 'device')); // light, dark, warm or device
  const [day, setDay] = useState(() => read('theme-day', 'light')); // what the top bar button returns to from dark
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
    save('theme', next);
    if (next === 'light' || next === 'warm') {
      setDay(next);
      save('theme-day', next);
    }
  };
  const other = theme === 'dark' ? day : 'dark';

  return <ThemeContext.Provider value={{ choice, theme, other, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
