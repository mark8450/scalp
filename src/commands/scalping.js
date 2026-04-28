const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { buildPairSelect, buildTimeframeSelect, buildDurationSelect } = require('../utils/components');
const { buildLoadingEmbed, buildSignalEmbed, buildNoSetupEmbed, buildErrorEmbed } = require('../utils/embeds');
const { fetchCandles } = require('../services/marketData');
const { calculateAllIndicators } = require('../services/indicators');
const { analyzeMarket } = require('../services/aiAnalyzer');
const { checkUserCooldown, setUserCooldown, canMakeApiCall, recordApiCall } = require('../utils/rateLimit');
const config = require('../config');

// Track user multi-step state: userId → { pair, timeframe, expiresAt }
const userSessions = new Map();

// Clean expired sessions every 30s
setInterval(() => {
  const now = Date.now();
  for (const [uid, session] of userSessions) {
    if (now > session.expiresAt) userSessions.delete(uid);
  }
}, 30_000);

const data = new SlashCommandBuilder()
  .setName('scalping')
  .setDescription('Get AI-powered scalping signals with technical analysis');

async function execute(interaction) {
  // Channel lock
  if (config.allowedChannelId && interaction.channelId !== config.allowedChannelId) {
    return interaction.reply({
      embeds: [buildErrorEmbed(`This command can only be used in <#${config.allowedChannelId}>`)],
      ephemeral: true,
    });
  }

  // Cooldown check
  const cooldownMs = checkUserCooldown(interaction.user.id);
  if (cooldownMs) {
    const secs = Math.ceil(cooldownMs / 1000);
    return interaction.reply({
      embeds: [buildErrorEmbed(`Please wait **${secs}s** before using this command again.`)],
      ephemeral: true,
    });
  }

  // Step 1 — Show pair selection
  const embed = new EmbedBuilder()
    .setTitle('📊 Scalping Signal Generator')
    .setDescription('Select a trading pair to analyze:')
    .setColor(0x5865F2)
    .setTimestamp();

  const row = buildPairSelect();
  await interaction.reply({ embeds: [embed], components: [row], ephemeral: false });
}

async function handleSelectMenu(interaction) {
  const userId = interaction.user.id;

  // Channel lock
  if (config.allowedChannelId && interaction.channelId !== config.allowedChannelId) return;

  if (interaction.customId === 'select_pair') {
    const pair = interaction.values[0];
    userSessions.set(userId, { pair, expiresAt: Date.now() + 60_000 });

    const embed = new EmbedBuilder()
      .setTitle('⏱️ Select Timeframe')
      .setDescription(`Pair: **${pair}**\n\nChoose the candle timeframe:`)
      .setColor(0x5865F2)
      .setTimestamp();

    await interaction.update({ embeds: [embed], components: [buildTimeframeSelect()] });
  }

  else if (interaction.customId === 'select_timeframe') {
    const session = userSessions.get(userId);
    if (!session) {
      return interaction.update({
        embeds: [buildErrorEmbed('Session expired. Please run `/scalping` again.')],
        components: [],
      });
    }

    session.timeframe = interaction.values[0];
    session.expiresAt = Date.now() + 60_000;

    const embed = new EmbedBuilder()
      .setTitle('⏳ Select Trade Duration')
      .setDescription(`Pair: **${session.pair}** | Timeframe: **${session.timeframe}**\n\nChoose the trade duration (expiry):`)
      .setColor(0x5865F2)
      .setTimestamp();

    await interaction.update({ embeds: [embed], components: [buildDurationSelect()] });
  }

  else if (interaction.customId === 'select_duration') {
    const session = userSessions.get(userId);
    if (!session || !session.timeframe) {
      return interaction.update({
        embeds: [buildErrorEmbed('Session expired. Please run `/scalping` again.')],
        components: [],
      });
    }

    const tradeDuration = interaction.values[0];
    const { pair, timeframe } = session;

    // Set cooldown and clean session
    setUserCooldown(userId);
    userSessions.delete(userId);

    // Show loading
    await interaction.update({
      embeds: [buildLoadingEmbed(pair, timeframe)],
      components: [],
    });

    try {
      // Rate limit check
      if (!canMakeApiCall()) {
        return interaction.editReply({
          embeds: [buildErrorEmbed('API rate limit reached. Please try again in a minute.')],
        });
      }

      // Fetch candles
      recordApiCall();
      const candles = await fetchCandles(pair, timeframe);

      if (!candles || candles.length < 30) {
        return interaction.editReply({
          embeds: [buildErrorEmbed('Not enough market data available. Try a different pair or timeframe.')],
        });
      }

      // Calculate indicators
      const indicators = calculateAllIndicators(candles);

      // AI analysis
      const signal = await analyzeMarket(pair, timeframe, tradeDuration, candles, indicators);

      // Filter: only show signals with >= 65% confidence
      if (signal.signal === 'NO TRADE' || signal.confidence < 65) {
        return interaction.editReply({ embeds: [buildNoSetupEmbed()] });
      }

      // Build and send signal embed
      const signalEmbed = buildSignalEmbed(signal, pair, timeframe, tradeDuration);
      await interaction.editReply({ embeds: [signalEmbed] });

    } catch (error) {
      console.error('❌ Analysis error:', error.message);
      await interaction.editReply({
        embeds: [buildErrorEmbed(`Analysis failed: ${error.message}`)],
      }).catch(() => {});
    }
  }
}

module.exports = { data, execute, handleSelectMenu };
