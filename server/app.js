import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

export function createApp() {
  const app = express();

  // add basic security headers
  app.use(helmet());

  // allow requests from frontend with cookies
  app.use(
    cors({
      origin(origin, callback) {
        // allow postman or same-origin requests
        if (!origin || env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
      },
      credentials: true,
    })
  );

  // parse json body and cookies
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));
  app.use(cookieParser());

  // simple request log without body or headers
  if (env.NODE_ENV !== 'test') {
    app.use(morgan(':method :url :status :response-time ms'));
  }

  // limit how many api calls can hit at once
  app.use('/api', generalLimiter);

  // all api routes
  app.use('/api/v1', apiRoutes);

  // handle 404 and errors
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
