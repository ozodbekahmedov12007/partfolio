import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { fileURLToPath } from 'url';
import TelegramBot from 'node-telegram-bot-api';
import nodemailer from 'nodemailer';
import { Resend } from 'resend';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

const globalForBot = globalThis as unknown as {
  bot: TelegramBot | undefined
}

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-jwt-key-for-dev';

/** An error carrying the HTTP status the client should receive. */
class HttpError extends Error {
  constructor(readonly status: number, message: string, readonly details?: unknown) {
    super(message);
    this.name = 'HttpError';
  }
}

/**
 * Wraps a route handler so rejected promises reach the error middleware instead
 * of becoming unhandled rejections (Express 4 does not await handlers).
 */
function route(
  handler: (req: express.Request, res: express.Response, next: express.NextFunction) => unknown
): express.RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.stack || error.message : String(error);
}

const apiErrorHandler: express.ErrorRequestHandler = (error, req, res, _next) => {
  const context = `${req.method} ${req.originalUrl}`;

  if (res.headersSent) {
    console.error(`Error on ${context} after response was sent:`, describeError(error));
    return;
  }

  if (error instanceof z.ZodError) {
    console.warn(`Validation failed on ${context}:`, error.issues);
    res.status(400).json({ error: 'Validation failed', details: error.issues });
    return;
  }

  if (error instanceof HttpError) {
    const log = error.status >= 500 ? console.error : console.warn;
    log(`${context} -> ${error.status}: ${error.message}`);
    res.status(error.status).json({ error: error.message, details: error.details });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(`Prisma error ${error.code} on ${context}:`, error.message);
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Record not found' });
      return;
    }
    if (error.code === 'P2002') {
      res.status(409).json({ error: 'A record with these values already exists' });
      return;
    }
    if (error.code === 'P2003') {
      res.status(400).json({ error: 'Referenced record does not exist' });
      return;
    }
  }

  console.error(`Unhandled error on ${context}:`, describeError(error));
  res.status(500).json({ error: 'Internal server error' });
};

/** Tech stacks are stored as JSON text; a corrupt value must not break a whole listing. */
function parseTechStack(raw: string, projectId: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error(`expected an array, got ${typeof parsed}`);
    return parsed.map(String);
  } catch (error) {
    console.error(`Invalid techStack JSON for project ${projectId}:`, describeError(error));
    return [];
  }
}

// Email Setup Helper
async function getTransporter() {
  const smtpUser = await getSetting('smtpUser', process.env.SMTP_USER || 'ozodbekahmedov12007@gmail.com');
  const smtpPass = await getSetting('smtpPass', process.env.SMTP_PASS || 'tvliaxtwevnhakkq');
  
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser.trim(),
      pass: smtpPass.replace(/\s/g, ''),
    },
  });
}

async function sendEmailReply(to: string, text: string) {
  const resendApiKey = await getSetting('resendApiKey', process.env.RESEND_API_KEY || '');
  const smtpUser = await getSetting('smtpUser', process.env.SMTP_USER || 'ozodbekahmedov12007@gmail.com');
  const smtpPass = await getSetting('smtpPass', process.env.SMTP_PASS || 'tvliaxtwevnhakkq');

  const failures: string[] = [];

  // Try Resend first if API key is provided
  if (resendApiKey) {
    try {
      const resend = new Resend(resendApiKey);
      const { error } = await resend.emails.send({
        from: 'Portfolio <onboarding@resend.dev>', // Default Resend domain
        to: to,
        subject: 'Re: Your message from Portfolio',
        text: text,
      });
      if (error) throw new Error(error.message);
      return { success: true, method: 'Resend' };
    } catch (error) {
      console.error('Resend error:', describeError(error));
      failures.push(`Resend: ${error instanceof Error ? error.message : String(error)}`);
      // Fallback to SMTP if Resend fails
    }
  }

  // Fallback to SMTP
  const isSmtpConfigured = smtpUser && smtpUser.includes('@') && smtpPass;
  if (isSmtpConfigured) {
    try {
      const transporter = await getTransporter();
      await transporter.sendMail({
        from: smtpUser,
        to: to,
        subject: 'Re: Your message from Portfolio',
        text: text,
      });
      return { success: true, method: 'SMTP' };
    } catch (error) {
      console.error('SMTP error:', describeError(error));
      failures.push(`SMTP: ${error instanceof Error ? error.message : String(error)}`);
    }
  } else {
    failures.push('SMTP: sozlanmagan');
  }

  throw new Error(`Email yuborib bo'lmadi. ${failures.join('; ')}`);
}

