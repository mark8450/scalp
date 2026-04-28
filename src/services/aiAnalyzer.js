const Groq = require('groq-sdk');
const config = require('../config');

const groq = new Groq({ apiKey: config.groqApiKey });

const SYSTEM_PROMPT = `You are a professional scalping trader with 15+ years of experience. Analyze the provided market data and technical indicators to generate a trading signal.

RULES:
- Only give a signal (BUY or SELL) if you have HIGH confidence (>=75%).
- If the market is unclear, choppy, or indicators conflict, return "NO TRADE".
- Focus on CONFLUENCE: at least 3 indicators must agree before signaling.
- Avoid overtrading. Quality over quantity.
- Consider the specific trade duration when assessing signal validity.
- Base your entry price on the current market price.
- Assess risk level based on volatility, spread, and indicator divergence.

RESPOND ONLY with valid JSON:
{"signal":"BUY"|"SELL"|"NO TRADE","confidence":<0-100>,"reason":"<2-3 sentences>","entry":"<price>","expiry":"<duration>","risk_level":"LOW"|"MEDIUM"|"HIGH"}`;

function round(value, decimals) {
  if (value === null || value === undefined) return null;
  return Number(Math.round(value + 'e' + decimals) + 'e-' + decimals);
}

async function analyzeMarket(pair, timeframe, tradeDuration, candles, indicators) {
  const recentCandles = candles.slice(-5).map((c, i) => ({
    i: i + 1, o: c.open, h: c.high, l: c.low, c: c.close, v: c.volume,
  }));

  const userMessage = JSON.stringify({
    pair, timeframe, tradeDuration,
    currentPrice: indicators.currentPrice,
    recentCandles,
    indicators: {
      rsi: round(indicators.rsi, 2),
      macd: {
        line: round(indicators.macd.macdLine, 6),
        signal: round(indicators.macd.signalLine, 6),
        hist: round(indicators.macd.histogram, 6),
      },
      ema: {
        e9: round(indicators.ema.ema9, 5),
        e21: round(indicators.ema.ema21, 5),
        e50: round(indicators.ema.ema50, 5),
      },
      bb: {
        upper: round(indicators.bollingerBands.upper, 5),
        mid: round(indicators.bollingerBands.middle, 5),
        lower: round(indicators.bollingerBands.lower, 5),
        bw: round(indicators.bollingerBands.bandwidth, 2),
      },
      stoch: {
        k: round(indicators.stochastic.k, 2),
        d: round(indicators.stochastic.d, 2),
      },
      volume: indicators.volume,
      sr: {
        pivot: round(indicators.supportResistance.pivot, 5),
        s: indicators.supportResistance.support.map((v) => round(v, 5)),
        r: indicators.supportResistance.resistance.map((v) => round(v, 5)),
      },
    },
  }, null, 2);

  const chatCompletion = await groq.chat.completions.create({
    model: config.groqModel,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userMessage },
    ],
    temperature: 0.1,
    max_tokens: 500,
    response_format: { type: 'json_object' },
  });

  const raw = chatCompletion.choices[0]?.message?.content;
  if (!raw) throw new Error('Groq returned an empty response.');

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) parsed = JSON.parse(m[0]);
    else throw new Error('Failed to parse Groq JSON response.');
  }

  for (const f of ['signal', 'confidence', 'reason', 'entry', 'expiry', 'risk_level']) {
    if (!(f in parsed)) throw new Error(`Missing field: "${f}"`);
  }

  parsed.signal = parsed.signal.toUpperCase().trim();
  if (!['BUY', 'SELL', 'NO TRADE'].includes(parsed.signal)) parsed.signal = 'NO TRADE';
  parsed.confidence = Math.min(100, Math.max(0, Number(parsed.confidence)));

  return parsed;
}

module.exports = { analyzeMarket };
