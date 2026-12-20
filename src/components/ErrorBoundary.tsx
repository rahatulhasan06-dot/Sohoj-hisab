import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'অপ্রত্যাশিত সমস্যা হয়েছে।',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Sohoj Hisab ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="glass-solid rounded-3xl p-8 max-w-md w-full text-center space-y-4">
            <div className="text-3xl font-bold" style={{ color: 'var(--expense)' }}>
              দুঃখিত, একটি সমস্যা হয়েছে
            </div>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              অ্যাপটি পুনরায় লোড করলে সমস্যাটি ঠিক হয়ে যাবে। আপনার সংরক্ষিত হিসাব নিরাপদ আছে।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 rounded-2xl font-bold text-white cursor-pointer"
              style={{ background: 'var(--accent-grad)' }}
            >
              পুনরায় লোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
