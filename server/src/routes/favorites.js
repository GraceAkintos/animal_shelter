/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/favorites.js
 * #1: logged-in users save favorite animals.
 */
import { Router } from 'express';
import prisma from '../db.js';
import { requireLogin } from '../middleware/auth.js';
import { httpError, parseId } from '../middleware/validate.js';

const router = Router();
router.use(requireLogin); // every favorites route needs a login

// GET /api/favorites: my saved animals, most recently saved first
router.get('/', async (req, res) => {
  const favorites = await prisma.favorite.findMany({
    where: { user_id: req.session.user.id },
    include: { animal: true },
    orderBy: { created_at: 'desc' },
  });
  res.json({ animals: favorites.map((favorite) => ({ ...favorite.animal, favorited_at: favorite.created_at })) });
});

// POST /api/favorites/:animalId: save an animal
router.post('/:animalId', async (req, res) => {
  const animal_id = parseId(req.params.animalId);
  const animal = await prisma.animal.findUnique({ where: { animal_id } });
  if (!animal) throw httpError(404, 'Animal not found');

  // Saving twice hits the @@unique rule -> P2002 -> the error handler replies 409
  await prisma.favorite.create({ data: { user_id: req.session.user.id, animal_id } });
  res.status(201).json({ message: `${animal.name} was added to your favorites` });
});

// DELETE /api/favorites/:animalId: unsave an animal
router.delete('/:animalId', async (req, res) => {
  await prisma.favorite.deleteMany({
    where: { user_id: req.session.user.id, animal_id: parseId(req.params.animalId) },
  });
  res.json({ message: 'Removed from your favorites' });
});

export default router;