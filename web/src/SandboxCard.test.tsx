import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SandboxCard } from "./Dashboard";
import type { SandboxDTO } from "../../shared/types.ts";

vi.mock("./api", () => ({
  api: {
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

afterEach(cleanup);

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
