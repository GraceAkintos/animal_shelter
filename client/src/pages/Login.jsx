/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Login.jsx
 * Log in page (#1), with one-click demo accounts for testing.
 */
import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api';
import { Alert, AuthCard, Button, Input } from '../components/ui';

const DEMO_PASSWORD = 'Demo123!';
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@demo.com' },
  { label: 'User', email: 'user@demo.com' },
  { label: 'Volunteer', email: 'volunteer@demo.com' },
];

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Once logged in: go back to the page they wanted, or admins to the dashboard, everyone else to the animals
  if (user) {
    const fallback = user.role === 'admin' ? '/admin' : '/animals';
    return <Navigate to={location.state?.from || fallback} replace />;
  }

  // One handler for every field, uses the input's name="..." to know which value to update
  const updateField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser's default full-page form submit
    setError('');
    setSubmitting(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Log in" subtitle="Track your applications and save favorite animals.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert type="success">{location.state?.message}</Alert>
        <Alert>{error}</Alert>
        <Input label="Email" id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={updateField} />
        <Input label="Password" id="password" name="password" type="password" autoComplete="current-password" required value={form.password} onChange={updateField} />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        New here? <Link to="/register" className="font-medium text-slate-800 underline">Create an account</Link>
      </p>

      <div className="mt-6 border-t border-slate-200 pt-4">
        <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Demo accounts (password: {DEMO_PASSWORD})</p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => setForm({ email: account.email, password: DEMO_PASSWORD })}
              className="rounded-md border border-slate-200 px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>
    </AuthCard>
  );
}