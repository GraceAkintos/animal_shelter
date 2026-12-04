/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/components/RequireRole.jsx
 * Wraps pages that need a login, and optionally the admin role.
 *   <RequireRole>...</RequireRole>: any logged-in user
 *   <RequireRole roles={['admin']}>...</RequireRole>: admins only
 */
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui';

export default function RequireRole({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;

  if (!user) {
    // Remember where they were going, so login can send them back
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <Card title="Access denied">
        <p className="text-sm text-slate-600">You do not have permission to view this page.</p>
      </Card>
    );
  }

  return children;
}