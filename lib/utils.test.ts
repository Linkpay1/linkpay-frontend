import { describe, it, expect } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("joins truthy class names", () => {
    expect(cn("foo", "bar", false && "ignored", null, undefined, "baz")).toBe("foo bar baz");
  });

  it("returns an empty string when no classes are provided", () => {
    expect(cn()).toBe("");
  });
});
