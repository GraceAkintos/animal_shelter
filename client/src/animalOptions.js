/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/animalOptions.js
 * Dropdown choices and display helpers shared by every animal page (#3, #4).
 * The values match the lists the server accepts in server/src/routes/animals.js.
 */
export const TYPE_OPTIONS = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'other', label: 'Other' },
];
export const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];
export const SIZE_OPTIONS = [
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large' },
];
export const AGE_OPTIONS = [
  { value: 'baby', label: 'Baby (under 1 year)' },
  { value: 'young', label: 'Young (1-2 years)' },
  { value: 'adult', label: 'Adult (3-7 years)' },
  { value: 'senior', label: 'Senior (8+ years)' },
];
export const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'pending', label: 'Pending' },
  { value: 'adopted', label: 'Adopted' },
];

// "dog" -> "Dog"
export function capitalize(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : '';
}

// 0 -> "Under 1 year", 1 -> "1 year", 5 -> "5 years"
export function formatAge(age) {
  if (age === 0) return 'Under 1 year';
  return `${age} year${age === 1 ? '' : 's'}`;
}

// "2026-11-20T06:00:00.000Z" -> "Nov 20, 2026"
export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
