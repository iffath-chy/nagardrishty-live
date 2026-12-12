import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);

  function handleLogout() {
    logout();
    close();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand" onClick={close}>
          Nagar<span>Drishty</span>
        </Link>

        <button className="menu-btn" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? '✕' : '☰'}
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/" end className="link" onClick={close}>Home</NavLink>
          <NavLink to="/map" className="link" onClick={close}>Issue Map</NavLink>
          {user && <NavLink to="/dashboard" className="link" onClick={close}>Dashboard</NavLink>}
          {user && <NavLink to="/reports" className="link" onClick={close}>Community</NavLink>}
          {user && <NavLink to="/report/new" className="link" onClick={close}>Report</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" className="link" onClick={close}>Admin</NavLink>}

          <div className="nav-actions">
            {user ? (
              <>
                <span className="nav-user">Hi, {user.name.split(' ')[0]}</span>
                <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost" onClick={close}>Log in</Link>
                <Link to="/register" className="btn btn-primary" onClick={close}>Sign up</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}