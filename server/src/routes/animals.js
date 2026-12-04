/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/animals.js
 * Lists and manages animals, photos, vaccinations, and adoption statuses.
 */

import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { requireRole } from '../middleware/auth.js';
import { validate, httpError, parseId, parseDate } from '../middleware/validate.js';
import { uploadPhoto, deleteUploadedPhoto } from '../middleware/upload.js';

const router = Router();

// Allowed values
const SPECIES = ['dog', 'cat', 'rabbit', 'other'];
const GENDERS = ['male', 'female'];
const SIZES = ['small', 'medium', 'large'];
const STATUSES = ['available', 'pending', 'adopted'];

// Age filter groups 
const AGE_GROUPS = {
  baby: { lte: 0 }, // under 1 year
  young: { gte: 1, lte: 2 },
  adult: { gte: 3, lte: 7 },
  senior: { gte: 8 },
};

// Validation helpers
// Optional text: empty form fields ("") are saved as null
const optionalText = z.string().trim().max(2000).optional().transform((value) => value || null);
// Numbers from forms can arrive as strings ("3"); "" means "not entered"
const toNumber = (value) => (value === '' || value === null || value === undefined ? undefined : Number(value));

const animalSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(50, 'Name is too long'),
  species: z.enum(SPECIES, { error: 'Choose a type' }),
  breed: z.string().trim().min(1, 'Breed is required'),
  age: z.preprocess(toNumber, z.number({ error: 'Age is required' }).int('Age must be a whole number').min(0).max(30)),
  gender: z.enum(GENDERS, { error: 'Choose a gender' }),
  size: z.enum(SIZES, { error: 'Choose a size' }),
  color: optionalText,
  weight: z.preprocess(toNumber, z.number({ error: 'Weight must be a number' }).positive('Weight must be more than 0').optional()),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  status: z.enum(STATUSES, { error: 'Choose a status' }).default('available'),
  spayed_neutered: z.boolean().default(false),
  dietary_needs: optionalText,
  behavior_notes: optionalText,
  special_care: optionalText,
});

const statusSchema = z.object({ status: z.enum(STATUSES, { error: 'Choose a valid status' }) });

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Dates must use the format YYYY-MM-DD');
const vaccinationSchema = z.object({
  vaccine_name: z.string().trim().min(1, 'Vaccine name is required'),
  vaccination_date: dateText,
  next_due_date: dateText.optional().or(z.literal('')),
  notes: optionalText,
});

// Find an animal or stop with a 404
async function findAnimal(id) {
  const animal = await prisma.animal.findUnique({ where: { animal_id: id } });
  if (!animal) throw httpError(404, 'Animal not found');
  return animal;
}

// Both animal edit endpoints must keep pending applications consistent with the status.
async function updateAnimal(animal_id, data, reviewed_by) {
  return prisma.$transaction(async (tx) => {
    if (data.status === 'available') {
      const pendingCount = await tx.adoptionApplication.count({
        where: { animal_id, application_status: 'pending' },
      });
      if (pendingCount > 0) {
        throw httpError(
          409,
          'This animal has pending adoption applications. Review them before marking it available'
        );
      }
    }

    const animal = await tx.animal.update({ where: { animal_id }, data });

    if (data.status === 'adopted') {
      await tx.adoptionApplication.updateMany({
        where: { animal_id, application_status: 'pending' },
        data: {
          application_status: 'rejected',
          admin_notes: 'Animal marked adopted by an administrator',
          reviewed_by,
          reviewed_at: new Date(),
        },
      });
    }

    return animal;
  });
}

// Public routes

// GET /api/animals?search=&species=&breed=&age=&size=&gender=&status=
// #3 + #4: list and filter. With no status filter, shows animals still looking for a home
// (available + pending). status=all includes adopted animals too.
router.get('/', async (req, res) => {
  const { search, species, breed, age, size, gender, status } = req.query;
  const where = {};

  if (search) {
    // SQLite's "contains" ignores upper/lower case for English letters
    where.OR = [{ name: { contains: search } }, { breed: { contains: search } }, { description: { contains: search } }];
  }
  if (species) where.species = species;
  if (breed) where.breed = { contains: breed };
  if (gender) where.gender = gender;
  if (size) where.size = size;
  if (age !== undefined && age !== '') {
    if (typeof age !== 'string' || !Object.hasOwn(AGE_GROUPS, age)) {
      throw httpError(400, 'Age must be baby, young, adult, or senior');
    }
    where.age = AGE_GROUPS[age];
  }

  if (STATUSES.includes(status)) where.status = status;
  else if (status !== 'all') where.status = { not: 'adopted' };

  const animals = await prisma.animal.findMany({ where, orderBy: { name: 'asc' } });
  res.json({ animals, count: animals.length });
});

