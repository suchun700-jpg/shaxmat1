const TelegramBot = require("node-telegram-bot-api");

const TOKEN = "8784025511:AAGrnWmDiMTTuyJpnXUP1ib56ioYNbS5BZQ";

const bot = new TelegramBot(TOKEN, { polling: true });

// ═══════════════════════════════════════════════════════════════
// MA'LUMOTLAR
// ═══════════════════════════════════════════════════════════════
let groupSettings = {};
let adminState = {};

// ═══════════════════════════════════════════════════════════════
// DEFAULT SOZLAMALAR
// ═══════════════════════════════════════════════════════════════
function getSettings(chatId) {
  if (!groupSettings[chatId]) {
    groupSettings[chatId] = {
      badWords: [
        "ahmoq", "tentak", "eshak", "hayvon", "nodon",
        "ovsar", "yaramas", "iflos", "murdor", "pismiq",
        "besharm", "benomus", "lanati",
        "блять", "бляд", "сука", "хуй", "пизд", "ёбан",
        "мудак", "идиот", "дурак", "урод", "ублюдок",
        "залупа", "шлюха", "гандон", "чмо", "лох", "тварь",
        "fuck", "shit", "bitch", "asshole", "dick", "bastard", "cunt",
      ],
      allowPhoto: true,
      allowVideo: true,
      allowVoice: true,
      allowSticker: true,
      welcomeEnabled: true,
      badWordsEnabled: true,
      adEnabled: true,
    };
  }
  return groupSettings[chatId];
}

// ═══════════════════════════════════════════════════════════════
// YORDAMCHI FUNKSIYALAR
// ═══════════════════════════════════════════════════════════════
function containsBadWord(text, settings) {
  if (!text || !settings.badWordsEnabled) return false;
  const lower = text.toLowerCase();
  return settings.badWords.some(word => lower.includes(word.toLowerCase()));
}

const AD_PATTERNS = [
  /t\.me\/[a-zA-Z0-9_]+/gi,
  /telegram\.me\/[a-zA-Z0-9_]+/gi,
  /https?:\/\/[^\s]+/gi,
  /www\.[^\s]+/gi,
  /подписывайтесь|подпишитесь/gi,
  /obuna bo'ling|kanaliga o'ting|guruhiga qo'shiling/gi,
  /subscribe|join our|buy now|скидка|акция/gi,
];

function containsAd(text, msg, settings) {
  if (!settings.adEnabled) return false;
  if (msg.forward_from_chat) return true;
  if (!text) return false;
  return AD_PATTERNS.some(p => { p.lastIndex = 0; return p.test(text); });
}

function getMention(user) {
  if (user.username) return `@${user.username}`;
  return `[${user.first_name}](tg://user?id=${user.id})`;
}

