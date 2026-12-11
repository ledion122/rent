import { Component, ErrorInfo, ReactNode } from 'react';

interface State { error: Error | null }

/** Catches render errors so one broken page never blanks the whole app. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const sq = document.documentElement.lang !== 'en';
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-center p-6 bg-surface">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-3xl font-black mb-6">!</div>
        <h1 className="text-2xl font-extrabold">{sq ? 'Diçka shkoi keq' : 'Something went wrong'}</h1>
        <p className="text-secondary-500 mt-2 max-w-sm">
          {sq ? 'Ndodhi një gabim i papritur. Provo ta rifreskosh faqen.' : 'An unexpected error happened. Try reloading the page.'}
        </p>
        <div className="flex gap-3 mt-6">
          <button className="btn-outline" onClick={() => { this.setState({ error: null }); window.location.assign(window.location.pathname.includes('index.html') ? '#/' : '/'); }}>
            {sq ? 'Ballina' : 'Home'}
          </button>
          <button className="btn-primary" onClick={() => window.location.reload()}>{sq ? 'Rifresko' : 'Reload'}</button>
        </div>
      </div>
    );
  }
}
