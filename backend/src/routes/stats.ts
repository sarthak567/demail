import express from 'express';
import { logger } from '../utils/logger';

import { getAllEmails, getAllUsers } from '../storage/localDb';

const router = express.Router();

// GET /api/stats/global - Get global platform statistics
router.get('/global', async (_req, res) => {
  try {
    const [users, emails] = await Promise.all([getAllUsers(), getAllEmails()]);
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const dayAgo = now - dayMs;

    const activeUsers = users.filter(user => user.isActive);
    const recentUsers = activeUsers.filter(user => new Date(user.createdAt).getTime() >= dayAgo).length;
    const validEmails = emails.filter(email => !email.isDeleted);
    const recentEmails = validEmails.filter(email => new Date(email.createdAt).getTime() >= dayAgo).length;
    const totalUnreadEmails = validEmails.filter(email => !email.isRead).length;

    const hourlyBuckets = new Map<string, number>();
    validEmails.forEach(email => {
      const created = new Date(email.createdAt).getTime();
      if (created < dayAgo) {
        return;
      }
      const dateObj = new Date(email.createdAt);
      const dateKey = dateObj.toISOString().slice(0, 10);
      const hour = dateObj.getUTCHours();
      const key = `${dateKey}-${hour}`;
      hourlyBuckets.set(key, (hourlyBuckets.get(key) || 0) + 1);
    });

    const hourlyActivity = Array.from(hourlyBuckets.entries())
      .map(([key, count]) => {
        const [date, hourStr] = key.split('-');
        return {
          _id: {
            date,
            hour: Number(hourStr)
          },
          count
        };
      })
      .sort((a, b) => {
        if (a._id.date === b._id.date) {
          return a._id.hour - b._id.hour;
        }
        return a._id.date.localeCompare(b._id.date);
      });

    const priorityStats = {
      normal: validEmails.filter(email => email.priority === 0).length,
      high: validEmails.filter(email => email.priority === 1).length,
      urgent: validEmails.filter(email => email.priority === 2).length
    };

    return res.json({
      success: true,
      data: {
        overview: {
          totalUsers: activeUsers.length,
          totalEmails: validEmails.length,
          totalUnreadEmails,
          recentUsers,
          recentEmails
        },
        hourlyActivity,
        priorityStats
      }
    });

  } catch (error) {
    logger.error('Error fetching global stats:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch global statistics'
    });
  }
});

// GET /api/stats/network - Get network statistics
router.get('/network', async (_req, res) => {
  try {
    const [users, emails] = await Promise.all([getAllUsers(), getAllEmails()]);
    const activeUsers = users.filter(user => user.isActive);

    const topSenders = activeUsers
      .filter(user => user.emailCount.sent > 0)
      .sort((a, b) => b.emailCount.sent - a.emailCount.sent)
      .slice(0, 10)
      .map(user => ({
        username: user.username,
        email: user.email,
        emailCount: { sent: user.emailCount.sent },
        isVerified: user.isVerified
      }));

    const topReceivers = activeUsers
      .filter(user => user.emailCount.received > 0)
      .sort((a, b) => b.emailCount.received - a.emailCount.received)
      .slice(0, 10)
      .map(user => ({
        username: user.username,
        email: user.email,
        emailCount: { received: user.emailCount.received },
        isVerified: user.isVerified
      }));

    const verifiedCount = activeUsers.filter(user => user.isVerified).length;
    const unverifiedCount = activeUsers.length - verifiedCount;

    const now = Date.now();
    const windowMs = 30 * 24 * 60 * 60 * 1000;
    const buckets = new Map<string, number>();

    emails.forEach(email => {
      if (email.isDeleted) {
        return;
      }
      const created = new Date(email.createdAt).getTime();
      if (created < now - windowMs) {
        return;
      }

      const dateKey = new Date(email.createdAt).toISOString().slice(0, 10);
      buckets.set(dateKey, (buckets.get(dateKey) || 0) + 1);
    });

    const dailyVolume = Array.from(buckets.entries())
      .map(([date, count]) => ({
        _id: { date },
        count
      }))
      .sort((a, b) => a._id.date.localeCompare(b._id.date));

    return res.json({
      success: true,
      data: {
        topSenders,
        topReceivers,
        verification: {
          verified: verifiedCount,
          unverified: unverifiedCount,
          total: verifiedCount + unverifiedCount
        },
        dailyVolume
      }
    });

  } catch (error) {
    logger.error('Error fetching network stats:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch network statistics'
    });
  }
});

export { router as statsRoutes };
