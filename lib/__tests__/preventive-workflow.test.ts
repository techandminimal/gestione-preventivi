import { describe, it, expect } from "vitest";
import { canRespondToPreventive } from "../preventive-workflow";

describe("preventive-workflow", () => {
  it("allows customer response only when status is sent", () => {
    expect(canRespondToPreventive("sent")).toBe(true);
    expect(canRespondToPreventive("draft")).toBe(false);
    expect(canRespondToPreventive("accepted")).toBe(false);
    expect(canRespondToPreventive("rejected")).toBe(false);
  });
});
