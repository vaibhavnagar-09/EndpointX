const MIN_CHECKS_FOR_SCORE = 5;
const SAMPLE_WINDOW_SIZE = 50;
const RECENT_WINDOW_SIZE = 10;

// calculate simple 0-100 reliability score from recent checks
// 50 availability + 25 speed + 15 recent 10 checks + 10 error penalty
export function calculateReliabilityScore(checks = [], slowThresholdMs = 1000) {
  const sample = checks.slice(0, SAMPLE_WINDOW_SIZE);
  const total = sample.length;

  if (total < MIN_CHECKS_FOR_SCORE) {
    return {
      score: null,
      status: 'calibrating',
      label: 'Calibrating',
      sampleSize: total,
      minRequired: MIN_CHECKS_FOR_SCORE,
      breakdown: {
        availability: { points: 0, max: 50 },
        latencyHealth: { points: 0, max: 25 },
        recentStability: { points: 0, max: 15 },
        errorSeverity: { points: 0, max: 10 },
      },
      avgLatencyMs:
        total > 0
          ? Math.round(sample.reduce((acc, c) => acc + (c.responseTimeMs || 0), 0) / total)
          : null,
      uptimePercent:
        total > 0
          ? Number(
              (
                (sample.filter((c) => c.outcome === 'success' || c.outcome === 'slow').length /
                  total) *
                100
              ).toFixed(2)
            )
          : null,
      note: `EndpointX-defined metric (not an industry standard). Needs at least ${MIN_CHECKS_FOR_SCORE} checks to calibrate.`,
    };
  }

  const okChecks = sample.filter((c) => c.outcome === 'success' || c.outcome === 'slow');
  const availabilityRate = okChecks.length / total;
  const availabilityPoints = availabilityRate * 50;

  // check average speed of working responses
  const latencyBasis = okChecks.length > 0 ? okChecks : sample;
  const avgLatencyMs =
    latencyBasis.reduce((acc, c) => acc + (c.responseTimeMs || 0), 0) / latencyBasis.length;
  const threshold = Math.max(100, slowThresholdMs || 1000);
  const upperBound = threshold * 4;
  let latencyFactor = 1;
  if (okChecks.length === 0) {
    latencyFactor = 0;
  } else if (avgLatencyMs >= upperBound) {
    latencyFactor = 0;
  } else if (avgLatencyMs > threshold) {
    latencyFactor = 1 - (avgLatencyMs - threshold) / (upperBound - threshold);
  }
  // multiply by uptime so a failing api does not get full speed points
  const latencyPoints = latencyFactor * availabilityRate * 25;

  // check last 10 results so new errors lower the score faster
  const recentSample = sample.slice(0, Math.min(RECENT_WINDOW_SIZE, total));
  const recentOk = recentSample.filter((c) => c.outcome === 'success' || c.outcome === 'slow').length;
  const recentStabilityPoints = (recentOk / recentSample.length) * 15;

  // take off points for timeouts, 5xx and 4xx errors
  const severeFailures = sample.filter(
    (c) => c.outcome === 'timeout' || (c.outcome === 'failed' && (!c.statusCode || c.statusCode >= 500))
  ).length;
  const mildFailures = sample.filter(
    (c) => c.outcome === 'failed' && c.statusCode && c.statusCode >= 400 && c.statusCode < 500
  ).length;
  const penalty = Math.min(10, (severeFailures * 1.5 + mildFailures * 0.75) / total * 20);
  const errorSeverityPoints = Math.max(0, 10 - penalty);

  const rawScore =
    availabilityPoints + latencyPoints + recentStabilityPoints + errorSeverityPoints;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let status = 'healthy';
  let label = 'Healthy';
  if (score < 70) {
    status = 'unstable';
    label = 'Unstable';
  } else if (score < 90) {
    status = 'watch';
    label = 'Watch';
  }

  return {
    score,
    status,
    label,
    sampleSize: total,
    minRequired: MIN_CHECKS_FOR_SCORE,
    breakdown: {
      availability: { points: Number(availabilityPoints.toFixed(1)), max: 50 },
      latencyHealth: { points: Number(latencyPoints.toFixed(1)), max: 25 },
      recentStability: { points: Number(recentStabilityPoints.toFixed(1)), max: 15 },
      errorSeverity: { points: Number(errorSeverityPoints.toFixed(1)), max: 10 },
    },
    avgLatencyMs: Math.round(avgLatencyMs),
    uptimePercent: Number((availabilityRate * 100).toFixed(2)),
    note: 'EndpointX-defined composite metric (not an industry SLA standard) computed from up to the 50 most recent checks.',
  };
}
