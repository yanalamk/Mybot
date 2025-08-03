const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ActionRowBuilder,
  EmbedBuilder,
  Partials,
} = require("discord.js");
const keepAlive = require("./server");
require("dotenv").config();

const ADMIN_ROLE_ID = "1399085166349258946";
const LOG_CHANNEL_ID = "1399085416228847758";
const LOGO_URL =
  "https://cdn.discordapp.com/attachments/1394737566690967646/1395120846745636894/2025-07-16_220942.png";

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

client.once("ready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

client.on("messageCreate", async (message) => {
  if (!message.guild || message.author.bot) return;
  if (!message.member.roles.cache.has(ADMIN_ROLE_ID)) return;

  if (message.content.startsWith("!broadcast")) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId("broadcast_menu")
      .setPlaceholder("📢 Select broadcast type")
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel("Send Sentence")
          .setDescription("Send a written message to all users")
          .setValue("send_sentence")
          .setEmoji("💬"),
        new StringSelectMenuOptionBuilder()
          .setLabel("Send Image")
          .setDescription("Send an image message to all users")
          .setValue("send_image")
          .setEmoji("🖼️")
      );

    const row = new ActionRowBuilder().addComponents(menu);

    await message.reply({
      content:
        "📨 **Broadcast Menu**\nSelect how you want to send your broadcast:",
      components: [row],
    });
  }
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isStringSelectMenu()) return;
  if (interaction.customId !== "broadcast_menu") return;
  if (!interaction.member.roles.cache.has(ADMIN_ROLE_ID)) return;

  if (interaction.values[0] === "send_sentence") {
    await interaction.reply({
      content: "💬 What message do you want to send to everyone?",
      ephemeral: true,
    });

    const collector = interaction.channel.createMessageCollector({
      filter: (m) => m.author.id === interaction.user.id,
      max: 1,
      time: 30000,
    });

    collector.on("collect", async (msg) => {
      const embed = new EmbedBuilder()
        .setColor("#00AEEF")
        .setTitle("📢 New Broadcast from F7N Store")
        .setDescription(`✉️ **${msg.content}**`)
        .setThumbnail(LOGO_URL)
        .setFooter({
          text: `${msg.author.tag}`,
          iconURL: msg.author.displayAvatarURL(),
        })
        .setTimestamp();

      const members = await msg.guild.members.fetch();
      let success = 0,
        failed = 0;

      for (const member of members.values()) {
        if (member.user.bot) continue;
        try {
          await member.send({ embeds: [embed] });
          success++;
        } catch {
          failed++;
        }
      }

      await msg.reply(
        `✅ Successfully sent to **${success}** users. Failed for **${failed}**.`
      );

      const logChannel = await msg.guild.channels.fetch(LOG_CHANNEL_ID);
      if (logChannel?.isTextBased()) {
        const logEmbed = EmbedBuilder.from(embed)
          .setTitle("📝 Broadcast Log")
          .addFields(
            { name: "Type", value: "📝 Text", inline: true },
            { name: "Success", value: `${success}`, inline: true },
            { name: "Failed", value: `${failed}`, inline: true }
          );

        logChannel.send({ embeds: [logEmbed] });
      }
    });
  }

  if (interaction.values[0] === "send_image") {
    await interaction.reply({
      content: "🖼️ Please upload your image.",
      ephemeral: true,
    });

    const collector = interaction.channel.createMessageCollector({
      filter: (m) =>
        m.author.id === interaction.user.id && m.attachments.size > 0,
      max: 1,
      time: 30000,
    });

    collector.on("collect", async (msg) => {
      const image = msg.attachments.first();
      if (!image || !image.contentType.startsWith("image/")) {
        return msg.reply("❌ Invalid image. Please upload a valid image file.");
      }

      const embed = new EmbedBuilder()
        .setColor("#FFA500")
        .setTitle("📢 New Broadcast from F7N Store")
        .setImage(image.url)
        .setThumbnail(LOGO_URL)
        .setFooter({
          text: `${msg.author.tag}`,
          iconURL: msg.author.displayAvatarURL(),
        })
        .setTimestamp();

      const members = await msg.guild.members.fetch();
      let success = 0,
        failed = 0;

      for (const member of members.values()) {
        if (member.user.bot) continue;
        try {
          await member.send({ embeds: [embed] });
          success++;
        } catch {
          failed++;
        }
      }

      await msg.reply(
        `✅ Successfully sent to **${success}** users. Failed for **${failed}**.`
      );

      const logChannel = await msg.guild.channels.fetch(LOG_CHANNEL_ID);
      if (logChannel?.isTextBased()) {
        const logEmbed = EmbedBuilder.from(embed)
          .setTitle("📝 Broadcast Log")
          .addFields(
            { name: "Type", value: "🖼️ Image", inline: true },
            { name: "Success", value: `${success}`, inline: true },
            { name: "Failed", value: `${failed}`, inline: true }
          );

        logChannel.send({ embeds: [logEmbed] });
      }
    });
  }
});

keepAlive;
client.login(process.env.TOKEN);