async function isGroupAdmin(chatId, userId) {
  try {
    const member = await bot.getChatMember(chatId, userId);
    return ["administrator", "creator"].includes(member.status);
  } catch {
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════
// KLAVIATURALAR
// ═══════════════════════════════════════════════════════════════

// Asosiy start klaviatura (shaxsiy chat)
function startKeyboard() {
  return {
    inline_keyboard: [
      [
        { text: "➕ Guruhga qo'shish", url: "https://t.me/QoravulModBot?startgroup=true" },
      ],
      [
        { text: "⚙️ Sozlamalar haqida", callback_data: "help_settings" },
        { text: "📋 Buyruqlar",         callback_data: "help_commands" },
      ],
      [
        { text: "ℹ️ Bot haqida",        callback_data: "help_about" },
      ],
    ],
  };
}

// Admin sozlamalar paneli
function adminPanel(chatId) {
  const s = getSettings(chatId);
  return {
    inline_keyboard: [
      [
        { text: `${s.badWordsEnabled ? "✅" : "❌"} So'kinish filtri`, callback_data: `toggle|||${chatId}|||badWordsEnabled` },
        { text: `${s.adEnabled ? "✅" : "❌"} Reklama filtri`,         callback_data: `toggle|||${chatId}|||adEnabled` },
      ],
      [
        { text: `${s.allowPhoto ? "✅" : "❌"} Rasm`,     callback_data: `toggle|||${chatId}|||allowPhoto` },
        { text: `${s.allowVideo ? "✅" : "❌"} Video`,    callback_data: `toggle|||${chatId}|||allowVideo` },
      ],
      [
        { text: `${s.allowVoice ? "✅" : "❌"} Ovozli xabar`, callback_data: `toggle|||${chatId}|||allowVoice` },
        { text: `${s.allowSticker ? "✅" : "❌"} Stiker`,      callback_data: `toggle|||${chatId}|||allowSticker` },
      ],
      [
        { text: `${s.welcomeEnabled ? "✅" : "❌"} Xush kelibsiz xabari`, callback_data: `toggle|||${chatId}|||welcomeEnabled` },
      ],
      [
        { text: "➕ So'z qo'shish",    callback_data: `addword|||${chatId}` },
        { text: "📋 So'zlar ro'yxati", callback_data: `wordlist|||${chatId}` },
      ],
      [
        { text: "❌ Yopish", callback_data: "close_panel" },
      ],
    ],
  };
}

// ═══════════════════════════════════════════════════════════════
// /start — INLINE TUGMALAR BILAN
// ═══════════════════════════════════════════════════════════════
bot.onText(/\/start/, (msg) => {
  if (msg.chat.type !== "private") return;
  const name = msg.from.first_name || "Foydalanuvchi";

  bot.sendMessage(
    msg.chat.id,
    `🛡 *Qoravul Bot*\n\n` +
    `Salom, *${name}!*\n\n` +
    `Men guruh va kanallar uchun avtomatik moderatorman!\n\n` +
    `🔹 So'kinish va haqoratlarni o'chiraman\n` +
    `🔹 Reklama va linklarni o'chiraman\n` +
    `🔹 Rasm, video, ovoz, stiker cheklash\n` +
    `🔹 Yangi a'zolarni ismi bilan salomlashaman\n` +
    `🔹 Admin sozlamalari paneli mavjud\n\n` +
    `👇 Quyidagi tugmalardan foydalaning:`,
    { parse_mode: "Markdown", reply_markup: startKeyboard() }
  );
});

// ═══════════════════════════════════════════════════════════════
// /sozlamalar — GURUHDA ADMIN PANEL
// ═══════════════════════════════════════════════════════════════
bot.onText(/\/sozlamalar/, async (msg) => {
  if (msg.chat.type === "private") {
    return bot.sendMessage(
      msg.chat.id,
      "⚠️ Bu buyruq faqat guruh yoki kanalda ishlaydi!\n\nAvval botni guruhga qo'shing va admin qiling.",
      { reply_markup: startKeyboard() }
    );
  }

  const chatId = msg.chat.id;
  const userId = msg.from.id;

  if (!(await isGroupAdmin(chatId, userId))) {
    const w = await bot.sendMessage(chatId, "❌ Faqat adminlar sozlamalarni o'zgartira oladi!");
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 5000);
    return;
  }

  bot.sendMessage(
    chatId,
    `⚙️ *Qoravul Bot — Sozlamalar*\n\n` +
    `✅ — yoqilgan | ❌ — o'chirilgan\n\n` +
    `Tugmalarni bosib yoqing yoki o'chiring:`,
    { parse_mode: "Markdown", reply_markup: adminPanel(chatId) }
  );
});

// ═══════════════════════════════════════════════════════════════
// CALLBACK QUERY
// ═══════════════════════════════════════════════════════════════
bot.on("callback_query", async (query) => {
  const userId  = query.from.id;
  const chatId  = query.message.chat.id;
  const msgId   = query.message.message_id;
  const data    = query.data;
  await bot.answerCallbackQuery(query.id).catch(() => {});

  // ── Yopish ──────────────────────────────────────────────
  if (data === "close_panel") {
    return bot.deleteMessage(chatId, msgId).catch(() => {});
  }

  // ── Yordam: sozlamalar haqida ────────────────────────────
  if (data === "help_settings") {
    return bot.editMessageText(
      `⚙️ *Sozlamalar haqida*\n\n` +
      `Guruhga qo'shgach, guruhda /sozlamalar buyrug'ini yuboring.\n\n` +
      `U yerda quyidagilarni boshqarasiz:\n\n` +
      `• ✅/❌ So'kinish filtri\n` +
      `• ✅/❌ Reklama filtri\n` +
      `• ✅/❌ Rasm ruxsati\n` +
      `• ✅/❌ Video ruxsati\n` +
      `• ✅/❌ Ovozli xabar ruxsati\n` +
      `• ✅/❌ Stiker ruxsati\n` +
      `• ✅/❌ Xush kelibsiz xabari\n` +
      `• ➕ O'z so'kinish so'zlaringizni qo'shing`,
      {
        chat_id: chatId, message_id: msgId, parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[{ text: "⬅️ Orqaga", callback_data: "back_start" }]],
        },
      }
    ).catch(() => {});
  }

  // ── Yordam: buyruqlar ────────────────────────────────────
  if (data === "help_commands") {
    return bot.editMessageText(
      `📋 *Buyruqlar ro'yxati*\n\n` +
      `*Shaxsiy chatda:*\n` +
      `/start — Botni ishga tushirish\n\n` +
      `*Guruhda (faqat adminlar):*\n` +
      `/sozlamalar — Sozlamalar panelini ochish\n` +
      `/qoravul — Bot holati\n\n` +
      `*So'z qo'shish jarayonida:*\n` +
      `/tugat — So'z qo'shishni yakunlash`,
      {
        chat_id: chatId, message_id: msgId, parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[{ text: "⬅️ Orqaga", callback_data: "back_start" }]],
        },
      }
    ).catch(() => {});
  }

  // ── Yordam: bot haqida ───────────────────────────────────
  if (data === "help_about") {
    return bot.editMessageText(
      `ℹ️ *Qoravul Bot haqida*\n\n` +
      `🛡 Qoravul — guruh moderator boti\n\n` +
      `*Versiya:* 1.0\n` +
      `*Til:* O'zbek / Русский / English\n\n` +
      `*Kerakli huquqlar:*\n` +
      `• Xabarlarni o'chirish\n` +
      `• A'zolarni cheklash\n\n` +
      `Bot ishlashi uchun guruhda uni *admin* qilib tayinlang!`,
      {
        chat_id: chatId, message_id: msgId, parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [[{ text: "⬅️ Orqaga", callback_data: "back_start" }]],
        },
      }
    ).catch(() => {});
  }

  // ── Orqaga: start sahifasi ───────────────────────────────
  if (data === "back_start") {
    const name = query.from.first_name || "Foydalanuvchi";
    return bot.editMessageText(
      `🛡 *Qoravul Bot*\n\n` +
      `Salom, *${name}!*\n\n` +
      `Men guruh va kanallar uchun avtomatik moderatorman!\n\n` +
      `🔹 So'kinish va haqoratlarni o'chiraman\n` +
      `🔹 Reklama va linklarni o'chiraman\n` +
      `🔹 Rasm, video, ovoz, stiker cheklash\n` +
      `🔹 Yangi a'zolarni ismi bilan salomlashaman\n` +
      `🔹 Admin sozlamalari paneli mavjud\n\n` +
      `👇 Quyidagi tugmalardan foydalaning:`,
      {
        chat_id: chatId, message_id: msgId, parse_mode: "Markdown",
        reply_markup: startKeyboard(),
      }
    ).catch(() => {});
  }

  // ── Toggle sozlama ───────────────────────────────────────
  if (data.startsWith("toggle|||")) {
    const parts   = data.split("|||");
    const gChatId = parseInt(parts[1]);
    const key     = parts[2];

    if (!(await isGroupAdmin(gChatId, userId))) {
      return bot.answerCallbackQuery(query.id, { text: "❌ Faqat adminlar!", show_alert: true });
    }

    const s = getSettings(gChatId);
    s[key] = !s[key];

    const labels = {
      badWordsEnabled: "So'kinish filtri",
      adEnabled:       "Reklama filtri",
      allowPhoto:      "Rasm",
      allowVideo:      "Video",
      allowVoice:      "Ovozli xabar",
      allowSticker:    "Stiker",
      welcomeEnabled:  "Xush kelibsiz",
    };

    await bot.answerCallbackQuery(query.id, {
      text: `${labels[key]}: ${s[key] ? "✅ Yoqildi" : "❌ O'chirildi"}`,
    }).catch(() => {});

    return bot.editMessageReplyMarkup(adminPanel(gChatId), {
      chat_id: chatId, message_id: msgId,
    }).catch(() => {});
  }

  // ── So'z qo'shish ────────────────────────────────────────
  if (data.startsWith("addword|||")) {
    const gChatId = parseInt(data.split("|||")[1]);
    if (!(await isGroupAdmin(gChatId, userId))) {
      return bot.answerCallbackQuery(query.id, { text: "❌ Faqat adminlar!", show_alert: true });
    }

    adminState[userId] = { step: "adding_words", chatId: gChatId };

    bot.sendMessage(
      userId,
      `✏️ *So'kinish so'zlarini qo'shing*\n\n` +
      `Har bir so'zni alohida qatorga yozing:\n\n` +
      `\`\`\`\nahmoq\neshak\nyaramas\n\`\`\`\n\n` +
      `Tugash uchun: /tugat`,
      { parse_mode: "Markdown" }
    );
    return;
  }

  // ── So'zlar ro'yxati ─────────────────────────────────────
  if (data.startsWith("wordlist|||")) {
    const gChatId = parseInt(data.split("|||")[1]);
    if (!(await isGroupAdmin(gChatId, userId))) {
      return bot.answerCallbackQuery(query.id, { text: "❌ Faqat adminlar!", show_alert: true });
    }

    const s    = getSettings(gChatId);
    const list = s.badWords.join(", ");
    bot.sendMessage(
      userId,
      `📋 *Taqiqlangan so'zlar:*\n\n\`${list}\`\n\nJami: *${s.badWords.length}* ta`,
      { parse_mode: "Markdown" }
    );
    return;
  }
});

