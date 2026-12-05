import {
  COMPUTER_SERVER_FULL_ERROR,
  COMPUTER_SPACE_FULL_ERROR,
  normalizeRunError,
} from "@rakazo/core";
import { expect, it } from "vitest";
import { computerRunError } from "./run-computer.js";

it("tells a full server or space as it is, not as a failed start", () => {
  expect(
    computerRunError(new Error("Computer limit reached for this server (max: 2 running)")),
  ).toBe(COMPUTER_SERVER_FULL_ERROR);
  expect(computerRunError(new Error("Computer limit reached for space (max: 3)"))).toBe(
    COMPUTER_SPACE_FULL_ERROR,
  );
  expect(computerRunError(new Error("boom"))).toBe("The computer did not start. Try again.");
});

it("keeps the full-server text through the run error summary", () => {
  expect(normalizeRunError(COMPUTER_SERVER_FULL_ERROR).summary).toBe(COMPUTER_SERVER_FULL_ERROR);
});
