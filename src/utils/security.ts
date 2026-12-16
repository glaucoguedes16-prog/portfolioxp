// ==============================================================================
// Utilitários de validação e sanitização client-side (camada complementar).
// A validação definitiva ocorre no servidor (Supabase Edge Function + RLS).
// ==============================================================================

export function sanitizeDisplayInput(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hasDisallowedMarkupOrLinks(text: string): boolean {
  const htmlPattern = /<[^>]*>|<\/?script|javascript:|onerror=|onload=|data:text\/html/i;
  const urlPattern =
    /(https?:\/\/|www\.|ftp:\/\/|[a-z0-9-]+\.(com|net|org|br|io|dev|app|xyz|info|biz|me|co|online|site|store|tech)(\/|\b))/i;
  return htmlPattern.test(text) || urlPattern.test(text);
}

export function validateGuestbookDraft(
  authorName: string,
  message: string,
  isPt: boolean
): string | null {
  const cleanName = sanitizeDisplayInput(authorName);
  const cleanMessage = sanitizeDisplayInput(message);

  if (cleanName.length < 2 || cleanName.length > 40) {
    return isPt
      ? 'O nome deve ter entre 2 e 40 caracteres.'
      : 'Name must be between 2 and 40 characters.';
  }

  if (cleanMessage.length < 5 || cleanMessage.length > 300) {
    return isPt
      ? 'A mensagem deve ter entre 5 e 300 caracteres.'
      : 'Message must be between 5 and 300 characters.';
  }

  if (hasDisallowedMarkupOrLinks(cleanName) || hasDisallowedMarkupOrLinks(cleanMessage)) {
    return isPt
      ? 'Por segurança, links, URLs e tags HTML não são permitidos.'
      : 'For security reasons, URLs, links, and HTML tags are not permitted.';
  }

  return null;
}
