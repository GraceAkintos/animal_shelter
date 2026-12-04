/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/components/animals.jsx
 * Reusable animal pieces: photo, status badge, favorite button and listing card (#1, #3).
 */
import { useState } from 'react';
import { Link } from 'react-router';
import { capitalize, formatAge } from '../animalOptions';

const SPECIES_EMOJI = { dog: '🐶', cat: '🐱', rabbit: '🐰', other: '🐾' };

// Shows the animal's photo, or a friendly placeholder if there is no photo or it fails to load
export function AnimalPhoto({ animal, className = '' }) {
  const [failedUrl, setFailedUrl] = useState(null); // remembers which URL failed, so a new upload is tried again

  if (!animal.photo_url || failedUrl === animal.photo_url) {
    return (
      <div role="img" aria-label={`No photo of ${animal.name} yet`} className={`flex items-center justify-center bg-slate-100 text-6xl ${className}`}>
        {SPECIES_EMOJI[animal.species] || '🐾'}
      </div>
    );
  }
  return (
    <img
      src={animal.photo_url}
      alt={`${animal.name}, a ${animal.breed}`}
      onError={() => setFailedUrl(animal.photo_url)}
      className={`object-cover ${className}`}
    />
  );
}

// Colored label for Available / Pending / Adopted (#3). Text + color, so it doesn't rely on color alone.
const STATUS_STYLES = {
  available: 'bg-green-100 text-green-800',
  pending: 'bg-amber-100 text-amber-800',
  adopted: 'bg-slate-200 text-slate-700',
};

export function StatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] || STATUS_STYLES.adopted}`}>
      {capitalize(status)}
    </span>
  );
}

// Heart button. aria-pressed tells screen readers whether it's on or off.
export function FavoriteButton({ name, isFavorite, onToggle, className = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? `Remove ${name} from favorites` : `Save ${name} to favorites`}
      title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
      className={`rounded-full bg-white/90 px-2.5 py-1 text-lg shadow hover:bg-white ${className}`}
    >
      <span aria-hidden="true">{isFavorite ? '❤️' : '🤍'}</span>
    </button>
  );
}

// One animal in a grid. The whole card is clickable; the heart sits above the link.
export function AnimalCard({ animal, isFavorite, onToggleFavorite }) {
  return (
    <article className="relative overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <AnimalPhoto animal={animal} className="h-52 w-full" />
      {onToggleFavorite && (
        <FavoriteButton
          name={animal.name}
          isFavorite={isFavorite}
          onToggle={() => onToggleFavorite(animal)}
          className="absolute right-3 top-3 z-10"
        />
      )}
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-800">
            {/* after:absolute after:inset-0 stretches this link over the whole card */}
            <Link to={`/animals/${animal.animal_id}`} className="after:absolute after:inset-0 hover:underline">
              {animal.name}
            </Link>
          </h2>
          <StatusBadge status={animal.status} />
        </div>
        <p className="mt-1 text-sm text-slate-600">{animal.breed}</p>
        <p className="mt-1 text-sm text-slate-500">
          {capitalize(animal.gender)} · {formatAge(animal.age)} · {capitalize(animal.size)}
        </p>
      </div>
    </article>
  );
}
