import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmNotice, setConfirmNotice] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function validate() {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Please enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email address.';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters.';
    if (form.confirm !== form.password) e.confirm = 'Passwords do not match.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev) {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const result = await register({ name: form.name.trim(), email: form.email, password: form.password });
      if (result.needsConfirmation) setConfirmNotice(true);
      else navigate('/dashboard');
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (confirmNotice) {
    return (
      <div className="auth-page">
        <div className="form-card">
          <h1>Check your email</h1>
          <p className="sub">Your account was created. Please confirm your email address, then log in.</p>
          <Link to="/login" className="btn btn-primary btn-block">Go to log in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <form className="form-card" onSubmit={onSubmit} noValidate>
        <h1>Create your account</h1>
        <p className="sub">Join your community and start making a difference.</p>

        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

        <div className="field">
          <label htmlFor="name">Full name</label>
          <input id="name" name="name" autoComplete="name" value={form.name} onChange={onChange} />
          {errors.name && <div className="error-text">{errors.name}</div>}
        </div>

        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} />
          {errors.email && <div className="error-text">{errors.email}</div>}
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} />
          {errors.password && <div className="error-text">{errors.password}</div>}
        </div>

        <div className="field">
          <label htmlFor="confirm">Confirm password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={onChange} />
          {errors.confirm && <div className="error-text">{errors.confirm}</div>}
        </div>

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Creating account…' : 'Sign up'}
        </button>

        <p className="form-foot">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}