// GET /api/animals/:id: one animal's full profile with vaccinations (#3, #7)
router.get('/:id', async (req, res) => {
  const animal = await prisma.animal.findUnique({
    where: { animal_id: parseId(req.params.id) },
    include: { vaccinations: { orderBy: { vaccination_date: 'desc' } } },
  });
  if (!animal) throw httpError(404, 'Animal not found');
  res.json({ animal });
});

// Admin routes (#5)

// POST /api/animals: add an animal
router.post('/', requireRole('admin'), validate(animalSchema), async (req, res) => {
  const animal = await prisma.animal.create({ data: req.body });
  res.status(201).json({ message: `${animal.name} was added`, animal });
});

// PUT /api/animals/:id: edit an animal (the form sends every field)
router.put('/:id', requireRole('admin'), validate(animalSchema), async (req, res) => {
  const animal = await updateAnimal(
    parseId(req.params.id),
    { ...req.body, weight: req.body.weight ?? null },
    req.session.user.id
  );
  res.json({ message: `${animal.name} was updated`, animal });
});

// PATCH /api/animals/:id/status: quick status change (track and update adoption statuses)
router.patch('/:id/status', requireRole('admin'), validate(statusSchema), async (req, res) => {
  const animal = await updateAnimal(
    parseId(req.params.id),
    { status: req.body.status },
    req.session.user.id
  );
  res.json({ message: `${animal.name} is now ${animal.status}`, animal });
});

// DELETE /api/animals/:id: remove an animal.
// Its vaccinations, applications and favorites are deleted with it (onDelete: Cascade in the schema).
router.delete('/:id', requireRole('admin'), async (req, res) => {
  const animal = await prisma.animal.delete({ where: { animal_id: parseId(req.params.id) } });
  await deleteUploadedPhoto(animal.photo_url);
  res.json({ message: `${animal.name} was removed` });
});

// POST /api/animals/:id/photo: upload or replace the photo (form field name: "photo")
router.post('/:id/photo', requireRole('admin'), uploadPhoto, async (req, res) => {
  if (!req.file) throw httpError(400, 'Choose a photo to upload');
  const newUrl = `/uploads/${req.file.filename}`;

  const existing = await prisma.animal.findUnique({ where: { animal_id: parseId(req.params.id) } });
  if (!existing) {
    await deleteUploadedPhoto(newUrl); // don't keep a file for an animal that doesn't exist
    throw httpError(404, 'Animal not found');
  }

  const animal = await prisma.animal.update({ where: { animal_id: existing.animal_id }, data: { photo_url: newUrl } });
  await deleteUploadedPhoto(existing.photo_url); // remove the old uploaded photo
  res.json({ message: 'Photo updated', animal });
});

// POST /api/animals/:id/vaccinations: add a vaccination record (#7)
router.post('/:id/vaccinations', requireRole('admin'), validate(vaccinationSchema), async (req, res) => {
  const animal = await findAnimal(parseId(req.params.id));
  const vaccination = await prisma.vaccination.create({
    data: {
      animal_id: animal.animal_id,
      vaccine_name: req.body.vaccine_name,
      vaccination_date: parseDate(req.body.vaccination_date),
      next_due_date: parseDate(req.body.next_due_date) ?? null,
      notes: req.body.notes,
    },
  });
  res.status(201).json({ message: 'Vaccination added', vaccination });
});

// DELETE /api/animals/:id/vaccinations/:vaccinationId
router.delete('/:id/vaccinations/:vaccinationId', requireRole('admin'), async (req, res) => {
  const { count } = await prisma.vaccination.deleteMany({
    where: { vaccination_id: parseId(req.params.vaccinationId), animal_id: parseId(req.params.id) },
  });
  if (count === 0) throw httpError(404, 'Vaccination not found');
  res.json({ message: 'Vaccination removed' });
});

export default router;
