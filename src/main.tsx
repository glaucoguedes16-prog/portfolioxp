import React from 'react';
import ReactDOM from 'react-dom/client';
import { LanguageProvider } from './i18n/LanguageContext';
import { App } from './App';
import './styles/theme.css';

declare global {
  interface Window {
    __GLAUCO_OS_BOOTED__?: boolean;
    __GLAUCO_OS_ERRORS__?: string[];
    __SHOW_GLAUCO_FALLBACK__?: (reason?: string) => void;
  }
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  componentStack: string;
}

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '', componentStack: '' };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.stack || error?.message || 'Erro inesperado na inicialização do Glauco OS.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[Glauco OS Boot Error]', error, info);
    this.setState({
      componentStack: info?.componentStack || '',
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'radial-gradient(circle at top, #123b8c 0%, #051433 70%)',
            color: '#111827',
            fontFamily: 'Segoe UI, Tahoma, sans-serif',
            padding: 20,
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 580,
              background: '#ece9d8',
              border: '3px solid #0054e3',
              borderRadius: '8px 8px 4px 4px',
              boxShadow: '0 18px 48px rgba(0, 0, 0, 0.65)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                background: 'linear-gradient(180deg, #0997ff 0%, #0053ee 40%, #0050ee 88%, #06f 100%)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 14,
                padding: '9px 14px',
              }}
            >
              Glauco OS — Recuperação de Falha de Renderização
            </div>
            <div style={{ padding: 20 }}>
              <p style={{ marginTop: 0, fontSize: 14, lineHeight: 1.5 }}>
                Ocorreu um erro durante a renderização do ambiente gráfico:
              </p>
              <pre
                style={{
                  background: '#07142b',
                  color: '#7dd3fc',
                  padding: 12,
                  borderRadius: 4,
                  fontSize: 12,
                  maxHeight: 200,
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {this.state.errorMessage}
                {this.state.componentStack ? `
${this.state.componentStack}` : ''}
              </pre>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.clear();
                    sessionStorage.clear();
                  } catch {
                    // Ignore
                  }
                  window.location.reload();
                }}
                style={{
                  marginTop: 12,
                  padding: '9px 18px',
                  borderRadius: 4,
                  border: '1px solid #1e3a8a',
                  background: 'linear-gradient(180deg, #3b82f6 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Limpar Cache Local e Reiniciar Glauco OS
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootEl = document.getElementById('root');

if (!rootEl) {
  window.__SHOW_GLAUCO_FALLBACK__?.('[Erro Crítico] Elemento #root não encontrado no DOM.');
} else {
  window.__GLAUCO_OS_BOOTED__ = true;
  const fallbackEl = document.getElementById('glauco-boot-fallback');
  if (fallbackEl) {
    fallbackEl.classList.remove('visible');
  }

  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <RootErrorBoundary>
        <LanguageProvider>
          <App />
        </LanguageProvider>
      </RootErrorBoundary>
    </React.StrictMode>
  );
}
