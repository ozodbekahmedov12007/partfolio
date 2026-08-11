export interface ReplyTags {
  messageId: string | null;
  email: string | null;
}

const ID_TAG = /#ID_([a-f0-9-]{36})/;
const EMAIL_TAG = /#EMAIL_([^\s\n]+)/;

export function parseReplyTags(text: string | undefined | null): ReplyTags {
  if (!text) return { messageId: null, email: null };
  return {
    messageId: text.match(ID_TAG)?.[1] ?? null,
    email: text.match(EMAIL_TAG)?.[1] ?? null,
  };
}

export function parseReplyCallbackData(data: string | undefined | null): string | null {
  if (!data || !data.startsWith('reply_')) return null;
  return data.replace('reply_', '');
}

export function isCommand(text: string | undefined | null): boolean {
  return !text || text.startsWith('/');
}

export interface NewMessage {
  id: string;
  name: string;
  email: string;
  message: string;
}

export function buildNewMessageNotification({ id, name, email, message }: NewMessage): string {
  return (
    `📬 Yangi xabar!\n\n👤 Ism: ${name}\n📧 Email: ${email}\n💬 Xabar: ${message}\n\n` +
    `💡 Maslahat: Bu xabarga "Reply" qilib javob yozishingiz mumkin.\n\n#ID_${id}\n#EMAIL_${email}`
  );
}

export interface BotStatus {
  messageCount: number;
  unreadCount: number;
  resendConfigured: boolean;
  smtpConfigured: boolean;
  serverTime: string;
}

export function buildStatusText({
  messageCount,
  unreadCount,
  resendConfigured,
  smtpConfigured,
  serverTime,
}: BotStatus): string {
  return (
    `📊 **Bot Status**\n\n` +
    `📩 Jami xabarlar: ${messageCount}\n` +
    `🆕 O'qilmagan: ${unreadCount}\n` +
    `📧 Resend: ${resendConfigured ? '✅ Sozlangan' : "❌ Yo'q"}\n` +
    `📧 SMTP: ${smtpConfigured ? '✅ Sozlangan' : "❌ Yo'q"}\n` +
    `🕒 Server vaqti: ${serverTime}`
  );
}
