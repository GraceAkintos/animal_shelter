/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/hooks/useFavorites.js
 * Loads the logged-in user's favorite animals and lets any page save or unsave one (#1).
 * A "hook" is a reusable piece of React logic: any page can call useFavorites().
 */
import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

const NO_FAVORITES = new Set();

export function useFavorites() {
  const { user } = useAuth();
  const canFavorite = user?.role === 'user'; // visitors and admins don't have favorites
  const [favoriteIds, setFavoriteIds] = useState(NO_FAVORITES); // a Set of animal IDs: fast "is this saved?" checks
  const [favoriteError, setFavoriteError] = useState('');

  useEffect(() => {
    if (!canFavorite) return;
    let ignore = false; // if the page closes before the reply arrives, don't update it
    api
      .get('/favorites')
      .then((res) => {
        if (!ignore) setFavoriteIds(new Set(res.data.animals.map((animal) => animal.animal_id)));
      })
      .catch(() => {}); // the hearts just start empty if this fails
    return () => {
      ignore = true;
    };
  }, [canFavorite]);

  // Saves or unsaves an animal. Returns true if it worked.
  async function toggleFavorite(animal, isSaved = favoriteIds.has(animal.animal_id)) {
    const id = animal.animal_id;
    setFavoriteError('');
    try {
      if (isSaved) await api.delete(`/favorites/${id}`);
      else await api.post(`/favorites/${id}`);
      setFavoriteIds((previous) => {
        const next = new Set(previous);
        if (isSaved) next.delete(id);
        else next.add(id);
        return next;
      });
      return true;
    } catch (err) {
      setFavoriteError(getErrorMessage(err));
      return false;
    }
  }

  return { canFavorite, favoriteIds: canFavorite ? favoriteIds : NO_FAVORITES, toggleFavorite, favoriteError };
}
