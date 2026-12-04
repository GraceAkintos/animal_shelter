/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AnimalForm.jsx
 * Admin: add a new animal or edit an existing one, upload its photo,
 * and manage its vaccinations (#5, #3, #7). The same page handles both
 * /admin/animals/new and /admin/animals/:id/edit.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import api, { getErrorMessage } from '../../api';
import { Alert, Button, Card, Input, PageHeader, Select, Textarea } from '../../components/ui';
import { AnimalPhoto } from '../../components/animals';
import { GENDER_OPTIONS, SIZE_OPTIONS, STATUS_OPTIONS, TYPE_OPTIONS, formatDate } from '../../animalOptions';

const EMPTY_FORM = {
  name: '', species: 'dog', breed: '', age: '', gender: 'male', size: 'medium', color: '', weight: '',
  description: '', status: 'available', spayed_neutered: false, dietary_needs: '', behavior_notes: '', special_care: '',
};

// Database animal -> form values (inputs need text, never null)
function toForm(animal) {
  const form = {};
  for (const field of Object.keys(EMPTY_FORM)) {
    const value = animal[field];
    form[field] = typeof value === 'boolean' ? value : value === null || value === undefined ? '' : String(value);
  }
  return form;
}

export default function AnimalForm() {
  const { id } = useParams(); // undefined on the "new" page
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [animal, setAnimal] = useState(null); // the saved animal (edit page only): photo + vaccinations
  const [loadError, setLoadError] = useState('');
  const [photo, setPhoto] = useState(null); // the chosen file, uploaded when the form is saved
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Edit page: load the animal and fill in the form
  useEffect(() => {
    if (!id) return;
    let ignore = false;
    api
      .get(`/animals/${id}`)
      .then((res) => {
        if (ignore) return;
        setAnimal(res.data.animal);
        setForm(toForm(res.data.animal));
      })
      .catch((err) => {
        if (!ignore) setLoadError(getErrorMessage(err));
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  // Checkboxes use "checked"; every other field uses "value"
  function updateField(e) {
    const { name, type, value, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    let saved;
    try {
      const res = isEdit ? await api.put(`/animals/${id}`, form) : await api.post('/animals', form);
      saved = res.data;
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
      return;
    }

    // The photo is a separate upload, sent after the animal is saved (a new animal needs its ID first)
    let message = saved.message;
    if (photo) {
      const data = new FormData(); // the format browsers use to send files
      data.append('photo', photo);
      try {
        await api.post(`/animals/${saved.animal.animal_id}/photo`, data);
      } catch (err) {
        message += `, but the photo was not uploaded: ${getErrorMessage(err)}`;
      }
    }
    navigate('/admin/animals', { state: { message } });
  }

  async function reloadAnimal() {
    const res = await api.get(`/animals/${id}`);
    setAnimal(res.data.animal); // only refresh vaccinations/photo, keep any unsaved form edits
  }

  if (loadError) {
    return (
      <Card title="Could not load this animal">
        <Alert>{loadError}</Alert>
        <Link to="/admin/animals" className="mt-4 inline-block text-sm font-medium underline">Back to animals</Link>
      </Card>
    );
  }
  if (isEdit && !animal) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <div className="space-y-6">
      <PageHeader title={isEdit ? `Edit ${animal.name}` : 'Add an animal'}>
        <Link to="/admin/animals" className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Cancel
        </Link>
      </PageHeader>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Alert>{error}</Alert>

        <Card title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name" id="name" name="name" required value={form.name} onChange={updateField} />
            <Select label="Type" id="species" name="species" options={TYPE_OPTIONS} value={form.species} onChange={updateField} />
            <Input label="Breed" id="breed" name="breed" required value={form.breed} onChange={updateField} />
            <Input label="Age in years (0 if under 1)" id="age" name="age" type="number" min="0" max="30" required value={form.age} onChange={updateField} />
            <Select label="Gender" id="gender" name="gender" options={GENDER_OPTIONS} value={form.gender} onChange={updateField} />
            <Select label="Size" id="size" name="size" options={SIZE_OPTIONS} value={form.size} onChange={updateField} />
            <Input label="Color (optional)" id="color" name="color" value={form.color} onChange={updateField} />
            <Input label="Weight in lbs (optional)" id="weight" name="weight" type="number" min="0" step="0.1" value={form.weight} onChange={updateField} />
            <Select label="Adoption status" id="status" name="status" options={STATUS_OPTIONS} value={form.status} onChange={updateField} />
          </div>
          <Textarea label="Description" id="description" name="description" required minLength={10} value={form.description} onChange={updateField} className="mt-4" />
        </Card>

        <Card title="Medical & care">
          <label className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" name="spayed_neutered" checked={form.spayed_neutered} onChange={updateField} className="h-4 w-4" />
            Spayed / neutered
          </label>
          <div className="grid gap-4 md:grid-cols-3">
            <Textarea label="Dietary needs" id="dietary_needs" name="dietary_needs" value={form.dietary_needs} onChange={updateField} />
            <Textarea label="Behavior" id="behavior_notes" name="behavior_notes" value={form.behavior_notes} onChange={updateField} />
            <Textarea label="Special care requirements" id="special_care" name="special_care" value={form.special_care} onChange={updateField} />
          </div>
        </Card>

        <Card title="Photo">
          <div className="flex flex-wrap items-center gap-4">
            {animal && <AnimalPhoto animal={animal} className="h-24 w-24 rounded-md text-4xl" />}
            <div>
              <label htmlFor="photo" className="mb-1 block text-sm font-medium text-slate-700">
                {animal?.photo_url ? 'Replace photo' : 'Upload a photo'} (JPG, PNG or WEBP, up to 5 MB)
              </label>
              <input
                id="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setPhoto(e.target.files[0] || null)}
                className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm"
              />
            </div>
          </div>
        </Card>

        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add animal'}</Button>
        </div>
      </form>

      {/* Vaccinations are their own form, so they only appear once the animal exists */}
      {isEdit ? (
        <Vaccinations animal={animal} onChange={reloadAnimal} />
      ) : (
        <p className="text-sm text-slate-500">You can add vaccinations after the animal is saved.</p>
      )}
    </div>
  );
}

// Vaccination records for one animal (#7)
const EMPTY_VACCINATION = { vaccine_name: '', vaccination_date: '', next_due_date: '' };

function Vaccinations({ animal, onChange }) {
  const [form, setForm] = useState(EMPTY_VACCINATION);
  const [error, setError] = useState('');

  const updateField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function addVaccination(e) {
    e.preventDefault();
    setError('');
    try {
      await api.post(`/animals/${animal.animal_id}/vaccinations`, form);
      setForm(EMPTY_VACCINATION);
      await onChange();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function removeVaccination(vaccination) {
    if (!window.confirm(`Remove the ${vaccination.vaccine_name} record?`)) return;
    setError('');
    try {
      await api.delete(`/animals/${animal.animal_id}/vaccinations/${vaccination.vaccination_id}`);
      await onChange();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Card title="Vaccinations">
      <Alert>{error}</Alert>
      {animal.vaccinations.length === 0 ? (
        <p className="mb-4 text-sm text-slate-600">No vaccinations recorded yet.</p>
      ) : (
        <ul className="mb-4 divide-y divide-slate-100">
          {animal.vaccinations.map((vaccination) => (
            <li key={vaccination.vaccination_id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <span>
                <strong>{vaccination.vaccine_name}</strong>: given {formatDate(vaccination.vaccination_date)}, next due{' '}
                {formatDate(vaccination.next_due_date)}
              </span>
              <Button variant="secondary" onClick={() => removeVaccination(vaccination)} className="px-3 py-1">Remove</Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={addVaccination} className="grid gap-4 sm:grid-cols-4 sm:items-end">
        <Input label="Vaccine" id="vaccine_name" name="vaccine_name" required value={form.vaccine_name} onChange={updateField} />
        <Input label="Date given" id="vaccination_date" name="vaccination_date" type="date" required value={form.vaccination_date} onChange={updateField} />
        <Input label="Next due (optional)" id="next_due_date" name="next_due_date" type="date" value={form.next_due_date} onChange={updateField} />
        <Button type="submit">Add vaccination</Button>
      </form>
    </Card>
  );
}
