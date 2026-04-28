const { StringSelectMenuBuilder, ActionRowBuilder } = require('discord.js');
const config = require('../config');

function buildPairSelect() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('select_pair')
    .setPlaceholder('Choose a trading pair...')
    .addOptions(
      config.tradingPairs.map((p) => ({
        label: p.label,
        value: p.value,
        emoji: p.emoji,
        description: p.description,
      }))
    );

  return new ActionRowBuilder().addComponents(menu);
}

function buildTimeframeSelect() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('select_timeframe')
    .setPlaceholder('Choose a timeframe...')
    .addOptions(
      config.timeframes.map((t) => ({
        label: t.label,
        value: t.value,
        emoji: t.emoji,
        description: t.description,
      }))
    );

  return new ActionRowBuilder().addComponents(menu);
}

function buildDurationSelect() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('select_duration')
    .setPlaceholder('Choose trade duration...')
    .addOptions(
      config.tradeDurations.map((d) => ({
        label: d.label,
        value: d.value,
        emoji: d.emoji,
        description: d.description,
      }))
    );

  return new ActionRowBuilder().addComponents(menu);
}

module.exports = { buildPairSelect, buildTimeframeSelect, buildDurationSelect };
