/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AdminMessages.jsx
 * Lets admins read contact messages and manage their read status.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api';
import { Alert, Button, Card, PageHeader } from '../../components/ui';

export default function AdminMessages() {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [result, setResult] = useState({ filter: null, messages: [], error: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatingId, setUpdatingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let ignore = false;
    api.get('/contact', { params: { unread: unreadOnly ? 'true' : undefined } })
      .then((res) => {
        if (!ignore) setResult({ filter: unreadOnly, messages: res.data.messages, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ filter: unreadOnly, messages: [], error: getErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, [unreadOnly, refreshKey]);

  async function toggleRead(message) {
    if (updatingId !== null) return;
    setUpdatingId(message.message_id);
    setActionError('');
    setSuccess('');
    try {
      await api.patch('/contact/' + message.message_id + '/read', { is_read: !message.is_read });
      setSuccess(message.is_read ? 'Message marked unread.' : 'Message marked read.');
      setResult({ filter: null, messages: [], error: '' });
      setRefreshKey((previous) => previous + 1);
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  }

  const loading = result.filter !== unreadOnly;

  return (
    <div className="space-y-4">
      <PageHeader title="Contact messages" />
      <Alert type="success">{success}</Alert>
      <Alert>{actionError}</Alert>
      <label htmlFor="messages-unread-only" className="flex items-center gap-3">
        <input id="messages-unread-only" type="checkbox" className="h-5 w-5"
          checked={unreadOnly} disabled={updatingId !== null}
          onChange={(event) => setUnreadOnly(event.target.checked)} />
        <span>Show unread only</span>
      </label>

      {loading ? (
        <p role="status">Loading messages…</p>
      ) : result.error ? (
        <Alert>{result.error}</Alert>
      ) : result.messages.length === 0 ? (
        <Card><p>{unreadOnly ? 'No unread messages.' : 'No contact messages yet.'}</p></Card>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {result.messages.map((message) => (
            <Card key={message.message_id} title={message.subject}
              className={!message.is_read ? 'ring-2 ring-blue-300' : ''}>
              <div className="space-y-4">
                <span className={message.is_read
                  ? 'inline-block rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-800'
                  : 'inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-900'}>
                  {message.is_read ? 'Read' : 'Unread'}
                </span>
                <dl className="space-y-2 break-words">
                  <div><dt className="font-semibold">From</dt><dd>{message.name}</dd></div>
                  <div><dt className="font-semibold">Email</dt><dd>
                    <a href={'mailto:' + message.email} className="underline">{message.email}</a>
                  </dd></div>
                  {message.phone && (
                    <div><dt className="font-semibold">Phone</dt><dd>
                      <a href={'tel:' + message.phone.replace(/[^\d+]/g, '')} className="underline">
                        {message.phone}
                      </a>
                    </dd></div>
                  )}
                  <div><dt className="font-semibold">Received</dt><dd>
                    {new Date(message.created_at).toLocaleString()}
                  </dd></div>
                </dl>
                {message.animal && (
                  <p>Animal:{' '}
                    <Link to={'/animals/' + message.animal.animal_id} className="font-medium underline">
                      {message.animal.name}
                    </Link>
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words">{message.message}</p>
                <Button variant="secondary" disabled={updatingId !== null}
                  onClick={() => toggleRead(message)}>
                  {updatingId === message.message_id
                    ? 'Saving…'
                    : message.is_read ? 'Mark unread' : 'Mark read'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
