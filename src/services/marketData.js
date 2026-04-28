const axios = require('axios');
const config = require('../config');

const BASE_URL = 'https://api.twelvedata.com';

// In-memory cache: key → { data, timestamp }
const cache = new Map();

/**
 * Fetch OHLCV candles from TwelveData
 * @param {string} symbol  - e.g. "EUR/USD"
 * @param {string} interval - e.g. "1min", "5min", "15min"
 * @param {number} outputSize - number of candles (default 50)
 * @returns {Promise<Array<{open:number, high:number, low:number, close:number, volume:number, datetime:string}>>}
 */
async function fetchCandles(symbol, interval, outputSize = config.candleOutputSize) {
  const cacheKey = `${symbol}:${interval}`;
  const cached = cache.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < config.cacheTtlMs) {
    return cached.data;
  }

  const params = {
    symbol,
    interval,
    outputsize: outputSize,
    apikey: config.twelveDataApiKey,
    format: 'JSON',
  };

  let response;
  try {
    response = await axios.get(`${BASE_URL}/time_series`, { params, timeout: 10_000 });
  } catch (err) {
    // Retry once on timeout
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      console.warn(`⚠️ TwelveData timeout for ${symbol} ${interval}, retrying...`);
      response = await axios.get(`${BASE_URL}/time_series`, { params, timeout: 15_000 });
    } else {
      throw new Error(`TwelveData API error: ${err.message}`);
    }
  }

  const body = response.data;

  if (body.status === 'error') {
    throw new Error(`TwelveData error: ${body.message || 'Unknown error'}`);
  }

  if (!body.values || !Array.isArray(body.values)) {
    throw new Error('TwelveData returned no candle data.');
  }

  // Parse and normalize candle data (newest first → reverse to oldest first)
  const candles = body.values
    .map((v) => ({
      open: parseFloat(v.open),
      high: parseFloat(v.high),
      low: parseFloat(v.low),
      close: parseFloat(v.close),
      volume: parseInt(v.volume, 10) || 0,
      datetime: v.datetime,
    }))
    .reverse();

  // Cache the result
  cache.set(cacheKey, { data: candles, timestamp: Date.now() });

  return candles;
}

/**
 * Clear expired cache entries (called periodically)
 */
function cleanCache() {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.timestamp > config.cacheTtlMs * 3) {
      cache.delete(key);
    }
  }
}

// Clean cache every 30 seconds
setInterval(cleanCache, 30_000);

module.exports = { fetchCandles };
