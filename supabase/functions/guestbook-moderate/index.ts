// ==============================================================================
// Supabase Edge Function: guestbook-moderate
// Operações administrativas protegidas no servidor para o Mural de Recados:
// - Verifica o token JWT do Supabase Auth no cabeçalho Authorization
// - Confirma que o usuário está cadastrado na tabela public.portfolio_admins
// - Executa listagem completa, estatísticas, aprovação, rejeição e exclusão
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

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Variáveis internas do servidor Supabase não configuradas.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Token de autenticação ausente.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 1. Validar sessão JWT do usuário autenticado via Supabase Auth
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: 'Sessão inválida ou expirada.' }),
        {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 2. Validar no servidor (service_role) se o user_id está autorizado em portfolio_admins
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const { data: adminRecord, error: adminCheckError } = await adminClient
      .from('portfolio_admins')
      .select('user_id, email')
      .eq('user_id', userData.user.id)
      .maybeSingle();

    if (adminCheckError || !adminRecord) {
      return new Response(
        JSON.stringify({
          error: 'Acesso negado: esta conta não possui permissão administrativa.',
        }),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // 3. Processar ação administrativa solicitada
    const body = await req.json();
    const action = typeof body?.action === 'string' ? body.action : 'list';
    const messageId = typeof body?.id === 'string' ? body.id.trim() : '';

    if (action === 'list') {
      const { data: rows, error: listError } = await adminClient
        .from('guestbook_messages')
        .select('id, author_name, message, status, ip_hash, user_agent, created_at, moderated_at')
        .order('created_at', { ascending: false })
        .limit(200);

      if (listError) {
        return new Response(
          JSON.stringify({ error: 'Erro ao consultar mensagens no banco.' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      const safeEntries = (rows ?? []).map((row) => ({
        id: row.id,
        author_name: row.author_name,
        message: row.message,
        status: row.status,
        created_at: row.created_at,
        moderated_at: row.moderated_at,
        ip_hash_prefix: row.ip_hash ? String(row.ip_hash).slice(0, 12) : null,
        user_agent: row.user_agent ?? null,
      }));

      const stats = safeEntries.reduce(
        (acc, item) => {
          acc.total += 1;
          if (item.status === 'approved') acc.approved += 1;
          else if (item.status === 'rejected') acc.rejected += 1;
          else acc.pending += 1;
          return acc;
        },
        { total: 0, pending: 0, approved: 0, rejected: 0 }
      );

      return new Response(
        JSON.stringify({ ok: true, entries: safeEntries, stats }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (!UUID_REGEX.test(messageId)) {
      return new Response(
        JSON.stringify({ error: 'ID de mensagem inválido.' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (action === 'approve' || action === 'reject') {
      const nextStatus = action === 'approve' ? 'approved' : 'rejected';
      const { error: updateError } = await adminClient
        .from('guestbook_messages')
        .update({
          status: nextStatus,
          moderated_at: new Date().toISOString(),
        })
        .eq('id', messageId);

      if (updateError) {
        return new Response(
          JSON.stringify({ error: 'Não foi possível atualizar o status do recado.' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({ ok: true, id: messageId, status: nextStatus }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    if (action === 'delete') {
      const { error: deleteError } = await adminClient
        .from('guestbook_messages')
        .delete()
        .eq('id', messageId);

      if (deleteError) {
        return new Response(
          JSON.stringify({ error: 'Não foi possível excluir o recado.' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      return new Response(
        JSON.stringify({ ok: true, id: messageId, deleted: true }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Ação administrativa desconhecida.' }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Admin moderation error:', err);
    return new Response(
      JSON.stringify({ error: 'Falha ao processar requisição administrativa.' }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
