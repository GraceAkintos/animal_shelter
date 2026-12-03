/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/volunteers.js
 * Handles volunteer applications, opportunities, and signups.
 */

import { Router } from 'express';
import prisma from '../db.js';
import { requireLogin, requireRole } from '../middleware/auth.js';
import { z } from 'zod';
import { validate, httpError, parseId, parseDate } from '../middleware/validate.js';

const router = Router();

const applicationSchema = z.object({
  availability: z.string().trim().min(1, 'Availability is required'),
  interests: z.string().trim().min(1, 'Interests are required'),
  experience: z.string().trim().optional(),
  reason: z.string().trim().min(1, 'Reason is required'),
});

const reviewSchema = z.object({
  application_status: z.enum(['approved', 'rejected']),
});

const timeSchema = z.string().regex(
  /^([01]\d|2[0-3]):[0-5]\d$/,
  'Time must use HH:MM in 24-hour format'
);

const opportunitySchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().min(1, 'Description is required'),
  location: z.string().trim().min(1, 'Location is required'),
  opportunity_date: z.iso.date({
    error: 'Enter a valid date using YYYY-MM-DD',
  }),
  start_time: timeSchema,
  end_time: timeSchema,
  slots: z.number().int().min(1, 'At least one slot is required'),
}).refine(
  (data) => data.end_time > data.start_time,
  {
    message: 'End time must be after start time',
    path: ['end_time'],
  }
);

// GET /api/volunteers/my-application: my volunteer application.
router.get('/my-application', requireLogin, async (req, res) => {
  const application = await prisma.volunteerApplication.findUnique({
    where: {
      user_id: req.session.user.id,
    },
  });

  res.json({ application });
});

// GET /api/volunteers/applications: admins list volunteer applications.
router.get('/applications', requireRole('admin'), async (req, res) => {
  const { status } = req.query;
  const allowedStatuses = ['pending', 'approved', 'rejected'];

  if (status !== undefined && !allowedStatuses.includes(status)) {
    throw httpError(400, 'Choose pending, approved, or rejected');
  }

  const applications = await prisma.volunteerApplication.findMany({
    where: status ? { application_status: status } : {},
    include: {
      user: {
        select: {
          full_name: true,
          email: true,
          phone: true,
        },
      },
    },
    orderBy: {
      submitted_at: 'desc',
    },
  });

  res.json({ applications });
});

// GET /api/volunteers/opportunities: public upcoming volunteer schedule.
router.get('/opportunities', async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const opportunities = await prisma.volunteerOpportunity.findMany({
    where: {
      opportunity_date: { gte: today },
    },
    include: {
      signups: {
        select: {
          user_id: true,
        },
      },
    },
    orderBy: {
      opportunity_date: 'asc',
    },
  });

  const user_id = req.session.user?.id;

  const results = opportunities.map(({ signups, ...opportunity }) => ({
    ...opportunity,
    spots_left: opportunity.slots - signups.length,
    signed_up: signups.some((signup) => signup.user_id === user_id),
  }));

  res.json({ opportunities: results });
});

// GET /api/volunteers/opportunities/:id/signups: admin signup list.
router.get(
  '/opportunities/:id/signups',
  requireRole('admin'),
  async (req, res) => {
    const opportunity_id = parseId(req.params.id);

    const opportunity = await prisma.volunteerOpportunity.findUnique({
      where: { opportunity_id },
      include: {
        signups: {
          include: {
            user: {
              select: {
                full_name: true,
                email: true,
                phone: true,
              },
            },
          },
          orderBy: {
            signed_up_at: 'asc',
          },
        },
      },
    });

    if (!opportunity) {
      throw httpError(404, 'Opportunity not found');
    }

    res.json({ signups: opportunity.signups });
  }
);

// POST /api/volunteers/apply: submit one volunteer application per user.
router.post(
  '/apply',
  requireLogin,
  validate(applicationSchema),
  async (req, res) => {
    const user_id = req.session.user.id;

    const existing = await prisma.volunteerApplication.findUnique({
      where: { user_id },
    });

    if (existing) {
      throw httpError(409, 'You already have a volunteer application');
    }

    const application = await prisma.volunteerApplication.create({
      data: {
        ...req.body,
        user_id,
      },
    });

    res.status(201).json({ application });
  }
);

// PATCH /api/volunteers/applications/:id/status: admin review.
router.patch(
  '/applications/:id/status',
  requireRole('admin'),
  validate(reviewSchema),
  async (req, res) => {
    const volunteer_application_id = parseId(req.params.id);

    const application = await prisma.volunteerApplication.update({
      where: { volunteer_application_id },
      data: {
        application_status: req.body.application_status,
        reviewed_at: new Date(),
      },
    });

    res.json({ application });
  }
);

// POST /api/volunteers/opportunities: admins create an opportunity.
router.post(
  '/opportunities',
  requireRole('admin'),
  validate(opportunitySchema),
  async (req, res) => {
    const opportunity = await prisma.volunteerOpportunity.create({
      data: {
        ...req.body,
        opportunity_date: parseDate(req.body.opportunity_date),
      },
    });

    res.status(201).json({ opportunity });
  }
);

// POST /api/volunteers/opportunities/:id/signup: join an opportunity.
router.post(
  '/opportunities/:id/signup',
  requireLogin,
  async (req, res) => {
    const opportunity_id = parseId(req.params.id);
    const user_id = req.session.user.id;

    const signup = await prisma.$transaction(async (tx) => {
      const application = await tx.volunteerApplication.findUnique({
        where: { user_id },
      });

      if (!application || application.application_status !== 'approved') {
        throw httpError(
          403,
          'Your volunteer application must be approved first'
        );
      }

      const opportunity = await tx.volunteerOpportunity.findUnique({
        where: { opportunity_id },
      });

      if (!opportunity) {
        throw httpError(404, 'Opportunity not found');
      }

      const existing = await tx.volunteerSignup.findUnique({
        where: {
          opportunity_id_user_id: {
            opportunity_id,
            user_id,
          },
        },
      });

      if (existing) {
        throw httpError(409, 'You are already signed up for this opportunity');
      }

      const signupCount = await tx.volunteerSignup.count({
        where: { opportunity_id },
      });

      if (signupCount >= opportunity.slots) {
        throw httpError(400, 'This opportunity is full');
      }

      return tx.volunteerSignup.create({
        data: {
          opportunity_id,
          user_id,
        },
      });
    });

    res.status(201).json({ signup });
  }
);

// DELETE /api/volunteers/opportunities/:id/signup: cancel my signup.
router.delete(
  '/opportunities/:id/signup',
  requireLogin,
  async (req, res) => {
    const opportunity_id = parseId(req.params.id);
    const user_id = req.session.user.id;

    await prisma.volunteerSignup.deleteMany({
      where: {
        opportunity_id,
        user_id,
      },
    });

    res.json({ message: 'Your signup has been cancelled' });
  }
);

// DELETE /api/volunteers/opportunities/:id: admins remove an opportunity.
router.delete(
  '/opportunities/:id',
  requireRole('admin'),
  async (req, res) => {
    const opportunity_id = parseId(req.params.id);

    await prisma.volunteerOpportunity.delete({
      where: { opportunity_id },
    });

    res.json({ message: 'Volunteer opportunity deleted' });
  }
);

export default router;