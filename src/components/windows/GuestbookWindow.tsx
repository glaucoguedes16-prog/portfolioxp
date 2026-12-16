import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MessageSquarePlus,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Database,
  Trash2,
  Check,
  XCircle,
  LogOut,
  RefreshCw,
  Search,
  BarChart3,
  Clock,
  Info,
} from 'lucide-react';
import { Session } from '@supabase/supabase-js';
import { getSupabaseClient, isSupabaseConfigured } from '../../lib/supabase';
import { GuestbookEntry, GuestbookStats } from '../../types/os';
import { useLanguage } from '../../i18n/LanguageContext';
import { sanitizeDisplayInput, validateGuestbookDraft } from '../../utils/security';
import { soundEngine } from '../../utils/soundEffects';

type AdminStatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

async function extractFunctionErrorMessage(err: unknown, fallback: string): Promise<string> {
  if (err && typeof err === 'object') {
    const ctx = (err as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = await ctx.clone().json();
        if (body && typeof body.error === 'string' && body.error.trim()) {
          return body.error;
        }
      } catch {
        // Ignore parse failure
      }
    }
    const msg = (err as { message?: string }).message;
    if (typeof msg === 'string' && msg.trim() && !msg.includes('non-2xx')) {
      return msg;
    }
  }
  return fallback;
}