const replyingTo: Record<number, { messageId: string, email: string }> = {}; // chatId -> { messageId, email }

/** Telegram calls are best-effort, but a failure must always be logged instead of vanishing. */
async function sendBotMessage(
  bot: TelegramBot,
  chatId: number,
  text: string,
  options?: TelegramBot.SendMessageOptions
): Promise<void> {
  try {
    await bot.sendMessage(chatId, text, options);
  } catch (error) {
    console.error(`Telegram sendMessage to chat ${chatId} failed:`, describeError(error));
  }
}

async function answerBotCallback(
  bot: TelegramBot,
  callbackQueryId: string,
  options?: Partial<TelegramBot.AnswerCallbackQueryOptions>
): Promise<void> {
  try {
    await bot.answerCallbackQuery(callbackQueryId, options);
  } catch (error) {
    console.error(`Telegram answerCallbackQuery ${callbackQueryId} failed:`, describeError(error));
  }
}

async function getSetting(key: string, defaultValue: string): Promise<string> {
  try {
    const setting = await prisma.setting.findUnique({ where: { key } });
    return setting?.value || defaultValue;
  } catch (error) {
    console.error(`Failed to read setting "${key}", falling back to default:`, describeError(error));
    return defaultValue;
  }
}

/** Telegram chat ids come from settings/env, so an unusable value must be reported, not silently NaN. */
async function getTelegramAdminId(): Promise<number> {
  const raw = await getSetting('telegramAdminId', '5976393074');
  const adminId = Number.parseInt(raw, 10);
  if (!Number.isFinite(adminId)) {
    throw new HttpError(500, `Telegram admin ID noto'g'ri sozlangan: "${raw}"`);
  }
  return adminId;
}

