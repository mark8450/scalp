const { Client, GatewayIntentBits, Collection } = require('discord.js');
const config = require('./config');
const scalping = require('./commands/scalping');

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

// Register commands
client.commands = new Collection();
client.commands.set(scalping.data.name, scalping);

// Bot ready
client.once('ready', () => {
  console.log(`✅ Bot online as ${client.user.tag}`);
  console.log(`📊 Serving ${config.tradingPairs.length} trading pairs`);
  if (config.allowedChannelId) {
    console.log(`🔒 Locked to channel: ${config.allowedChannelId}`);
  }
});

// Interaction handler
client.on('interactionCreate', async (interaction) => {
  try {
    // Slash command
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (command) await command.execute(interaction);
    }

    // Select menu interaction
    if (interaction.isStringSelectMenu()) {
      const menuIds = ['select_pair', 'select_timeframe', 'select_duration'];
      if (menuIds.includes(interaction.customId)) {
        await scalping.handleSelectMenu(interaction);
      }
    }
  } catch (error) {
    console.error('❌ Interaction error:', error);
    const reply = { content: '❌ An unexpected error occurred.', ephemeral: true };
    try {
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(reply);
      } else {
        await interaction.reply(reply);
      }
    } catch {}
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('🛑 Shutting down...');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('🛑 Shutting down...');
  client.destroy();
  process.exit(0);
});

// Login
client.login(config.token);
