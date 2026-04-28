require('dotenv').config();

const config = {
  // Discord
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID,
  allowedChannelId: process.env.ALLOWED_CHANNEL_ID || null,

  // APIs
  twelveDataApiKey: process.env.TWELVEDATA_API_KEY,
  groqApiKey: process.env.GROQ_API_KEY,

  // Groq Model
  groqModel: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',

  // Trading Pairs
  tradingPairs: [
    { label: 'EUR/USD', value: 'EUR/USD', emoji: '💶', description: 'Euro / US Dollar' },
    { label: 'GBP/USD', value: 'GBP/USD', emoji: '💷', description: 'British Pound / US Dollar' },
    { label: 'USD/JPY', value: 'USD/JPY', emoji: '💴', description: 'US Dollar / Japanese Yen' },
    { label: 'AUD/USD', value: 'AUD/USD', emoji: '🦘', description: 'Australian Dollar / US Dollar' },
    { label: 'USD/CAD', value: 'USD/CAD', emoji: '🍁', description: 'US Dollar / Canadian Dollar' },
    { label: 'BTC/USD', value: 'BTC/USD', emoji: '₿', description: 'Bitcoin / US Dollar' },
    { label: 'ETH/USD', value: 'ETH/USD', emoji: '⟠', description: 'Ethereum / US Dollar' },
    { label: 'XRP/USD', value: 'XRP/USD', emoji: '✕', description: 'Ripple / US Dollar' },
  ],

  // Timeframes (candle intervals)
  timeframes: [
    { label: '1 Minute', value: '1min', emoji: '⚡', description: 'Scalping — fastest interval' },
    { label: '5 Minutes', value: '5min', emoji: '🔥', description: 'Quick trades' },
    { label: '15 Minutes', value: '15min', emoji: '📊', description: 'Short swing analysis' },
  ],

  // Trade Durations (signal expiry)
  tradeDurations: [
    { label: '30 Seconds', value: '30s', emoji: '🕐', description: 'Ultra-fast expiry' },
    { label: '1 Minute', value: '1m', emoji: '🕑', description: 'Standard scalp' },
    { label: '2 Minutes', value: '2m', emoji: '🕒', description: 'Extended scalp' },
    { label: '3 Minutes', value: '3m', emoji: '🕓', description: 'Longer hold' },
  ],

  // Rate Limits
  userCooldownMs: 15_000,       // 15 seconds per user
  apiCallsPerMinute: 7,         // TwelveData limit (leave 1 buffer from 8)
  cacheTtlMs: 10_000,           // 10 second cache TTL

  // Candle fetch size
  candleOutputSize: 50,
};

// Validate required env vars
const required = ['token', 'clientId', 'guildId', 'twelveDataApiKey', 'groqApiKey'];
for (const key of required) {
  if (!config[key]) {
    console.error(`❌ Missing required environment variable for "${key}". Check .env file.`);
    process.exit(1);
  }
}

module.exports = config;
