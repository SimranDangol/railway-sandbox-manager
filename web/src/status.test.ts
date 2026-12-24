import { describe, expect, it } from "vitest";
import { statusTone } from "./status";

describe("statusTone", () => {
  it("maps known statuses to tones", () => {
    expect(statusTone("RUNNING")).toBe("ok");
    expect(statusTone("SLEEPING")).toBe("warn");
    expect(statusTone("FAILED")).toBe("bad");
    expect(statusTone("DESTROYED")).toBe("bad");
  });

  it("defaults unknown and in-flight statuses to info", () => {
    expect(statusTone("PROVISIONING")).toBe("info");
    expect(statusTone("SOME_FUTURE_STATUS")).toBe("info");
    expect(statusTone("")).toBe("info");
  });
});
