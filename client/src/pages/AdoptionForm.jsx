/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/AdoptionForm.jsx
 * Displays the selected animal and collects an adoption application.
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { AnimalPhoto } from '../components/animals';
import { Alert, Button, Card, Input, PageHeader, Select, Textarea } from '../components/ui';

export default function AdoptionForm() {
    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const { animalId } = useParams();
    const { user } = useAuth();
    const [result, setResult] = useState({
        id: null,
        animal: null,
        error: '',
    });
    const [form, setForm] = useState({
        phone: '',
        address: '',
        housing_type: 'house',
        own_or_rent: 'own',
        landlord_approval: '',
        has_yard: false,
        num_adults: '1',
        num_children: '0',
        other_pets: '',
        pet_experience: '',
        comments: '',
    });

    function handleChange(event) {
        const { name, value, type, checked } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: type === 'checkbox' ? checked : value,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (submitting) return;

        setSubmitError('');
        setSubmitting(true);

        try {
            await api.post('/adoptions', {
            ...form,
            animal_id: Number(animalId),
            num_adults: Number(form.num_adults),
            num_children: Number(form.num_children),
            landlord_approval: form.own_or_rent === 'rent'
                ? form.landlord_approval === 'yes'
                : undefined,
            });

            navigate('/my-applications', {
            replace: true,
            state: {
                success: 'Your adoption application was submitted successfully.',
            },
            });
        } catch (err) {
            setSubmitError(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    }

    useEffect(() => {
        let ignore = false;

        api.get(`/animals/${animalId}`)
        .then((res) => {
            if (!ignore) {
            setResult({
                id: animalId,
                animal: res.data.animal,
                error: '',
            });
            }
        })
        .catch((err) => {
            if (!ignore) {
            setResult({
                id: animalId,
                animal: null,
                error: getErrorMessage(err),
            });
            }
        });

        return () => {
        ignore = true;
        };
    }, [animalId]);

    if (result.id !== animalId) {
        return <p role="status">Loading the animal…</p>;
    }

    if (result.error) {
        return (
        <div className="space-y-4">
            <PageHeader title="Adoption application" />
            <Alert>{result.error}</Alert>
            <Link to="/animals" className="font-medium underline">
            Browse animals
            </Link>
        </div>
        );
    }

    const animal = result.animal;

    return (
        <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader title={`Apply to adopt ${animal.name}`} />

        <Card title={animal.name}>
            <AnimalPhoto
            animal={animal}
            className="h-64 w-full rounded-md sm:h-80"
            />
        </Card>

        {animal.status === 'adopted' ? (
            <Alert type="info">
            {animal.name} has already been adopted.{' '}
            <Link to="/animals" className="font-medium underline">
                Browse other animals
            </Link>
            </Alert>
        ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
                <Alert>{submitError}</Alert>
                <Card title="Applicant information">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        id="applicant-name"
                        label="Name"
                        value={user.name}
                        readOnly
                    />
                    <Input
                        id="applicant-email"
                        label="Email"
                        type="email"
                        value={user.email}
                        readOnly
                    />
                    <Input
                        id="applicant-phone"
                        label="Phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={handleChange}
                        required
                    />
                    <Input
                        id="applicant-address"
                        label="Address"
                        name="address"
                        autoComplete="street-address"
                        value={form.address}
                        onChange={handleChange}
                        className="sm:col-span-2"
                        required
                    />
                </div>
                </Card>

                <Card title="Living situation">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Select
                    id="housing-type"
                    label="Housing type"
                    name="housing_type"
                    value={form.housing_type}
                    onChange={handleChange}
                    options={[
                        { value: 'house', label: 'House' },
                        { value: 'apartment', label: 'Apartment' },
                        { value: 'condo', label: 'Condo' },
                        { value: 'other', label: 'Other' },
                    ]}
                    required
                    />

                    <Select
                    id="own-or-rent"
                    label="Do you own or rent your home?"
                    name="own_or_rent"
                    value={form.own_or_rent}
                    onChange={handleChange}
                    options={[
                        { value: 'own', label: 'Own' },
                        { value: 'rent', label: 'Rent' },
                    ]}
                    required
                    />

                    {form.own_or_rent === 'rent' && (
                    <Select
                        id="landlord-approval"
                        label="Do you have your landlord's approval?"
                        name="landlord_approval"
                        value={form.landlord_approval}
                        onChange={handleChange}
                        options={[
                        { value: '', label: 'Choose an answer' },
                        { value: 'yes', label: 'Yes' },
                        { value: 'no', label: 'No' },
                        ]}
                        required
                    />
                    )}

                <div className="sm:col-span-2">
                    <label
                        htmlFor="has-yard"
                        className="flex items-center gap-3"
                    >
                        <input
                        id="has-yard"
                        name="has_yard"
                        type="checkbox"
                        checked={form.has_yard}
                        onChange={handleChange}
                        className="h-5 w-5"
                        />
                        <span>My home has a yard</span>
                    </label>
                    </div>

                    <Input
                    id="num-adults"
                    label="Number of adults"
                    name="num_adults"
                    type="number"
                    min="1"
                    step="1"
                    value={form.num_adults}
                    onChange={handleChange}
                    required
                    />

                    <Input
                    id="num-children"
                    label="Number of children"
                    name="num_children"
                    type="number"
                    min="0"
                    step="1"
                    value={form.num_children}
                    onChange={handleChange}
                    required
                    />

                    <Input
                    id="other-pets"
                    label="Other pets (optional)"
                    name="other_pets"
                    value={form.other_pets}
                    onChange={handleChange}
                    className="sm:col-span-2"
                    />
                </div>
                </Card>

                <Card title="Pet experience">
                <div className="space-y-4">
                    <Textarea
                    id="pet-experience"
                    label="Describe your experience caring for pets"
                    name="pet_experience"
                    value={form.pet_experience}
                    onChange={handleChange}
                    minLength={10}
                    required
                    />

                    <Textarea
                    id="application-comments"
                    label="Additional comments (optional)"
                    name="comments"
                    value={form.comments}
                    onChange={handleChange}
                    />
                </div>
                </Card>
                <Button type="submit" disabled={submitting}>
                    {submitting ? 'Submitting…' : 'Submit application'}
                </Button>
            </form>
        )}
        </div>
    );
}