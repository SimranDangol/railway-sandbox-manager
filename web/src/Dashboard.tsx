import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ExecResult, type SandboxDTO } from "./api";
import { statusTone } from "./status";

const POLL_MS = 3000;

export function SandboxCard({ sandbox }: { sandbox: SandboxDTO }) {
  const queryClient = useQueryClient();
  const [command, setCommand] = useState("uname -a");
  const [result, setResult] = useState<ExecResult | null>(null);

  const run = useMutation({
    mutationFn: () => api.run(sandbox.id, command),
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["sandboxes"] });
    },
    onError: (e) => setResult({ exitCode: null, stdout: "", stderr: `error: ${String(e)}`, truncated: false, timedOut: false }),
  });

  const destroy = useMutation({
    mutationFn: () => api.destroy(sandbox.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["sandboxes"] }),
  });

  const dead = sandbox.status === "DESTROYED" || sandbox.status === "FAILED";

  return (
    <div className="card">
      <div className="card-head">
        <code className="sandbox-id">{sandbox.id.slice(0, 8)}</code>
        <span className={`badge ${statusTone(sandbox.status)}`}>{sandbox.status}</span>
        <button className="danger" onClick={() => destroy.mutate()} disabled={dead || destroy.isPending}>
          {destroy.isPending ? "destroying…" : "destroy"}
        </button>
      </div>
      <div className="card-meta">
        {sandbox.image ?? "railway base image"} · {sandbox.region} · idle-destroy{" "}
        {sandbox.destroyAfterIdleMinutes ?? "never"}m
        {sandbox.failureReason ? ` · ${sandbox.failureReason}` : ""}
      </div>
      {!dead && (
        <div className="exec-row">
          <input
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !run.isPending && command.trim() && run.mutate()}
            placeholder="command to run inside"
          />
          <button onClick={() => run.mutate()} disabled={run.isPending || !command.trim()}>
            {run.isPending ? "running…" : "run"}
          </button>
        </div>
      )}
      {result && (
        <pre className={result.exitCode === 0 ? "output ok-text" : "output bad-text"}>
          {result.stdout}
          {result.stderr}
          {result.exitCode !== null && result.exitCode !== 0 && `\n(exit ${result.exitCode}${result.timedOut ? ", timed out" : ""}${result.truncated ? ", truncated" : ""})`}
        </pre>
      )}
    </div>
  );
}

export function Dashboard() {
  const queryClient = useQueryClient();
  const [image, setImage] = useState("");

  const sandboxes = useQuery({
    queryKey: ["sandboxes"],
    queryFn: api.list,
    refetchInterval: POLL_MS,
    retry: 1,
  });

  const create = useMutation({
    mutationFn: () => api.create(image.trim() ? { image: image.trim() } : {}),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["sandboxes"] }),
  });

  const error = sandboxes.error ?? create.error;

  return (
    <main>
      <header>
        <h1>Sandbox Manager</h1>
        <p>Spin up ephemeral Railway containers, watch them transition, run commands, destroy them.</p>
      </header>

      <form
        className="create-row"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <input
          value={image}
          onChange={(e) => setImage(e.target.value)}
          placeholder="image (optional), e.g. python:3.12-slim"
        />
        <button type="submit" disabled={create.isPending}>
          {create.isPending ? "creating…" : "spin up"}
        </button>
      </form>

      {error && <div className="error">{String(error)}</div>}

      {sandboxes.isLoading && <p className="muted">loading…</p>}

      <section className="grid">
        {sandboxes.data?.sandboxes.map((s) => (
          <SandboxCard key={s.id} sandbox={s} />
        ))}
        {sandboxes.data?.sandboxes.length === 0 && (
          <p className="muted">No sandboxes yet — spin one up above.</p>
        )}
      </section>
    </main>
  );
}
