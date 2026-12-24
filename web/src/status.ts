export type StatusTone = "ok" | "warn" | "bad" | "info";

export function statusTone(status: string): StatusTone {
  switch (status) {
    case "RUNNING":
      return "ok";
    case "SLEEPING":
      return "warn";
    case "FAILED":
    case "DESTROYED":
      return "bad";
    default:
      // PROVISIONING and any status Railway adds later default to in-flight.
      return "info";
  }
}
