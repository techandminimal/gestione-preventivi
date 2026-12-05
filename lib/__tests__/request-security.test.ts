import { describe, it, expect } from "vitest";
import { isMutationRequest, isSafeMutationRequest } from "../request-security";

describe("request-security", () => {
  it("identifies mutating HTTP methods", () => {
    expect(isMutationRequest("POST")).toBe(true);
    expect(isMutationRequest("patch")).toBe(true);
    expect(isMutationRequest("DELETE")).toBe(true);
    expect(isMutationRequest("GET")).toBe(false);
  });

  it("allows safe same-origin mutations and blocks cross-site", () => {
    expect(
      isSafeMutationRequest({
        method: "GET",
        origin: null,
        secFetchSite: "cross-site",
        currentOrigin: "https://app.example.com",
      })
    ).toBe(true);

    expect(
      isSafeMutationRequest({
        method: "POST",
        origin: "https://app.example.com",
        secFetchSite: "same-origin",
        currentOrigin: "https://app.example.com",
      })
    ).toBe(true);

    expect(
      isSafeMutationRequest({
        method: "POST",
        origin: "https://evil.com",
        secFetchSite: "cross-site",
        currentOrigin: "https://app.example.com",
      })
    ).toBe(false);

    expect(
      isSafeMutationRequest({
        method: "POST",
        origin: null,
        secFetchSite: "same-origin",
        currentOrigin: "https://app.example.com",
      })
    ).toBe(false);
  });
});
