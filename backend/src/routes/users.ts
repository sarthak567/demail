import express from 'express';
import Joi from 'joi';

import {
  getUserByWallet,
  searchPublicUsers,
  getUserByEmail,
  getUserByUsername,
  upsertUser
} from '../storage/localDb';
import { validateRequest } from '../middleware/validation';
import { logger } from '../utils/logger';

const router = express.Router();

// Validation schemas
const searchUsersSchema = Joi.object({
  query: Joi.string().min(2).max(50).required(),
  limit: Joi.number().integer().min(1).max(20).default(10)
});

const registerUserSchema = Joi.object({
  walletAddress: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required(),
  username: Joi.string().min(3).max(32).required(),
  email: Joi.string().email().required(),
  publicKeyEncrypt: Joi.string().min(50).required(),
  settings: Joi.object({
    notifications: Joi.boolean(),
    publicProfile: Joi.boolean()
  }).optional()
});

const getUserSchema = Joi.object({
  wallet: Joi.string().pattern(/^0x[a-fA-F0-9]{40}$/).required()
});

// POST /api/users/register - Local/off-chain registration
router.post('/register', validateRequest(registerUserSchema), async (req, res) => {
  try {
    const {
      walletAddress,
      username,
      email,
      publicKeyEncrypt,
      settings
    } = req.body;

    const [existingWallet, existingUsername, existingEmail] = await Promise.all([
      getUserByWallet(walletAddress),
      getUserByUsername(username),
      getUserByEmail(email)
    ]);

    if (existingWallet && existingWallet.isActive) {
      return res.status(409).json({
        success: false,
        error: 'Wallet already registered'
      });
    }

    if (existingUsername && existingUsername.isActive) {
      return res.status(409).json({
        success: false,
        error: 'Username already registered'
      });
    }

    if (existingEmail && existingEmail.isActive) {
      return res.status(409).json({
        success: false,
        error: 'Email already registered'
      });
    }

    const newUser = await upsertUser({
      walletAddress,
      username,
      email,
      publicKeyEncrypt,
      registrationTime: Math.floor(Date.now() / 1000),
      registrationBlockNumber: 0,
      registrationTransactionHash: `local-${Date.now()}`,
      isActive: true,
      isVerified: false,
      lastSeen: new Date().toISOString(),
      emailCount: {
        sent: 0,
        received: 0,
        unread: 0
      },
      settings: settings || {
        notifications: true,
        publicProfile: false
      }
    });

    return res.status(201).json({
      success: true,
      data: newUser
    });
  } catch (error) {
    logger.error('Error registering user:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to register user locally'
    });
  }
});

// GET /api/users/search - Search users
router.get('/search', validateRequest(searchUsersSchema, 'query'), async (req, res) => {
  try {
    const { query: searchQuery, limit } = req.query as any;

    const users = await searchPublicUsers(searchQuery, limit);
    const safeUsers = users.map(user => ({
      walletAddress: user.walletAddress,
      username: user.username,
      email: user.email,
      isVerified: user.isVerified,
      emailCount: {
        sent: user.emailCount.sent,
        received: user.emailCount.received
      }
    }));

    return res.json({
      success: true,
      data: safeUsers
    });

  } catch (error) {
    logger.error('Error searching users:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to search users'
    });
  }
});

// GET /api/users/by-email/:email - Get user by email
router.get('/by-email/:email', async (req, res) => {
  try {
    const { email } = req.params;

    if (!email || !email.includes('@')) {
      return res.status(400).json({
        success: false,
        error: 'Valid email required'
      });
    }

    const user = await getUserByEmail(email);

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    return res.json({
      success: true,
      data: user
    });

  } catch (error) {
    logger.error('Error fetching user by email:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
});

// GET /api/users/by-username/:username - Get user by username
router.get('/by-username/:username', async (req, res) => {
  try {
    const { username } = req.params;

    if (!username || username.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Valid username required'
      });
    }

    const user = await getUserByUsername(username);

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    return res.json({
      success: true,
      data: user
    });

  } catch (error) {
    logger.error('Error fetching user by username:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
});

// GET /api/users/:wallet - Get user by wallet address
router.get('/:wallet', validateRequest(getUserSchema, 'params'), async (req, res) => {
  try {
    const { wallet } = req.params;

    const user = await getUserByWallet(wallet);

    if (!user || !user.isActive) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    return res.json({
      success: true,
      data: user
    });

  } catch (error) {
    logger.error('Error fetching user:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user'
    });
  }
});

export { router as userRoutes };
