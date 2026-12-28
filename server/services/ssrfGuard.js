import dns from 'dns/promises';
import http from 'http';
import https from 'https';
import ipaddr from 'ipaddr.js';
import { ApiError } from '../utils/ApiError.js';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
  'instance-data',
]);

const BLOCKED_IPV4_RANGES = new Set([
  'unspecified',
  'broadcast',
  'multicast',
  'linkLocal',
  'loopback',
  'private',
  'carrierGradeNat',
  'reserved',
]);

const BLOCKED_IPV6_RANGES = new Set([
  'unspecified',
  'loopback',
  'linkLocal',
  'uniqueLocal',
  'multicast',
  'reserved',
  'discard',
  'benchmarking',
  'orchid',
  'orchid2',
  'deprecated',
]);

// check if an ip is private, localhost or reserved
export function isBlockedIp(ipString) {
  if (!ipString || typeof ipString !== 'string') return true;

  // remove ipv6 zone part if present
  const cleanIp = ipString.split('%')[0].replace(/^\[|\]$/g, '');

  let parsed;
  try {
    parsed = ipaddr.parse(cleanIp);
  } catch {
    return true; // block if ip cannot be parsed
  }

  // check ipv4 inside ipv6 format like ::ffff:127.0.0.1
  if (parsed.kind() === 'ipv6' && parsed.isIPv4MappedAddress()) {
    const v4 = parsed.toIPv4Address();
    const v4Range = v4.range();
    return v4Range !== 'unicast' || BLOCKED_IPV4_RANGES.has(v4Range);
  }

  if (parsed.kind() === 'ipv4') {
    // block cloud metadata ips
    const str = parsed.toString();
    if (str === '169.254.169.254' || str === '169.254.170.2' || str === '100.100.100.200') {
      return true;
    }
    const range = parsed.range();
    return range !== 'unicast' || BLOCKED_IPV4_RANGES.has(range);
  }

  if (parsed.kind() === 'ipv6') {
    const range = parsed.range();
    return range !== 'unicast' || BLOCKED_IPV6_RANGES.has(range);
  }

  return true;
}

// check url format and block unsafe hosts
export function validateUrlSyntax(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new ApiError(400, 'Target URL is required.', 'INVALID_URL');
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    throw new ApiError(400, 'URL exceeds maximum length of 2048 characters.', 'INVALID_URL');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiError(
      400,
      'Invalid URL format. Include http:// or https://',
      'INVALID_URL'
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ApiError(
      400,
      `Unsupported protocol "${parsed.protocol}". Only http:// and https:// are allowed.`,
      'UNSUPPORTED_PROTOCOL'
    );
  }

  if (parsed.username || parsed.password) {
    throw new ApiError(
      400,
      'URLs with embedded credentials are not allowed.',
      'INVALID_URL'
    );
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname) {
    throw new ApiError(400, 'URL must include a valid hostname.', 'INVALID_URL');
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.local')
  ) {
    throw new ApiError(
      403,
      `Access to restricted host "${hostname}" is blocked for security reasons.`,
      'SSRF_BLOCKED'
    );
  }

  // check raw ip urls like http://127.0.0.1
  if (ipaddr.isValid(hostname)) {
    if (isBlockedIp(hostname)) {
      throw new ApiError(
        403,
        'Access to loopback, private, link-local, or reserved IP addresses is blocked.',
        'SSRF_BLOCKED'
      );
    }
  }

  return parsed;
}

// look up hostname ip and make sure it is public
export async function resolveAndValidateHost(hostname) {
  const cleanHost = hostname.replace(/^\[|\]$/g, '');

  if (ipaddr.isValid(cleanHost)) {
    if (isBlockedIp(cleanHost)) {
      throw new ApiError(
        403,
        'Access to loopback, private, link-local, or reserved IP addresses is blocked.',
        'SSRF_BLOCKED'
      );
    }
    const family = ipaddr.parse(cleanHost).kind() === 'ipv6' ? 6 : 4;
    return { address: cleanHost, family };
  }

  let records;
  try {
    records = await dns.lookup(cleanHost, { all: true, verbatim: true });
  } catch (err) {
    const code = err?.code === 'ENOTFOUND' ? 'DNS_ERROR' : 'DNS_LOOKUP_FAILED';
    throw new ApiError(
      400,
      `Could not resolve hostname "${cleanHost}".`,
      code
    );
  }

  if (!records || records.length === 0) {
    throw new ApiError(400, `Hostname "${cleanHost}" did not resolve to any IP.`, 'DNS_ERROR');
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new ApiError(
        403,
        `Hostname "${cleanHost}" resolved to a restricted IP address and was blocked.`,
        'SSRF_BLOCKED'
      );
    }
  }

  return records[0];
}

// use the same ip we already checked so dns cannot change mid-request
export function createPinnedAgent(protocol, pinnedRecord) {
  const safeLookup = (_hostname, options, callback) => {
    // support both callback styles
    const cb = typeof options === 'function' ? options : callback;
    const wantAll = typeof options === 'object' && options !== null && options.all;
    if (wantAll) {
      return cb(null, [{ address: pinnedRecord.address, family: pinnedRecord.family }]);
    }
    return cb(null, pinnedRecord.address, pinnedRecord.family);
  };

  if (protocol === 'https:') {
    return new https.Agent({ keepAlive: false, lookup: safeLookup });
  }
  return new http.Agent({ keepAlive: false, lookup: safeLookup });
}

// validate url and its ip address
export async function validateOutboundUrl(rawUrl) {
  const parsed = validateUrlSyntax(rawUrl);
  const pinnedRecord = await resolveAndValidateHost(parsed.hostname);
  return { parsedUrl: parsed, pinnedRecord };
}
