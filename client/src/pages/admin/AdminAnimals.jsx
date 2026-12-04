/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/admin/AdminAnimals.jsx
 * Admin: list every animal, change adoption status, edit or remove (#5).
 */
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import api, { getErrorMessage } from '../../api';
import { Alert, Input, PageHeader } from '../../components/ui';
import { AnimalPhoto } from '../../components/animals';
import { STATUS_OPTIONS, capitalize, formatAge } from '../../animalOptions';

export default function AdminAnimals() {
  const location = useLocation();
  const [version, setVersion] = useState(0); // add 1 to reload the list after a change
  const [result, setResult] = useState({ version: -1, animals: [], error: '' });
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState(location.state?.message || ''); // e.g. "Max was updated" from the form page
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    api
      .get('/animals', { params: { status: 'all' } }) // admins see adopted animals too
      .then((res) => {
        if (!ignore) setResult({ version, animals: res.data.animals, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ version, animals: [], error: getErrorMessage(err) });
      });
    return () => {
      ignore = true;
    };
  }, [version]);

  const reload = () => setVersion((v) => v + 1);

  async function changeStatus(animal, status) {
    setError('');
    try {
      const res = await api.patch(`/animals/${animal.animal_id}/status`, { status });
      setMessage(res.data.message);
      reload();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function removeAnimal(animal) {
    const confirmed = window.confirm(
      `Remove ${animal.name}? This also deletes ${animal.name}'s applications, vaccinations and favorites. This cannot be undone.`
    );
    if (!confirmed) return;
    setError('');
    try {
      const res = await api.delete(`/animals/${animal.animal_id}`);
      setMessage(res.data.message);
      reload();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  // Quick search on this page (no server call needed: admins already have the full list)
  const term = search.trim().toLowerCase();
  const animals = result.animals.filter(
    (animal) => !term || animal.name.toLowerCase().includes(term) || animal.breed.toLowerCase().includes(term)
  );

  return (
    <div>
      <PageHeader title="Manage animals">
        <Link to="/admin/animals/new" className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
          + Add animal
        </Link>
      </PageHeader>

      <div className="mb-4 space-y-3">
        <Alert type="success">{message}</Alert>
        <Alert>{error || result.error}</Alert>
        <Input label="Find an animal" id="admin-search" placeholder="Name or breed" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
      </div>

      {result.version === -1 ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">All animals</caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Animal</th>
                <th scope="col" className="px-4 py-3 font-medium">Details</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {animals.map((animal) => (
                <tr key={animal.animal_id} className="border-b border-slate-100 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <AnimalPhoto animal={animal} className="h-12 w-12 shrink-0 rounded-md text-2xl" />
                      <Link to={`/animals/${animal.animal_id}`} className="font-medium text-slate-800 hover:underline">{animal.name}</Link>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {capitalize(animal.species)} · {animal.breed} · {formatAge(animal.age)}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Status for ${animal.name}`}
                      value={animal.status}
                      onChange={(e) => changeStatus(animal, e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm"
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link to={`/admin/animals/${animal.animal_id}/edit`} className="rounded-md border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50">
                        Edit
                      </Link>
                      <button type="button" onClick={() => removeAnimal(animal)} className="rounded-md bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-500">
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {animals.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">No animals found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