export const GuestbookWindow: React.FC = () => {
  const { lang, t } = useLanguage();
  const isPt = lang === 'pt-BR';

  // Public wall state
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [publicSearch, setPublicSearch] = useState('');
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Public form state
  const [authorName, setAuthorName] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Exclusive Admin Moderation Panel state
  const [showAdmin, setShowAdmin] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [adminEntries, setAdminEntries] = useState<GuestbookEntry[]>([]);
  const [adminStats, setAdminStats] = useState<GuestbookStats>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [adminStatusFilter, setAdminStatusFilter] = useState<AdminStatusFilter>('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchApprovedEntries = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoadingEntries(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from('guestbook_public_messages')
        .select('id, author_name, message, created_at')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        setLoadError(
          isPt
            ? 'Não foi possível carregar os recados publicados no momento.'
            : 'Unable to load published messages right now.'
        );
      } else {
        setEntries((data as GuestbookEntry[]) ?? []);
      }
    } catch {
      setLoadError(
        isPt
          ? 'Falha de conexão com o banco de dados.'
          : 'Database connection error.'
      );
    } finally {
      setLoadingEntries(false);
    }
  }, [isPt]);

  const computeStatsFromEntries = (list: GuestbookEntry[]): GuestbookStats => {
    return list.reduce<GuestbookStats>(
      (acc, item) => {
        acc.total += 1;
        if (item.status === 'approved') acc.approved += 1;
        else if (item.status === 'rejected') acc.rejected += 1;
        else acc.pending += 1;
        return acc;
      },
      { total: 0, pending: 0, approved: 0, rejected: 0 }
    );
  };

  const fetchAdminEntries = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase || !session) return;

    setAdminLoading(true);
    setAdminActionError(null);
    try {
      // Primary path: Server-enforced Edge Function (verifies JWT + portfolio_admins on backend)
      const { data: fnData, error: fnError } = await supabase.functions.invoke(
        'guestbook-moderate',
        {
          body: { action: 'list' },
        }
      );

      if (!fnError && fnData && Array.isArray(fnData.entries)) {
        const list = fnData.entries as GuestbookEntry[];
        setAdminEntries(list);
        setAdminStats(fnData.stats ?? computeStatsFromEntries(list));
        return;
      }

      if (fnData && typeof fnData === 'object' && 'error' in fnData && fnData.error) {
        setAdminActionError(String(fnData.error));
        setAdminEntries([]);
        return;
      }

      const status = (fnError as { context?: Response } | null)?.context?.status;
      if (status === 401 || status === 403) {
        const msg = await extractFunctionErrorMessage(
          fnError,
          isPt
            ? 'Acesso negado: esta conta não possui permissão administrativa.'
            : 'Access denied: this account does not have admin permission.'
        );
        setAdminActionError(msg);
        setAdminEntries([]);
        return;
      }

      // Secondary fallback if Edge Function isn't deployed yet: RLS-protected PostgreSQL query
      const { data, error } = await supabase
        .from('guestbook_messages')
        .select('id, author_name, message, status, created_at, moderated_at, user_agent')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) {
        setAdminActionError(
          isPt
            ? 'Acesso negado pelas políticas RLS do servidor ou conta não registrada em portfolio_admins.'
            : 'Access denied by server RLS policies or account not registered in portfolio_admins.'
        );
      } else {
        const list = (data as GuestbookEntry[]) ?? [];
        setAdminEntries(list);
        setAdminStats(computeStatsFromEntries(list));
      }
    } finally {
      setAdminLoading(false);
    }
  }, [session, isPt]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    fetchApprovedEntries();

    const supabase = getSupabaseClient();
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [fetchApprovedEntries]);

  useEffect(() => {
    if (session && showAdmin) {
      fetchAdminEntries();
    }
  }, [session, showAdmin, fetchAdminEntries]);

  const filteredPublicEntries = useMemo(() => {
    const q = publicSearch.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (item) =>
        item.author_name.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
    );
  }, [entries, publicSearch]);

  const filteredAdminEntries = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return adminEntries.filter((item) => {
      const statusOk =
        adminStatusFilter === 'all' || (item.status ?? 'pending') === adminStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        item.author_name.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [adminEntries, adminStatusFilter, adminSearch]);

  const handlePublicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitSuccess(null);
    setSubmitError(null);

    if (!isSupabaseConfigured) {
      setSubmitError(t.guestbook.notConfiguredDesc);
      return;
    }

    const validationErr = validateGuestbookDraft(authorName, message, isPt);
    if (validationErr) {
      setSubmitError(validationErr);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('guestbook-submit', {
        body: {
          author_name: sanitizeDisplayInput(authorName),
          message: sanitizeDisplayInput(message),
          website: honeypot,
        },
      });

      if (error) {
        const fallback = isPt
          ? 'Não foi possível enviar o recado. Verifique se a Edge Function guestbook-submit está ativa.'
          : 'Could not submit message. Verify the guestbook-submit Edge Function is deployed.';
        const msg = await extractFunctionErrorMessage(error, fallback);
        setSubmitError(msg);
        return;
      }

      if (data && typeof data === 'object' && 'error' in data && data.error) {
        setSubmitError(String(data.error));
        return;
      }

      soundEngine.playNotify();
      setAuthorName('');
      setMessage('');
      setHoneypot('');
      setSubmitSuccess(t.guestbook.pendingSuccess);
    } catch {
      setSubmitError(
        isPt
          ? 'Erro inesperado ao enviar o recado.'
          : 'Unexpected error while submitting your message.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setAdminAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: adminEmail.trim(),
        password: adminPassword,
      });

      if (error) {
        setAdminAuthError(
          isPt
            ? 'Credenciais inválidas ou acesso não autorizado.'
            : 'Invalid credentials or unauthorized access.'
        );
      } else {
        setAdminPassword('');
        soundEngine.playNotify();
      }
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleAdminSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setAdminEntries([]);
    setAdminStats({ total: 0, pending: 0, approved: 0, rejected: 0 });
  };

  const handleModerateAction = async (
    id: string,
    action: 'approve' | 'reject' | 'delete'
  ) => {
    const supabase = getSupabaseClient();
    if (!supabase || !session) return;

    setAdminActionError(null);

    // Primary: Server-verified Edge Function
    const { data: fnData, error: fnError } = await supabase.functions.invoke(
      'guestbook-moderate',
      {
        body: { action, id },
      }
    );

    if (!fnError && fnData && fnData.ok) {
      setConfirmDeleteId(null);
      await fetchAdminEntries();
      await fetchApprovedEntries();
      return;
    }

    if (fnData && typeof fnData === 'object' && 'error' in fnData && fnData.error) {
      setAdminActionError(String(fnData.error));
      return;
    }

    // Fallback: RLS-enforced table mutation
    if (action === 'delete') {
      const { error } = await supabase.from('guestbook_messages').delete().eq('id', id);
      if (error) {
        setAdminActionError(error.message);
        return;
      }
    } else {
      const nextStatus = action === 'approve' ? 'approved' : 'rejected';
      const { error } = await supabase
        .from('guestbook_messages')
        .update({ status: nextStatus, moderated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) {
        setAdminActionError(error.message);
        return;
      }
    }

    setConfirmDeleteId(null);
    await fetchAdminEntries();
    await fetchApprovedEntries();
  };

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const statusLabel = (status?: string) => {
    if (status === 'approved') return isPt ? 'Aprovada' : 'Approved';
    if (status === 'rejected') return isPt ? 'Rejeitada' : 'Rejected';
    return isPt ? 'Pendente' : 'Pending';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="xp-section-banner">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 6px', fontSize: 19, fontWeight: 800 }}>
              {t.guestbook.headerTitle}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: '#d7e9ff', maxWidth: 620 }}>
              {t.guestbook.headerSubtitle}
            </p>
          </div>

          <button
            type="button"
            className="btn-xp-chrome"
            onClick={() => setShowAdmin((v) => !v)}
          >
            <Lock size={14} />
            {t.guestbook.adminToggle}
          </button>
        </div>
      </div>

      {/* Clear Environment Setup Guide when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not yet defined */}
      {!isSupabaseConfigured && (
        <div
          style={{
            padding: '14px 16px',
            borderRadius: 8,
            background: '#eef5fd',
            border: '1px solid #8ebeff',
            color: '#0b2554',
            display: 'flex',
            gap: 12,
            alignItems: 'flex-start',
          }}
          role="status"
        >
          <Database size={20} color="#165cd4" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 12.5, lineHeight: 1.55 }}>
            <strong style={{ display: 'block', fontSize: 13.5, marginBottom: 4, color: '#0a357d' }}>
              {t.guestbook.notConfiguredTitle}
            </strong>
            <div>{t.guestbook.notConfiguredDesc}</div>
            <div
              style={{
                marginTop: 8,
                padding: '6px 10px',
                borderRadius: 5,
                background: '#ffffff',
                border: '1px solid #cbd9eb',
                fontFamily: 'var(--font-mono)',
                fontSize: 11.5,
              }}
            >
              VITE_SUPABASE_URL · VITE_SUPABASE_ANON_KEY → supabase/SETUP_SUPABASE.md
            </div>
          </div>
        </div>
      )}

      {/* Exclusive Authenticated Admin Moderation Panel */}
      {showAdmin && isSupabaseConfigured && (
        <div
          className="xp-card"
          style={{ border: '2px solid #0d47ab', background: '#f0f6ff' }}
        >
          {!session ? (
            <form
              onSubmit={handleAdminLogin}
              style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 420 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0a357d', fontWeight: 800 }}>
                <Lock size={16} />
                <span>{t.guestbook.adminLoginTitle}</span>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: '#334e68' }}>
                {t.guestbook.adminLoginDesc}
              </p>

              <input
                type="email"
                required
                className="xp-input"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder={t.guestbook.adminEmail}
                autoComplete="username"
              />
              <input
                type="password"
                required
                className="xp-input"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder={t.guestbook.adminPassword}
                autoComplete="current-password"
              />

              {adminAuthError && (
                <div style={{ color: '#b82424', fontSize: 12.5, fontWeight: 600 }}>
                  {adminAuthError}
                </div>
              )}

              <button
                type="submit"
                className="btn-xp-primary"
                disabled={adminAuthLoading}
                style={{ width: 'fit-content' }}
              >
                {t.guestbook.adminSignIn}
              </button>
            </form>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Admin Header Bar */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div>
                  <strong style={{ color: '#0a357d', fontSize: 14.5, display: 'block' }}>
                    {isPt
                      ? 'Painel Administrativo Exclusivo — Moderação do Mural'
                      : 'Exclusive Admin Dashboard — Guestbook Moderation'}
                  </strong>
                  <span style={{ fontSize: 11.5, color: '#486581' }}>
                    {isPt ? 'Sessão autenticada:' : 'Authenticated session:'}{' '}
                    <strong>{session.user.email}</strong>
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-xp-chrome"
                    onClick={fetchAdminEntries}
                    title={isPt ? 'Atualizar lista' : 'Refresh list'}
                  >
                    <RefreshCw size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn-xp-chrome"
                    onClick={handleAdminSignOut}
                  >
                    <LogOut size={13} />
                    {t.guestbook.adminSignOut}
                  </button>
                </div>
              </div>

              {/* Statistics Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 8,
                }}
              >
                {[
                  {
                    label: isPt ? 'Total Recebidas' : 'Total Received',
                    value: adminStats.total,
                    color: '#0a357d',
                    bg: '#ffffff',
                  },
                  {
                    label: isPt ? 'Pendentes' : 'Pending',
                    value: adminStats.pending,
                    color: '#92400e',
                    bg: '#fffbeb',
                  },
                  {
                    label: isPt ? 'Aprovadas' : 'Approved',
                    value: adminStats.approved,
                    color: '#166534',
                    bg: '#f0fdf4',
                  },
                  {
                    label: isPt ? 'Rejeitadas' : 'Rejected',
                    value: adminStats.rejected,
                    color: '#991b1b',
                    bg: '#fef2f2',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 6,
                      background: stat.bg,
                      border: '1px solid #bfd3ec',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#486581',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <BarChart3 size={12} />
                      <span>{stat.label}</span>
                    </div>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 800,
                        color: stat.color,
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Admin Filter Tabs & Search */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {(
                    [
                      { id: 'all', label: isPt ? 'Todas' : 'All' },
                      { id: 'pending', label: isPt ? 'Pendentes' : 'Pending' },
                      { id: 'approved', label: isPt ? 'Aprovadas' : 'Approved' },
                      { id: 'rejected', label: isPt ? 'Rejeitadas' : 'Rejected' },
                    ] as { id: AdminStatusFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      className="btn-xp-chrome"
                      style={{
                        padding: '4px 10px',
                        fontSize: 11.5,
                        borderColor: adminStatusFilter === tab.id ? '#165cd4' : '#9eb5d1',
                        background: adminStatusFilter === tab.id ? '#dceafe' : '#ffffff',
                      }}
                      onClick={() => setAdminStatusFilter(tab.id)}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div style={{ position: 'relative', minWidth: 210, flex: 1, maxWidth: 300 }}>
                  <Search
                    size={14}
                    color="#52606d"
                    style={{ position: 'absolute', left: 9, top: 10 }}
                  />
                  <input
                    type="search"
                    className="xp-input"
                    style={{ paddingLeft: 29, paddingTop: 6, paddingBottom: 6, fontSize: 12 }}
                    value={adminSearch}
                    onChange={(e) => setAdminSearch(e.target.value)}
                    placeholder={
                      isPt ? 'Pesquisar autor, texto ou ID...' : 'Search author, text, or ID...'
                    }
                  />
                </div>
              </div>

              {adminActionError && (
                <div
                  style={{
                    padding: '8px 11px',
                    borderRadius: 6,
                    background: '#fde8e8',
                    border: '1px solid #e07b7b',
                    color: '#8f1d1d',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {adminActionError}
                </div>
              )}

              {/* Moderation Queue */}
              {adminLoading ? (
                <div style={{ fontSize: 13 }}>
                  {isPt ? 'Carregando fila de moderação...' : 'Loading moderation queue...'}
                </div>
              ) : filteredAdminEntries.length === 0 ? (
                <div style={{ fontSize: 13, color: '#486581' }}>
                  {isPt
                    ? 'Nenhum recado encontrado para o filtro selecionado.'
                    : 'No messages found for the selected filter.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {filteredAdminEntries.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        padding: 11,
                        borderRadius: 7,
                        background: '#ffffff',
                        border: '1px solid #b6c8e0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          flexWrap: 'wrap',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 800, color: '#0b2554' }}>
                            {item.author_name}{' '}
                            <span
                              style={{
                                fontSize: 11,
                                padding: '2px 8px',
                                borderRadius: 999,
                                marginLeft: 4,
                                background:
                                  item.status === 'approved'
                                    ? '#d4f5dd'
                                    : item.status === 'rejected'
                                      ? '#fde2e2'
                                      : '#fff3cd',
                                color: '#1f2933',
                              }}
                            >
                              {statusLabel(item.status)}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, marginTop: 4, color: '#1f2933' }}>
                            {item.message}
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          <button
                            type="button"
                            className="btn-xp-chrome"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            onClick={() => handleModerateAction(item.id, 'approve')}
                          >
                            <Check size={13} />
                            {t.guestbook.approveBtn}
                          </button>
                          <button
                            type="button"
                            className="btn-xp-chrome"
                            style={{ padding: '4px 9px', fontSize: 11.5 }}
                            onClick={() => handleModerateAction(item.id, 'reject')}
                          >
                            <XCircle size={13} />
                            {t.guestbook.rejectBtn}
                          </button>
                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              className="btn-xp-primary"
                              style={{
                                padding: '4px 9px',
                                fontSize: 11.5,
                                background: '#b91c1c',
                                borderColor: '#7f1d1d',
                              }}
                              onClick={() => handleModerateAction(item.id, 'delete')}
                            >
                              {isPt ? 'Confirmar Exclusão' : 'Confirm Delete'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-xp-chrome"
                              style={{ padding: '4px 9px', fontSize: 11.5, color: '#a31d15' }}
                              onClick={() => setConfirmDeleteId(item.id)}
                            >
                              <Trash2 size={13} />
                              {t.guestbook.deleteBtn}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Submission Metadata */}
                      <div
                        style={{
                          paddingTop: 6,
                          borderTop: '1px dashed #d5e2f2',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 12,
                          fontSize: 11,
                          color: '#52606d',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={11} />
                          {isPt ? 'Enviado:' : 'Submitted:'} {formatTimestamp(item.created_at)}
                        </span>
                        {item.moderated_at && (
                          <span>
                            {isPt ? 'Moderado:' : 'Moderated:'} {formatTimestamp(item.moderated_at)}
                          </span>
                        )}
                        {item.ip_hash_prefix && <span>IP-Hash: {item.ip_hash_prefix}</span>}
                        {item.user_agent && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Info size={11} />
                            {item.user_agent.slice(0, 64)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Visitor Message Submission Form */}
      <form
        onSubmit={handlePublicSubmit}
        className="xp-card"
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            fontWeight: 800,
            color: '#0a357d',
            fontSize: 15,
          }}
        >
          <MessageSquarePlus size={18} />
          <span>{isPt ? 'Deixar um Recado no Mural' : 'Leave a Message on the Wall'}</span>
        </div>

        {/* Honeypot anti-bot field (hidden offscreen) */}
        <div style={{ position: 'absolute', left: '-9999px', opacity: 0 }} aria-hidden="true">
          <label htmlFor="gb-website-hp">Website</label>
          <input
            id="gb-website-hp"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <label htmlFor="gb-author" style={{ fontSize: 12.5, fontWeight: 700 }}>
              {t.guestbook.nameLabel}
            </label>
            <span style={{ fontSize: 11, color: '#52606d' }}>{authorName.length}/40</span>
          </div>
          <input
            id="gb-author"
            type="text"
            maxLength={40}
            required
            className="xp-input"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder={t.guestbook.namePlaceholder}
            disabled={!isSupabaseConfigured || submitting}
          />
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <label htmlFor="gb-message" style={{ fontSize: 12.5, fontWeight: 700 }}>
              {t.guestbook.messageLabel}
            </label>
            <span style={{ fontSize: 11, color: '#52606d' }}>{message.length}/300</span>
          </div>
          <textarea
            id="gb-message"
            rows={3}
            maxLength={300}
            required
            className="xp-textarea"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.guestbook.messagePlaceholder}
            disabled={!isSupabaseConfigured || submitting}
          />
        </div>

        {submitError && (
          <div
            role="alert"
            style={{
              padding: '9px 12px',
              borderRadius: 6,
              background: '#fde8e8',
              border: '1px solid #e07b7b',
              color: '#8f1d1d',
              fontSize: 12.5,
              fontWeight: 600,
            }}
          >
            {submitError}
          </div>
        )}

        {submitSuccess && (
          <div
            role="status"
            style={{
              padding: '10px 12px',
              borderRadius: 6,
              background: '#e3f9e9',
              border: '1px solid #57b874',
              color: '#135729',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{submitSuccess}</span>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11.5,
              color: '#486581',
              maxWidth: 460,
            }}
          >
            <ShieldCheck size={14} color="#165cd4" style={{ flexShrink: 0 }} />
            {t.guestbook.securityNote}
          </span>

          <button
            type="submit"
            className="btn-xp-primary"
            disabled={!isSupabaseConfigured || submitting}
          >
            {submitting ? t.guestbook.submittingBtn : t.guestbook.submitBtn}
          </button>
        </div>
      </form>

      {/* Published Guestbook Cards + Search */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: '#0a357d' }}>
            {t.guestbook.publicWallTitle} ({filteredPublicEntries.length})
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {entries.length > 0 && (
              <div style={{ position: 'relative' }}>
                <Search
                  size={13}
                  color="#52606d"
                  style={{ position: 'absolute', left: 9, top: 9 }}
                />
                <input
                  type="search"
                  className="xp-input"
                  style={{ paddingLeft: 28, paddingTop: 5, paddingBottom: 5, fontSize: 12, width: 200 }}
                  value={publicSearch}
                  onChange={(e) => setPublicSearch(e.target.value)}
                  placeholder={isPt ? 'Consultar recados...' : 'Search messages...'}
                />
              </div>
            )}

            {isSupabaseConfigured && (
              <button
                type="button"
                className="btn-xp-chrome"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={fetchApprovedEntries}
                title={isPt ? 'Atualizar mural' : 'Refresh wall'}
              >
                <RefreshCw size={13} />
              </button>
            )}
          </div>
        </div>

        {loadingEntries ? (
          <div className="xp-card" style={{ fontSize: 13 }}>
            {isPt ? 'Carregando recados...' : 'Loading messages...'}
          </div>
        ) : loadError ? (
          <div className="xp-card" style={{ fontSize: 13, color: '#8f1d1d' }}>
            {loadError}
          </div>
        ) : filteredPublicEntries.length === 0 ? (
          <div className="xp-card" style={{ fontSize: 13, color: '#486581' }}>
            {t.guestbook.emptyWall}
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: 12,
            }}
          >
            {filteredPublicEntries.map((entry) => (
              <article
                key={entry.id}
                className="xp-card"
                style={{
                  background: 'linear-gradient(180deg, #ffffff 0%, #f0f6fe 100%)',
                  borderTop: '4px solid #2589ff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.55,
                    color: '#1f2933',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  “{entry.message}”
                </p>

                <div
                  style={{
                    paddingTop: 8,
                    borderTop: '1px solid #d5e2f2',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 11.5,
                    color: '#486581',
                  }}
                >
                  <strong style={{ color: '#0b2554' }}>{entry.author_name}</strong>
                  <span>{formatTimestamp(entry.created_at)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
