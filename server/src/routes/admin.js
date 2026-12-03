/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: server/src/routes/admin.js
 * Provides summary counts for the admin dashboard.
 */

import { Router } from 'express';
import prisma from '../db.js';
import { requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/admin/stats: dashboard counts for admins.
router.get('/stats', requireRole('admin'), async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    total,
    available,
    pending,
    adopted,
    pendingAdoptions,
    pendingVolunteerApplications,
    unreadMessages,
    upcomingOpportunities,
  ] = await prisma.$transaction([
    prisma.animal.count(),
    prisma.animal.count({ where: { status: 'available' } }),
    prisma.animal.count({ where: { status: 'pending' } }),
    prisma.animal.count({ where: { status: 'adopted' } }),
    prisma.adoptionApplication.count({
      where: { application_status: 'pending' },
    }),
    prisma.volunteerApplication.count({
      where: { application_status: 'pending' },
    }),
    prisma.contactMessage.count({
      where: { is_read: false },
    }),
    prisma.volunteerOpportunity.count({
      where: { opportunity_date: { gte: today } },
    }),
  ]);

  res.json({
    animals: {
      total,
      available,
      pending,
      adopted,
    },
    pendingAdoptions,
    pendingVolunteerApplications,
    unreadMessages,
    upcomingOpportunities,
  });
});

export default router;