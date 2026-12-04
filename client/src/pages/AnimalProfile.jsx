/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/AnimalProfile.jsx
 * One animal's full profile (#3) with medical and care information (#7),
 * plus links to adopt (#6), ask a question (#8) and save as a favorite (#1).
 */
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { Alert, Card } from '../components/ui';
import { AnimalPhoto, FavoriteButton, StatusBadge } from '../components/animals';
import { useFavorites } from '../hooks/useFavorites';
import { capitalize, formatAge, formatDate } from '../animalOptions';

const primaryLink = 'rounded-md bg-slate-800 px-4 py-2 text-center text-sm font-medium text-white hover:bg-slate-700';
const secondaryLink = 'rounded-md border border-slate-300 bg-white px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50';

// One labeled row in the care section; shows "None noted" when empty
function CareItem({ label, children }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-slate-700">{label}</dt>
      <dd className="mt-1 text-sm text-slate-600">{children || 'None noted'}</dd>
    </div>
  );
}

export default function AnimalProfile() {
  const { id } = useParams(); // from the URL /animals/:id
  const { user } = useAuth();
  const { canFavorite, favoriteIds, toggleFavorite, favoriteError } = useFavorites();
  const [result, setResult] = useState({ id: null, animal: null, error: '' });

  useEffect(() => {
    let ignore = false;
    api
      .get(`/animals/${id}`)
      .then((res) => {
        if (!ignore) setResult({ id, animal: res.data.animal, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ id, animal: null, error: getErrorMessage(err) });
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  if (result.id !== id) return <p className="text-sm text-slate-500">Loading…</p>;

  if (result.error) {
    return (
      <Card title="Animal not available">
        <Alert>{result.error}</Alert>
        <Link to="/animals" className="mt-4 inline-block text-sm font-medium underline">Back to all animals</Link>
      </Card>
    );
  }

  const animal = result.animal;
  const canApply = animal.status !== 'adopted' && user?.role !== 'admin';
  const facts = [
    ['Type', capitalize(animal.species)],
    ['Breed', animal.breed],
    ['Age', formatAge(animal.age)],
    ['Gender', capitalize(animal.gender)],
    ['Size', capitalize(animal.size)],
    ['Color', animal.color || '—'],
    ['Weight', animal.weight ? `${animal.weight} lbs` : '—'],
    ['At the shelter since', formatDate(animal.intake_date)],
  ];

  return (
    <div className="space-y-6">
      <Link to="/animals" className="text-sm font-medium text-slate-600 hover:underline">← Back to all animals</Link>

      <div className="grid gap-6 lg:grid-cols-2">
        <AnimalPhoto animal={animal} className="h-72 w-full rounded-lg md:h-96" />

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-slate-800">{animal.name}</h1>
            <StatusBadge status={animal.status} />
            {canFavorite && (
              <FavoriteButton
                name={animal.name}
                isFavorite={favoriteIds.has(animal.animal_id)}
                onToggle={() => toggleFavorite(animal)}
                className="border border-slate-200"
              />
            )}
          </div>

          <Alert>{favoriteError}</Alert>
          {animal.status === 'adopted' && <Alert type="info">{animal.name} has found a forever home!</Alert>}
          {animal.status === 'pending' && (
            <Alert type="info">{animal.name} has an adoption application under review. You can still apply as a backup.</Alert>
          )}

          <p className="text-slate-700">{animal.description}</p>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-medium text-slate-800">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-col gap-2 sm:flex-row">
            {canApply && <Link to={`/adopt/${animal.animal_id}`} className={primaryLink}>Apply to adopt {animal.name}</Link>}
            <Link to={`/contact?animal=${animal.animal_id}`} className={secondaryLink}>Ask about {animal.name}</Link>
            {user?.role === 'admin' && <Link to={`/admin/animals/${animal.animal_id}/edit`} className={secondaryLink}>Edit animal</Link>}
          </div>
          {!user && (
            <p className="text-sm text-slate-600">
              <Link to="/login" state={{ from: `/animals/${animal.animal_id}` }} className="font-medium underline">Log in</Link>{' '}
              to save {animal.name} to your favorites.
            </p>
          )}
        </div>
      </div>

      {/* #7: medical and care information */}
      <Card title="Medical & care information">
        <dl className="grid gap-5 md:grid-cols-2">
          <CareItem label="Spayed / neutered">{animal.spayed_neutered ? 'Yes' : 'Not yet'}</CareItem>
          <CareItem label="Dietary needs">{animal.dietary_needs}</CareItem>
          <CareItem label="Behavior">{animal.behavior_notes}</CareItem>
          <CareItem label="Special care requirements">{animal.special_care}</CareItem>
        </dl>

        <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-700">Vaccinations</h3>
        {animal.vaccinations.length === 0 ? (
          <p className="text-sm text-slate-600">No vaccinations recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-medium">Vaccine</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Date given</th>
                  <th scope="col" className="py-2 font-medium">Next due</th>
                </tr>
              </thead>
              <tbody>
                {animal.vaccinations.map((vaccination) => (
                  <tr key={vaccination.vaccination_id} className="border-b border-slate-100">
                    <td className="py-2 pr-4 font-medium text-slate-800">{vaccination.vaccine_name}</td>
                    <td className="py-2 pr-4">{formatDate(vaccination.vaccination_date)}</td>
                    <td className="py-2">{formatDate(vaccination.next_due_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
