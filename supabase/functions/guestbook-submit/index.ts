// ==============================================================================
// Supabase Edge Function: guestbook-submit
// Validação no servidor, anti-spam, bloqueio de URLs/HTML/XSS, filtro de
// palavras impróprias, rate-limit por IP hash e inserção segura com moderação.
// ==============================================================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function isOriginAllowed(origin: string | null): boolean {
  if (ALLOWED_ORIGINS.length === 0) return true;
  if (!origin) return false;
  return ALLOWED_ORIGINS.includes(origin);
}

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowOrigin =
    ALLOWED_ORIGINS.length === 0
      ? origin || '*'
      : origin && ALLOWED_ORIGINS.includes(origin)
        ? origin
        : ALLOWED_ORIGINS[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };
}

// Lista básica de termos impróprios (PT-BR / EN)
const BLOCKED_TERMS = [
  'porra',
  'caralho',
  'puta',
  'arrombado',
  'fdp',
  'filho da puta',
  'vtnc',
  'vsf',
  'cuzao',
  'cuzão',
  'desgraca',
  'desgraça',
  'vagabundo',
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'motherfucker',
  'nigger',
  'faggot',
  'retard',
  'viagra',
  'casino',
  'crypto giveaway',
  'telegram',
  'whatsapp.com',
];

function normalizeAccents(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function containsProfanity(text: string): boolean {
  const normalized = normalizeAccents(text);
  return BLOCKED_TERMS.some((term) => {
    const cleanTerm = normalizeAccents(term);
    const regex = new RegExp(`(^|[^a-z0-9])${cleanTerm}([^a-z0-9]|$)`, 'i');
    return regex.test(normalized);
  });
}

function containsUrlOrHtml(text: string): boolean {
  // Bloqueia tags HTML, scripts, protocolos, www e domínios comuns
  const htmlPattern = /<[^>]*>|<\/?script|javascript:|onerror=|onload=|data:text\/html/i;
  const urlPattern =
    /(https?:\/\/|www\.|ftp:\/\/|[a-z0-9-]+\.(com|net|org|br|io|dev|app|xyz|info|biz|me|co|online|site|store|tech)(\/|\b))/i;
  return htmlPattern.test(text) || urlPattern.test(text);
}

function sanitizeText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = buildCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (!isOriginAllowed(origin)) {
    return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const contentLength = Number(req.headers.get('content-length') ?? '0');
    if (contentLength > 4096) {
      return new Response(JSON.stringify({ error: 'Payload too large' }), {
        status: 413,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const rawName = typeof body?.author_name === 'string' ? body.author_name : '';
    const rawMessage = typeof body?.message === 'string' ? body.message : '';
    const honeypot = typeof body?.website === 'string' ? body.website : '';
    const turnstileToken =
      typeof body?.turnstile_token === 'string' ? body.turnstile_token : '';

    // 1. Verificação Honeypot (bots costumam preencher campos ocultos)
    if (honeypot.trim().length > 0) {
      return new Response(JSON.stringify({ error: 'Spam detected' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Verificação opcional Cloudflare Turnstile (se TURNSTILE_SECRET_KEY estiver configurada)
    const turnstileSecret = Deno.env.get('TURNSTILE_SECRET_KEY');
    if (turnstileSecret) {
      if (!turnstileToken) {
        return new Response(
          JSON.stringify({ error: 'Verificação anti-bot obrigatória.' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
      const verifyForm = new URLSearchParams();
      verifyForm.append('secret', turnstileSecret);
      verifyForm.append('response', turnstileToken);

      const tsResp = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          body: verifyForm,
        }
      );
      const tsJson = await tsResp.json();
      if (!tsJson.success) {
        return new Response(
          JSON.stringify({ error: 'Falha na validação anti-bot.' }),
          {
            status: 403,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // 3. Sanitização e validação de tamanho
    const authorName = sanitizeText(rawName);
    const message = sanitizeText(rawMessage);

    if (authorName.length < 2 || authorName.length > 40) {
      return new Response(
        JSON.stringify({ error: 'O nome deve ter entre 2 e 40 caracteres.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (message.length < 5 || message.length > 300) {
      return new Response(
        JSON.stringify({ error: 'A mensagem deve ter entre 5 e 300 caracteres.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 4. Bloqueio de links, URLs, HTML e scripts
    if (containsUrlOrHtml(authorName) || containsUrlOrHtml(message)) {
      return new Response(
        JSON.stringify({
          error: 'Links, URLs e marcações HTML não são permitidos no mural.',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 5. Filtro de conteúdo impróprio
    if (containsProfanity(authorName) || containsProfanity(message)) {
      return new Response(
        JSON.stringify({
          error: 'Sua mensagem contém termos não permitidos pelas diretrizes do mural.',
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 6. Conexão administrativa no servidor (SERVICE_ROLE nunca sai do servidor)
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const ipSalt = Deno.env.get('IP_HASH_SALT') ?? 'glauco-portfolio-salt-2026';

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Servidor de banco de dados não configurado.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    // 7. Rate limit por IP Hash e proteção contra mensagens duplicadas
    const forwardedFor = req.headers.get('x-forwarded-for') ?? 'unknown';
    const clientIp = forwardedFor.split(',')[0].trim();
    const ipHash = await sha256Hex(`${ipSalt}:${clientIp}`);
    const messageHash = await sha256Hex(
      `${authorName.toLowerCase()}::${message.toLowerCase()}`
    );

    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const twentyFourHoursAgo = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    ).toISOString();

    const { count: recentCount } = await adminClient
      .from('guestbook_messages')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', sixtySecondsAgo);

    if ((recentCount ?? 0) > 0) {
      return new Response(
        JSON.stringify({
          error: 'Aguarde pelo menos 60 segundos antes de enviar outro recado.',
        }),
        {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { count: dailyCount } = await adminClient
      .from('guestbook_messages')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', twentyFourHoursAgo);

    if ((dailyCount ?? 0) >= 5) {
      return new Response(
        JSON.stringify({
          error: 'Limite diário de envios atingido para este endereço.',
        }),
        {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const { count: duplicateCount } = await adminClient
      .from('guestbook_messages')
      .select('id', { count: 'exact', head: true })
      .eq('message_hash', messageHash)
      .gte('created_at', twentyFourHoursAgo);

    if ((duplicateCount ?? 0) > 0) {
      return new Response(
        JSON.stringify({
          error: 'Recado duplicado detectado. Por favor, escreva uma mensagem diferente.',
        }),
        {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 8. Inserção segura com status 'pending' aguardando aprovação
    const rawUserAgent = req.headers.get('user-agent') ?? '';
    const safeUserAgent = sanitizeText(rawUserAgent).slice(0, 160);

    const { error: insertError } = await adminClient
      .from('guestbook_messages')
      .insert({
        author_name: authorName,
        message,
        status: 'pending',
        ip_hash: ipHash,
        message_hash: messageHash,
        user_agent: safeUserAgent || null,
      });

    if (insertError) {
      console.error('Insert error:', insertError.message);
      return new Response(
        JSON.stringify({ error: 'Não foi possível registrar o recado no momento.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        ok: true,
        status: 'pending',
        message: 'Recado enviado com sucesso e aguardando moderação.',
      }),
      {
        status: 201,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Unexpected guestbook error:', err);
    return new Response(
      JSON.stringify({ error: 'Requisição inválida.' }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
