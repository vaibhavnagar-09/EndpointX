import mongoose from 'mongoose';
import { Monitor } from '../models/Monitor.js';
import { MonitorCheck } from '../models/MonitorCheck.js';
import { RequestHistory } from '../models/RequestHistory.js';

function parseRange(range = '7d') {
  const now = new Date();
  switch (range) {
    case '24h':
      return { since: new Date(now.getTime() - 24 * 60 * 60 * 1000), format: '%m-%d %H:00', range: '24h' };
    case '30d':
      return { since: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), format: '%Y-%m-%d', range: '30d' };
    case '7d':
    default:
      return { since: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), format: '%Y-%m-%d', range: '7d' };
  }
}

export async function getOverviewAnalytics(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [requestStats, monitorUptimeStats, monitors, recentActivity] = await Promise.all([
    RequestHistory.aggregate([
      { $match: { userId: uid } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          successful: { $sum: { $cond: ['$success', 1, 0] } },
          failed: { $sum: { $cond: ['$success', 0, 1] } },
          avgResponseTimeMs: { $avg: '$responseTimeMs' },
        },
      },
    ]),
    MonitorCheck.aggregate([
      { $match: { userId: uid, checkedAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: null,
          totalChecks: { $sum: 1 },
          upChecks: {
            $sum: { $cond: [{ $in: ['$outcome', ['success', 'slow']] }, 1, 0] },
          },
          avgMonitorLatencyMs: { $avg: '$responseTimeMs' },
        },
      },
    ]),
    Monitor.find({ userId })
      .select('name url method status currentState reliabilityScore lastResponseTimeMs lastCheckedAt')
      .sort({ updatedAt: -1 })
      .lean(),
    RequestHistory.find({ userId })
      .sort({ executedAt: -1 })
      .limit(8)
      .select('method url statusCode responseTimeMs success errorType executedAt')
      .lean(),
  ]);

  const reqSummary = requestStats[0] || {
    total: 0,
    successful: 0,
    failed: 0,
    avgResponseTimeMs: 0,
  };
  const checkSummary = monitorUptimeStats[0] || {
    totalChecks: 0,
    upChecks: 0,
    avgMonitorLatencyMs: 0,
  };

  const healthCounts = {
    online: 0,
    degraded: 0,
    offline: 0,
    paused: 0,
    pending: 0,
  };
  for (const m of monitors) {
    if (m.status === 'paused') {
      healthCounts.paused += 1;
    } else {
      healthCounts[m.currentState] = (healthCounts[m.currentState] || 0) + 1;
    }
  }

  return {
    requests: {
      total: reqSummary.total,
      successful: reqSummary.successful,
      failed: reqSummary.failed,
      successRate:
        reqSummary.total > 0
          ? Number(((reqSummary.successful / reqSummary.total) * 100).toFixed(1))
          : null,
      avgResponseTimeMs: reqSummary.total > 0 ? Math.round(reqSummary.avgResponseTimeMs || 0) : 0,
    },
    monitoring: {
      totalMonitors: monitors.length,
      uptimePercent7d:
        checkSummary.totalChecks > 0
          ? Number(((checkSummary.upChecks / checkSummary.totalChecks) * 100).toFixed(2))
          : null,
      totalChecks7d: checkSummary.totalChecks,
      avgLatencyMs7d:
        checkSummary.totalChecks > 0 ? Math.round(checkSummary.avgMonitorLatencyMs || 0) : 0,
      healthCounts,
      monitors: monitors.map((m) => ({ ...m, id: m._id.toString() })),
    },
    recentActivity: recentActivity.map((item) => ({ ...item, id: item._id.toString() })),
  };
}

