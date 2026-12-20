import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { vi } from "vitest";
import { AppRoutes } from "../app/AppRoutes";

type FakeRoute = { status: number; body?: unknown };

/** A signed-in resident and a signed-in coordinator, as GET /api/auth/me returns them. */
export const residentUser = { userId: "u-resident", email: "asha@example.com", fullName: "Asha Rao", role: "resident", accountType: "civilian", isAdmin: false };
export const coordinatorUser = { userId: "u-coord", email: "c@ghmc.gov.in", fullName: "Ravi Kumar", role: "coordinator", accountType: "ghmc", isAdmin: false };

/** Routes that make the fake backend answer as if `user` were signed in. */
export const signedInAs = (user: typeof residentUser): Record<string, FakeRoute> => ({ "GET /api/auth/me": { status: 200, body: user } });

/** Replaces fetch with a fake backend keyed by "METHOD /path". Unknown routes answer 401. */
export function fakeBackend(routes: Record<string, FakeRoute>) {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? "GET"} ${url}`;
    const route = routes[key] ?? { status: 401, body: { message: "Unauthorised" } };
    return new Response(route.body === undefined ? null : JSON.stringify(route.body), { status: route.status });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** Renders the whole app at a URL, with a fresh query cache. */
export function renderApp(path = "/") {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return {
    user: userEvent.setup(),
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  };
}
