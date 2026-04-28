const config = require('../config');

// Per-user cooldown tracking: userId → lastUsedTimestamp
const userCooldowns = new Map();

// TwelveData API call tracking
const apiCallLog = []; // timestamps of recent API calls

/**
 * Check if a user is on cooldown
 * @returns {number|null} Remaining ms if on cooldown, null if OK
 */
function checkUserCooldown(userId) {
  const last = userCooldowns.get(userId);
  if (!last) return null;
  const elapsed = Date.now() - last;
  if (elapsed < config.userCooldownMs) {
    return config.userCooldownMs - elapsed;
  }
  return null;
}

/**
 * Record that a user just used the command
 */
function setUserCooldown(userId) {
  userCooldowns.set(userId, Date.now());
}

/**
 * Check if we can make a TwelveData API call
 * @returns {boolean} true if allowed
 */
function canMakeApiCall() {
  const oneMinuteAgo = Date.now() - 60_000;
  // Purge old entries
  while (apiCallLog.length > 0 && apiCallLog[0] < oneMinuteAgo) {
    apiCallLog.shift();
  }
  return apiCallLog.length < config.apiCallsPerMinute;
}

/**
 * Record an API call
 */
function recordApiCall() {
  apiCallLog.push(Date.now());
}

module.exports = { checkUserCooldown, setUserCooldown, canMakeApiCall, recordApiCall };
