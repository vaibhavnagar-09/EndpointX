import { z } from 'zod';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const MONITOR_INTERVALS = [1, 5, 10, 15, 30, 60];

const objectIdString = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid resource identifier format.');

const kvPairSchema = z.object({
  key: z.string().trim().max(200),
  value: z.string().max(2000).optional().default(''),
  enabled: z.boolean().optional().default(true),
});

// auth
export const registerSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(60, 'Name must be at most 60 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(120, 'Email is too long'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password must be at most 72 characters')
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
        'Password must contain uppercase, lowercase, and at least one number'
      ),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required'),
  }),
});

// execute
export const executeRequestSchema = z.object({
  body: z.object({
    method: z.enum(HTTP_METHODS).default('GET'),
    url: z
      .string({ required_error: 'Target URL is required' })
      .trim()
      .min(1, 'Target URL is required')
      .max(2048, 'URL is too long'),
    headers: z.array(kvPairSchema).max(50).optional().default([]),
    queryParams: z.array(kvPairSchema).max(50).optional().default([]),
    body: z.union([z.string().max(256000), z.record(z.any()), z.array(z.any()), z.null()]).optional(),
    savedRequestId: objectIdString.nullable().optional(),
    timeoutMs: z.coerce.number().int().min(1000).max(15000).optional().default(10000),
  }),
});

// collections
export const idParamSchema = z.object({
  params: z.object({ id: objectIdString }),
});

export const createCollectionSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Collection name is required' })
      .trim()
      .min(1, 'Collection name is required')
      .max(80, 'Collection name must be at most 80 characters'),
    description: z.string().trim().max(250).optional().default(''),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex value like #6366F1')
      .optional()
      .default('#124E66'),
  }),
});

export const updateCollectionSchema = z.object({
  params: z.object({ id: objectIdString }),
  body: z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      description: z.string().trim().max(250).optional(),
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update.',
    }),
});

// saved requests
export const createSavedRequestSchema = z.object({
  body: z.object({
    collectionId: objectIdString,
    name: z
      .string({ required_error: 'Request name is required' })
      .trim()
      .min(1, 'Request name is required')
      .max(100, 'Request name must be at most 100 characters'),
    method: z.enum(HTTP_METHODS).default('GET'),
    url: z.string().trim().min(1, 'URL is required').max(2048),
    headers: z.array(kvPairSchema).max(50).optional().default([]),
    queryParams: z.array(kvPairSchema).max(50).optional().default([]),
    body: z.string().max(256000).optional().default(''),
  }),
});

export const updateSavedRequestSchema = z.object({
  params: z.object({ id: objectIdString }),
  body: z
    .object({
      collectionId: objectIdString.optional(),
      name: z.string().trim().min(1).max(100).optional(),
      method: z.enum(HTTP_METHODS).optional(),
      url: z.string().trim().min(1).max(2048).optional(),
      headers: z.array(kvPairSchema).max(50).optional(),
      queryParams: z.array(kvPairSchema).max(50).optional(),
      body: z.string().max(256000).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update.',
    }),
});

// monitors
export const createMonitorSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Monitor name is required' })
      .trim()
      .min(2, 'Monitor name must be at least 2 characters')
      .max(80, 'Monitor name must be at most 80 characters'),
    url: z.string().trim().min(1, 'Target URL is required').max(2048),
    method: z.enum(HTTP_METHODS).default('GET'),
    headers: z.array(kvPairSchema).max(25).optional().default([]),
    intervalMinutes: z.coerce
      .number()
      .int()
      .refine((v) => MONITOR_INTERVALS.includes(v), {
        message: 'Interval must be one of: 1, 5, 10, 15, 30, or 60 minutes.',
      })
      .default(5),
    slowThresholdMs: z.coerce.number().int().min(100).max(10000).default(1000),
    expectedStatusCodes: z
      .array(z.coerce.number().int().min(100).max(599))
      .min(1)
      .max(10)
      .optional()
      .default([200, 201, 204]),
  }),
});

export const updateMonitorSchema = z.object({
  params: z.object({ id: objectIdString }),
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      url: z.string().trim().min(1).max(2048).optional(),
      method: z.enum(HTTP_METHODS).optional(),
      headers: z.array(kvPairSchema).max(25).optional(),
      intervalMinutes: z.coerce
        .number()
        .int()
        .refine((v) => MONITOR_INTERVALS.includes(v), {
          message: 'Interval must be one of: 1, 5, 10, 15, 30, or 60 minutes.',
        })
        .optional(),
      slowThresholdMs: z.coerce.number().int().min(100).max(10000).optional(),
      expectedStatusCodes: z
        .array(z.coerce.number().int().min(100).max(599))
        .min(1)
        .max(10)
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update.',
    }),
});
