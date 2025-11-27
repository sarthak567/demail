import fs from 'fs';
import path from 'path';

export interface EmailRecord {
  mailId: number;
  from: string;
  to: string;
  fromEmail?: string;
  toEmail?: string;
  fromUsername?: string;
  toUsername?: string;
  ipfsCid: string;
  subjectHash: string;
  timestamp: number;
  blockNumber: number;
  transactionHash: string;
  isEncrypted: boolean;
  isRead: boolean;
  isDeleted: boolean;
  priority: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  walletAddress: string;
  username: string;
  email: string;
  publicKeyEncrypt: string;
  registrationTime: number;
  registrationBlockNumber: number;
  registrationTransactionHash: string;
  isActive: boolean;
  isVerified: boolean;
  lastSeen: string;
  emailCount: {
    sent: number;
    received: number;
    unread: number;
  };
  settings: {
    notifications: boolean;
    publicProfile: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

interface DatabaseShape {
  users: UserRecord[];
  emails: EmailRecord[];
}

const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'localdb.json');

let database: DatabaseShape = { users: [], emails: [] };
let isLoaded = false;
let pendingSave: Promise<void> | null = null;

const ensureDataDir = async (): Promise<void> => {
  await fs.promises.mkdir(DATA_DIR, { recursive: true });
};

const readDatabase = async (): Promise<void> => {
  await ensureDataDir();

  try {
    const file = await fs.promises.readFile(DB_FILE, 'utf-8');
    database = JSON.parse(file);
  } catch {
    database = { users: [], emails: [] };
    await fs.promises.writeFile(DB_FILE, JSON.stringify(database, null, 2), 'utf-8');
  }

  isLoaded = true;
};

const persistDatabase = (): Promise<void> => {
  pendingSave = fs.promises
    .writeFile(DB_FILE, JSON.stringify(database, null, 2), 'utf-8')
    .catch((error) => {
      console.error('Failed to persist local database', error);
    })
    .finally(() => {
      pendingSave = null;
    });

  return pendingSave;
};

const ensureLoaded = async (): Promise<void> => {
  if (!isLoaded) {
    await readDatabase();
  }
};

export const initLocalDatabase = async (): Promise<void> => {
  await ensureLoaded();
};

export const shutdownLocalDatabase = async (): Promise<void> => {
  if (pendingSave) {
    await pendingSave;
  }
};

const nowIso = (): string => new Date().toISOString();

// User helpers
const normalizeUser = (user: Omit<UserRecord, 'createdAt' | 'updatedAt' | 'lastSeen' | 'emailCount' | 'settings'> & Partial<UserRecord>): UserRecord => {
  const base = {
    walletAddress: user.walletAddress.toLowerCase(),
    username: user.username.toLowerCase(),
    email: user.email.toLowerCase(),
    publicKeyEncrypt: user.publicKeyEncrypt || '',
    registrationTime: user.registrationTime,
    registrationBlockNumber: user.registrationBlockNumber,
    registrationTransactionHash: user.registrationTransactionHash,
    isActive: user.isActive ?? true,
    isVerified: user.isVerified ?? false,
    lastSeen: user.lastSeen || nowIso(),
    emailCount: user.emailCount || { sent: 0, received: 0, unread: 0 },
    settings: user.settings || { notifications: true, publicProfile: false },
  };

  const timestamp = nowIso();

  return {
    ...base,
    createdAt: user.createdAt || timestamp,
    updatedAt: timestamp,
  };
};

export const upsertUser = async (user: Omit<UserRecord, 'createdAt' | 'updatedAt'>): Promise<UserRecord> => {
  await ensureLoaded();

  const nextUser = normalizeUser(user);
  const index = database.users.findIndex((u) => u.walletAddress === nextUser.walletAddress);

  if (index >= 0) {
    database.users[index] = { ...database.users[index], ...nextUser, updatedAt: nowIso() };
  } else {
    database.users.push(nextUser);
  }

  await persistDatabase();
  return index >= 0 ? database.users[index] : nextUser;
};

export const updateUser = async (
  walletAddress: string,
  changes: Partial<Omit<UserRecord, 'walletAddress' | 'createdAt' | 'registrationTransactionHash'>>
): Promise<UserRecord | null> => {
  await ensureLoaded();
  const walletLower = walletAddress.toLowerCase();
  const target = database.users.find((u) => u.walletAddress === walletLower);

  if (!target) {
    return null;
  }

  Object.assign(target, changes, { updatedAt: nowIso() });
  await persistDatabase();
  return target;
};

export const incrementUserEmailCounts = async (
  walletAddress: string,
  delta: Partial<{ sent: number; received: number; unread: number; }>
): Promise<void> => {
  await ensureLoaded();

  const walletLower = walletAddress.toLowerCase();
  const user = database.users.find((u) => u.walletAddress === walletLower);

  if (!user) {
    return;
  }

  user.emailCount = {
    sent: user.emailCount.sent + (delta.sent || 0),
    received: user.emailCount.received + (delta.received || 0),
    unread: Math.max(0, user.emailCount.unread + (delta.unread || 0)),
  };

  user.updatedAt = nowIso();
  await persistDatabase();
};

export const getUserByWallet = async (walletAddress: string): Promise<UserRecord | null> => {
  await ensureLoaded();
  const walletLower = walletAddress.toLowerCase();
  const user = database.users.find((u) => u.walletAddress === walletLower);
  return user ? { ...user } : null;
};

export const getUserByEmail = async (email: string): Promise<UserRecord | null> => {
  await ensureLoaded();
  const emailLower = email.toLowerCase();
  const user = database.users.find((u) => u.email === emailLower);
  return user ? { ...user } : null;
};

export const getUserByUsername = async (username: string): Promise<UserRecord | null> => {
  await ensureLoaded();
  const usernameLower = username.toLowerCase();
  const user = database.users.find((u) => u.username === usernameLower);
  return user ? { ...user } : null;
};

export const searchPublicUsers = async (query: string, limit: number): Promise<UserRecord[]> => {
  await ensureLoaded();
  const normalizedQuery = query.toLowerCase();

  return database.users
    .filter((user) => {
      if (!user.isActive || !user.settings.publicProfile) {
        return false;
      }

      return (
        user.username.includes(normalizedQuery) ||
        user.email.includes(normalizedQuery)
      );
    })
    .slice(0, limit)
    .map((user) => ({ ...user }));
};

export const getAllUsers = async (): Promise<UserRecord[]> => {
  await ensureLoaded();
  return database.users.map((user) => ({ ...user }));
};

// Email helpers
const baseEmail = (
  email: Omit<EmailRecord, 'createdAt' | 'updatedAt' | 'tags'> & Partial<EmailRecord>
): EmailRecord => {
  const timestamp = nowIso();
  const normalized: EmailRecord = {
    ...email,
    from: email.from.toLowerCase(),
    to: email.to.toLowerCase(),
    tags: email.tags || [],
    createdAt: email.createdAt || timestamp,
    updatedAt: timestamp,
  };

  if (email.fromEmail) {
    normalized.fromEmail = email.fromEmail.toLowerCase();
  }
  if (email.toEmail) {
    normalized.toEmail = email.toEmail.toLowerCase();
  }
  if (email.fromUsername) {
    normalized.fromUsername = email.fromUsername.toLowerCase();
  }
  if (email.toUsername) {
    normalized.toUsername = email.toUsername.toLowerCase();
  }

  return normalized;
};

export const upsertEmail = async (email: Omit<EmailRecord, 'createdAt' | 'updatedAt' | 'tags'> & Partial<EmailRecord>): Promise<EmailRecord> => {
  await ensureLoaded();
  const normalized = baseEmail(email);
  const index = database.emails.findIndex((item) => item.mailId === normalized.mailId);

  if (index >= 0) {
    database.emails[index] = { ...database.emails[index], ...normalized, updatedAt: nowIso() };
  } else {
    database.emails.push(normalized);
  }

  await persistDatabase();
  return index >= 0 ? database.emails[index] : normalized;
};

export const findEmailByMailId = async (mailId: number): Promise<EmailRecord | null> => {
  await ensureLoaded();
  const email = database.emails.find((item) => item.mailId === mailId);
  return email ? { ...email } : null;
};

export const findEmailByTransactionHash = async (transactionHash: string): Promise<EmailRecord | null> => {
  await ensureLoaded();
  const email = database.emails.find((item) => item.transactionHash === transactionHash);
  return email ? { ...email } : null;
};

export interface EmailQueryOptions {
  wallet: string;
  type: 'received' | 'sent';
  unread?: boolean;
  priority?: number;
  search?: string;
  page: number;
  limit: number;
}

export const queryEmails = async (options: EmailQueryOptions): Promise<{ emails: EmailRecord[]; total: number; }> => {
  await ensureLoaded();
  const walletLower = options.wallet.toLowerCase();
  const skip = (options.page - 1) * options.limit;
  const searchTerm = options.search?.toLowerCase();

  let filtered = database.emails.filter((email) => {
    if (email.isDeleted) {
      return false;
    }

    if (options.type === 'received' && email.to !== walletLower) {
      return false;
    }

    if (options.type === 'sent' && email.from !== walletLower) {
      return false;
    }

    if (options.unread && email.isRead) {
      return false;
    }

    if (options.priority !== undefined && email.priority !== options.priority) {
      return false;
    }

    if (searchTerm) {
      const matchesSearch = [
        email.fromEmail,
        email.toEmail,
        email.fromUsername,
        email.toUsername,
        ...email.tags
      ].some((field) => field?.includes(searchTerm));

      if (!matchesSearch) {
        return false;
      }
    }

    return true;
  });

  filtered = filtered.sort((a, b) => b.timestamp - a.timestamp);
  const total = filtered.length;
  const emails = filtered.slice(skip, skip + options.limit).map((email) => ({ ...email }));

  return { emails, total };
};

export const searchEmails = async (
  wallet: string,
  searchQuery: string,
  page: number,
  limit: number
): Promise<{ emails: EmailRecord[]; total: number; }> => {
  await ensureLoaded();
  const walletLower = wallet.toLowerCase();
  const skip = (page - 1) * limit;
  const query = searchQuery.toLowerCase();

  let filtered = database.emails.filter((email) => {
    if (email.isDeleted) {
      return false;
    }

    if (email.from !== walletLower && email.to !== walletLower) {
      return false;
    }

    const matches =
      email.from.includes(query) ||
      email.to.includes(query) ||
      email.fromEmail?.includes(query) ||
      email.toEmail?.includes(query) ||
      email.fromUsername?.includes(query) ||
      email.toUsername?.includes(query) ||
      email.tags.some((tag) => tag.includes(query));

    return Boolean(matches);
  });

  filtered = filtered.sort((a, b) => b.timestamp - a.timestamp);
  const total = filtered.length;
  const emails = filtered.slice(skip, skip + limit).map((email) => ({ ...email }));

  return { emails, total };
};

export const markEmailAsRead = async (mailId: number, wallet: string): Promise<EmailRecord | null> => {
  await ensureLoaded();
  const walletLower = wallet.toLowerCase();
  const email = database.emails.find((item) => item.mailId === mailId && item.to === walletLower && !item.isDeleted);

  if (!email || email.isRead) {
    return null;
  }

  email.isRead = true;
  email.updatedAt = nowIso();
  await incrementUserEmailCounts(walletLower, { unread: -1 });
  await persistDatabase();
  return { ...email };
};

export const updateEmailFlags = async (
  mailId: number,
  changes: Partial<Pick<EmailRecord, 'isRead' | 'isDeleted'>>
): Promise<void> => {
  await ensureLoaded();
  const email = database.emails.find((item) => item.mailId === mailId);

  if (!email) {
    return;
  }

  Object.assign(email, changes, { updatedAt: nowIso() });
  await persistDatabase();
};

export const getAllEmails = async (): Promise<EmailRecord[]> => {
  await ensureLoaded();
  return database.emails.map((email) => ({ ...email }));
};

export const getWalletEmailStats = async (wallet: string): Promise<{
  sent: number;
  received: number;
  unread: number;
  priorityBreakdown: { normal: number; high: number; urgent: number; };
}> => {
  await ensureLoaded();
  const walletLower = wallet.toLowerCase();

  let sent = 0;
  let received = 0;
  let unread = 0;
  const priorityBreakdown = { normal: 0, high: 0, urgent: 0 };

  for (const email of database.emails) {
    if (email.isDeleted) {
      continue;
    }

    if (email.from === walletLower) {
      sent += 1;
    }

    if (email.to === walletLower) {
      received += 1;
      if (!email.isRead) {
        unread += 1;
      }
      switch (email.priority) {
        case 0:
          priorityBreakdown.normal += 1;
          break;
        case 1:
          priorityBreakdown.high += 1;
          break;
        case 2:
          priorityBreakdown.urgent += 1;
          break;
        default:
          break;
      }
    }
  }

  return { sent, received, unread, priorityBreakdown };
};

