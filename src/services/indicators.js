/**
 * Technical Indicator Calculations
 * All computed locally from raw OHLCV candle data.
 */

// ─── Helpers ──────────────────────────────────────────

function sma(values, period) {
  if (values.length < period) return null;
  const slice = values.slice(values.length - period);
  return slice.reduce((sum, v) => sum + v, 0) / period;
}

function stdDev(values, period) {
  if (values.length < period) return null;
  const slice = values.slice(values.length - period);
  const mean = slice.reduce((s, v) => s + v, 0) / period;
  const variance = slice.reduce((s, v) => s + (v - mean) ** 2, 0) / period;
  return Math.sqrt(variance);
}

// ─── EMA ──────────────────────────────────────────────

/**
 * Calculate full EMA array for a given period
 * @param {number[]} values - closing prices
 * @param {number} period
 * @returns {number[]} - EMA values (length = values.length)
 */
function emaArray(values, period) {
  const k = 2 / (period + 1);
  const ema = [values[0]]; // seed with first value
  for (let i = 1; i < values.length; i++) {
    ema.push(values[i] * k + ema[i - 1] * (1 - k));
  }
  return ema;
}

function calcEMA(closes) {
  const ema9 = emaArray(closes, 9);
  const ema21 = emaArray(closes, 21);
  const ema50 = emaArray(closes, 50);
  return {
    ema9: ema9[ema9.length - 1],
    ema21: ema21[ema21.length - 1],
    ema50: ema50[ema50.length - 1],
  };
}

// ─── RSI (Wilder's Smoothing, period 14) ──────────────

function calcRSI(closes, period = 14) {
  if (closes.length < period + 1) return null;

  let gainSum = 0;
  let lossSum = 0;

  // Initial average gain/loss
  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gainSum += change;
    else lossSum += Math.abs(change);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  // Wilder's smoothing for remaining values
  for (let i = period + 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

// ─── MACD (12, 26, 9) ────────────────────────────────

function calcMACD(closes) {
  const ema12 = emaArray(closes, 12);
  const ema26 = emaArray(closes, 26);

  // MACD line = EMA(12) - EMA(26)
  const macdLine = ema12.map((v, i) => v - ema26[i]);

  // Signal line = EMA(9) of MACD line
  const signalLine = emaArray(macdLine, 9);

  const last = macdLine.length - 1;
  return {
    macdLine: macdLine[last],
    signalLine: signalLine[last],
    histogram: macdLine[last] - signalLine[last],
  };
}

// ─── Bollinger Bands (20, 2) ─────────────────────────

function calcBollingerBands(closes, period = 20, multiplier = 2) {
  const middle = sma(closes, period);
  const sd = stdDev(closes, period);

  if (middle === null || sd === null) {
    return { upper: null, middle: null, lower: null, bandwidth: null };
  }

  const upper = middle + multiplier * sd;
  const lower = middle - multiplier * sd;
  const bandwidth = ((upper - lower) / middle) * 100;

  return { upper, middle, lower, bandwidth };
}

// ─── Stochastic Oscillator (14, 3) ───────────────────

function calcStochastic(candles, kPeriod = 14, dPeriod = 3) {
  if (candles.length < kPeriod + dPeriod - 1) {
    return { k: null, d: null };
  }

  // Calculate %K values for the last dPeriod entries
  const kValues = [];
  for (let i = candles.length - dPeriod; i < candles.length; i++) {
    const slice = candles.slice(i - kPeriod + 1, i + 1);
    const highs = slice.map((c) => c.high);
    const lows = slice.map((c) => c.low);
    const highestHigh = Math.max(...highs);
    const lowestLow = Math.min(...lows);
    const currentClose = candles[i].close;

    const range = highestHigh - lowestLow;
    const k = range === 0 ? 50 : ((currentClose - lowestLow) / range) * 100;
    kValues.push(k);
  }

  // %D = SMA of %K
  const d = kValues.reduce((sum, v) => sum + v, 0) / kValues.length;

  return { k: kValues[kValues.length - 1], d };
}

// ─── Volume Analysis ──────────────────────────────────

function calcVolume(candles) {
  const volumes = candles.map((c) => c.volume);
  const avgVolume = volumes.reduce((s, v) => s + v, 0) / volumes.length;
  const currentVolume = volumes[volumes.length - 1];
  const volumeRatio = avgVolume > 0 ? currentVolume / avgVolume : 0;

  // Trend: compare last 5 average vs previous 5 average
  const recent5 = volumes.slice(-5);
  const prev5 = volumes.slice(-10, -5);
  const recentAvg = recent5.reduce((s, v) => s + v, 0) / recent5.length;
  const prevAvg = prev5.length > 0 ? prev5.reduce((s, v) => s + v, 0) / prev5.length : recentAvg;

  let trend = 'stable';
  if (recentAvg > prevAvg * 1.2) trend = 'increasing';
  else if (recentAvg < prevAvg * 0.8) trend = 'decreasing';

  return { avgVolume, currentVolume, volumeRatio, trend };
}

// ─── Support & Resistance (Pivot Points) ─────────────

function calcSupportResistance(candles) {
  // Use the most recent completed candle (second to last if available)
  const recent = candles.slice(-5);
  const high = Math.max(...recent.map((c) => c.high));
  const low = Math.min(...recent.map((c) => c.low));
  const close = candles[candles.length - 1].close;

  const pivot = (high + low + close) / 3;
  const s1 = 2 * pivot - high;
  const r1 = 2 * pivot - low;
  const s2 = pivot - (high - low);
  const r2 = pivot + (high - low);

  return {
    pivot,
    support: [s1, s2],
    resistance: [r1, r2],
  };
}

// ─── Main Export ──────────────────────────────────────

/**
 * Calculate all 7 technical indicators from candle data
 * @param {Array<{open:number, high:number, low:number, close:number, volume:number}>} candles
 * @returns {Object} All indicator values
 */
function calculateAllIndicators(candles) {
  const closes = candles.map((c) => c.close);

  return {
    rsi: calcRSI(closes),
    macd: calcMACD(closes),
    ema: calcEMA(closes),
    bollingerBands: calcBollingerBands(closes),
    stochastic: calcStochastic(candles),
    volume: calcVolume(candles),
    supportResistance: calcSupportResistance(candles),
    currentPrice: closes[closes.length - 1],
  };
}

module.exports = { calculateAllIndicators };
