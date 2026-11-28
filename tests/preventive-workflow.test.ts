import { describe, expect, it } from "vitest";
import {
  canRespondToPreventive,
  PREVENTIVE_STATUSES,
} from "../lib/preventive-workflow";
import {
  isMutationRequest,
  isSafeMutationRequest,
} from "../lib/request-security";
import { isAuthorizedCronRequest } from "../lib/cron-auth";

describe("preventive workflow", () => {
  it("allows public response only for sent quotes", () => {
    expect(canRespondToPreventive("sent")).toBe(true);
    expect(canRespondToPreventive("draft")).toBe(false);
    expect(canRespondToPreventive("accepted")).toBe(false);
  });

  describe("request security", () => {
    it("rejects mutations from a cross-site origin", () => {
      expect(
        isSafeMutationRequest({
          method: "POST",
          origin: "https://attacker.example",
          secFetchSite: "cross-site",
          currentOrigin: "https://gestionale.example",
        })
      ).toBe(false);
    });

    describe("cron authorization", () => {
      it("requires CRON_SECRET in production", () => {
        expect(
          isAuthorizedCronRequest({
            authorization: null,
            cronSecret: undefined,
            nodeEnv: "production",
          })
        ).toBe(false);
      });

      it("accepts only the configured bearer secret", () => {
        expect(
          isAuthorizedCronRequest({
            authorization: "Bearer secret-ok",
            cronSecret: "secret-ok",
            nodeEnv: "production",
          })
        ).toBe(true);

        expect(
          isAuthorizedCronRequest({
            authorization: "Bearer secret-wrong",
            cronSecret: "secret-ok",
            nodeEnv: "production",
          })
        ).toBe(false);
      });

      it("rejects the absence of both cron credentials", () => {
        expect(
          isAuthorizedCronRequest({
            authorization: null,
            cronSecret: "secret-ok",
            nodeEnv: "development",
          })
        ).toBe(false);
      });
    });

    it("rejects same-site subdomains that do not match the application origin", () => {
      expect(
        isSafeMutationRequest({
          method: "PUT",
          origin: "https://evil.gestionale.example",
          secFetchSite: "same-site",
          currentOrigin: "https://gestionale.example",
        })
      ).toBe(false);
    });

    it("allows mutations from the configured application origin", () => {
      expect(
        isSafeMutationRequest({
          method: "DELETE",
          origin: "https://gestionale.example",
          secFetchSite: "same-origin",
          currentOrigin: "https://gestionale.example",
        })
      ).toBe(true);
    });

    it("does not apply the origin guard to read-only requests", () => {
      expect(isMutationRequest("GET")).toBe(false);
      expect(
        isSafeMutationRequest({
          method: "GET",
          origin: "https://attacker.example",
          secFetchSite: "cross-site",
          currentOrigin: "https://gestionale.example",
        })
      ).toBe(true);
    });

    it("rejects mutating requests without Origin metadata", () => {
      expect(
        isSafeMutationRequest({
          method: "POST",
          origin: null,
          secFetchSite: "same-origin",
          currentOrigin: "https://gestionale.example",
        })
      ).toBe(false);
    });
  });

  it("contains the complete supported status set", () => {
    expect(PREVENTIVE_STATUSES).toEqual([
      "draft",
      "sent",
      "accepted",
      "rejected",
      "cancelled",
      "failed",
    ]);
  });
});
