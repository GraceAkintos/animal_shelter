/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AdminVolunteerOpportunities.jsx
 * Lets admins create and delete volunteer opportunities and inspect signups.
 */
import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api';
import { Alert, Button, Card, Input, Textarea } from '../../components/ui';

const emptyForm = {
  title: '',
  description: '',
  location: '',
  opportunity_date: '',
  start_time: '',
  end_time: '',
  slots: '1',
};

// Mounting this component requests the selected opportunity's volunteers.
function OpportunitySignups({ opportunityId }) {
  const [result, setResult] = useState({ loaded: false, signups: [], error: '' });

  useEffect(() => {
    let ignore = false;
    api.get(`/volunteers/opportunities/${opportunityId}/signups`)
      .then((res) => {
        if (!ignore) setResult({ loaded: true, signups: res.data.signups, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ loaded: true, signups: [], error: getErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, [opportunityId]);

  if (!result.loaded) return <p role="status">Loading signups…</p>;
  if (result.error) return <Alert>{result.error}</Alert>;
  if (result.signups.length === 0) return <p>No volunteers have signed up yet.</p>;

  return (
    <ul className="space-y-3" aria-label="Volunteers signed up">
      {result.signups.map((signup) => (
        <li key={signup.signup_id} className="space-y-1 break-words">
          <p className="font-semibold">{signup.user.full_name}</p>
          <p>{signup.user.email}</p>
          <p>{signup.user.phone || 'Phone not provided'}</p>
        </li>
      ))}
    </ul>
  );
}

export default function AdminVolunteerOpportunities() {
  const [result, setResult] = useState({ loaded: false, opportunities: [], error: '' });
  const [form, setForm] = useState(emptyForm);
  const [refreshKey, setRefreshKey] = useState(0);
  const [expandedId, setExpandedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');
  const busy = saving || deletingId !== null;

  useEffect(() => {
    let ignore = false;
    api.get('/volunteers/opportunities')
      .then((res) => {
        if (!ignore) {
          setResult({ loaded: true, opportunities: res.data.opportunities, error: '' });
        }
      })
      .catch((err) => {
        if (!ignore) {
          setResult({ loaded: true, opportunities: [], error: getErrorMessage(err) });
        }
      });
    return () => { ignore = true; };
  }, [refreshKey]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function refreshOpportunities() {
    setExpandedId(null);
    setResult({ loaded: false, opportunities: [], error: '' });
    setRefreshKey((previous) => previous + 1);
  }

  async function handleCreate(event) {
    event.preventDefault();
    if (busy) return;
    setSaving(true);
    setActionError('');
    setSuccess('');

    try {
      await api.post('/volunteers/opportunities', {
        ...form,
        slots: Number(form.slots),
      });
      setForm(emptyForm);
      setSuccess('Volunteer opportunity created.');
      refreshOpportunities();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(opportunity) {
    if (busy) return;
    if (!window.confirm(`Delete "${opportunity.title}" and its volunteer signups?`)) return;
    setDeletingId(opportunity.opportunity_id);
    setActionError('');
    setSuccess('');

    try {
      await api.delete(`/volunteers/opportunities/${opportunity.opportunity_id}`);
      setSuccess('Volunteer opportunity deleted.');
      refreshOpportunities();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Alert type="success">{success}</Alert>
      <Alert>{actionError}</Alert>

      <Card title="Create volunteer opportunity">
        <form onSubmit={handleCreate} className="space-y-4">
          <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
            <legend className="sr-only">Opportunity details</legend>
            <Input
              id="opportunity-title" label="Title" name="title"
              value={form.title} onChange={handleChange}
              className="sm:col-span-2" required
            />
            <Textarea
              id="opportunity-description" label="Description" name="description"
              value={form.description} onChange={handleChange}
              className="sm:col-span-2" required
            />
            <Input
              id="opportunity-location" label="Location" name="location"
              value={form.location} onChange={handleChange}
              className="sm:col-span-2" required
            />
            <Input
              id="opportunity-date" label="Date" name="opportunity_date" type="date"
              value={form.opportunity_date} onChange={handleChange} required
            />
            <Input
              id="opportunity-slots" label="Volunteer slots" name="slots" type="number"
              min="1" step="1" value={form.slots} onChange={handleChange} required
            />
            <Input
              id="opportunity-start" label="Start time" name="start_time" type="time"
              value={form.start_time} onChange={handleChange} required
            />
            <Input
              id="opportunity-end" label="End time" name="end_time" type="time"
              value={form.end_time} onChange={handleChange} required
            />
          </fieldset>
          <Button type="submit" disabled={busy}>
            {saving ? 'Creating…' : 'Create opportunity'}
          </Button>
        </form>
      </Card>

      <Alert>{result.error}</Alert>
      {!result.loaded && <p role="status">Loading opportunities…</p>}
      {result.loaded && !result.error && result.opportunities.length === 0 && (
        <Card title="No upcoming opportunities">
          <p>There are no upcoming volunteer opportunities.</p>
        </Card>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {result.opportunities.map((opportunity) => (
          <Card key={opportunity.opportunity_id} title={opportunity.title}>
            <div className="space-y-3">
              <p className="whitespace-pre-wrap break-words">{opportunity.description}</p>
              <p><strong>Date:</strong>{' '}
                {new Date(opportunity.opportunity_date).toLocaleDateString()}
              </p>
              <p><strong>Time:</strong> {opportunity.start_time}–{opportunity.end_time}</p>
              <p className="break-words"><strong>Location:</strong> {opportunity.location}</p>
              <p><strong>Signups:</strong>{' '}
                {opportunity.slots - opportunity.spots_left}{' / '}{opportunity.slots}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="secondary" disabled={busy}
                  aria-expanded={expandedId === opportunity.opportunity_id}
                  onClick={() => setExpandedId((previous) =>
                    previous === opportunity.opportunity_id ? null : opportunity.opportunity_id
                  )}
                >
                  {expandedId === opportunity.opportunity_id ? 'Hide signups' : 'View signups'}
                </Button>
                <Button variant="danger" disabled={busy} onClick={() => handleDelete(opportunity)}>
                  {deletingId === opportunity.opportunity_id ? 'Deleting…' : 'Delete opportunity'}
                </Button>
              </div>
              {expandedId === opportunity.opportunity_id && (
                <div className="border-t border-slate-200 pt-4">
                  <OpportunitySignups
                    key={opportunity.opportunity_id}
                    opportunityId={opportunity.opportunity_id}
                  />
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
