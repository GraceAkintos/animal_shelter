/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Profile.jsx
 * Lets logged-in users view and edit their profile and change their password.
 */

import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Card, Input, PageHeader } from '../components/ui';

const emptyPasswords = {
  current_password: '',
  new_password: '',
  confirm_password: '',
};

export default function Profile() {
  const { user, setUser } = useAuth();
  const userId = user?.id;
  const [result, setResult] = useState({ userId: null, profile: null, error: '' });
  const [form, setForm] = useState({ full_name: '', email: '', phone: '' });
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  useEffect(() => {
    if (!userId) return;
    let ignore = false;
    api.get('/auth/profile')
      .then((res) => {
        if (!ignore) {
          const profile = res.data.profile;
          if (profile) {
            setForm({
              full_name: profile.full_name,
              email: profile.email,
              phone: profile.phone || '',
            });
          }
          setResult({ userId, profile, error: '' });
        }
      })
      .catch((err) => {
        if (!ignore) setResult({ userId, profile: null, error: getErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, [userId]);

  function changeProfile(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function changePassword(event) {
    const { name, value } = event.target;
    setPasswords((previous) => ({ ...previous, [name]: value }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileError('');
    setProfileSuccess('');
    try {
      const res = await api.patch('/auth/profile', form);
      // Other pages read AuthContext, so keep their name/email prefills current.
      setUser(res.data.user);
      setForm({
        full_name: res.data.user.name,
        email: res.data.user.email,
        phone: form.phone.trim(),
      });
      setProfileSuccess('Your profile has been updated.');
    } catch (err) {
      setProfileError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(event) {
    event.preventDefault();
    if (savingPassword) return;
    setPasswordError('');
    setPasswordSuccess('');
    if (passwords.new_password !== passwords.confirm_password) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', {
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswords(emptyPasswords);
      setPasswordSuccess('Your password has been changed.');
    } catch (err) {
      setPasswordError(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  }

  const loading = result.userId !== userId;

  return (
    <div className="space-y-6">
      <PageHeader title="My profile" />
      {loading ? (
        <p role="status">Loading your profile…</p>
      ) : result.error ? (
        <Alert>{result.error}</Alert>
      ) : !result.profile ? (
        <Card><p>No profile details are available.</p></Card>
      ) : (
        <>
          <p className="text-slate-600">
            Member since {new Date(result.profile.created_at).toLocaleDateString()}
          </p>
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card title="Account details">
              <form onSubmit={saveProfile} className="space-y-4">
                <Alert type="success">{profileSuccess}</Alert>
                <Alert>{profileError}</Alert>
                <fieldset disabled={savingProfile} className="space-y-4">
                  <legend className="sr-only">Edit your account details</legend>
                  <Input
                    id="profile-name" label="Full name" name="full_name"
                    autoComplete="name" minLength={2} required
                    value={form.full_name} onChange={changeProfile}
                  />
                  <Input
                    id="profile-email" label="Email" name="email" type="email"
                    autoComplete="email" required
                    value={form.email} onChange={changeProfile}
                  />
                  <Input
                    id="profile-phone" label="Phone (optional)" name="phone" type="tel"
                    autoComplete="tel" maxLength={20}
                    value={form.phone} onChange={changeProfile}
                  />
                </fieldset>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save profile'}
                </Button>
              </form>
            </Card>

            <Card title="Change password">
              <form onSubmit={savePassword} className="space-y-4">
                <Alert type="success">{passwordSuccess}</Alert>
                <Alert>{passwordError}</Alert>
                <fieldset disabled={savingPassword} className="space-y-4">
                  <legend className="sr-only">Enter your current and new password</legend>
                  <Input
                    id="profile-current-password" label="Current password"
                    name="current_password" type="password" autoComplete="current-password"
                    value={passwords.current_password} onChange={changePassword} required
                  />
                  <Input
                    id="profile-new-password" label="New password (at least 8 characters)"
                    name="new_password" type="password" autoComplete="new-password" minLength={8}
                    value={passwords.new_password} onChange={changePassword} required
                  />
                  <Input
                    id="profile-confirm-password" label="Confirm new password"
                    name="confirm_password" type="password" autoComplete="new-password" minLength={8}
                    value={passwords.confirm_password} onChange={changePassword} required
                  />
                </fieldset>
                <Button type="submit" disabled={savingPassword}>
                  {savingPassword ? 'Changing…' : 'Change password'}
                </Button>
              </form>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
