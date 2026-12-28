import { Monitor } from '../models/Monitor.js';
import { MonitorCheck } from '../models/MonitorCheck.js';
import { validateOutboundUrl } from '../services/ssrfGuard.js';
import { calculateReliabilityScore } from '../services/reliabilityService.js';
import {
  runMonitorCheck,
  scheduleMonitor,
  unscheduleMonitor,
} from '../services/monitorScheduler.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { redactHeadersList } from '../utils/redact.js';

const MAX_MONITORS_PER_USER = 10;

function sanitizeMonitorForResponse(doc) {
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  return {
    ...obj,
    id: (obj._id || obj.id).toString(),
    headers: redactHeadersList(obj.headers || []),
  };
}

// get all monitors for this user
export const listMonitors = asyncHandler(async (req, res) => {
  const monitors = await Monitor.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();

  // add last 20 checks for the small timeline
  const enriched = await Promise.all(
    monitors.map(async (m) => {
      const checks = await MonitorCheck.find({ monitorId: m._id })
        .sort({ checkedAt: -1 })
        .limit(20)
        .select('outcome statusCode responseTimeMs checkedAt')
        .lean();

      const reliability = calculateReliabilityScore(checks, m.slowThresholdMs);
      return {
        ...sanitizeMonitorForResponse(m),
        uptimePercent: reliability.uptimePercent,
        recentChecks: checks.slice().reverse(),
      };
    })
  );

  res.status(200).json({ success: true, data: { monitors: enriched } });
});

// create a new monitor
export const createMonitor = asyncHandler(async (req, res) => {
  const count = await Monitor.countDocuments({ userId: req.user.id });
  if (count >= MAX_MONITORS_PER_USER) {
    throw new ApiError(
      400,
      `Monitor limit reached (maximum ${MAX_MONITORS_PER_USER} monitors per account).`,
      'MONITOR_LIMIT_REACHED'
    );
  }

  const { name, url, method, headers, intervalMinutes, slowThresholdMs, expectedStatusCodes } =
    req.body;

  // check url is safe before saving
  await validateOutboundUrl(url);

  const monitor = await Monitor.create({
    userId: req.user.id,
    name,
    url,
    method,
    headers,
    intervalMinutes,
    slowThresholdMs,
    expectedStatusCodes,
    status: 'active',
    currentState: 'pending',
  });

  scheduleMonitor(monitor);

  // run first check right away
  runMonitorCheck(monitor._id).catch(() => {});

  res.status(201).json({
    success: true,
    data: { monitor: sanitizeMonitorForResponse(monitor) },
  });
});

// get one monitor and its score
export const getMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).lean();

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  const latestChecks = await MonitorCheck.find({ monitorId: monitor._id })
    .sort({ checkedAt: -1 })
    .limit(50)
    .lean();

  const reliability = calculateReliabilityScore(latestChecks, monitor.slowThresholdMs);

  res.status(200).json({
    success: true,
    data: {
      monitor: sanitizeMonitorForResponse(monitor),
      reliability,
    },
  });
});

// update monitor settings
export const updateMonitor = asyncHandler(async (req, res) => {
  const updates = { ...req.body };

  if (updates.url) {
    await validateOutboundUrl(updates.url);
  }

  const monitor = await Monitor.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  // restart cron job if monitor is active
  if (monitor.status === 'active') {
    scheduleMonitor(monitor);
  }

  res.status(200).json({
    success: true,
    data: { monitor: sanitizeMonitorForResponse(monitor) },
  });
});

// pause monitor
export const pauseMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: { status: 'paused' } },
    { new: true }
  );

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  unscheduleMonitor(monitor._id);

  res.status(200).json({
    success: true,
    data: { monitor: sanitizeMonitorForResponse(monitor) },
  });
});

// resume monitor
export const resumeMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: { status: 'active' } },
    { new: true }
  );

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  scheduleMonitor(monitor);

  res.status(200).json({
    success: true,
    data: { monitor: sanitizeMonitorForResponse(monitor) },
  });
});

// run a check right now
export const triggerMonitorCheck = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).select('_id');

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  const result = await runMonitorCheck(monitor._id);
  if (!result) {
    throw new ApiError(409, 'A check for this monitor is already in progress.', 'CHECK_IN_PROGRESS');
  }

  res.status(200).json({
    success: true,
    data: result,
  });
});

// get monitor check logs
export const getMonitorChecks = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOne({
    _id: req.params.id,
    userId: req.user.id,
  })
    .select('_id intervalMinutes slowThresholdMs')
    .lean();

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  const range = String(req.query.range || '24h');
  const limit = Math.min(120, Math.max(10, parseInt(req.query.limit, 10) || 60));

  let since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (range === '7d') since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  if (range === '30d') since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const checks = await MonitorCheck.find({
    monitorId: monitor._id,
    checkedAt: { $gte: since },
  })
    .sort({ checkedAt: -1 })
    .limit(limit)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      range,
      intervalMinutes: monitor.intervalMinutes,
      slowThresholdMs: monitor.slowThresholdMs,
      checks: checks
        .slice()
        .reverse()
        .map((c) => ({ ...c, id: c._id.toString() })),
    },
  });
});

// delete monitor and its logs
export const deleteMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!monitor) {
    throw new ApiError(404, 'Monitor not found.', 'NOT_FOUND');
  }

  unscheduleMonitor(monitor._id);
  await MonitorCheck.deleteMany({ monitorId: monitor._id });

  res.status(200).json({
    success: true,
    data: { message: 'Monitor and its check history were deleted.' },
  });
});
