import {Component, ErrorInfo, ReactNode, StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

class AppErrorBoundary extends Component<{children: ReactNode}, {error: Error | null}> {
  declare props: {children: ReactNode};
  state: {error: Error | null} = {error: null};

  constructor(props: {children: ReactNode}) {
    super(props);
  }

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center font-sans">
          <div className="max-w-md bg-white border border-rose-200 rounded-2xl p-6 shadow-sm space-y-3">
            <h2 className="text-base font-extrabold text-rose-700">Terjadi Gangguan Saat Membuka Aplikasi</h2>
            <p className="text-xs text-slate-600 break-words">{this.state.error.message}</p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Muat Ulang
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.removeItem('slrt_records');
                    localStorage.removeItem('slrt_session');
                  } catch {}
                  window.location.reload();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Reset Cache &amp; Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
