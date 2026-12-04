/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AdminVolunteers.jsx
 * Lets admins manage volunteer applications and opportunities.
 */

import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api';
import { Alert, Button, Card, PageHeader, Select } from '../../components/ui';
import AdminVolunteerOpportunities from './AdminVolunteerOpportunities';

const statusClasses = {
    pending: 'bg-yellow-100 text-yellow-900',
    approved: 'bg-green-100 text-green-900',
    rejected: 'bg-red-100 text-red-900',
};

export default function AdminVolunteers() {
    const [status, setStatus] = useState('');
    const [result, setResult] = useState({
        status: null,
        applications: [],
        error: '',
    });
    const [reviewingId, setReviewingId] = useState(null);
    const [reviewError, setReviewError] = useState('');
    const [reviewSuccess, setReviewSuccess] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);
    const [activeTab, setActiveTab] = useState('applications');

    useEffect(() => {
        let ignore = false;

        api.get('/volunteers/applications', {
        params: { status: status || undefined },
        })
        .then((res) => {
            if (!ignore) {
            setResult({
                status,
                applications: res.data.applications,
                error: '',
            });
            }
        })
        .catch((err) => {
            if (!ignore) {
            setResult({
                status,
                applications: [],
                error: getErrorMessage(err),
            });
            }
        });

        return () => {
        ignore = true;
        };
    }, [status, refreshKey]);

    const loading = result.status !== status;

    async function handleReview(application, application_status) {
        if (reviewingId !== null) return;

        setReviewError('');
        setReviewSuccess('');
        setReviewingId(application.volunteer_application_id);

        try {
            await api.patch(
            `/volunteers/applications/${application.volunteer_application_id}/status`,
            { application_status }
            );

            setReviewSuccess(
            `${application.user.full_name}'s application was ${application_status}.`
            );
            setResult({
            status: null,
            applications: [],
            error: '',
            });
            setRefreshKey((previous) => previous + 1);
        } catch (err) {
            setReviewError(getErrorMessage(err));
        } finally {
            setReviewingId(null);
        }
    }

    return (
        <div className="space-y-4">
        <PageHeader title="Volunteer management" />
        <div
            role="group"
            aria-label="Volunteer management sections"
            className="flex flex-wrap gap-3"
            >
            <Button
                variant={activeTab === 'applications' ? 'primary' : 'secondary'}
                aria-pressed={activeTab === 'applications'}
                disabled={reviewingId !== null}
                onClick={() => setActiveTab('applications')}
            >
                Applications
            </Button>

            <Button
                variant={activeTab === 'opportunities' ? 'primary' : 'secondary'}
                aria-pressed={activeTab === 'opportunities'}
                disabled={reviewingId !== null}
                onClick={() => setActiveTab('opportunities')}
            >
                Opportunities
            </Button>
        </div>
        {activeTab === 'applications' ? (
            <div className="space-y-4">
            <Alert type="success">{reviewSuccess}</Alert>
            <Alert>{reviewError}</Alert>

            <Select
                id="volunteer-status-filter"
                label="Filter applications by status"
                value={status}
                disabled={reviewingId !== null}
                onChange={(event) => setStatus(event.target.value)}
                className="max-w-sm"
                options={[
                { value: '', label: 'All applications' },
                { value: 'pending', label: 'Pending' },
                { value: 'approved', label: 'Approved' },
                { value: 'rejected', label: 'Rejected' },
                ]}
            />

            {loading ? (
                <p role="status">Loading volunteer applications…</p>
            ) : result.error ? (
                <Alert>{result.error}</Alert>
            ) : result.applications.length === 0 ? (
                <Card>
                <p>No volunteer applications match this filter.</p>
                </Card>
            ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                {result.applications.map((application) => (
                    <Card
                    key={application.volunteer_application_id}
                    title={application.user.full_name}
                    >
                    <dl className="space-y-3">
                        {[
                        ['Email', application.user.email],
                        ['Phone', application.user.phone || 'Not provided'],
                        ['Status', application.application_status],
                        ['Availability', application.availability],
                        ['Interests', application.interests],
                        ['Experience', application.experience || 'None provided'],
                        ['Reason', application.reason],
                        ['Submitted',
                            new Date(application.submitted_at).toLocaleDateString()],
                        ['Reviewed', application.reviewed_at
                            ? new Date(application.reviewed_at).toLocaleDateString()
                            : 'Not reviewed'],
                        ].map(([label, value]) => (
                        <div key={label}>
                            <dt className="font-semibold">{label}</dt>
                            <dd className="whitespace-pre-wrap break-words">
                            {label === 'Status' ? (
                                <span
                                    className={`inline-block rounded-full px-3 py-1 text-sm font-medium capitalize ${statusClasses[value] || 'bg-slate-100 text-slate-800'}`}
                                >
                                    {value}
                                </span>
                            ) : value}
                            </dd>
                        </div>
                        ))}
                    </dl>
                    {application.application_status === 'pending' && (
                        <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                            <div className="flex flex-wrap gap-3">
                            <Button
                                onClick={() => handleReview(application, 'approved')}
                                disabled={reviewingId !== null}
                                aria-label={`Approve ${application.user.full_name}'s volunteer application`}
                            >
                                Approve
                            </Button>

                            <Button
                                variant="danger"
                                onClick={() => handleReview(application, 'rejected')}
                                disabled={reviewingId !== null}
                                aria-label={`Reject ${application.user.full_name}'s volunteer application`}
                            >
                                Reject
                            </Button>
                            </div>

                            {reviewingId === application.volunteer_application_id && (
                            <p role="status">Saving decision…</p>
                            )}
                        </div>
                    )}
                    </Card>
                ))}
                </div>
            )}
            </div>
        ) : (
            <AdminVolunteerOpportunities />
        )}
        </div>
    );
}
