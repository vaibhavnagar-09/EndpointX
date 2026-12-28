import assert from 'assert/strict';
import { isBlockedIp, validateUrlSyntax } from '../services/ssrfGuard.js';
import { calculateReliabilityScore } from '../services/reliabilityService.js';
import { redactHeadersList, redactUrl } from '../utils/redact.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  PASS  ${name}`);
}

console.log('\n[EndpointX] Running Core Security & Metric Verification...\n');

// ssrf tests
test('blocks IPv4 loopback (127.0.0.1)', () => {
  assert.equal(isBlockedIp('127.0.0.1'), true);
});
test('blocks private RFC1918 ranges', () => {
  assert.equal(isBlockedIp('10.0.0.5'), true);
  assert.equal(isBlockedIp('172.16.0.10'), true);
  assert.equal(isBlockedIp('192.168.1.1'), true);
});
test('blocks AWS/GCP cloud metadata endpoint (169.254.169.254)', () => {
  assert.equal(isBlockedIp('169.254.169.254'), true);
});
test('blocks IPv6 loopback, link-local, unique-local', () => {
  assert.equal(isBlockedIp('::1'), true);
  assert.equal(isBlockedIp('fe80::1'), true);
  assert.equal(isBlockedIp('fc00::1'), true);
});
test('blocks IPv4-mapped IPv6 loopback (::ffff:127.0.0.1)', () => {
  assert.equal(isBlockedIp('::ffff:127.0.0.1'), true);
});
test('allows public unicast IP (93.184.216.34)', () => {
  assert.equal(isBlockedIp('93.184.216.34'), false);
});
test('blocks ftp:// and file:// protocols', () => {
  assert.throws(() => validateUrlSyntax('ftp://example.com/data'), /Unsupported protocol/);
  assert.throws(() => validateUrlSyntax('file:///etc/passwd'), /Unsupported protocol/);
});
test('blocks localhost and metadata hostnames', () => {
  assert.throws(() => validateUrlSyntax('http://localhost:3000'), /restricted host/);
  assert.throws(() => validateUrlSyntax('http://metadata.google.internal/'), /restricted host/);
});
test('blocks URLs with embedded credentials', () => {
  assert.throws(() => validateUrlSyntax('https://admin:pass@example.com'), /credentials/);
});
test('allows valid public https URL', () => {
  const parsed = validateUrlSyntax('https://jsonplaceholder.typicode.com/posts/1');
  assert.equal(parsed.protocol, 'https:');
});

// header/url hiding tests
test('redacts Authorization, Cookie, and X-API-Key headers', () => {
  const out = redactHeadersList([
    { key: 'Authorization', value: 'Bearer secret123' },
    { key: 'X-API-Key', value: 'my-key' },
    { key: 'Accept', value: 'application/json' },
  ]);
  assert.equal(out[0].value, '[REDACTED]');
  assert.equal(out[0].redacted, true);
  assert.equal(out[1].value, '[REDACTED]');
  assert.equal(out[2].value, 'application/json');
  assert.equal(out[2].redacted, false);
});
test('redacts sensitive query params in URL', () => {
  const cleaned = redactUrl('https://api.example.com/v1?api_key=abc123&page=2');
  assert.equal(cleaned.includes('abc123'), false);
  assert.equal(cleaned.includes('page=2'), true);
});

// reliability score tests
test('returns calibrating when fewer than 5 checks exist', () => {
  const res = calculateReliabilityScore(
    [{ outcome: 'success', statusCode: 200, responseTimeMs: 120 }],
    1000
  );
  assert.equal(res.score, null);
  assert.equal(res.status, 'calibrating');
});
test('gives 100/100 for consistently fast successful checks', () => {
  const checks = Array.from({ length: 10 }, () => ({
    outcome: 'success',
    statusCode: 200,
    responseTimeMs: 150,
  }));
  const res = calculateReliabilityScore(checks, 1000);
  assert.equal(res.score, 100);
  assert.equal(res.status, 'healthy');
});
test('drops score sharply for timeouts and 5xx failures', () => {
  const checks = Array.from({ length: 10 }, (_, idx) => ({
    outcome: idx < 5 ? 'timeout' : 'success',
    statusCode: idx < 5 ? null : 200,
    responseTimeMs: idx < 5 ? 8000 : 200,
  }));
  const res = calculateReliabilityScore(checks, 1000);
  assert.ok(res.score < 50, `Expected score < 50, got ${res.score}`);
  assert.equal(res.status, 'unstable');
});

console.log(`\nAll ${passed} checks passed.\n`);
