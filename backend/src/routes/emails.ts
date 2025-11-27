import express from 'express';
import Joi from 'joi';

import {
  queryEmails,
  findEmailByMailId,
  markEmailAsRead,
  getWalletEmailStats,
  searchEmails as searchEmailsStore
} from '../storage/localDb';
import { validateRequest } from '../middleware/validation';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation schemas
const getEmailsSchema = Joi.object({
  wallet: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  type: Joi.string().valid('received', 'sent').default('received'),
  unread: Joi.boolean().default(false),
  priority: Joi.number().integer().min(0).max(2).optional(),
  search: Joi.string().max(100).optional()
});

const markReadSchema = Joi.object({
  mailId: Joi.number().integer().required(),
  wallet: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required()
});

// GET /api/emails - Get emails for a user
router.get('/', validateRequest(getEmailsSchema, 'query'), async (req, res) => {
  try {
    const { wallet, page, limit, type, unread, priority, search } = req.query as any;

    const { emails, total } = await queryEmails({
      wallet,
      page,
      limit,
      type,
      unread,
      priority,
      search
    });

    return res.json({
      success: true,
      data: {
        emails,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching emails:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch emails'
    });
  }
});

// GET /api/emails/:mailId - Get specific email
router.get('/:mailId', async (req, res) => {
  try {
    const { mailId } = req.params;
    const { wallet } = req.query;

    if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet as string)) {
      return res.status(400).json({
        success: false,
        error: 'Valid wallet address required'
      });
    }

    const email = await findEmailByMailId(parseInt(mailId, 10));

    if (!email || email.isDeleted) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    const walletLower = (wallet as string).toLowerCase();
    if (email.from !== walletLower && email.to !== walletLower) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found'
      });
    }

    return res.json({
      success: true,
      data: email
    });

  } catch (error) {
    logger.error('Error fetching email:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch email'
    });
  }
});

// POST /api/emails/mark-read - Mark email as read
router.post('/mark-read', validateRequest(markReadSchema), async (req, res) => {
  try {
    const { mailId, wallet } = req.body;

    const email = await markEmailAsRead(mailId, wallet);

    if (!email) {
      return res.status(404).json({
        success: false,
        error: 'Email not found or already read'
      });
    }

    return res.json({
      success: true,
      data: email
    });

  } catch (error) {
    logger.error('Error marking email as read:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to mark email as read'
    });
  }
});

// GET /api/emails/stats/:wallet - Get email statistics
router.get('/stats/:wallet', async (req, res) => {
  try {
    const { wallet } = req.params;

    if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid wallet address'
      });
    }

    const { sent, received, unread, priorityBreakdown } = await getWalletEmailStats(wallet);

    return res.json({
      success: true,
      data: {
        sent,
        received,
        unread,
        priorityBreakdown
      }
    });

  } catch (error) {
    logger.error('Error fetching email stats:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch email statistics'
    });
  }
});

// GET /api/emails/search - Search emails
router.get('/search', async (req, res) => {
  try {
    const { wallet, query: searchQuery, page = 1, limit = 20 } = req.query;

    if (!wallet || !/^0x[a-fA-F0-9]{40}$/.test(wallet as string)) {
      return res.status(400).json({
        success: false,
        error: 'Valid wallet address required'
      });
    }

    if (!searchQuery || typeof searchQuery !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Search query required'
      });
    }

    const { emails, total } = await searchEmailsStore(
      wallet as string,
      searchQuery,
      Number(page),
      Number(limit)
    );

    return res.json({
      success: true,
      data: {
        emails,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });

  } catch (error) {
    logger.error('Error searching emails:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to search emails'
    });
  }
});

export { router as emailRoutes };
