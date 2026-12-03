/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/MyApplications.jsx
 * Displays the logged-in user's adoption applications and decisions.
 */

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import api, { getErrorMessage } from '../api';
import { Alert, Card, PageHeader } from '../components/ui';

const statusClasses = {
  pending: 'bg-yellow-100 text-yellow-900',
  approved: 'bg-green-100 text-green-900',
  rejected: 'bg-red-100 text-red-900',
};

export default function MyApplications() {
  const location = useLocation();
  const [result, setResult] = useState({
    loaded: false,
    applications: [],
    error: '',
  });

  useEffect(() => {
    let ignore = false;

    api.get('/adoptions/mine')
      .then((res) => {
        if (!ignore) {
          setResult({
            loaded: true,
            applications: res.data.applications,
            error: '',
          });
        }
      })
      .catch((err) => {
        if (!ignore) {
          setResult({
            loaded: true,
            applications: [],
            error: getErrorMessage(err),
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="space-y-4">
      <PageHeader title="My adoption applications" />

      <Alert type="success">{location.state?.success}</Alert>
      <Alert>{result.error}</Alert>

      {!result.loaded && (
        <p role="status">Loading your applications…</p>
      )}

      {result.loaded && !result.error &&
        result.applications.length === 0 && (
          <Card title="No applications yet">
            <p>
              You haven't submitted an adoption application.{' '}
              <Link to="/animals" className="font-medium underline">
                Browse animals
              </Link>
            </p>
          </Card>
        )}

      <div className="grid gap-4 md:grid-cols-2">
        {result.applications.map((application) => (
          <Card
            key={application.application_id}
            title={application.animal.name}
          >
            <div className="space-y-3">
              <span
                className={`inline-block rounded-full px-3 py-1 text-sm font-medium capitalize ${
                  statusClasses[application.application_status]
                }`}
              >
                {application.application_status}
              </span>

              <p>
                Submitted:{' '}
                {new Date(application.submitted_at).toLocaleDateString()}
              </p>

              {application.reviewed_at && (
                <p>
                  Reviewed:{' '}
                  {new Date(application.reviewed_at).toLocaleDateString()}
                </p>
              )}

              {application.admin_notes && (
                <p className="whitespace-pre-wrap break-words">
                  <strong>Admin notes:</strong> {application.admin_notes}
                </p>
              )}

              <Link
                to={`/animals/${application.animal_id}`}
                className="inline-block font-medium underline"
              >
                View {application.animal.name}'s profile
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}