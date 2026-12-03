/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/adoptions.js
 * Handles adoption applications and application tracking.
 */

import { Router } from 'express';
import prisma from '../db.js';
import { z } from 'zod';
import { validate, httpError, parseId } from '../middleware/validate.js';
import { requireLogin, requireRole } from '../middleware/auth.js';

const router = Router();

const applicationSchema = z.object({
  animal_id: z.number().int().positive(),
  phone: z.string().trim().min(1, 'Phone number is required'),
  address: z.string().trim().min(1, 'Address is required'),
  housing_type: z.enum(['house', 'apartment', 'condo', 'other']),
  own_or_rent: z.enum(['own', 'rent']),
  landlord_approval: z.boolean().optional(),
  has_yard: z.boolean(),
  num_adults: z.number().int().min(1),
  num_children: z.number().int().min(0),
  other_pets: z.string().trim().optional(),
  pet_experience: z.string().trim().min(
    10,
    'Describe your pet experience using at least 10 characters'
  ),
  comments: z.string().trim().optional(),
}).refine(
  (data) =>
    data.own_or_rent !== 'rent' ||
    typeof data.landlord_approval === 'boolean',
  {
    message: 'Please indicate whether you have landlord approval',
    path: ['landlord_approval'],
  }
);

const reviewSchema = z.object({
  application_status: z.enum(['approved', 'rejected']),
  admin_notes: z.string().trim().optional(),
});

// GET /api/adoptions/mine: the logged-in user's applications.
router.get('/mine', requireLogin, async (req, res) => {
  const applications = await prisma.adoptionApplication.findMany({
    where: {
      applicant_id: req.session.user.id,
    },
    include: {
      animal: {
        select: {
          animal_id: true,
          name: true,
          species: true,
          breed: true,
          photo_url: true,
          status: true,
        },
      },
    },
    orderBy: {
      submitted_at: 'desc',
    },
  });

  res.json({ applications });
});

// GET /api/adoptions/:id: application details for its owner or an admin.
router.get('/:id', requireLogin, async (req, res) => {
  const application_id = parseId(req.params.id);

  const application = await prisma.adoptionApplication.findUnique({
    where: { application_id },
    include: {
      applicant: {
        select: {
          user_id: true,
          full_name: true,
          email: true,
          phone: true,
        },
      },
      animal: true,
    },
  });

  if (!application) {
    throw httpError(404, 'Application not found');
  }

  const user = req.session.user;

  if (user.role !== 'admin' && application.applicant_id !== user.id) {
    throw httpError(403, 'You do not have permission to view this application');
  }

  res.json({ application });
});

// POST /api/adoptions: submit an adoption application.
router.post(
  '/',
  requireLogin,
  validate(applicationSchema),
  async (req, res) => {
    const applicant_id = req.session.user.id;

    const application = await prisma.$transaction(async (tx) => {
      const animal = await tx.animal.findUnique({
        where: { animal_id: req.body.animal_id },
      });

      if (!animal) {
        throw httpError(404, 'Animal not found');
      }

      if (animal.status === 'adopted') {
        throw httpError(400, 'This animal has already been adopted');
      }

      const existing = await tx.adoptionApplication.findFirst({
        where: {
          applicant_id,
          animal_id: animal.animal_id,
          application_status: 'pending',
        },
      });

      if (existing) {
        throw httpError(
          409,
          'You already have a pending application for this animal'
        );
      }

      const created = await tx.adoptionApplication.create({
        data: {
          ...req.body,
          applicant_id,
        },
      });

      if (animal.status === 'available') {
        await tx.animal.update({
          where: { animal_id: animal.animal_id },
          data: { status: 'pending' },
        });
      }

      return created;
    });

    res.status(201).json({ application });
  }
);

// GET /api/adoptions: admins list applications, optionally by status.
router.get('/', requireRole('admin'), async (req, res) => {
  const { status } = req.query;
  const allowedStatuses = ['pending', 'approved', 'rejected'];

  if (status !== undefined && !allowedStatuses.includes(status)) {
    throw httpError(400, 'Choose pending, approved, or rejected');
  }

  const applications = await prisma.adoptionApplication.findMany({
    where: status ? { application_status: status } : {},
    include: {
      applicant: {
        select: {
          full_name: true,
          email: true,
          phone: true,
        },
      },
      animal: {
        select: {
          animal_id: true,
          name: true,
          species: true,
          status: true,
        },
      },
    },
    orderBy: {
      submitted_at: 'desc',
    },
  });

  res.json({ applications });
});

// PATCH /api/adoptions/:id/status: admins review a pending application.
router.patch(
  '/:id/status',
  requireRole('admin'),
  validate(reviewSchema),
  async (req, res) => {
    const application_id = parseId(req.params.id);
    const { application_status, admin_notes } = req.body;
    const reviewed_by = req.session.user.id;
    const reviewed_at = new Date();

    const application = await prisma.$transaction(async (tx) => {
      const existing = await tx.adoptionApplication.findUnique({
        where: { application_id },
        include: { animal: true },
      });

      if (!existing) {
        throw httpError(404, 'Application not found');
      }

      if (existing.application_status !== 'pending') {
        throw httpError(409, 'This application has already been reviewed');
      }

      if (
        application_status === 'approved' &&
        existing.animal.status === 'adopted'
      ) {
        throw httpError(409, 'This animal has already been adopted');
      }

      const updated = await tx.adoptionApplication.update({
        where: { application_id },
        data: {
          application_status,
          admin_notes: admin_notes || null,
          reviewed_by,
          reviewed_at,
        },
      });

      if (application_status === 'approved') {
        await tx.animal.update({
          where: { animal_id: existing.animal_id },
          data: { status: 'adopted' },
        });

        await tx.adoptionApplication.updateMany({
          where: {
            animal_id: existing.animal_id,
            application_status: 'pending',
            application_id: { not: application_id },
          },
          data: {
            application_status: 'rejected',
            admin_notes: 'Animal adopted by another applicant',
            reviewed_by,
            reviewed_at,
          },
        });
      } else {
        const pendingCount = await tx.adoptionApplication.count({
          where: {
            animal_id: existing.animal_id,
            application_status: 'pending',
          },
        });

        if (pendingCount === 0 && existing.animal.status === 'pending') {
          await tx.animal.update({
            where: { animal_id: existing.animal_id },
            data: { status: 'available' },
          });
        }
      }

      return updated;
    });

    res.json({ application });
  }
);

export default router;