// ═══════════════════════════════════════════════════════════════
// SHAXSIY CHATDA SO'Z QO'SHISH
// ═══════════════════════════════════════════════════════════════
bot.on("message", async (msg) => {
  if (msg.chat.type !== "private") return;
  const userId = msg.from.id;
  const text   = msg.text || "";

  if (text === "/tugat") {
    delete adminState[userId];
    return bot.sendMessage(userId, "✅ So'z qo'shish yakunlandi!", { reply_markup: startKeyboard() });
  }

  if (text.startsWith("/start")) return;

  if (adminState[userId]?.step === "adding_words" && text && !text.startsWith("/")) {
    const gChatId  = adminState[userId].chatId;
    const s        = getSettings(gChatId);
    const words    = text.split("\n").map(w => w.trim().toLowerCase()).filter(w => w.length > 0);
    const newWords = words.filter(w => !s.badWords.includes(w));
    newWords.forEach(w => s.badWords.push(w));

    return bot.sendMessage(
      userId,
      `✅ *${newWords.length} ta yangi so'z qo'shildi!*\n\n` +
      `Qo'shilganlar: \`${newWords.join(", ")}\`\n\n` +
      `Davom eting yoki /tugat`,
      { parse_mode: "Markdown" }
    );
  }
});

// ═══════════════════════════════════════════════════════════════
// YANGI A'ZO — XUSH KELIBSIZ
// ═══════════════════════════════════════════════════════════════
bot.on("new_chat_members", async (msg) => {
  const chatId = msg.chat.id;
  const s = getSettings(chatId);
  if (!s.welcomeEnabled) return;

  for (const member of msg.new_chat_members) {
    if (member.is_bot) continue;
    const mention = getMention(member);
    bot.sendMessage(
      chatId,
      `👋 *Xush kelibsiz, ${mention}!*\n\n` +
      `🏠 *${msg.chat.title}* guruhiga xush kelibsiz!\n\n` +
      `📌 Guruh qoidalari:\n` +
      `• So'kinish va haqorat taqiqlangan ❌\n` +
      `• Reklama va linklar taqiqlangan ❌\n\n` +
      `Qoidaga amal qiling! 😊`,
      { parse_mode: "Markdown" }
    );
  }
});

