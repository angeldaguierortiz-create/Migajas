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
      message: error?.message || 'Ocurrió un error inesperado.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF8F3] flex items-center justify-center p-5">
          <div className="max-w-[440px] w-full rounded-2xl bg-white border-[1.5px] border-[#4A2511] p-6 text-center shadow-sm">
            <img
              src="/assets/aistudio/migaja_ico__1__45850884.png"
              alt="Migaja"
              className="w-16 h-16 mx-auto mb-3 object-contain"
            />
            <h1 className="font-display text-xl font-bold text-[#4A2511] mb-2">
              Algo salió mal en tu cocina
            </h1>
            <p className="text-sm text-[#7A523B] mb-4 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 px-4 rounded-2xl bg-[#4A2511] text-white font-semibold text-sm cursor-pointer"
            >
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
