/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/index.js
 * Starts the Express API server with sessions, routes, and error handling.
 */

import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
app.use('/uploads', express.static(UPLOAD_DIR), notFound);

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
app.use('/api/adoptions', adoptionRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// Unknown API endpoints must return JSON instead of the React HTML page.
app.use('/api', notFound);

// Render serves the built frontend and API together on one origin.
if (process.env.NODE_ENV === 'production') {
  const clientDist = fileURLToPath(new URL('../../client/dist/', import.meta.url));
  const indexFile = path.join(clientDist, 'index.html');
  if (!existsSync(indexFile)) {
    throw new Error('Frontend build missing. Run npm run build in client before production startup.');
  }
  app.use(express.static(clientDist));
  // Express 5 requires a named wildcard; braces also match the home page.
  app.get('/{*page}', (req, res, next) => {
    if (path.extname(req.path)) return next();
    res.sendFile(indexFile);
  });
}

// Error handling comes after API and frontend routes.
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', (error) => {
  if (error) {
    console.error('Unable to start the server:', error);
    process.exitCode = 1;
    return;
  }
  console.log('App running at http://localhost:' + PORT);
});
