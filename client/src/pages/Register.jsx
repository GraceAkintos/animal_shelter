/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Register.jsx
 * Create an account (#1).
 */
import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api';
import { Alert, AuthCard, Button, Input } from '../components/ui';

export default function Register() {
  const { user, register } = useAuth();
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/animals" replace />;

  const updateField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    // Quick check in the browser, the server still validates everything
    if (form.password !== form.confirm) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await register({ full_name: form.full_name, email: form.email, phone: form.phone, password: form.password });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Create an account" subtitle="Apply to adopt, volunteer, and save your favorite animals.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert>{error}</Alert>
        <Input label="Full name" id="full_name" name="full_name" autoComplete="name" required value={form.full_name} onChange={updateField} />
        <Input label="Email" id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={updateField} />
        <Input label="Phone (optional)" id="phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateField} />
        <Input label="Password (at least 8 characters)" id="password" name="password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={updateField} />
        <Input label="Confirm password" id="confirm" name="confirm" type="password" autoComplete="new-password" required value={form.confirm} onChange={updateField} />
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account? <Link to="/login" className="font-medium text-slate-800 underline">Log in</Link>
      </p>
    </AuthCard>
  );
}