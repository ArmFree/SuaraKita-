import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { checkDatabaseConnection } from './config/db.js';
import {
  attachRequestId,
  notFoundHandler,
  errorHandler,
} from './middleware/errorHandler.js';
import regionRoutes from './routes/regionRoutes.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import attachmentRoutes from './routes/attachmentRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import adminNewsRoutes from './routes/adminNewsRoutes.js';
import feedRoutes from './routes/feedRoutes.js';
import adminFeedRoutes from './routes/adminFeedRoutes.js';
import adminCategoryRoutes from './routes/adminCategoryRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import adminEmergencyRoutes from './routes/adminEmergencyRoutes.js';
import adminStatsRoutes from './routes/adminStatsRoutes.js';
import adminOfficerRoutes from './routes/adminOfficerRoutes.js';

const app = express();

app.use(attachRequestId);
app.use(helmet());
app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check endpoint (SRS Stage 4 foundation)
app.get('/api/v1/health', async (req, res) => {
  let dbStatus = { connected: false };
  try {
    dbStatus = await checkDatabaseConnection();
  } catch (err) {
    dbStatus = { connected: false, reason: 'Database unreachable' };
  }

  res.status(200).json({
    success: true,
    service: 'SuaraKita! API',
    environment: env.nodeEnv,
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/regions', regionRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/attachments', attachmentRoutes);
app.use('/api/v1/complaints', complaintRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/news', newsRoutes);
app.use('/api/v1/admin/news', adminNewsRoutes);
app.use('/api/v1/feed', feedRoutes);
app.use('/api/v1/admin/feed', adminFeedRoutes);
app.use('/api/v1/admin/categories', adminCategoryRoutes);
app.use('/api/v1/emergency-contacts', emergencyRoutes);
app.use('/api/v1/admin/emergency-contacts', adminEmergencyRoutes);
app.use('/api/v1/admin/officers', adminOfficerRoutes);
app.use('/api/v1/admin', adminStatsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
