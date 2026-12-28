import { RequestHistory } from '../models/RequestHistory.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// get request history list with filters
export const listHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = { userId: req.user.id };

  const method = String(req.query.method || '').toUpperCase();
  if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    filter.method = method;
  }

  if (req.query.status === 'success') {
    filter.success = true;
  } else if (req.query.status === 'failed') {
    filter.success = false;
  }

  const search = String(req.query.search || '').trim();
  if (search) {
    filter.url = { $regex: escapeRegex(search), $options: 'i' };
  }

  const [items, total] = await Promise.all([
    RequestHistory.find(filter)
      .sort({ executedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RequestHistory.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items: items.map((entry) => ({ ...entry, id: entry._id.toString() })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

// get single history item
export const getHistoryItem = asyncHandler(async (req, res) => {
  const entry = await RequestHistory.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).lean();

  if (!entry) {
    throw new ApiError(404, 'History record not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { item: { ...entry, id: entry._id.toString() } },
  });
});

// delete one history item
export const deleteHistoryItem = asyncHandler(async (req, res) => {
  const deleted = await RequestHistory.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!deleted) {
    throw new ApiError(404, 'History record not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { message: 'History record deleted.' },
  });
});

// delete all history for this user
export const clearHistory = asyncHandler(async (req, res) => {
  const result = await RequestHistory.deleteMany({ userId: req.user.id });
  res.status(200).json({
    success: true,
    data: {
      message: 'Request history cleared.',
      deletedCount: result.deletedCount,
    },
  });
});
