/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Favorites.jsx
 * The logged-in user's saved animals (#1).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api, { getErrorMessage } from '../api';
import { Alert, Card, PageHeader } from '../components/ui';
import { AnimalCard } from '../components/animals';
import { useFavorites } from '../hooks/useFavorites';

export default function Favorites() {
  const { toggleFavorite, favoriteError } = useFavorites();
  const [result, setResult] = useState({ loaded: false, animals: [], error: '' });

  useEffect(() => {
    let ignore = false;
    api
      .get('/favorites')
      .then((res) => {
        if (!ignore) setResult({ loaded: true, animals: res.data.animals, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ loaded: true, animals: [], error: getErrorMessage(err) });
      });
    return () => {
      ignore = true;
    };
  }, []);

  // Unsave, then remove the card from this page
  async function removeFavorite(animal) {
    const removed = await toggleFavorite(animal, true);
    if (removed) {
      setResult((previous) => ({
        ...previous,
        animals: previous.animals.filter((a) => a.animal_id !== animal.animal_id),
      }));
    }
  }

  return (
    <div>
      <PageHeader title="My favorite animals" />
      <Alert>{result.error || favoriteError}</Alert>

      {!result.loaded && <p className="text-sm text-slate-500">Loading…</p>}

      {result.loaded && result.animals.length === 0 && !result.error && (
        <Card>
          <p className="text-sm text-slate-600">
            You haven't saved any animals yet. Tap the heart on any animal to save it here.{' '}
            <Link to="/animals" className="font-medium underline">Browse animals</Link>
          </p>
        </Card>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {result.animals.map((animal) => (
          <AnimalCard key={animal.animal_id} animal={animal} isFavorite onToggleFavorite={removeFavorite} />
        ))}
      </div>
    </div>
  );
}
