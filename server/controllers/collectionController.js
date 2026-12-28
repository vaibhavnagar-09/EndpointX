import mongoose from 'mongoose';
import { Collection } from '../models/Collection.js';
import { SavedRequest } from '../models/SavedRequest.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// get all collections for the logged in user with request counts
export const listCollections = asyncHandler(async (req, res) => {
  const userObjectId = new mongoose.Types.ObjectId(req.user.id);

  const [collections, counts] = await Promise.all([
    Collection.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean(),
    SavedRequest.aggregate([
      { $match: { userId: userObjectId } },
      { $group: { _id: '$collectionId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((item) => [item._id.toString(), item.count]));

  const data = collections.map((col) => ({
    ...col,
    id: col._id.toString(),
    requestCount: countMap.get(col._id.toString()) || 0,
  }));

  res.status(200).json({ success: true, data: { collections: data } });
});

// create a collection
export const createCollection = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;

  const existing = await Collection.findOne({ userId: req.user.id, name })
    .collation({ locale: 'en', strength: 2 })
    .select('_id');
  if (existing) {
    throw new ApiError(409, 'You already have a collection with that name.', 'DUPLICATE_NAME');
  }

  const collection = await Collection.create({
    userId: req.user.id,
    name,
    description,
    color,
  });

  res.status(201).json({
    success: true,
    data: {
      collection: {
        ...collection.toJSON(),
        id: collection._id.toString(),
        requestCount: 0,
      },
    },
  });
});

// get one collection and its requests
export const getCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).lean();

  if (!collection) {
    throw new ApiError(404, 'Collection not found.', 'NOT_FOUND');
  }

  const requests = await SavedRequest.find({
    collectionId: collection._id,
    userId: req.user.id,
  })
    .sort({ updatedAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      collection: {
        ...collection,
        id: collection._id.toString(),
        requestCount: requests.length,
        requests: requests.map((r) => ({ ...r, id: r._id.toString() })),
      },
    },
  });
});

// update a collection
export const updateCollection = asyncHandler(async (req, res) => {
  const updates = req.body;

  if (updates.name) {
    const duplicate = await Collection.findOne({
      userId: req.user.id,
      name: updates.name,
      _id: { $ne: req.params.id },
    })
      .collation({ locale: 'en', strength: 2 })
      .select('_id');
    if (duplicate) {
      throw new ApiError(409, 'Another collection already uses that name.', 'DUPLICATE_NAME');
    }
  }

  const collection = await Collection.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!collection) {
    throw new ApiError(404, 'Collection not found.', 'NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: {
      collection: { ...collection.toJSON(), id: collection._id.toString() },
    },
  });
});

// delete a collection
export const deleteCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!collection) {
    throw new ApiError(404, 'Collection not found.', 'NOT_FOUND');
  }

  // also delete saved requests inside this collection
  await SavedRequest.deleteMany({
    collectionId: collection._id,
    userId: req.user.id,
  });

  res.status(200).json({
    success: true,
    data: { message: 'Collection and its saved requests were deleted.' },
  });
});
