/*
 * File: client/src/App.jsx
 * Every page's URL. All pages render inside the Layout (header + footer).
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

            {/* Examples of protected pages:
                <Route path="profile" element={<RequireRole><Profile /></RequireRole>} />
                <Route path="admin/animals" element={<RequireRole roles={['admin']}><AdminAnimals /></RequireRole>} /> */}

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}