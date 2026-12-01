/*
 * File: client/src/App.jsx
 * Every page's URL. All pages render inside the Layout (header + footer).
 */
import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
// import RequireRole from './components/RequireRole';   ← uncomment when the first protected page is added
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<Layout />}>
            {/* ── Public pages ── */}
            <Route index element={<Home />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />

            {/* ── Grace's routes (animals, favorites, profile, admin animals) ── */}

            {/* ── Solomon's routes (adoption, volunteer, contact, admin dashboard) ── */}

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