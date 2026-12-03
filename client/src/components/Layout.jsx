/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/components/Layout.jsx
 * Header navigation and footer shown on every page (#8 contact details and hours, #9 navigation).
 */
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { SHELTER } from '../shelterInfo';

// Everyone sees these
const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/animals', label: 'Adopt' },
  { to: '/volunteer', label: 'Volunteer' },
  { to: '/contact', label: 'Contact' },
];
// Logged-in regular users also see these
const USER_LINKS = [
  { to: '/favorites', label: 'Favorites' },
  { to: '/my-applications', label: 'My Applications' },
];
// Admins also see this
const ADMIN_LINKS = [
  { to: '/admin', label: 'Admin Dashboard', end: true },
  { to: '/admin/animals', label: 'Manage Animals' },
];

// Highlights the link for the current page. NavLink also adds aria-current="page" for screen readers.
const navLinkClass = ({ isActive }) =>
  `block rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-slate-800 text-white' : 'text-slate-700 hover:bg-slate-100'}`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false); // phone menu open/closed

  const links = [
    ...PUBLIC_LINKS,
    ...(user?.role === 'user' ? USER_LINKS : []),
    ...(user?.role === 'admin' ? ADMIN_LINKS : []),
  ];
  const closeMenu = () => setMenuOpen(false);

  async function handleLogout() {
    closeMenu();
    await logout();
    navigate('/login', { state: { message: 'You have been logged out.' } });
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Keyboard users can jump past the menu (#9). Hidden until it receives focus. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to main content
      </a>

      {/* Header*/}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" onClick={closeMenu} className="text-lg font-bold text-slate-800">
            <span aria-hidden="true">🐾 </span>{SHELTER.name}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium md:hidden"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>

          {/* Phones: hidden until "Menu" is tapped, then a full-width list.
              Wider screens (md:): always shown, in one row. */}
          <nav
            id="main-menu"
            aria-label="Main"
            className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col gap-1 pb-2 md:flex md:w-auto md:flex-row md:items-center md:pb-0`}
          >
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass} onClick={closeMenu}>
                {link.label}
              </NavLink>
            ))}

            {user ? (
              <>
                <NavLink to="/profile" className={navLinkClass} onClick={closeMenu}>Profile</NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-md border border-slate-300 px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={navLinkClass} onClick={closeMenu}>Log in</NavLink>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* The current page renders here */}
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      {/* Footer: location, hours and social links on every page (#8) */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 text-center text-sm md:grid-cols-3">
          <div>
            <h2 className="mb-2 font-semibold text-slate-800">Visit us</h2>
            <address className="space-y-1 not-italic text-slate-600">
              <p><a href={SHELTER.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">{SHELTER.address}</a></p>
              <p><a href={`tel:${SHELTER.phone.replace(/[^\d]/g, '')}`} className="hover:underline">{SHELTER.phone}</a></p>
              <p><a href={`mailto:${SHELTER.email}`} className="hover:underline">{SHELTER.email}</a></p>
            </address>
          </div>
          <div>
            <h2 className="mb-2 font-semibold text-slate-800">Operating hours</h2>
            <dl className="space-y-1 text-slate-600">
              {SHELTER.hours.map((row) => (
                <div key={row.days} className="flex flex-wrap justify-center gap-x-4 gap-y-1">
                  <dt>{row.days}</dt>
                  <dd>{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h2 className="mb-2 font-semibold text-slate-800">Follow us</h2>
            <ul className="space-y-1">
              {SHELTER.social.map((site) => (
                <li key={site.name}>
                  <a href={site.url} target="_blank" rel="noopener noreferrer" className="text-slate-600 hover:underline">
                    {site.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="border-t border-slate-100 px-4 py-4 text-center text-xs text-slate-500">
          © 2026 {SHELTER.name} · CSC 448 project by  Grace Akintoye and Solomon Junnuri
        </p>
      </footer>
    </div>
  );
}
