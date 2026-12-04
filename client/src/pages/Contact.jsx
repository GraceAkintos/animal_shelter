/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Contact.jsx
 * Displays shelter contact information and accepts general or animal questions.
 */

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { SHELTER } from '../shelterInfo';
import { Alert, Button, Card, Input, PageHeader, Textarea } from '../components/ui';

function ContactMessageForm({ user, animalId }) {
    const [form, setForm] = useState({
      name: user?.name || '',
      email: user?.email || '',
      phone: '',
      subject: '',
      message: '',
    });
    const [animalResult, setAnimalResult] = useState({
      loaded: !animalId, animal: null, error: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
      if (!animalId) return;
      let ignore = false;
      api.get('/animals/' + animalId)
        .then((res) => {
          if (!ignore) {
            setAnimalResult({ loaded: true, animal: res.data.animal, error: '' });
            setForm((previous) => ({
              ...previous, subject: 'Question about ' + res.data.animal.name,
            }));
          }
        })
        .catch((err) => {
          if (!ignore) {
            setAnimalResult({ loaded: true, animal: null, error: getErrorMessage(err) });
          }
        });
      return () => { ignore = true; };
    }, [animalId]);

    function handleChange(event) {
      const { name, value } = event.target;
      setForm((previous) => ({ ...previous, [name]: value }));
    }

    async function handleSubmit(event) {
      event.preventDefault();
      if (submitting) return;
      setSubmitting(true);
      setError('');
      setSuccess('');
      try {
        await api.post('/contact', {
          ...form,
          phone: form.phone.trim() || undefined,
          animal_id: animalId ? Number(animalId) : undefined,
        });
        setSuccess('Your message has been submitted.');
        setForm((previous) => ({
          ...previous,
          subject: animalResult.animal ? 'Question about ' + animalResult.animal.name : '',
          message: '',
        }));
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setSubmitting(false);
      }
    }

    if (!animalResult.loaded) return <p role="status">Loading animal information…</p>;
    if (animalResult.error) {
      return (
        <div className="space-y-4">
          <Alert>{animalResult.error}</Alert>
          <Link to="/contact" className="font-medium underline">Send a general question instead</Link>
        </div>
      );
    }

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <Alert type="success">{success}</Alert>
        <Alert>{error}</Alert>
        {animalResult.animal && (
          <p>
            Your question is about{' '}
            <Link to={'/animals/' + animalResult.animal.animal_id} className="font-medium underline">
              {animalResult.animal.name}
            </Link>.
          </p>
        )}
        <fieldset disabled={submitting} className="grid gap-4 sm:grid-cols-2">
          <legend className="sr-only">Your contact details and message</legend>
          <Input id="contact-name" label="Name" name="name" autoComplete="name"
            value={form.name} onChange={handleChange} required />
          <Input id="contact-email" label="Email" name="email" type="email" autoComplete="email"
            value={form.email} onChange={handleChange} required />
          <Input id="contact-phone" label="Phone (optional)" name="phone" type="tel" autoComplete="tel"
            value={form.phone} onChange={handleChange} className="sm:col-span-2" />
          <Input id="contact-subject" label="Subject" name="subject" minLength={3}
            value={form.subject} onChange={handleChange} className="sm:col-span-2" required />
          <Textarea id="contact-message" label="Message" name="message" minLength={10}
            value={form.message} onChange={handleChange} className="sm:col-span-2" required />
        </fieldset>
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Sending…' : 'Send message'}
        </Button>
      </form>
    );
}

export default function Contact() {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const animalId = searchParams.get('animal');

  return (
    <div className="space-y-6">
      <PageHeader title={'Contact ' + SHELTER.name} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card title="Visit or contact us">
            <address className="space-y-3 break-words not-italic">
              <p><a href={SHELTER.mapUrl} target="_blank" rel="noopener noreferrer" className="underline">
                {SHELTER.address}
              </a></p>
              <p><a href={'tel:' + SHELTER.phone.replace(/[^\d]/g, '')} className="underline">
                {SHELTER.phone}
              </a></p>
              <p><a href={'mailto:' + SHELTER.email} className="underline">{SHELTER.email}</a></p>
            </address>
          </Card>
          <Card title="Operating hours">
            <dl className="space-y-3">
              {SHELTER.hours.map((row) => (
                <div key={row.days} className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                  <dt className="font-medium">{row.days}</dt>
                  <dd>{row.time}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card title="Follow us">
            <ul className="flex flex-wrap gap-4">
              {SHELTER.social.map((site) => (
                <li key={site.name}>
                  <a href={site.url} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                    {site.name}
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card title="Send us a message">
          {loading ? <p role="status">Loading account information…</p> : (
            <ContactMessageForm
              key={(user?.id || 'visitor') + ':' + (animalId || 'general')}
              user={user}
              animalId={animalId}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