export async function getTrendsAnalytics(userId, rangeInput = '7d') {
  const uid = new mongoose.Types.ObjectId(userId);
  const { since, format, range } = parseRange(rangeInput);

  const [requestSeries, requestDist, monitorSeries, monitorDist] = await Promise.all([
    RequestHistory.aggregate([
      { $match: { userId: uid, executedAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format, date: '$executedAt' } },
          avgLatency: { $avg: '$responseTimeMs' },
          total: { $sum: 1 },
          successful: { $sum: { $cond: ['$success', 1, 0] } },
          failed: { $sum: { $cond: ['$success', 0, 1] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    RequestHistory.aggregate([
      { $match: { userId: uid, executedAt: { $gte: since } } },
      {
        $group: {
          _id: { $cond: ['$success', 'success', 'failed'] },
          count: { $sum: 1 },
        },
      },
    ]),
    MonitorCheck.aggregate([
      { $match: { userId: uid, checkedAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format, date: '$checkedAt' } },
          avgLatency: { $avg: '$responseTimeMs' },
          total: { $sum: 1 },
          up: { $sum: { $cond: [{ $in: ['$outcome', ['success', 'slow']] }, 1, 0] } },
          failed: { $sum: { $cond: [{ $in: ['$outcome', ['failed', 'timeout']] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    MonitorCheck.aggregate([
      { $match: { userId: uid, checkedAt: { $gte: since } } },
      {
        $group: {
          _id: '$outcome',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const toMap = (arr) => new Map(arr.map((i) => [i._id, i.count]));
  const reqDistMap = toMap(requestDist);
  const monDistMap = toMap(monitorDist);

  return {
    range,
    requestSeries: requestSeries.map((pt) => ({
      bucket: pt._id,
      avgLatency: Math.round(pt.avgLatency || 0),
      total: pt.total,
      successful: pt.successful,
      failed: pt.failed,
    })),
    requestDistribution: [
      { name: 'Successful', value: reqDistMap.get('success') || 0, color: '#10B981' },
      { name: 'Failed', value: reqDistMap.get('failed') || 0, color: '#F43F5E' },
    ],
    monitorSeries: monitorSeries.map((pt) => ({
      bucket: pt._id,
      avgLatency: Math.round(pt.avgLatency || 0),
      total: pt.total,
      up: pt.up,
      failed: pt.failed,
    })),
    monitorDistribution: [
      { name: 'Healthy', value: monDistMap.get('success') || 0, color: '#10B981' },
      { name: 'Slow', value: monDistMap.get('slow') || 0, color: '#F59E0B' },
      { name: 'Failed', value: monDistMap.get('failed') || 0, color: '#F43F5E' },
      { name: 'Timeout', value: monDistMap.get('timeout') || 0, color: '#FB7185' },
    ],
  };
}

export async function getComparisonAnalytics(userId, rangeInput = '7d') {
  const uid = new mongoose.Types.ObjectId(userId);
  const { since, range } = parseRange(rangeInput);

  const monitors = await Monitor.find({ userId })
    .select('name url method status currentState reliabilityScore slowThresholdMs')
    .lean();

  const stats = await MonitorCheck.aggregate([
    { $match: { userId: uid, checkedAt: { $gte: since } } },
    {
      $group: {
        _id: '$monitorId',
        totalChecks: { $sum: 1 },
        upChecks: { $sum: { $cond: [{ $in: ['$outcome', ['success', 'slow']] }, 1, 0] } },
        failedChecks: { $sum: { $cond: [{ $in: ['$outcome', ['failed', 'timeout']] }, 1, 0] } },
        avgLatencyMs: { $avg: '$responseTimeMs' },
        maxLatencyMs: { $max: '$responseTimeMs' },
      },
    },
  ]);

  const statsMap = new Map(stats.map((s) => [s._id.toString(), s]));

  const endpoints = monitors.map((m) => {
    const s = statsMap.get(m._id.toString()) || {
      totalChecks: 0,
      upChecks: 0,
      failedChecks: 0,
      avgLatencyMs: 0,
      maxLatencyMs: 0,
    };

    const uptimePercent =
      s.totalChecks > 0 ? Number(((s.upChecks / s.totalChecks) * 100).toFixed(2)) : null;
    const failureRate =
      s.totalChecks > 0 ? Number(((s.failedChecks / s.totalChecks) * 100).toFixed(2)) : 0;

    return {
      id: m._id.toString(),
      name: m.name,
      url: m.url,
      method: m.method,
      status: m.status,
      currentState: m.currentState,
      reliabilityScore: m.reliabilityScore,
      totalChecks: s.totalChecks,
      avgLatencyMs: s.totalChecks > 0 ? Math.round(s.avgLatencyMs || 0) : 0,
      maxLatencyMs: s.totalChecks > 0 ? Math.round(s.maxLatencyMs || 0) : 0,
      uptimePercent,
      failureRate,
    };
  });

  return { range, endpoints };
}

// basic performance insights from monitor checks
export async function getPerformanceInsights(userId) {
  const uid = new mongoose.Types.ObjectId(userId);
  const now = Date.now();
  const last24h = new Date(now - 24 * 60 * 60 * 1000);
  const last7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const [comparison, recentStats, baselineStats] = await Promise.all([
    getComparisonAnalytics(userId, '7d'),
    MonitorCheck.aggregate([
      { $match: { userId: uid, checkedAt: { $gte: last24h } } },
      {
        $group: {
          _id: '$monitorId',
          count: { $sum: 1 },
          avgLatencyMs: { $avg: '$responseTimeMs' },
        },
      },
    ]),
    MonitorCheck.aggregate([
      { $match: { userId: uid, checkedAt: { $gte: last7d, $lt: last24h } } },
      {
        $group: {
          _id: '$monitorId',
          count: { $sum: 1 },
          avgLatencyMs: { $avg: '$responseTimeMs' },
        },
      },
    ]),
  ]);

  const withData = comparison.endpoints.filter((e) => e.totalChecks > 0);

  const slowestEndpoints = [...withData]
    .sort((a, b) => b.avgLatencyMs - a.avgLatencyMs)
    .slice(0, 5);

  const mostFailingEndpoints = [...withData]
    .filter((e) => e.failureRate > 0)
    .sort((a, b) => b.failureRate - a.failureRate)
    .slice(0, 5);

  const totalChecks = withData.reduce((acc, e) => acc + e.totalChecks, 0);
  const overallAvgLatencyMs =
    totalChecks > 0
      ? Math.round(
          withData.reduce((acc, e) => acc + e.avgLatencyMs * e.totalChecks, 0) / totalChecks
        )
      : null;

  const recentMap = new Map(recentStats.map((s) => [s._id.toString(), s]));
  const baselineMap = new Map(baselineStats.map((s) => [s._id.toString(), s]));

  const degradationAlerts = [];
  for (const endpoint of comparison.endpoints) {
    const rec = recentMap.get(endpoint.id);
    const base = baselineMap.get(endpoint.id);
    if (!rec || !base || rec.count < 5 || base.count < 5 || base.avgLatencyMs <= 0) continue;

    const changePct = ((rec.avgLatencyMs - base.avgLatencyMs) / base.avgLatencyMs) * 100;
    if (changePct >= 25) {
      degradationAlerts.push({
        monitorId: endpoint.id,
        name: endpoint.name,
        url: endpoint.url,
        recentAvgMs: Math.round(rec.avgLatencyMs),
        baselineAvgMs: Math.round(base.avgLatencyMs),
        increasePercent: Math.round(changePct),
        recentChecks: rec.count,
        baselineChecks: base.count,
      });
    }
  }

  return {
    methodology:
      'Transparent rule-based calculations over the last 7 days of MonitorCheck data. Degradation alerts flag endpoints whose 24-hour average latency rose by >= 25% vs the prior 6-day baseline (minimum 5 checks in each window).',
    overallAvgLatencyMs,
    totalChecks7d: totalChecks,
    slowestEndpoints,
    mostFailingEndpoints,
    degradationAlerts: degradationAlerts.sort((a, b) => b.increasePercent - a.increasePercent),
  };
}
