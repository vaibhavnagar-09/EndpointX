import cron from 'node-cron';
import { Monitor } from '../models/Monitor.js';
import { MonitorCheck } from '../models/MonitorCheck.js';
import { executeSafeRequest } from './httpExecutor.js';
import { calculateReliabilityScore } from './reliabilityService.js';

const MONITOR_TIMEOUT_MS = 8000;

// keep running cron jobs here so we do not create duplicates
const scheduledTasks = new Map();
// avoid running the same monitor check twice at the same time
const inFlightChecks = new Set();

function intervalToCronExpression(intervalMinutes) {
  if (intervalMinutes === 60) return '0 * * * *';
  return `*/${intervalMinutes} * * * *`;
}

// run one monitor check and save result to db
export async function runMonitorCheck(monitorId) {
  const id = monitorId.toString();
  if (inFlightChecks.has(id)) {
    return null;
  }

  inFlightChecks.add(id);
  try {
    const monitor = await Monitor.findById(id);
    if (!monitor) {
      unscheduleMonitor(id);
      return null;
    }

    const expectedSet = new Set(
      Array.isArray(monitor.expectedStatusCodes) && monitor.expectedStatusCodes.length > 0
        ? monitor.expectedStatusCodes
        : [200, 201, 204]
    );

    let outcome = 'failed';
    let statusCode = null;
    let responseTimeMs = 0;
    let responseSizeBytes = 0;
    let errorMessage = null;

    try {
      const result = await executeSafeRequest({
        method: monitor.method,
        url: monitor.url,
        headers: monitor.headers || [],
        timeoutMs: MONITOR_TIMEOUT_MS,
      });

      statusCode = result.statusCode;
      responseTimeMs = result.responseTimeMs;
      responseSizeBytes = result.responseSizeBytes;

      const isExpected =
        expectedSet.has(statusCode) || (statusCode >= 200 && statusCode < 300 && monitor.expectedStatusCodes?.length === 0);

      if (isExpected) {
        outcome = responseTimeMs > monitor.slowThresholdMs ? 'slow' : 'success';
      } else {
        outcome = 'failed';
        errorMessage = `Unexpected status code HTTP ${statusCode}.`;
      }
    } catch (err) {
      responseTimeMs = err.responseTimeMs || 0;
      outcome = err.code === 'TIMEOUT' ? 'timeout' : 'failed';
      errorMessage = err.message || 'Check failed.';
    }

    const check = await MonitorCheck.create({
      monitorId: monitor._id,
      userId: monitor.userId,
      checkedAt: new Date(),
      statusCode,
      responseTimeMs,
      responseSizeBytes,
      outcome,
      errorMessage,
    });

    // update score using last 50 checks
    const recentChecks = await MonitorCheck.find({ monitorId: monitor._id })
      .sort({ checkedAt: -1 })
      .limit(50)
      .select('outcome statusCode responseTimeMs checkedAt')
      .lean();

    const reliability = calculateReliabilityScore(recentChecks, monitor.slowThresholdMs);

    let nextState = 'online';
    if (outcome === 'failed' || outcome === 'timeout') {
      nextState = 'offline';
    } else if (outcome === 'slow') {
      nextState = 'degraded';
    }

    monitor.currentState = nextState;
    monitor.lastCheckedAt = check.checkedAt;
    monitor.lastStatusCode = statusCode;
    monitor.lastResponseTimeMs = responseTimeMs;
    monitor.reliabilityScore = reliability.score;
    await monitor.save();

    return { check: check.toJSON(), reliability, currentState: nextState };
  } catch (err) {
    console.error(`[EndpointX Scheduler] Error checking monitor ${id}:`, err.message);
    return null;
  } finally {
    inFlightChecks.delete(id);
  }
}

// start cron job for a monitor
export function scheduleMonitor(monitor) {
  const id = monitor._id.toString();
  unscheduleMonitor(id);

  if (monitor.status !== 'active') return;

  const expression = intervalToCronExpression(monitor.intervalMinutes || 5);
  if (!cron.validate(expression)) {
    console.error(`[EndpointX Scheduler] Invalid cron expression "${expression}" for monitor ${id}`);
    return;
  }

  const task = cron.schedule(expression, () => {
    runMonitorCheck(id).catch((err) => {
      console.error(`[EndpointX Scheduler] Scheduled run failed for ${id}:`, err.message);
    });
  });

  scheduledTasks.set(id, task);
}

// stop cron job for a monitor
export function unscheduleMonitor(monitorId) {
  const id = monitorId.toString();
  const existing = scheduledTasks.get(id);
  if (existing) {
    existing.stop();
    scheduledTasks.delete(id);
  }
}

// load active monitors when server starts (note: only works on single server instance)
export async function rehydrateMonitors() {
  const activeMonitors = await Monitor.find({ status: 'active' })
    .select('_id intervalMinutes status')
    .lean();

  for (const monitor of activeMonitors) {
    scheduleMonitor(monitor);
  }

  console.log(`[EndpointX Scheduler] Rehydrated ${activeMonitors.length} active monitor(s).`);
}

// stop all cron jobs before exit
export function stopAllMonitors() {
  for (const task of scheduledTasks.values()) {
    task.stop();
  }
  const count = scheduledTasks.size;
  scheduledTasks.clear();
  console.log(`[EndpointX Scheduler] Stopped ${count} scheduled monitor(s).`);
}

export function getActiveScheduledCount() {
  return scheduledTasks.size;
}
