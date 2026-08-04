import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { App } from '@/App';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ApiError } from '@/lib/apiClient';
import '@/index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Socket pushes keep order data fresh, so aggressive refetching would be
      // wasted requests. Refetch on reconnect instead, to catch anything missed
      // while the tab was offline.
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // 4xx will not fix itself; retrying just delays the error message.
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
        return failureCount < 2;
      },
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
    },
    mutations: {
      // Never auto-retry a mutation: replaying POST /orders would place a second
      // order. Retrying is the user's decision.
      retry: false,
    },
  },
});

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

createRoot(container).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>,
);
