/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/App.jsx
 * Defines application routes within the shared layout.
 */

import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import RequireRole from './components/RequireRole';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';
import Animals from './pages/Animals';
import AnimalProfile from './pages/AnimalProfile';
import Favorites from './pages/Favorites';
import AdminAnimals from './pages/admin/AdminAnimals';
import AnimalForm from './pages/admin/AnimalForm';
import MyApplications from './pages/MyApplications';
import AdoptionForm from './pages/AdoptionForm';
import AdminApplications from './pages/admin/AdminApplications';
import Volunteer from './pages/Volunteer';
import AdminVolunteers from './pages/admin/AdminVolunteers';
import Contact from './pages/Contact';
import AdminMessages from './pages/admin/AdminMessages';
import AdminDashboard from './pages/admin/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            {/* Public pages */}
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />

            {/* Grace's routes (animals, favorites, profile, admin animals) */}
            <Route path="animals" element={<Animals />} />
            <Route path="animals/:id" element={<AnimalProfile />} />
            <Route path="favorites" element={<RequireRole roles={['user']}><Favorites /></RequireRole>} />
            <Route path="admin/animals" element={<RequireRole roles={['admin']}><AdminAnimals /></RequireRole>} />
            <Route path="admin/animals/new" element={<RequireRole roles={['admin']}><AnimalForm key="new" /></RequireRole>} />
            <Route path="admin/animals/:id/edit" element={<RequireRole roles={['admin']}><AnimalForm key="edit" /></RequireRole>} />

            {/* Solomon's routes (adoption, volunteer, contact, admin dashboard) */}
            <Route path="admin" element={<RequireRole roles={['admin']}><AdminDashboard /></RequireRole>} />
            <Route path="contact" element={<Contact />} />
            <Route path="admin/messages" element={<RequireRole roles={['admin']}><AdminMessages /></RequireRole>} />
            <Route path="my-applications" element={<RequireRole><MyApplications /></RequireRole>} />
            <Route path="adopt/:animalId" element={<RequireRole><AdoptionForm /></RequireRole>} />
            <Route path="admin/applications" element={<RequireRole roles={['admin']}><AdminApplications /></RequireRole> } />
            <Route path="volunteer" element={<Volunteer />} />
            <Route path="admin/volunteers" element={ <RequireRole roles={['admin']}><AdminVolunteers /></RequireRole>} />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
