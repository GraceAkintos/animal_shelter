/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/auth.js
 * Requirement #1: register, log in, log out, and manage your profile.
 */
import { Router } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import prisma from '../db.js';
import { requireLogin } from '../middleware/auth.js';
import { validate, httpError } from '../middleware/validate.js';

const router = Router();

// Validation rules (shared pieces reused by several schemas)
const emailField = z.string().trim().toLowerCase().email('Enter a valid email address');
const nameField = z.string().trim().min(2, 'Name must be at least 2 characters');
const phoneField = z.string().trim().max(20, 'Phone number is too long').optional();
const passwordField = z.string().min(8, 'Password must be at least 8 characters');

const registerSchema = z.object({ full_name: nameField, email: emailField, phone: phoneField, password: passwordField });
const loginSchema = z.object({ email: emailField, password: z.string().min(1, 'Password is required') });
const profileSchema = z.object({ full_name: nameField, email: emailField, phone: phoneField });
const passwordSchema = z.object({
  current_password: z.string().min(1, 'Enter your current password'),
  new_password: passwordField,
});

// What we keep in the session about the logged-in user
function sessionUser(user) {
  return { id: user.user_id, name: user.full_name, email: user.email, role: user.role.role_name };
}

// regenerate() gives the user a brand-new session ID at login, which prevents
// an attacker from planting a known session ID beforehand
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.user = sessionUser(user);
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

// POST /api/auth/register: create an account (every new account is a "user"; admins are seeded)
router.post('/register', validate(registerSchema), async (req, res) => {
  const { full_name, email, phone, password } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw httpError(409, 'An account with this email already exists');

  const userRole = await prisma.role.findUnique({ where: { role_name: 'user' } });
  const user = await prisma.user.create({
    data: {
      full_name,
      email,
      phone: phone || null,
      password_hash: await bcrypt.hash(password, 12), // never store plain passwords
      role_id: userRole.role_id,
    },
    include: { role: true },
  });

  await startSession(req, user); // log them in right away
  res.status(201).json({ message: 'Account created successfully', user: req.session.user });
});

// POST /api/auth/login
router.post('/login', validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
  const passwordMatches = user && (await bcrypt.compare(password, user.password_hash));

  // Same message for "no such email" and "wrong password", so the form can't reveal which emails exist(safety measure)
  if (!passwordMatches) throw httpError(401, 'Invalid email or password');

  await startSession(req, user);
  res.json({ message: 'Logged in successfully', user: req.session.user });
});

// POST /api/auth/logout
router.post('/logout', requireLogin, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('shelter.sid');
    res.json({ message: 'You have been logged out' });
  });
});

// GET /api/auth/me: the React app calls this on page load to see who is logged in
router.get('/me', requireLogin, (req, res) => {
  res.json({ user: req.session.user });
});

// GET /api/auth/profile: full profile for the "My Profile" page
router.get('/profile', requireLogin, async (req, res) => {
  const profile = await prisma.user.findUnique({
    where: { user_id: req.session.user.id },
    select: { user_id: true, full_name: true, email: true, phone: true, created_at: true },
  });
  res.json({ profile });
});

// PATCH /api/auth/profile: update name, email and phone
router.patch('/profile', requireLogin, validate(profileSchema), async (req, res) => {
  const { id } = req.session.user;
  const { full_name, email, phone } = req.body;

  const emailOwner = await prisma.user.findUnique({ where: { email } });
  if (emailOwner && emailOwner.user_id !== id) throw httpError(409, 'Another account already uses this email');

  const user = await prisma.user.update({
    where: { user_id: id },
    data: { full_name, email, phone: phone || null },
    include: { role: true },
  });

  req.session.user = sessionUser(user); // keep the header name in sync
  res.json({ message: 'Profile updated', user: req.session.user });
});

// PATCH /api/auth/password: change password (must know the current one)
router.patch('/password', requireLogin, validate(passwordSchema), async (req, res) => {
  const user = await prisma.user.findUnique({ where: { user_id: req.session.user.id } });

  const correct = await bcrypt.compare(req.body.current_password, user.password_hash);
  if (!correct) throw httpError(400, 'Current password is incorrect');

  await prisma.user.update({
    where: { user_id: user.user_id },
    data: { password_hash: await bcrypt.hash(req.body.new_password, 12) },
  });
  res.json({ message: 'Password changed successfully' });
});

export default router;