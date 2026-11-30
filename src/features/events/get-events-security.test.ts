import { describe, expect, it, vi } from "vitest";

const fileSystem = vi.hoisted(() => ({
  lstatSync: vi.fn(() => ({
    isDirectory: () => true,
    isFile: () => false,
    isSymbolicLink: () => true,
  })),
  readdirSync: vi.fn(() => []),
  readFileSync: vi.fn(() => ""),
}));

vi.mock("node:fs", () => fileSystem);

import { getAllEvents } from "@/features/events/get-events";

describe("event content filesystem boundary", () => {
  it("rejects symlinked content before reading it", () => {
    expect(() => getAllEvents()).toThrow(/not a symbolic link/);
    expect(fileSystem.readFileSync).not.toHaveBeenCalled();
  });
});
