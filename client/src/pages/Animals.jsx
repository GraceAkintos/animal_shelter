/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/Animals.jsx
 * Public animal listing (#3) with search and filters (#4). No login needed.
 * Filters live in the URL (/animals?species=dog&size=large), so results can be bookmarked or shared
 * and the browser's Back button works.
 */
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import api, { getErrorMessage } from '../api';
import { Alert, Button, Card, Input, PageHeader, Select } from '../components/ui';
import { AnimalCard } from '../components/animals';
import { useFavorites } from '../hooks/useFavorites';
import { AGE_OPTIONS, GENDER_OPTIONS, SIZE_OPTIONS, TYPE_OPTIONS } from '../animalOptions';

// Each dropdown starts with an "Any" choice that means "don't filter"
const withAny = (label, options) => [{ value: '', label }, ...options];
const STATUS_FILTER = [
  { value: '', label: 'Available & pending' },
  { value: 'available', label: 'Available only' },
  { value: 'adopted', label: 'Adopted' },
  { value: 'all', label: 'All animals' },
];

export default function Animals() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryKey = searchParams.toString(); // e.g. "species=dog&size=large"
  const { canFavorite, favoriteIds, toggleFavorite, favoriteError } = useFavorites();

  // The two text boxes only apply when "Search" is pressed; dropdowns apply right away
  const [searchText, setSearchText] = useState(searchParams.get('search') || '');
  const [breedText, setBreedText] = useState(searchParams.get('breed') || '');

  // key = which filters these results are for. While it doesn't match the URL, we're loading.
  const [result, setResult] = useState({ key: null, animals: [], error: '' });
  const loading = result.key !== queryKey;

  // Re-fetch whenever the filters in the URL change
  useEffect(() => {
    let ignore = false; // ignore slow replies to old filters
    api
      .get('/animals', { params: Object.fromEntries(new URLSearchParams(queryKey)) })
      .then((res) => {
        if (!ignore) setResult({ key: queryKey, animals: res.data.animals, error: '' });
      })
      .catch((err) => {
        if (!ignore) setResult({ key: queryKey, animals: [], error: getErrorMessage(err) });
      });
    return () => {
      ignore = true;
    };
  }, [queryKey]);

  // Change one filter in the URL; an empty value removes it
  function setFilters(changes) {
    const next = new URLSearchParams(searchParams);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setSearchParams(next);
  }

  function handleSearch(e) {
    e.preventDefault();
    setFilters({ search: searchText.trim(), breed: breedText.trim() });
  }

  function clearFilters() {
    setSearchText('');
    setBreedText('');
    setSearchParams({});
  }

  const dropdown = (name) => ({
    id: name,
    value: searchParams.get(name) || '',
    onChange: (e) => setFilters({ [name]: e.target.value }),
  });

  return (
    <div>
      <PageHeader title="Adopt a pet" />

      <Card className="mb-6">
        <form onSubmit={handleSearch} role="search" aria-label="Search animals">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Search" id="search" placeholder="Name, breed or keyword" value={searchText} onChange={(e) => setSearchText(e.target.value)} />
            <Input label="Breed" id="breed" placeholder="e.g. Beagle" value={breedText} onChange={(e) => setBreedText(e.target.value)} />
            <Select label="Type" options={withAny('Any type', TYPE_OPTIONS)} {...dropdown('species')} />
            <Select label="Age" options={withAny('Any age', AGE_OPTIONS)} {...dropdown('age')} />
            <Select label="Size" options={withAny('Any size', SIZE_OPTIONS)} {...dropdown('size')} />
            <Select label="Gender" options={withAny('Any gender', GENDER_OPTIONS)} {...dropdown('gender')} />
            <Select label="Status" options={STATUS_FILTER} {...dropdown('status')} />
            <div className="flex items-end gap-2">
              <Button type="submit" className="flex-1">Search</Button>
              <Button variant="secondary" onClick={clearFilters}>Clear</Button>
            </div>
          </div>
        </form>
      </Card>

      <Alert>{result.error || favoriteError}</Alert>

      {/* aria-live announces the new count to screen readers when the results change */}
      <p className="mb-4 text-sm text-slate-600" aria-live="polite">
        {loading ? 'Loading animals…' : `${result.animals.length} ${result.animals.length === 1 ? 'animal' : 'animals'} found`}
      </p>

      {!loading && result.animals.length === 0 && !result.error && (
        <Card>
          <p className="text-sm text-slate-600">No animals match your search. Try removing a filter.</p>
        </Card>
      )}

      <div className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-50' : ''}`}>
        {result.animals.map((animal) => (
          <AnimalCard
            key={animal.animal_id}
            animal={animal}
            isFavorite={favoriteIds.has(animal.animal_id)}
            onToggleFavorite={canFavorite ? toggleFavorite : null}
          />
        ))}
      </div>
    </div>
  );
}
