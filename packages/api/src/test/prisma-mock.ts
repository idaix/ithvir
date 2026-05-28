import { mockDeep, mockReset } from "vitest-mock-extended";
import { beforeEach, vi } from "vitest";
import type { PrismaClient } from "@ithvir/db";

// Single typed mock instance shared across all tests
export const prismaMock = mockDeep<PrismaClient>();

// Auto-reset all mock state before each test
beforeEach(() => {
  mockReset(prismaMock);
});

// Tell Vitest: when any file imports '@ithvir/db', give them our mock client instead
vi.mock("@ithvir/db", async (importOriginal) => {
  const actual = await importOriginal() as any;
  return {
    ...actual,
    default: prismaMock,
  };
});
