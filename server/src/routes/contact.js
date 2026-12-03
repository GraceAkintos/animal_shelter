/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/contact.js
 * Handles contact messages and questions about animals.
 */

import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { validate, httpError, parseId } from '../middleware/validate.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z.string().trim().optional(),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters'),
  message: z.string().trim().min(10, 'Message must be at least 10 characters'),
  animal_id: z.number().int().positive().optional(),
});

const readSchema = z.object({
  is_read: z.boolean(),
});

// GET /api/contact: admins list messages, optionally unread only.
router.get('/', requireRole('admin'), async (req, res) => {
  const { unread } = req.query;

  if (
    unread !== undefined &&
    unread !== 'true' &&
    unread !== 'false'
  ) {
    throw httpError(400, 'Unread must be true or false');
  }

  const messages = await prisma.contactMessage.findMany({
    where: unread === 'true' ? { is_read: false } : {},
    include: {
      animal: {
        select: {
          animal_id: true,
          name: true,
        },
      },
    },
    orderBy: {
      created_at: 'desc',
    },
  });

  res.json({ messages });
});

// POST /api/contact: visitors and users send contact messages.
router.post('/', validate(contactSchema), async (req, res) => {
  if (req.body.animal_id !== undefined) {
    const animal = await prisma.animal.findUnique({
      where: { animal_id: req.body.animal_id },
    });

    if (!animal) {
      throw httpError(404, 'Animal not found');
    }
  }

  const contactMessage = await prisma.contactMessage.create({
    data: {
      ...req.body,
      user_id: req.session.user?.id ?? null,
    },
  });

  res.status(201).json({ contactMessage });
});

// PATCH /api/contact/:id/read: admins mark a message read or unread.
router.patch(
  '/:id/read',
  requireRole('admin'),
  validate(readSchema),
  async (req, res) => {
    const message_id = parseId(req.params.id);

    const contactMessage = await prisma.contactMessage.update({
      where: { message_id },
      data: {
        is_read: req.body.is_read,
      },
    });

    res.json({ contactMessage });
  }
);

export default router;