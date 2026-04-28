const { EmbedBuilder } = require('discord.js');

function buildLoadingEmbed(pair, timeframe) {
  return new EmbedBuilder()
    .setTitle('⏳ Analyzing Market...')
    .setDescription(`Fetching data and running analysis for **${pair}** on **${timeframe}** timeframe.\n\nCalculating RSI, MACD, EMA, Bollinger Bands, Stochastic, Volume & S/R levels...\n\n*Consulting AI for signal...*`)
    .setColor(0xFFA500)
    .setTimestamp();
}

function buildSignalEmbed(signalData, pair, timeframe, tradeDuration) {
  const isBuy = signalData.signal === 'BUY';
  const isSell = signalData.signal === 'SELL';
  const isNoTrade = signalData.signal === 'NO TRADE';

  let color, emoji, title;
  if (isBuy) { color = 0x00FF7F; emoji = '🟢'; title = '🟢 BUY SIGNAL'; }
  else if (isSell) { color = 0xFF4444; emoji = '🔴'; title = '🔴 SELL SIGNAL'; }
  else { color = 0x808080; emoji = '⚪'; title = '⚪ NO TRADE'; }

  // Confidence bar
  const filled = Math.round(signalData.confidence / 10);
  const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);

  const riskEmoji = { LOW: '🟢', MEDIUM: '🟡', HIGH: '🔴' };

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(color)
    .addFields(
      { name: '💱 Pair', value: `\`${pair}\``, inline: true },
      { name: '⏱️ Timeframe', value: `\`${timeframe}\``, inline: true },
      { name: '⏳ Duration', value: `\`${tradeDuration}\``, inline: true },
      { name: `${emoji} Signal`, value: `**${signalData.signal}**`, inline: true },
      { name: '🎯 Confidence', value: `\`${bar}\` **${signalData.confidence}%**`, inline: true },
      { name: `${riskEmoji[signalData.risk_level] || '⚪'} Risk`, value: `**${signalData.risk_level}**`, inline: true },
      { name: '💰 Entry Price', value: `\`${signalData.entry}\``, inline: true },
      { name: '🕐 Expiry', value: `\`${signalData.expiry}\``, inline: true },
      { name: '\u200b', value: '\u200b', inline: true },
      { name: '📝 Analysis', value: signalData.reason },
    )
    .setFooter({ text: 'Scalping Bot • Not financial advice' })
    .setTimestamp();

  return embed;
}

function buildNoSetupEmbed() {
  return new EmbedBuilder()
    .setTitle('⚪ No Strong Setup Detected')
    .setDescription('The market conditions are not favorable for a high-confidence trade right now.\n\n**Patience is key.** Wait for better confluence before entering a position.')
    .setColor(0x808080)
    .setFooter({ text: 'Scalping Bot • Quality over quantity' })
    .setTimestamp();
}

function buildErrorEmbed(message) {
  return new EmbedBuilder()
    .setTitle('❌ Error')
    .setDescription(message)
    .setColor(0xFF0000)
    .setTimestamp();
}

module.exports = { buildLoadingEmbed, buildSignalEmbed, buildNoSetupEmbed, buildErrorEmbed };
