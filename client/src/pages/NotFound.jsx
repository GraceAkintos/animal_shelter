/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/pages/NotFound.jsx
 * Shown for any URL that doesn't match a page.
 */
import { Link } from 'react-router';
import { Card } from '../components/ui';

export default function NotFound() {
  return (
    <Card title="Page not found">
      <p className="text-sm text-slate-600">Sorry, we couldn't find that page.</p>
      <Link to="/" className="mt-4 inline-block text-sm font-medium text-slate-800 underline">Back to home</Link>
    </Card>
  );
}