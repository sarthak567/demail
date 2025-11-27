import { initLocalDatabase, shutdownLocalDatabase } from '../storage/localDb';
import { logger } from '../utils/logger';

export const connectDatabase = async (): Promise<void> => {
  try {
    await initLocalDatabase();
    logger.info('Local data store initialized');
  } catch (error) {
    logger.error('Failed to initialize local data store:', error);
    throw error;
  }
};

export const disconnectDatabase = async (): Promise<void> => {
  try {
    await shutdownLocalDatabase();
    logger.info('Local data store flushed');
  } catch (error) {
    logger.error('Error flushing local data store:', error);
    throw error;
  }
};
