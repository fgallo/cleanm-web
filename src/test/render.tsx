import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";

import App from "@/App.tsx";

// Renders the whole application, with the providers main.tsx sets up, at the
// given URL. Retries are off so that a failed request fails the test at once.
// As in the application, what was fetched is asked for again each time a
// page shows it. A test of what a change makes stale passes `keepFetched`:
// then only what the application itself marked stale is asked for again.
export function renderApp({ route = "/", keepFetched = false } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: keepFetched ? Infinity : 0 },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