// ═══════════════════════════════════════════════════════════════
// /qoravul — guruhda bot holati
// ═══════════════════════════════════════════════════════════════
bot.onText(/\/qoravul/, async (msg) => {
  if (msg.chat.type === "private") return;
  const s = getSettings(msg.chat.id);
  bot.sendMessage(
    msg.chat.id,
    `🛡 *Qoravul Bot — Holat*\n\n` +
    `${s.badWordsEnabled ? "✅" : "❌"} So'kinish filtri\n` +
    `${s.adEnabled ? "✅" : "❌"} Reklama filtri\n` +
    `${s.allowPhoto ? "✅" : "❌"} Rasm ruxsati\n` +
    `${s.allowVideo ? "✅" : "❌"} Video ruxsati\n` +
    `${s.allowVoice ? "✅" : "❌"} Ovozli xabar ruxsati\n` +
    `${s.allowSticker ? "✅" : "❌"} Stiker ruxsati\n` +
    `${s.welcomeEnabled ? "✅" : "❌"} Xush kelibsiz xabari`,
    { parse_mode: "Markdown" }
  );
});

// ═══════════════════════════════════════════════════════════════
// XABARLARNI TEKSHIRISH (GURUHDA)
// ═══════════════════════════════════════════════════════════════
bot.on("message", async (msg) => {
  if (msg.chat.type === "private") return;
  if (!msg.from) return;

  const chatId  = msg.chat.id;
  const userId  = msg.from.id;
  const text    = msg.text || msg.caption || "";
  const s       = getSettings(chatId);
  const mention = getMention(msg.from);

  if (await isGroupAdmin(chatId, userId)) return;

  // ── Rasm ──────────────────────────────────────────────
  if (msg.photo && !s.allowPhoto) {
    try { await bot.deleteMessage(chatId, msg.message_id); } catch {}
    const w = await bot.sendMessage(chatId, `⚠️ ${mention}, bu guruhda rasm yuborish taqiqlangan!`, { parse_mode: "Markdown" });
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 8000);
    return;
  }

  // ── Video ─────────────────────────────────────────────
  if ((msg.video || msg.animation) && !s.allowVideo) {
    try { await bot.deleteMessage(chatId, msg.message_id); } catch {}
    const w = await bot.sendMessage(chatId, `⚠️ ${mention}, bu guruhda video yuborish taqiqlangan!`, { parse_mode: "Markdown" });
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 8000);
    return;
  }

  // ── Ovozli xabar ──────────────────────────────────────
  if ((msg.voice || msg.audio) && !s.allowVoice) {
    try { await bot.deleteMessage(chatId, msg.message_id); } catch {}
    const w = await bot.sendMessage(chatId, `⚠️ ${mention}, bu guruhda ovozli xabar yuborish taqiqlangan!`, { parse_mode: "Markdown" });
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 8000);
    return;
  }

  // ── Stiker ────────────────────────────────────────────
  if (msg.sticker && !s.allowSticker) {
    try { await bot.deleteMessage(chatId, msg.message_id); } catch {}
    const w = await bot.sendMessage(chatId, `⚠️ ${mention}, bu guruhda stiker yuborish taqiqlangan!`, { parse_mode: "Markdown" });
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 8000);
    return;
  }

  // ── So'kinish ─────────────────────────────────────────
  if (containsBadWord(text, s)) {
    try { await bot.deleteMessage(chatId, msg.message_id); } catch {}
    const w = await bot.sendMessage(
      chatId,
      `⚠️ ${mention}, so'kinish va haqorat so'zlari taqiqlangan!\n\n❗ Qayta qilsangiz guruhdan chiqarilasiz!`,
      { parse_mode: "Markdown" }
    );
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 10000);
    return;
  }

  // ── Reklama ───────────────────────────────────────────
  if (containsAd(text, msg, s)) {
    try { await bot.deleteMessage(chatId, msg.message_id); } catch {}
    const w = await bot.sendMessage(
      chatId,
      `⚠️ ${mention}, reklama va linklar taqiqlangan!\n\n❗ Qayta qilsangiz guruhdan chiqarilasiz!`,
      { parse_mode: "Markdown" }
    );
    setTimeout(() => bot.deleteMessage(chatId, w.message_id).catch(() => {}), 10000);
    return;
  }
});

console.log("🛡 Qoravul Bot ishga tushdi!");