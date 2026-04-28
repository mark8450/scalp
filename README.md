# 📊 Discord Scalping Bot

AI-powered scalping signal generator for Discord using **TwelveData** market data, **7 technical indicators**, and **Groq AI** analysis.

## Features

- **Interactive UX** — Multi-step dropdown flow (pair → timeframe → duration)
- **7 Technical Indicators** — RSI, MACD, EMA, Bollinger Bands, Stochastic, Volume, Support/Resistance
- **AI-Powered Signals** — Groq LLM analyzes indicator confluence for high-confidence signals
- **Rate Limiting** — Per-user cooldowns + API call tracking
- **Channel Lock** — Restrict bot to a specific channel
- **Rich Embeds** — Color-coded signal cards with confidence bars

## Setup

### 1. Discord Developer Portal

1. Go to [discord.com/developers](https://discord.com/developers/applications)
2. Create a new application
3. Go to **Bot** → click **Reset Token** → copy the token
4. Enable **Message Content Intent** (Settings > Bot)
5. Go to **OAuth2** → **URL Generator**
   - Scopes: `bot`, `applications.commands`
   - Permissions: `Send Messages`, `Embed Links`, `Use External Emojis`
6. Copy the URL and invite the bot to your server

### 2. Get API Keys

- **TwelveData:** Sign up at [twelvedata.com](https://twelvedata.com) → copy your API key
- **Groq:** Sign up at [console.groq.com](https://console.groq.com) → create an API key

### 3. Configure

```bash
cp .env.example .env
```

Fill in your `.env`:

```
DISCORD_TOKEN=your_discord_bot_token
CLIENT_ID=your_bot_client_id
GUILD_ID=your_discord_server_id
ALLOWED_CHANNEL_ID=your_channel_id
TWELVEDATA_API_KEY=your_twelvedata_key
GROQ_API_KEY=your_groq_key
```

### 4. Install & Run

```bash
npm install
npm run deploy-commands   # Register slash commands (run once)
npm start                 # Start the bot
```

## Usage

1. Type `/scalping` in the allowed channel
2. Select a trading pair from the dropdown
3. Choose a candle timeframe (1min / 5min / 15min)
4. Choose a trade duration (30s / 1m / 2m / 3m)
5. Wait for the AI analysis and signal

## Hosting on Railway

1. Push code to GitHub
2. Create a new project on [Railway](https://railway.app)
3. Connect your repo
4. Add environment variables in Railway dashboard
5. Set start command: `npm start`
6. Deploy!

> **Note:** Run `npm run deploy-commands` locally first before deploying.

## ⚠️ Disclaimer

This bot is for educational purposes only. Trading carries significant risk. The signals provided are not financial advice.
