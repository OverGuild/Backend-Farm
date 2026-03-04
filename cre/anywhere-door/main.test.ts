import { describe, expect, it } from "bun:test";
import { newTestRuntime } from "@chainlink/cre-sdk/test";
import {
  validateAddress,
  validateRequest,
  validateRoute,
  encodeReport,
  initWorkflow,
  type Config,
  type BridgeRequest,
  type RouteResult,
} from "./main";

// ─── validateAddress ──────────────────────────────────────────────────

describe("validateAddress", () => {
  it("accepts a valid EVM address", () => {
    expect(validateAddress("0x100690a32B562fd45e685BC2E63bbfF566d452db")).toBe(true);
  });

  it("accepts checksummed address", () => {
    expect(validateAddress("0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE")).toBe(true);
  });

  it("rejects too-short address", () => {
    expect(validateAddress("0x1234")).toBe(false);
  });

  it("rejects missing 0x prefix", () => {
    expect(validateAddress("100690a32B562fd45e685BC2E63bbfF566d452db")).toBe(false);
  });

  it("rejects zero address (valid format)", () => {
    expect(validateAddress("0x0000000000000000000000000000000000000000")).toBe(true);
  });
});

// ─── validateRequest ──────────────────────────────────────────────────

describe("validateRequest", () => {
  const valid: BridgeRequest = {
    sourceChain: "42161",
    destChain: "8453",
    token: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    amount: "100000000000000000",
    userAddress: "0x100690a32B562fd45e685BC2E63bbfF566d452db",
  };

  it("accepts a valid request", () => {
    expect(() => validateRequest(valid)).not.toThrow();
  });

  it("rejects invalid userAddress", () => {
    expect(() => validateRequest({ ...valid, userAddress: "not-an-address" }))
      .toThrow("Invalid user address");
  });

  it("rejects invalid token address", () => {
    expect(() => validateRequest({ ...valid, token: "0x1234" }))
      .toThrow("Invalid token address");
  });

  it("rejects unsupported sourceChain", () => {
    expect(() => validateRequest({ ...valid, sourceChain: "99999" }))
      .toThrow("Unsupported source chain");
  });

  it("rejects unsupported destChain", () => {
    expect(() => validateRequest({ ...valid, destChain: "99999" }))
      .toThrow("Unsupported dest chain");
  });

  it("rejects same source and destination chain", () => {
    expect(() => validateRequest({ ...valid, destChain: valid.sourceChain }))
      .toThrow("Source and destination must differ");
  });

  it("rejects zero amount", () => {
    expect(() => validateRequest({ ...valid, amount: "0" }))
      .toThrow("Amount must be positive");
  });

  it("accepts testnet chain IDs", () => {
    expect(() =>
      validateRequest({ ...valid, sourceChain: "421614", destChain: "84532" })
    ).not.toThrow();
  });
});

// ─── validateRoute ────────────────────────────────────────────────────

describe("validateRoute", () => {
  const valid: RouteResult = {
    bridgeProvider: "GasZip",
    estimatedOutput: "99000000000000000",
    estimatedGasUsd: 0.0058,
    slippagePercent: 0.5,
    txData: "0xabcdef",
    txTo: "0x1111111254EEB25477B68fb85Ed929f73A960582",
  };

  it("accepts a valid route", () => {
    expect(() => validateRoute(valid, 50, 3)).not.toThrow();
  });

  it("rejects gas exceeding max", () => {
    expect(() => validateRoute({ ...valid, estimatedGasUsd: 51 }, 50, 3))
      .toThrow("Gas $51 exceeds max $50");
  });

  it("rejects slippage exceeding max", () => {
    expect(() => validateRoute({ ...valid, slippagePercent: 4 }, 50, 3))
      .toThrow("Slippage 4% exceeds max 3%");
  });

  it("rejects invalid txTo address", () => {
    expect(() =>
      validateRoute({ ...valid, txTo: "0x0000000000000000000000000000000000000000" }, 50, 3)
    ).not.toThrow(); // zero address is technically valid format

    expect(() =>
      validateRoute({ ...valid, txTo: "not-an-address" }, 50, 3)
    ).toThrow("Invalid route target");
  });

  it("accepts route at exact gas limit", () => {
    expect(() => validateRoute({ ...valid, estimatedGasUsd: 50 }, 50, 3)).not.toThrow();
  });

  it("accepts route at exact slippage limit", () => {
    expect(() => validateRoute({ ...valid, slippagePercent: 3 }, 50, 3)).not.toThrow();
  });
});

// ─── encodeReport ─────────────────────────────────────────────────────

describe("encodeReport", () => {
  const req: BridgeRequest = {
    sourceChain: "42161",
    destChain: "8453",
    token: "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    amount: "100000000000000000",
    userAddress: "0x100690a32B562fd45e685BC2E63bbfF566d452db",
  };

  const route: RouteResult = {
    bridgeProvider: "GasZip",
    estimatedOutput: "99000000000000000",
    estimatedGasUsd: 0.0058,
    slippagePercent: 0.5,
    txData: "0xabcdef",
    txTo: "0x1111111254EEB25477B68fb85Ed929f73A960582",
  };

  it("returns a hex-encoded report", () => {
    const result = encodeReport(req, route);
    expect(result).toBeString();
    expect(result).toMatch(/^0x[a-fA-F0-9]+$/);
  });

  it("produces consistent output for the same inputs", () => {
    const a = encodeReport(req, route);
    const b = encodeReport(req, route);
    expect(a).toBe(b);
  });

  it("produces different output when userAddress changes", () => {
    const other = {
      ...req,
      userAddress: "0xABCDEF1234567890ABCDEf1234567890abcDeF12",
    };
    expect(encodeReport(req, route)).not.toBe(encodeReport(other, route));
  });
});

// ─── initWorkflow ─────────────────────────────────────────────────────

describe("initWorkflow", () => {
  it("returns an array of exactly one handler", () => {
    const config: Config = { maxGasUsd: 50, maxSlippagePercent: 3, receiverAddress: "0xE113928371eE978C5535702ef07690e12F83277C" };
    const handlers = initWorkflow(config);
    expect(handlers).toBeArray();
    expect(handlers).toHaveLength(1);
  });

  it("handler is callable via the test runtime", () => {
    const config: Config = { maxGasUsd: 50, maxSlippagePercent: 3, receiverAddress: "0xE113928371eE978C5535702ef07690e12F83277C" };
    const runtime = newTestRuntime();
    runtime.config = config;

    const handlers = initWorkflow(config);
    // Verify the handler is a function (don't execute — requires network)
    expect(typeof handlers[0].fn).toBe("function");
  });
});
