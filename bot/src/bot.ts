import { Bot, Context, session, SessionFlavor } from "grammy";
import { I18n, I18nFlavor } from "@grammyjs/i18n";
import { InlineKeyboard } from "grammy";
import * as dotenv from "dotenv";

dotenv.config();

// Session interface
interface SessionData {
  __language_code?: string;
  role?: string;
}

// Context flavor
type MyContext = Context & SessionFlavor<SessionData> & I18nFlavor;

// Initialize bot
const bot = new Bot<MyContext>(process.env.BOT_TOKEN as string);

// 1. Session middleware
bot.use(session({
  initial: (): SessionData => ({}),
}));

// 2. i18n middleware
const i18n = new I18n<MyContext>({
  defaultLocale: "uz",
  directory: "locales",
  useSession: true,
});
bot.use(i18n);

// Configs
const ADMIN_IDS = ["8592332908"];

// Language selection keyboard
const languageKeyboard = new InlineKeyboard()
  .text("🇺🇿 O'zbekcha", "lang_uz").row()
  .text("🇷🇺 Русский", "lang_ru").row()
  .text("🇺🇸 English", "lang_en");

// Start command
bot.command("start", async (ctx) => {
  // Always force Uzbek on first start if not set
  if (!ctx.session.__language_code) {
    await ctx.i18n.setLocale("uz");
  }

  const userId = ctx.from?.id.toString();
  
  if (userId && ADMIN_IDS.includes(userId)) {
    ctx.session.role = "role_admin";
    await ctx.reply(`👑 Xush kelibsiz, Asosiy Admin! Tizim sizni tanidi.`);
  }

  await ctx.reply(ctx.t("welcome"));
  await ctx.reply(ctx.t("select-language"), {
    reply_markup: languageKeyboard,
  });
});

// Language selection handler
bot.callbackQuery(/^lang_(.+)$/, async (ctx) => {
  const lang = ctx.match[1];
  await ctx.i18n.setLocale(lang);
  
  await ctx.answerCallbackQuery();
  
  const roleKeyboard = new InlineKeyboard()
    .text(ctx.t("role-driver"), "role_driver").row()
    .text(ctx.t("role-customer"), "role_customer").row()
    .text(ctx.t("role-admin"), "role_admin");

  await ctx.editMessageText(ctx.t("select-role"), {
    reply_markup: roleKeyboard,
  });
});

// Role selection handler
bot.callbackQuery(/^role_(.+)$/, async (ctx) => {
  const role = ctx.match[1];
  ctx.session.role = role;
  
  await ctx.answerCallbackQuery();
  
  await ctx.editMessageText(`Sizning rolingiz saqlandi: ${role}\n(Tez orada ro'yxatdan o'tish jarayoni davom etadi)`);
});

// Start bot
bot.start();
console.log("YukTop Telegram Bot started successfully!");
