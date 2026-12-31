import { createContext, useContext, useEffect, useState } from 'react';
import { api, setSignedOutHandler } from '../api/index.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // user is undefined while the session is being checked, null when signed out.
  const [state, setState] = useState({ user: undefined, loggedOut: false });

  useEffect(() => {
    let current = true;
    setSignedOutHandler(() => setState({ user: null, loggedOut: false }));
    api.me().then(
      ({ user }) => current && setState({ user, loggedOut: false }),
      () => current && setState({ user: null, loggedOut: false }),
    );
    return () => {
      current = false;
    };
  }, []);

  const login = async (name, password) => {
    const { user } = await api.login(name, password);
    setState({ user, loggedOut: false });
  };
  // loggedOut stops the next person being sent back to the page you left.
  const logout = async () => {
    await api.logout();
    setState({ user: null, loggedOut: true });
  };

  const refresh = async () => {
    const { user } = await api.me();
    setState({ user, loggedOut: false });
  };

  const value = { ...state, isAdmin: state.user?.role === 'admin', login, logout, refresh };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
