/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AdminApplications.jsx
 * Lists adoption applications for admin review.
 */

import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../../api';
import { Alert, Button, Card, PageHeader, Select, Textarea } from '../../components/ui';

export default function AdminApplications() {
    const [status, setStatus] = useState('');
    const [result, setResult] = useState({
        status: null,
        applications: [],
        error: '',
    });
    const [selectedId, setSelectedId] = useState(null);
    const [details, setDetails] = useState({
        id: null,
        application: null,
        error: '',
    });
    const [adminNotes, setAdminNotes] = useState('');
    const [reviewing, setReviewing] = useState(false);
    const [reviewError, setReviewError] = useState('');
    const [reviewSuccess, setReviewSuccess] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        let ignore = false;

        api.get('/adoptions', {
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

    useEffect(() => {
        if (selectedId === null) return;

        let ignore = false;

        api.get(`/adoptions/${selectedId}`)
            .then((res) => {
            if (!ignore) {
                setDetails({
                id: selectedId,
                application: res.data.application,
                error: '',
                });
            }
            })
            .catch((err) => {
            if (!ignore) {
                setDetails({
                id: selectedId,
                application: null,
                error: getErrorMessage(err),
                });
            }
            });

        return () => {
            ignore = true;
        };
    }, [selectedId]);

    const loading = result.status !== status;

    const application = details.id === selectedId
        ? details.application
        : null;

    const detailFields = application ? [
        ['Applicant', application.applicant.full_name],
        ['Email', application.applicant.email],
        ['Phone', application.phone],
        ['Address', application.address],
        ['Housing type', application.housing_type],
        ['Own or rent', application.own_or_rent],
        ['Landlord approval', application.landlord_approval === null
            ? 'Not applicable'
            : application.landlord_approval ? 'Yes' : 'No'],
        ['Has a yard', application.has_yard ? 'Yes' : 'No'],
        ['Adults', application.num_adults],
        ['Children', application.num_children],
        ['Other pets', application.other_pets || 'None listed'],
        ['Pet experience', application.pet_experience],
        ['Comments', application.comments || 'None'],
        ['Application status', application.application_status],
        ['Animal status', application.animal.status],
        ['Submitted', new Date(application.submitted_at).toLocaleString()],
        ['Reviewed', application.reviewed_at
            ? new Date(application.reviewed_at).toLocaleString()
            : 'Not reviewed'],
        ['Admin notes', application.admin_notes || 'None'],
    ] : [];

    async function handleReview(application_status) {
        if (reviewing) return;

        setReviewError('');
        setReviewSuccess('');
        setReviewing(true);

        try {
            await api.patch(`/adoptions/${selectedId}/status`, {
            application_status,
            admin_notes: adminNotes,
            });

            setReviewSuccess(
            `Application ${application_status} successfully.`
            );
            setSelectedId(null);
            setAdminNotes('');
            setResult({
            status: null,
            applications: [],
            error: '',
            });
            setRefreshKey((previous) => previous + 1);
        } catch (err) {
            setReviewError(getErrorMessage(err));
        } finally {
            setReviewing(false);
        }
    }

    const detailsPanel = selectedId !== null && (
            <Card title="Application details">
                <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-4">
                    <Button
                        variant="secondary"
                        onClick={() => setSelectedId(null)}
                        disabled={reviewing}
                    >
                        Close details
                    </Button>
                    {application && (
                        <Link
                            to={`/animals/${application.animal_id}`}
                            className="font-medium underline"
                        >
                            View {application.animal.name}'s profile
                        </Link>
                    )}
                </div>

                {details.id !== selectedId ? (
                    <p role="status">Loading application details…</p>
                ) : details.error ? (
                    <Alert>{details.error}</Alert>
                ) : application && (
                    <>
                    <dl className="grid gap-4 sm:grid-cols-2">
                        {detailFields.map(([label, value]) => (
                        <div key={label} className="min-w-0">
                            <dt className="font-semibold">{label}</dt>
                            <dd className="whitespace-pre-wrap break-words">
                            {value}
                            </dd>
                        </div>
                        ))}
                    </dl>
                        {application.application_status === 'pending' && (
                            <div className="space-y-4 border-t border-slate-200 pt-4">
                                <Alert>{reviewError}</Alert>

                                <Textarea
                                id="review-admin-notes"
                                label="Admin note (optional)"
                                value={adminNotes}
                                onChange={(event) => setAdminNotes(event.target.value)}
                                disabled={reviewing}
                                />

                                <div className="flex flex-wrap gap-3">
                                <Button
                                    onClick={() => handleReview('approved')}
                                    disabled={reviewing}
                                >
                                    Approve
                                </Button>

                                <Button
                                    variant="danger"
                                    onClick={() => handleReview('rejected')}
                                    disabled={reviewing}
                                >
                                    Reject
                                </Button>
                                </div>

                                {reviewing && <p role="status">Saving decision…</p>}
                            </div>
                        )}
                    </>
                )}
                </div>
            </Card>
    );

    return (
        <div className="space-y-4">
        <PageHeader title="Adoption applications" />
        <Alert type="success">{reviewSuccess}</Alert>

        <Select
            id="application-status-filter"
            label="Filter by status"
            value={status}
            disabled={reviewing}
            onChange={(event) => {
                setStatus(event.target.value);
                setSelectedId(null);
            }}
            className="max-w-sm"
            options={[
            { value: '', label: 'All applications' },
            { value: 'pending', label: 'Pending' },
            { value: 'approved', label: 'Approved' },
            { value: 'rejected', label: 'Rejected' },
            ]}
        />

        {loading ? (
            <p role="status">Loading applications…</p>
        ) : result.error ? (
            <Alert>{result.error}</Alert>
        ) : result.applications.length === 0 ? (
            <Card>
            <p>No applications match this filter.</p>
            </Card>
        ) : (
            <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">
                Adoption applications, newest first
                </caption>
                <thead className="bg-slate-100">
                <tr>
                    <th scope="col" className="p-3">Applicant</th>
                    <th scope="col" className="p-3">Animal</th>
                    <th scope="col" className="p-3">Submitted</th>
                    <th scope="col" className="p-3">Status</th>
                    <th scope="col" className="p-3">Details</th>
                </tr>
                </thead>
                <tbody>
                {result.applications.map((rowApplication) => (
                    <Fragment key={rowApplication.application_id}>
                    <tr className="border-b border-slate-200">
                    <td className="p-3">
                        <p className="font-medium">
                        {rowApplication.applicant.full_name}
                        </p>
                        <p className="break-all">
                        {rowApplication.applicant.email}
                        </p>
                    </td>
                    <td className="p-3">{rowApplication.animal.name}</td>
                    <td className="whitespace-nowrap p-3">
                        {new Date(rowApplication.submitted_at).toLocaleDateString()}
                    </td>
                    <td className="p-3 capitalize">
                        {rowApplication.application_status}
                    </td>
                    <td className="p-3">
                    <Button
                        variant="secondary"
                        disabled={reviewing}
                        aria-expanded={selectedId === rowApplication.application_id}
                        aria-controls={`application-details-${rowApplication.application_id}`}
                        aria-label={`View ${rowApplication.applicant.full_name}'s application for ${rowApplication.animal.name}`}
                        onClick={() => {
                            setSelectedId(rowApplication.application_id);
                            setAdminNotes('');
                            setReviewError('');
                            setReviewSuccess('');
                        }}
                    >
                        View details
                    </Button>
                    </td>
                    </tr>
                    {selectedId === rowApplication.application_id && (
                        <tr id={`application-details-${rowApplication.application_id}`}>
                            <td colSpan={5} className="bg-slate-50 p-4">
                                {detailsPanel}
                            </td>
                        </tr>
                    )}
                    </Fragment>
                ))}
                </tbody>
            </table>
            </div>
        )}
        </div>
    );
}