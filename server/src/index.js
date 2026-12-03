/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/index.js
 * Starts the Express API server with sessions, routes, and error handling.
 */

import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import prisma from './db.js';
import authRoutes from './routes/auth.js';
import animalRoutes from './routes/animals.js';
import favoriteRoutes from './routes/favorites.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { notFound, errorHandler } from './middleware/errors.js';
import adoptionRoutes from './routes/adoptions.js';
import volunteerRoutes from './routes/volunteers.js';
import contactRoutes from './routes/contact.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1); // needed for secure cookies when hosted behind Render's proxy
app.use(express.json());

// Uploaded animal photos are served as files
app.use('/uploads', express.static(UPLOAD_DIR));

// Sessions: keep users logged in between requests
app.use(
  session({
    name: 'shelter.sid',
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false, // don't create sessions for visitors who never log in
    rolling: true, // every request resets the 30-minute timer, so only inactive users are logged out
    cookie: {
      httpOnly: true, // JavaScript in the browser can't read the cookie
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production', // HTTPS-only cookie when hosted
      maxAge: 30 * 60 * 1000,
    },
  })
);

// Quick check that the server and database are working
app.get('/api/health', async (req, res) => {
  const [animals, users] = await Promise.all([prisma.animal.count(), prisma.user.count()]);
  res.json({ status: 'ok', database: 'connected', animals, users, time: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/animals', animalRoutes);
app.use('/api/favorites', favoriteRoutes);

// Solomon adds: /api/adoptions, /api/volunteers, /api/contact, /api/admin
app.use('/api/adoptions', adoptionRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// Error handling (must come after all routes)
app.use('/api', notFound);
app.use(errorHandler);

app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));