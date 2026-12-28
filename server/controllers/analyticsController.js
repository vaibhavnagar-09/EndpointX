import {
  getComparisonAnalytics,
  getOverviewAnalytics,
  getPerformanceInsights,
  getTrendsAnalytics,
} from '../services/analyticsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await getOverviewAnalytics(req.user.id);
  res.status(200).json({ success: true, data });
});

export const getTrends = asyncHandler(async (req, res) => {
  const range = String(req.query.range || '7d');
  const data = await getTrendsAnalytics(req.user.id, range);
  res.status(200).json({ success: true, data });
});

export const getComparison = asyncHandler(async (req, res) => {
  const range = String(req.query.range || '7d');
  const data = await getComparisonAnalytics(req.user.id, range);
  res.status(200).json({ success: true, data });
});

export const getInsights = asyncHandler(async (req, res) => {
  const data = await getPerformanceInsights(req.user.id);
  res.status(200).json({ success: true, data });
});
