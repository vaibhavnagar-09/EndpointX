import { ApiError } from '../utils/ApiError.js';

// check req body/params/query using zod
export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse({
      body: req.body,
      params: req.params,
      query: req.query,
    });

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.slice(1).join('.') || issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new ApiError(
          400,
          details[0]?.message || 'Validation failed',
          'VALIDATION_ERROR',
          details
        )
      );
    }

    req.validated = result.data;
    if (result.data.body) {
      req.body = result.data.body;
    }
    return next();
  };
}
