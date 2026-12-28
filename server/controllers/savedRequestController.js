import { Collection } from '../models/Collection.js';
import { SavedRequest } from '../models/SavedRequest.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// get saved requests
export const listSavedRequests = asyncHandler(async (req, res) => {
  const filter = { userId: req.user.id };
  if (req.query.collectionId && /^[0-9a-fA-F]{24}$/.test(String(req.query.collectionId))) {
    filter.collectionId = req.query.collectionId;
  }

  const requests = await SavedRequest.find(filter)
    .populate('collectionId', 'name color')
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      requests: requests.map((r) => ({ ...r, id: r._id.toString() })),
    },
  });
});

// save a new request
export const createSavedRequest = asyncHandler(async (req, res) => {
  const { collectionId, name, method, url, headers, queryParams, body } = req.body;

  // make sure the collection belongs to this user
  const collection = await Collection.findOne({
    _id: collectionId,
    userId: req.user.id,
  }).select('_id');
  if (!collection) {
    throw new ApiError(404, 'Target collection not found.', 'NOT_FOUND');
  }

  const saved = await SavedRequest.create({
    userId: req.user.id,
    collectionId,
    name,
    method,
    url,
    headers,
    queryParams,
    body,
  });

  res.status(201).json({
    success: true,
    data: {
      request: { ...saved.toJSON(), id: saved._id.toString() },
    },
  });
});

// get one saved request
export const getSavedRequest = asyncHandler(async (req, res) => {
  const saved = await SavedRequest.findOne({
    _id: req.params.id,
    userId: req.user.id,
  })
    .populate('collectionId', 'name color')
    .lean();

  if (!saved) {
    throw new ApiError(404, 'Saved request not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { request: { ...saved, id: saved._id.toString() } },
  });
});

// update a saved request
export const updateSavedRequest = asyncHandler(async (req, res) => {
  const updates = req.body;

  if (updates.collectionId) {
    const destCollection = await Collection.findOne({
      _id: updates.collectionId,
      userId: req.user.id,
    }).select('_id');
    if (!destCollection) {
      throw new ApiError(404, 'Destination collection not found.', 'NOT_FOUND');
    }
  }

  const saved = await SavedRequest.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!saved) {
    throw new ApiError(404, 'Saved request not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { request: { ...saved.toJSON(), id: saved._id.toString() } },
  });
});

// delete a saved request
export const deleteSavedRequest = asyncHandler(async (req, res) => {
  const deleted = await SavedRequest.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Saved request not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: { message: 'Saved request deleted.' },
  });
});
