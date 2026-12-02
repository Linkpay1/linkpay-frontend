import { describe, it, expect } from "vitest";
import { statusVariant } from "./status";

describe("statusVariant", () => {
  it("maps successful statuses to success", () => {
    expect(statusVariant("completed")).toBe("success");
    expect(statusVariant("paid")).toBe("success");
    expect(statusVariant("success")).toBe("success");
  });

  it("maps pending statuses to warn", () => {
    expect(statusVariant("pending")).toBe("warn");
    expect(statusVariant("processing")).toBe("warn");
  });

  it("maps failed statuses to danger", () => {
    expect(statusVariant("failed")).toBe("danger");
    expect(statusVariant("error")).toBe("danger");
    expect(statusVariant("declined")).toBe("danger");
  });

  it("maps refunded statuses to info", () => {
    expect(statusVariant("refunded")).toBe("info");
  });

  it("falls back to neutral for unknown statuses", () => {
    expect(statusVariant("whatever")).toBe("neutral");
    expect(statusVariant("")).toBe("neutral");
  });
});