async function initTelegramBot() {
  const TELEGRAM_BOT_TOKEN = await getSetting('telegramBotToken', '8231514153:AAHCQ4nvvEjl4ssGAl04n9aUEFhPzYjGfTY');
  const TELEGRAM_ADMIN_ID_STR = await getSetting('telegramAdminId', '5976393074');
  const TELEGRAM_ADMIN_ID = Number.parseInt(TELEGRAM_ADMIN_ID_STR, 10);

  if (!Number.isFinite(TELEGRAM_ADMIN_ID)) {
    throw new Error(`Telegram admin ID is not a number: "${TELEGRAM_ADMIN_ID_STR}"`);
  }

  if (TELEGRAM_BOT_TOKEN) {
    // Stop existing bot if it exists in globalThis (for dev restarts)
    if (globalForBot.bot) {
      try {
        console.log('Stopping existing Telegram bot polling...');
        globalForBot.bot.stopPolling();
      } catch (error) {
        console.error('Error stopping existing bot:', describeError(error));
      }
    }

    const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: false });
    globalForBot.bot = bot;
    console.log('Bot: Initialized with token:', TELEGRAM_BOT_TOKEN.substring(0, 10) + '...');

    // Clear webhook and start polling
    const startPolling = () => {
      bot.startPolling().catch((error) => {
        console.error('Bot: Failed to start polling:', describeError(error));
      });
    };

    try {
      await bot.deleteWebHook();
      console.log('Bot: Webhook cleared, starting polling...');
    } catch (error) {
      console.error('Bot: Error clearing webhook:', describeError(error));
    }
    startPolling();

    bot.on('polling_error', (error) => {
      if (error.message.includes('409 Conflict')) {
        const timeoutId = 'bot_retry_timeout';
        if (!(globalThis as any)[timeoutId]) {
          console.warn('Telegram 409 Conflict detected. Another instance might be running. Retrying in 15s...');
          bot.stopPolling();
          (globalThis as any)[timeoutId] = setTimeout(() => {
            delete (globalThis as any)[timeoutId];
            startPolling();
          }, 15000);
        }
      } else {
        console.error('Telegram polling error:', error.message);
      }
    });

    bot.onText(/\/start/, (msg) => {
      const chatId = msg.chat.id;
      const userId = msg.from?.id;

      if (userId !== TELEGRAM_ADMIN_ID) {
        void sendBotMessage(bot, chatId, "Kechirasiz, siz ushbu botdan foydalana olmaysiz.");
        return;
      }

      const appUrl = process.env.APP_URL || 'https://ais-dev-rmgam3lgkcvjnwnqrkx3mb-286698538942.asia-southeast1.run.app';
      const opts = {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '📱 Admin Panelni Ochish (Mini App)',
                web_app: { url: `${appUrl}/admin` }
              }
            ],
            [
              {
                text: '🌐 Saytni ko\'rish',
                url: appUrl
              }
            ]
          ]
        }
      };

      void sendBotMessage(bot, chatId, "Assalomu alaykum, Admin! Quyidagi tugmani bosib Mini App orqali admin panelga kiring:", opts);
    });

    bot.onText(/\/status/, async (msg) => {
      const chatId = msg.chat.id;
      if (msg.from?.id !== TELEGRAM_ADMIN_ID) return;

      try {
        const messageCount = await prisma.message.count();
        const unreadCount = await prisma.message.count({ where: { read: false } });
        const resendKey = await getSetting('resendApiKey', '');
        const smtpUser = await getSetting('smtpUser', '');

        const statusText = `📊 **Bot Status**\n\n` +
          `📩 Jami xabarlar: ${messageCount}\n` +
          `🆕 O'qilmagan: ${unreadCount}\n` +
          `📧 Resend: ${resendKey ? "✅ Sozlangan" : "❌ Yo'q"}\n` +
          `📧 SMTP: ${smtpUser ? "✅ Sozlangan" : "❌ Yo'q"}\n` +
          `🕒 Server vaqti: ${new Date().toLocaleString()}`;

        await sendBotMessage(bot, chatId, statusText, { parse_mode: 'Markdown' });
      } catch (error) {
        console.error('Bot: /status command failed:', describeError(error));
        await sendBotMessage(bot, chatId, `❌ Statusni olishda xatolik: ${error instanceof Error ? error.message : String(error)}`);
      }
    });

    bot.on('callback_query', async (callbackQuery) => {
      const chatId = callbackQuery.message?.chat.id;
      if (!chatId) return;

      try {
        if (callbackQuery.data === 'other_site') {
          await answerBotCallback(bot, callbackQuery.id, { text: "Bu sayt hali qo'shilmagan." });
        } else if (callbackQuery.data?.startsWith('reply_')) {
          const messageId = callbackQuery.data.replace('reply_', '');
          console.log(`Bot: Admin clicked reply for messageId: ${messageId}`);

          // Check if message exists before asking for reply
          const dbMessage = await prisma.message.findUnique({ where: { id: messageId } });
          if (!dbMessage) {
            console.error(`Bot: Message lookup failed for ID: ${messageId}`);
            const count = await prisma.message.count();
            console.log(`Bot: Total messages in DB: ${count}`);

            await answerBotCallback(bot, callbackQuery.id, {
              text: "❌ Xatolik: Bu xabar bazadan topilmadi. Iltimos, xabardagi emailga qo'lda yozing yoki Telegram'ning o'zida 'Reply' qilib ko'ring.",
              show_alert: true
            });
            return;
          }

          replyingTo[chatId] = { messageId, email: dbMessage.email };
          await sendBotMessage(bot, chatId, `✍️ ${dbMessage.name} (${dbMessage.email}) ga javob yozing:`, {
            reply_markup: { force_reply: true }
          });
          await answerBotCallback(bot, callbackQuery.id);
        }
      } catch (error) {
        console.error('Bot: Error handling callback query:', describeError(error));
        await answerBotCallback(bot, callbackQuery.id, {
          text: "❌ Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.",
          show_alert: true
        });
      }
    });

    bot.on('message', async (msg) => {
      const chatId = msg.chat.id;
      const text = msg.text;

      if (!text || text.startsWith('/')) return;

      let targetMessageId: string | null = null;
      let targetEmail: string | null = null;

      // 1. Check if it's a reply to a bot message with tags
      if (msg.reply_to_message?.text) {
        const idMatch = msg.reply_to_message.text.match(/#ID_([a-f0-9-]{36})/);
        const emailMatch = msg.reply_to_message.text.match(/#EMAIL_([^\s\n]+)/);
        
        if (idMatch) {
          targetMessageId = idMatch[1];
          console.log(`Bot: Detected direct reply to message ID: ${targetMessageId}`);
        }
        if (emailMatch) {
          targetEmail = emailMatch[1];
          console.log(`Bot: Detected email from tag: ${targetEmail}`);
        }
      }

      // 2. Fallback to in-memory state
      if (!targetMessageId && replyingTo[chatId]) {
        targetMessageId = replyingTo[chatId].messageId;
        targetEmail = replyingTo[chatId].email;
        console.log(`Bot: Using in-memory state for message ID: ${targetMessageId}`);
      }

      if (targetMessageId) {
        try {
          const dbMessage = await prisma.message.findUnique({ where: { id: targetMessageId } });
          const finalEmail = dbMessage?.email || targetEmail;

          if (!finalEmail) {
            await sendBotMessage(bot, chatId, "❌ Xatolik: Email manzili topilmadi. Iltimos, xabardagi emailga qo'lda yozing.");
            delete replyingTo[chatId];
            return;
          }

          try {
            const result = await sendEmailReply(finalEmail, text);
            await sendBotMessage(bot, chatId, `✅ Javobingiz ${finalEmail} manziliga yuborildi! (${result.method})`);

            if (dbMessage) {
              try {
                await prisma.message.update({
                  where: { id: targetMessageId },
                  data: { read: true }
                });
              } catch (updateError) {
                console.error(`Failed to mark message ${targetMessageId} as read:`, describeError(updateError));
                await sendBotMessage(bot, chatId, "⚠️ Email yuborildi, lekin xabarni \"o'qilgan\" deb belgilay olmadim.");
              }
            }
          } catch (emailError) {
            console.error('Email sending error:', describeError(emailError));
            await sendBotMessage(bot, chatId, `❌ Email yuborishda xatolik: ${emailError instanceof Error ? emailError.message : String(emailError)}`);
          }

          delete replyingTo[chatId];
        } catch (error) {
          console.error('Error processing reply:', describeError(error));
          await sendBotMessage(bot, chatId, `❌ Xatolik yuz berdi: ${error instanceof Error ? error.message : String(error)}`);
          delete replyingTo[chatId];
        }
      }
    });
    
    console.log('Telegram bot started and listening for commands');

    // Graceful shutdown for the bot
    const stopBot = () => {
      if (globalForBot.bot) {
        console.log('Stopping Telegram bot polling...');
        globalForBot.bot.stopPolling();
      }
    };

    process.once('SIGINT', stopBot);
    process.once('SIGTERM', stopBot);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize Telegram Bot (optional: the app must still serve traffic without it)
  try {
    await initTelegramBot();
  } catch (error) {
    console.error('Telegram bot initialization failed, continuing without it:', describeError(error));
  }

  // Trust the reverse proxy (required for rate limiting behind a proxy)
  app.set('trust proxy', 1);

  // Middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(cookieParser());
  app.use(cors());
  
  // Helmet for security headers, but disable contentSecurityPolicy for Vite dev server
  app.use(helmet({
    contentSecurityPolicy: false,
  }));

  // Rate limiting
  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api/', apiLimiter);

  // --- API Routes ---

  // Auth Middleware
  const authenticateAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const token = req.cookies.token || req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      (req as any).admin = decoded;
      next();
    } catch (error) {
      console.warn(`Rejected token on ${req.method} ${req.originalUrl}:`, error instanceof Error ? error.message : String(error));
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  // Auth Routes
  app.post('/api/auth/login', route(async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6),
    });
    let { email, password } = schema.parse(req.body);
    email = email.trim().toLowerCase();

    const admin = await prisma.admin.findUnique({ where: { email } });
    if (!admin) {
      console.log(`Login failed: Admin not found for ${email}`);
      throw new HttpError(401, 'Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      console.log(`Login failed: Password mismatch for ${email}`);
      throw new HttpError(401, 'Invalid credentials');
    }

    const token = jwt.sign({ id: admin.id, email: admin.email }, JWT_SECRET, { expiresIn: '1d' });
    res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' });
    res.json({ message: 'Logged in successfully', token });
  }));

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('token');
    res.json({ message: 'Logged out successfully' });
  });

  app.get('/api/auth/me', authenticateAdmin, route(async (req, res) => {
    const admin = await prisma.admin.findUnique({ where: { id: (req as any).admin.id }, select: { id: true, email: true } });
    if (!admin) throw new HttpError(401, 'Admin account no longer exists');
    res.json({ admin });
  }));

  // Projects Routes
  app.get('/api/projects', route(async (req, res) => {
    const projects = await prisma.project.findMany({ 
      orderBy: { createdAt: 'desc' },
      include: { comments: true }
    });
    res.json(projects.map(p => ({ ...p, techStack: parseTechStack(p.techStack, p.id) })));
  }));

  app.get('/api/projects/:id', route(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { comments: { orderBy: { createdAt: 'desc' } } }
    });
    if (!project) throw new HttpError(404, 'Project not found');
    res.json({ ...project, techStack: parseTechStack(project.techStack, project.id) });
  }));

  app.post('/api/projects/:id/like', route(async (req, res) => {
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: { likes: { increment: 1 } },
    });
    res.json({ likes: project.likes });
  }));

  app.post('/api/projects/:id/comments', route(async (req, res) => {
    const schema = z.object({
      text: z.string().min(1),
      author: z.string().optional().default('Anonymous'),
    });
    const data = schema.parse(req.body);
    const comment = await prisma.comment.create({
      data: {
        text: data.text,
        author: data.author || 'Anonymous',
        projectId: req.params.id
      }
    });
    res.status(201).json(comment);
  }));

  app.post('/api/projects', authenticateAdmin, route(async (req, res) => {
    const schema = z.object({
      title: z.string().min(1),
      title_uz: z.string().optional().or(z.literal('')),
      title_ru: z.string().optional().or(z.literal('')),
      description: z.string().min(1),
      description_uz: z.string().optional().or(z.literal('')),
      description_ru: z.string().optional().or(z.literal('')),
      techStack: z.array(z.string()),
      githubLink: z.string().url().optional().or(z.literal('')),
      liveLink: z.string().url().optional().or(z.literal('')),
      imageUrl: z.string().optional().or(z.literal('')),
    });
    const data = schema.parse(req.body);

    const project = await prisma.project.create({
      data: {
        ...data,
        techStack: JSON.stringify(data.techStack),
      },
    });
    res.status(201).json({ ...project, techStack: parseTechStack(project.techStack, project.id) });
  }));

  app.delete('/api/projects/:id', authenticateAdmin, route(async (req, res) => {
    await prisma.project.delete({ where: { id: req.params.id } });
    res.json({ message: 'Project deleted' });
  }));

  // Skills Routes
  app.get('/api/skills', route(async (req, res) => {
    const skills = await prisma.skill.findMany({ orderBy: { createdAt: 'asc' } });
    res.json(skills);
  }));

  app.post('/api/skills', authenticateAdmin, route(async (req, res) => {
    const schema = z.object({
      name: z.string().min(1),
      category: z.string().min(1),
      category_uz: z.string().optional().or(z.literal('')),
      category_ru: z.string().optional().or(z.literal('')),
      percentage: z.number().min(0).max(100).optional().default(80),
    });
    const data = schema.parse(req.body);
    const skill = await prisma.skill.create({ data });
    res.status(201).json(skill);
  }));

  app.delete('/api/skills/:id', authenticateAdmin, route(async (req, res) => {
    await prisma.skill.delete({ where: { id: req.params.id } });
    res.json({ message: 'Skill deleted' });
  }));

  // Settings Routes
  app.get('/api/settings', route(async (req, res) => {
    const settings = await prisma.setting.findMany();
    const settingsMap = settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);
    res.json(settingsMap);
  }));

  app.post('/api/settings', authenticateAdmin, route(async (req, res) => {
    const schema = z.record(z.string(), z.string());
    const settings = schema.parse(req.body);

    await prisma.$transaction(
      Object.entries(settings).map(([key, value]) => prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value }
      }))
    );
    res.json({ message: 'Settings updated successfully' });
  }));

  app.post('/api/test-bot', authenticateAdmin, route(async (req, res) => {
    const bot = globalForBot.bot;
    if (!bot) {
      throw new HttpError(400, 'Telegram bot sozlangan emas.');
    }

    const adminId = await getTelegramAdminId();

    try {
      await bot.sendMessage(adminId, "🔔 Bu sinov xabari! Telegram botingiz muvaffaqiyatli ishlamoqda.");
    } catch (error) {
      console.error('Test bot error:', describeError(error));
      throw new HttpError(502, `Telegram xabarini yuborib bo'lmadi: ${error instanceof Error ? error.message : String(error)}`);
    }
    res.json({ success: true, message: 'Sinov xabari yuborildi!' });
  }));

  // Social Links Routes
  app.get('/api/socials', route(async (req, res) => {
    const socials = await prisma.socialLink.findMany({ orderBy: { createdAt: 'asc' } });
    res.json(socials);
  }));

  app.post('/api/socials', authenticateAdmin, route(async (req, res) => {
    const schema = z.object({
      platform: z.string().min(1),
      url: z.string().url(),
    });
    const data = schema.parse(req.body);
    const social = await prisma.socialLink.create({ data });
    res.status(201).json(social);
  }));

  app.delete('/api/socials/:id', authenticateAdmin, route(async (req, res) => {
    await prisma.socialLink.delete({ where: { id: req.params.id } });
    res.json({ message: 'Social link deleted' });
  }));

  // Articles Routes
  app.get('/api/articles', route(async (req, res) => {
    const articles = await prisma.article.findMany({ 
      where: { published: true },
      orderBy: { createdAt: 'desc' } 
    });
    res.json(articles);
  }));

  app.get('/api/articles/all', authenticateAdmin, route(async (req, res) => {
    const articles = await prisma.article.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(articles);
  }));

  app.get('/api/articles/:id', route(async (req, res) => {
    const article = await prisma.article.update({
      where: { id: req.params.id },
      data: { views: { increment: 1 } }
    });
    res.json(article);
  }));

  app.post('/api/articles', authenticateAdmin, route(async (req, res) => {
    const schema = z.object({
      title: z.string().min(1),
      title_uz: z.string().optional().or(z.literal('')),
      title_ru: z.string().optional().or(z.literal('')),
      content: z.string().min(1),
      content_uz: z.string().optional().or(z.literal('')),
      content_ru: z.string().optional().or(z.literal('')),
      published: z.boolean().default(false),
    });
    const data = schema.parse(req.body);
    const article = await prisma.article.create({ data });
    res.status(201).json(article);
  }));

  app.put('/api/articles/:id', authenticateAdmin, route(async (req, res) => {
    const schema = z.object({
      title: z.string().min(1).optional(),
      title_uz: z.string().optional().or(z.literal('')),
      title_ru: z.string().optional().or(z.literal('')),
      content: z.string().min(1).optional(),
      content_uz: z.string().optional().or(z.literal('')),
      content_ru: z.string().optional().or(z.literal('')),
      published: z.boolean().optional(),
    });
    const data = schema.parse(req.body);
    const article = await prisma.article.update({ where: { id: req.params.id }, data });
    res.json(article);
  }));

  app.delete('/api/articles/:id', authenticateAdmin, route(async (req, res) => {
    await prisma.article.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  }));

  // Messages Routes
  app.post('/api/messages', route(async (req, res) => {
    const schema = z.object({
      name: z.string().min(1),
      email: z.string().email(),
      message: z.string().min(1),
    });
    const data = schema.parse(req.body);
    const message = await prisma.message.create({ data });
    let notified = true;

    const bot = globalForBot.bot;
    if (bot) {
      // The message is already stored, so a notification failure must be reported
      // to the caller rather than only logged.
      try {
        const adminId = await getTelegramAdminId();
        const text = `📬 Yangi xabar!\n\n👤 Ism: ${data.name}\n📧 Email: ${data.email}\n💬 Xabar: ${data.message}\n\n💡 Maslahat: Bu xabarga "Reply" qilib javob yozishingiz mumkin.\n\n#ID_${message.id}\n#EMAIL_${data.email}`;

        console.log(`Bot: Attempting to send message to adminId: ${adminId}`);
        await bot.sendMessage(adminId, text, {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✍️ Bot orqali javob', callback_data: `reply_${message.id}` }
              ]
            ]
          }
        });
        console.log('Bot: Message sent successfully to Telegram');
      } catch (error) {
        notified = false;
        console.error(`Bot: Error notifying admin about message ${message.id}:`, describeError(error));
      }
    } else {
      notified = false;
      console.warn('Bot: globalForBot.bot is not defined, skipping Telegram notification');
    }

    res.status(201).json({ message: 'Message sent successfully', notified });
  }));

  app.get('/api/messages', authenticateAdmin, route(async (req, res) => {
    const messages = await prisma.message.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(messages);
  }));

  app.put('/api/messages/:id/read', authenticateAdmin, route(async (req, res) => {
    const message = await prisma.message.update({
      where: { id: req.params.id },
      data: { read: true }
    });
    res.json(message);
  }));

  app.delete('/api/messages/:id', authenticateAdmin, route(async (req, res) => {
    await prisma.message.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  }));

  // Analytics Route
  app.get('/api/analytics', authenticateAdmin, route(async (req, res) => {
    const totalProjects = await prisma.project.count();
    const totalArticles = await prisma.article.count();
    const totalMessages = await prisma.message.count();
    const unreadMessages = await prisma.message.count({ where: { read: false } });
    
    // Sum views and likes
    const projects = await prisma.project.findMany({ select: { views: true, likes: true } });
    const totalProjectViews = projects.reduce((acc, p) => acc + p.views, 0);
    const totalProjectLikes = projects.reduce((acc, p) => acc + p.likes, 0);

    const totalComments = await prisma.comment.count();

    res.json({
      totalProjects,
      totalArticles,
      totalMessages,
      unreadMessages,
      totalProjectViews,
      totalProjectLikes,
      totalComments
    });
  }));

  app.post('/api/admin/update-credentials', authenticateAdmin, route(async (req, res) => {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(6).optional().or(z.literal('')),
    });
    const { email, password } = schema.parse(req.body);
    const adminId = (req as any).admin.id;

    const updateData: Prisma.AdminUpdateInput = { email };
    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    await prisma.admin.update({
      where: { id: adminId },
      data: updateData
    });

    res.json({ message: 'Admin credentials updated successfully' });
  }));

  // Unknown API routes must fail loudly instead of falling through to the SPA fallback,
  // which would answer with 200 + HTML and look like a success to fetch() callers.
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `Unknown API endpoint: ${req.method} ${req.originalUrl}` });
  });

  // Force reset/ensure admin for user
  const targetEmail = 'ozodbekahmedov12007@gmail.com';
  const targetPassword = 'ozodbek2280';
  const hashedPassword = await bcrypt.hash(targetPassword, 10);

  // We use a transaction to ensure we have exactly one admin with these credentials
  await prisma.$transaction([
    prisma.admin.deleteMany({
      where: {
        OR: [
          { email: targetEmail },
          { email: 'admin@example.com' }
        ]
      }
    }),
    prisma.admin.create({
      data: {
        email: targetEmail,
        password: hashedPassword,
      }
    })
  ]);
  console.log(`Admin credentials forced to: ${targetEmail} / ${targetPassword}`);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    
    // SPA fallback for dev mode
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        const fs = await import('fs');
        let template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      res.sendFile(path.join(distPath, 'index.html'), (error) => {
        if (error) next(error);
      });
    });
  }

  app.use(apiErrorHandler);

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  server.on('error', (error) => {
    console.error('HTTP server error:', describeError(error));
    process.exit(1);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', describeError(reason));
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', describeError(error));
  process.exit(1);
});

startServer().catch((error) => {
  console.error('Failed to start server:', describeError(error));
  process.exit(1);
});
