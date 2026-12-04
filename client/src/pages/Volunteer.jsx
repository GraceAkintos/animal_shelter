/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Volunteer.jsx
 * Displays volunteer opportunities and volunteer participation options.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Card, Input, PageHeader, Textarea } from '../components/ui';
export default function Volunteer() {
    const { user } = useAuth();
    const userId = user?.id;
    const [result, setResult] = useState({
        loaded: false,
        opportunities: [],
        error: '',
    });
    const [applicationResult, setApplicationResult] = useState({
        userId: null,
        application: null,
        error: '',
    });
    const [form, setForm] = useState({
        availability: '',
        interests: '',
        experience: '',
        reason: '',
    });
    const [applying, setApplying] = useState(false);
    const [applyError, setApplyError] = useState('');
    const [scheduleRefresh, setScheduleRefresh] = useState(0);
    const [busyOpportunityId, setBusyOpportunityId] = useState(null);
    const [signupError, setSignupError] = useState('');
    const [signupSuccess, setSignupSuccess] = useState('');

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    }

    async function handleApply(event) {
        event.preventDefault();

        if (applying) return;

        setApplyError('');
        setApplying(true);

        try {
            const res = await api.post('/volunteers/apply', form);

            setApplicationResult({
            userId,
            application: res.data.application,
            error: '',
            });
        } catch (err) {
            setApplyError(getErrorMessage(err));
        } finally {
            setApplying(false);
        }
    }

    async function handleSignup(opportunity) {
        if (busyOpportunityId !== null) return;

        setSignupError('');
        setSignupSuccess('');
        setBusyOpportunityId(opportunity.opportunity_id);

        try {
            const endpoint =
            `/volunteers/opportunities/${opportunity.opportunity_id}/signup`;

            if (opportunity.signed_up) {
            await api.delete(endpoint);
            setSignupSuccess('Your signup has been cancelled.');
            } else {
            await api.post(endpoint);
            setSignupSuccess('You are signed up for this opportunity.');
            }

            setResult({
            loaded: false,
            opportunities: [],
            error: '',
            });
            setScheduleRefresh((previous) => previous + 1);
        } catch (err) {
            setSignupError(getErrorMessage(err));
        } finally {
            setBusyOpportunityId(null);
        }
    }

    useEffect(() => {
        let ignore = false;

        api.get('/volunteers/opportunities')
        .then((res) => {
            if (!ignore) {
                setResult({
                    loaded: true,
                    opportunities: res.data.opportunities,
                    error: '',
                });
            }
        })
        .catch((err) => {
            if (!ignore) {
                setResult({
                    loaded: true,
                    opportunities: [],
                    error: getErrorMessage(err),
                });
            }
        });

        return () => {
            ignore = true;
        };
    }, [userId, scheduleRefresh]);

    useEffect(() => {
        if (!userId) return;

        let ignore = false;

        api.get('/volunteers/my-application')
            .then((res) => {
            if (!ignore) {
                setApplicationResult({
                userId,
                application: res.data.application,
                error: '',
                });
            }
            })
            .catch((err) => {
            if (!ignore) {
                setApplicationResult({
                userId,
                application: null,
                error: getErrorMessage(err),
                });
            }
            });

        return () => {
            ignore = true;
        };
    }, [userId]);

    const application = applicationResult.userId === userId
        ? applicationResult.application
        : null;

    return (
        <div className="space-y-6">
        <PageHeader title="Volunteer with us" />

        <p>
            Help care for shelter animals by joining our volunteer activities.
            Explore the upcoming opportunities below.
        </p>

        {!user && (
            <Link
            to="/login"
            state={{ from: '/volunteer' }}
            className="inline-block font-medium underline"
            >
            Log in to apply
            </Link>
        )}

        {user && (
        <Card title="Your volunteer application">
            {applicationResult.userId !== userId ? (
            <p role="status">Loading your application…</p>
            ) : applicationResult.error ? (
            <Alert>{applicationResult.error}</Alert>
            ) : !application ? (
            <form onSubmit={handleApply} className="space-y-4">
                <Alert>{applyError}</Alert>

                <Input
                    id="volunteer-availability"
                    label="Availability (days and times)"
                    name="availability"
                    value={form.availability}
                    onChange={handleChange}
                    placeholder="For example: Saturday mornings"
                    required
                />

                <Input
                    id="volunteer-interests"
                    label="Volunteer interests"
                    name="interests"
                    value={form.interests}
                    onChange={handleChange}
                    placeholder="For example: dog walking and adoption events"
                    required
                />

                <Textarea
                    id="volunteer-experience"
                    label="Relevant experience (optional)"
                    name="experience"
                    value={form.experience}
                    onChange={handleChange}
                />

                <Textarea
                    id="volunteer-reason"
                    label="Why would you like to volunteer?"
                    name="reason"
                    value={form.reason}
                    onChange={handleChange}
                    required
                />

                <Button type="submit" disabled={applying}>
                    {applying ? 'Submitting…' : 'Submit volunteer application'}
                </Button>
                </form>
            ) : (
            <>
                {application.application_status === 'pending' && (
                <Alert type="info">
                    Your volunteer application is pending review.
                </Alert>
                )}

                {application.application_status === 'approved' && (
                <Alert type="success">
                    Your volunteer application is approved.
                </Alert>
                )}

                {application.application_status === 'rejected' && (
                <Alert>
                    Your volunteer application was rejected.
                </Alert>
                )}
            </>
            )}
        </Card>
        )}

        <Alert type="success">{signupSuccess}</Alert>
        <Alert>{signupError}</Alert>

        <Alert>{result.error}</Alert>

        {!result.loaded && (
            <p role="status">Loading volunteer opportunities…</p>
        )}

        {result.loaded && !result.error &&
            result.opportunities.length === 0 && (
            <Card title="No upcoming opportunities">
                <p>Please check back for future volunteer activities.</p>
            </Card>
            )}

        <div className="grid gap-4 md:grid-cols-2">
            {result.opportunities.map((opportunity) => (
            <Card
                key={opportunity.opportunity_id}
                title={opportunity.title}
            >
                <div className="space-y-3">
                <p>{opportunity.description}</p>
                <p>
                    <strong>Date:</strong>{' '}
                    {new Date(opportunity.opportunity_date).toLocaleDateString()}
                </p>
                <p>
                    <strong>Time:</strong>{' '}
                    {opportunity.start_time}–{opportunity.end_time}
                </p>
                <p>
                    <strong>Location:</strong> {opportunity.location}
                </p>
                <p>
                    <strong>Spots left:</strong> {opportunity.spots_left}
                </p>
                {application?.application_status === 'approved' && (
                        <Button
                            variant={opportunity.signed_up ? 'secondary' : 'primary'}
                            disabled={
                            busyOpportunityId !== null ||
                            (!opportunity.signed_up && opportunity.spots_left <= 0)
                            }
                            onClick={() => handleSignup(opportunity)}
                        >
                            {busyOpportunityId === opportunity.opportunity_id
                            ? 'Saving…'
                            : opportunity.signed_up
                                ? 'Cancel signup'
                                : opportunity.spots_left <= 0
                                ? 'Full'
                                : 'Sign up'}
                        </Button>
                    )}
                </div>
            </Card>
            ))}
        </div>
        </div>
    );
}