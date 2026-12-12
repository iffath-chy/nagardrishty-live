import { createContext, useContext, useEffect, useState } from 'react';
import {
  ApiError, TOKEN_KEY, USER_KEY, UNAUTHORIZED_EVENT,
  getMe, loginUser, logoutApi, registerUser,
} from '../api/api.js';

const AuthContext = createContext(null);

function readCachedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

// Convert backend /auth/me data into the user object the UI uses.
function toUser(me) {
  const profile = me.user.profile;
  return {
    id: me.user.id,
    email: me.user.email,
    name: profile?.full_name || me.user.email.split('@')[0],
    role: profile?.role || 'citizen',
  };
}

function clearStorage() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readCachedUser);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  // Re-validate a saved token when the app loads (auth persistence).
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return undefined;
    let alive = true;
    getMe(token)
      .then((me) => {
        if (!alive) return;
        const fresh = toUser(me);
        localStorage.setItem(USER_KEY, JSON.stringify(fresh));
        setUser(fresh);
      })
      .catch((err) => {
        if (!alive) return;
        // Only drop the session if the token is really rejected; keep it if the server is just unreachable.
        if (err instanceof ApiError && err.status === 401) {
          clearStorage();
          setUser(null);
        }
      })
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  // Any API call that gets a 401 with a saved token logs the user out.
  useEffect(() => {
    const onUnauthorized = () => { clearStorage(); setUser(null); };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  async function startSession(session) {
    const token = session.access_token;
    const me = await getMe(token);
    const next = toUser(me);
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
    return next;
  }

  async function login(credentials) {
    const data = await loginUser(credentials);
    if (!data.session?.access_token) throw new ApiError('Login did not return a session. Please try again.');
    return startSession(data.session);
  }

  // Returns { needsConfirmation: true } when Supabase requires email confirmation first.
  async function register(details) {
    const data = await registerUser(details);
    if (!data.session?.access_token) return { needsConfirmation: true };
    await startSession(data.session);
    return { needsConfirmation: false };
  }

  function logout() {
    const token = localStorage.getItem(TOKEN_KEY);
    clearStorage();
    setUser(null);
    if (token) logoutApi(token).catch(() => {}); // best effort; local state is already cleared
  }

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin: user?.role === 'admin', login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
