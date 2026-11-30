import React from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { FirebaseProvider } from './contexts/FirebaseContext.tsx';
import './index.css';

const isAdminEntryUrl =
  typeof window !== 'undefined' &&
  (/\/noentry(?:area)?\/?$/i.test(window.location.pathname) ||
    new URLSearchParams(window.location.search).has('noentryarea') ||
    new URLSearchParams(window.location.search).has('noentry') ||
    window.location.hash.toLowerCase().includes('noentry'));

if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isAdminEntryUrl) {
  registerSW({ immediate: true });
}

interface BoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF3E3] text-[#1E1612] p-6">
          <div className="max-w-md w-full bg-[#FFFDF7] border-2 border-[#1E1612] p-7 text-center space-y-4">
            <h1 className="font-display text-2xl text-[#1E1612]">
              Annapurna Restaurant
            </h1>
            <p className="text-sm text-[#5A483A]">
              Something went wrong while loading the menu page. Please reload to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#B3261E] hover:bg-[#931E17] text-[#FFFDF7] text-sm font-semibold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </AppErrorBoundary>
);
