import { describe, expect, it } from 'vitest';
import {
  buildNewMessageNotification,
  buildStatusText,
  isCommand,
  parseReplyCallbackData,
  parseReplyTags,
} from './telegram';

const MESSAGE_ID = '123e4567-e89b-12d3-a456-426614174000';

describe('parseReplyTags', () => {
  it('extracts both the id and the email tags', () => {
    const text = `Yangi xabar\n\n#ID_${MESSAGE_ID}\n#EMAIL_user@example.com`;
    expect(parseReplyTags(text)).toEqual({ messageId: MESSAGE_ID, email: 'user@example.com' });
  });

  it('returns nulls for missing or empty text', () => {
    expect(parseReplyTags(undefined)).toEqual({ messageId: null, email: null });
    expect(parseReplyTags('')).toEqual({ messageId: null, email: null });
    expect(parseReplyTags('no tags here')).toEqual({ messageId: null, email: null });
  });

  it('extracts the email even when the id tag is absent', () => {
    expect(parseReplyTags('#EMAIL_user@example.com')).toEqual({
      messageId: null,
      email: 'user@example.com',
    });
  });

  it('ignores an id that is not a 36 character uuid', () => {
    expect(parseReplyTags('#ID_abc123').messageId).toBeNull();
  });

  it('stops the email at whitespace', () => {
    expect(parseReplyTags('#EMAIL_user@example.com and more').email).toBe('user@example.com');
  });
});

describe('parseReplyCallbackData', () => {
  it('returns the message id for reply callbacks', () => {
    expect(parseReplyCallbackData(`reply_${MESSAGE_ID}`)).toBe(MESSAGE_ID);
  });

  it('returns null for other callback data', () => {
    expect(parseReplyCallbackData('other_site')).toBeNull();
    expect(parseReplyCallbackData(undefined)).toBeNull();
  });
});

describe('isCommand', () => {
  it('treats slash-prefixed and empty text as commands to skip', () => {
    expect(isCommand('/start')).toBe(true);
    expect(isCommand('')).toBe(true);
    expect(isCommand(undefined)).toBe(true);
  });

  it('treats normal text as a reply', () => {
    expect(isCommand('Salom')).toBe(false);
  });
});

describe('buildNewMessageNotification', () => {
  it('embeds the id and email tags so replies can be routed back', () => {
    const text = buildNewMessageNotification({
      id: MESSAGE_ID,
      name: 'Ozodbek',
      email: 'user@example.com',
      message: 'Hello',
    });

    expect(text).toContain('👤 Ism: Ozodbek');
    expect(text).toContain('💬 Xabar: Hello');
    expect(parseReplyTags(text)).toEqual({ messageId: MESSAGE_ID, email: 'user@example.com' });
  });
});

describe('buildStatusText', () => {
  it('marks configured services with a check mark', () => {
    const text = buildStatusText({
      messageCount: 5,
      unreadCount: 2,
      resendConfigured: true,
      smtpConfigured: false,
      serverTime: '2026-01-01 00:00',
    });

    expect(text).toContain('📩 Jami xabarlar: 5');
    expect(text).toContain("🆕 O'qilmagan: 2");
    expect(text).toContain('📧 Resend: ✅ Sozlangan');
    expect(text).toContain("📧 SMTP: ❌ Yo'q");
    expect(text).toContain('2026-01-01 00:00');
  });
});
