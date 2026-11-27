import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
    state: State = {
        hasError: false,
        error: null,
        errorInfo: null,
    };

    static getDerivedStateFromError(error: Error): State {
        return {
            hasError: true,
            error,
            errorInfo: null,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("ERRO CAPTURADO PELO REACT:", error);
        console.error("COMPONENTE COM ERRO:", errorInfo.componentStack);

        this.setState({ errorInfo });
    }

    render() {
        if (this.state.hasError) {
            const { error, errorInfo } = this.state;

            return (
                <div className="min-h-screen bg-gray-100 p-8 text-gray-900">
                    <div className="mx-auto max-w-4xl rounded-xl bg-white p-8 shadow">

                        <h1 className="mb-4 text-2xl font-bold text-red-600">
                            Ops! Algo deu errado.
                        </h1>

                        <p className="mb-6 text-gray-600">
                            Ocorreu um erro inesperado ao carregar esta página.
                        </p>

                        {import.meta.env.DEV && (
                            <div className="space-y-4">

                                <div>
                                    <h2 className="font-semibold">
                                        Mensagem do erro
                                    </h2>

                                    <pre className="mt-2 overflow-auto rounded bg-red-50 p-4 text-sm text-red-800">
                                        {error?.message}
                                    </pre>
                                </div>

                                <div>
                                    <h2 className="font-semibold">
                                        Stack trace
                                    </h2>

                                    <pre className="mt-2 max-h-80 overflow-auto rounded bg-gray-900 p-4 text-xs text-green-400">
                                        {error?.stack}
                                    </pre>
                                </div>

                                <div>
                                    <h2 className="font-semibold">
                                        Componente onde ocorreu o erro
                                    </h2>

                                    <pre className="mt-2 max-h-80 overflow-auto rounded bg-gray-900 p-4 text-xs text-yellow-300">
                                        {errorInfo?.componentStack}
                                    </pre>
                                </div>

                            </div>
                        )}

                        <button
                            onClick={() => window.location.reload()}
                            className="mt-6 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
                        >
                            Recarregar página
                        </button>

                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}