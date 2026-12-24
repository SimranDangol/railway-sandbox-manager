import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Dashboard, SandboxCard } from "./Dashboard";
import { api } from "./api";
import type { SandboxDTO } from "../../shared/types.ts";

vi.mock("./api", () => ({
  ApiError: class ApiError extends Error {
    constructor(
      readonly status: number,
      message: string
    ) {
      super(message);
    }
  },
  api: {
    authStatus: vi.fn(async () => ({ configured: true })),
    setAccessToken: vi.fn(),
    clearAccessToken: vi.fn(),
    list: vi.fn(async () => ({ sandboxes: [] })),
    create: vi.fn(async () => ({ id: "created" })),
    run: vi.fn(async () => ({
      exitCode: 0,
      stdout: "Linux sandbox\n",
      stderr: "",
      truncated: false,
      timedOut: false,
    })),
    destroy: vi.fn(async () => ({ ok: true })),
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sandbox: SandboxDTO = {
  id: "abc123def456",
  status: "RUNNING",
  image: "python:3.12-slim",
  createdAt: "2026-12-24T00:00:00Z",
  region: "us-west1",
  environmentId: "env-1",
  destroyAfterIdleMinutes: 60,
  sleepAfterIdleMinutes: null,
  failureReason: null,
};

function renderCard(s: SandboxDTO = sandbox) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <SandboxCard sandbox={s} />
    </QueryClientProvider>
  );
}

function renderDashboard() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <Dashboard />
    </QueryClientProvider>
  );
}

describe("SandboxCard", () => {
  it("shows the status badge and image", () => {
    renderCard();
    expect(screen.getByText("RUNNING")).toBeTruthy();
    expect(screen.getByText(/python:3.12-slim/)).toBeTruthy();
  });

  it("runs a command and renders the output", async () => {
    renderCard();
    fireEvent.change(screen.getByPlaceholderText("command to run inside"), {
      target: { value: "uname -a" },
    });
    fireEvent.click(screen.getByText("run"));
    await waitFor(() => expect(screen.getByText(/Linux sandbox/)).toBeTruthy());
  });

  it("hides the command row for destroyed sandboxes", () => {
    renderCard({ ...sandbox, status: "DESTROYED" });
    expect(screen.queryByPlaceholderText("command to run inside")).toBeNull();
    expect(screen.getByText("destroy").hasAttribute("disabled")).toBe(true);
  });
});

describe("Dashboard access", () => {
  it("does not show sandbox controls when access is not configured", async () => {
    vi.mocked(api.authStatus).mockResolvedValueOnce({ configured: false });
    renderDashboard();

    expect(await screen.findByText(/SANDBOX_MANAGER_ACCESS_TOKEN/)).toBeTruthy();
    expect(screen.queryByText("spin up")).toBeNull();
    expect(api.list).not.toHaveBeenCalled();
  });

  it("unlocks the dashboard only after the access token is accepted", async () => {
    vi.mocked(api.authStatus).mockResolvedValueOnce({ configured: true });
    vi.mocked(api.list).mockResolvedValueOnce({ sandboxes: [] });
    renderDashboard();

    fireEvent.change(await screen.findByLabelText("Access token"), {
      target: { value: "owner-secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "unlock" }));

    expect(await screen.findByText(/No sandboxes yet/)).toBeTruthy();
    expect(api.setAccessToken).toHaveBeenCalledWith("owner-secret");
  });
});
