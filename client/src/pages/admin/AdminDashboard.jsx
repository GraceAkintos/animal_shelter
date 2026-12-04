/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AdminDashboard.jsx
 * Displays shelter statistics and links to the admin management pages.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api';
import { Alert, Card, PageHeader } from '../../components/ui';

const managementLinks = [
  { to: '/admin/animals', label: 'Manage animals' },
  { to: '/admin/applications', label: 'Adoption applications' },
  { to: '/admin/volunteers', label: 'Volunteer management' },
  { to: '/admin/messages', label: 'Contact messages' },
];

export default function AdminDashboard() {
  const [result, setResult] = useState({ loaded: false, stats: null, error: '' });

  useEffect(() => {
    let ignore = false;
    api.get('/admin/stats')
      .then((res) => {
        if (!ignore) setResult({ loaded: true, stats: res.data, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ loaded: true, stats: null, error: getErrorMessage(err) });
      });
    return () => { ignore = true; };
  }, []);

  const stats = result.stats;
  const statCards = stats ? [
    ['Animals available', stats.animals.available],
    ['Animals pending', stats.animals.pending],
    ['Animals adopted', stats.animals.adopted],
    ['Pending adoption applications', stats.pendingAdoptions],
    ['Pending volunteer applications', stats.pendingVolunteerApplications],
    ['Unread messages', stats.unreadMessages],
    ['Upcoming volunteer opportunities', stats.upcomingOpportunities],
  ] : [];

  return (
    <div className="space-y-6">
      <PageHeader title="Admin dashboard" />
      <div className="grid items-stretch gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Card title="Management pages">
          <nav aria-label="Admin management" className="grid gap-3">
            {managementLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded-md bg-slate-800 px-4 py-3 font-medium text-white shadow-sm transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800 active:bg-slate-900"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </Card>

        <Card title="Shelter statistics" className="min-w-0">
          <div className="space-y-4">
            <Alert>{result.error}</Alert>
            {!result.loaded && <p role="status">Loading dashboard statistics…</p>}
            <dl className="grid gap-3 sm:grid-cols-2">
              {statCards.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3">
                  <dt className="text-sm font-medium text-slate-700">{label}</dt>
                  <dd className="shrink-0 text-2xl font-bold text-slate-800">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Card>
      </div>
    </div>
  );
}
