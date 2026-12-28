import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './authRoutes.js';
import executeRoutes from './executeRoutes.js';
import collectionRoutes from './collectionRoutes.js';
import savedRequestRoutes from './savedRequestRoutes.js';
import historyRoutes from './historyRoutes.js';
import monitorRoutes from './monitorRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import { getActiveScheduledCount } from '../services/monitorScheduler.js';

const router = Router();

// simple health check route
router.get('/health', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    success: dbReady,
    data: {
      service: 'EndpointX API',
      status: dbReady ? 'ok' : 'degraded',
      database: dbReady ? 'connected' : 'disconnected',
      activeMonitorsScheduled: getActiveScheduledCount(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/execute', executeRoutes);
router.use('/collections', collectionRoutes);
router.use('/requests', savedRequestRoutes);
router.use('/history', historyRoutes);
router.use('/monitors', monitorRoutes);
router.use('/analytics', analyticsRoutes);

export default router;
