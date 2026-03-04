/**
 * Cyber-Cat Anywhere Door — CRE Workflow
 *
 * HTTP-triggered workflow that fetches Li.Fi bridge routes,
 * validates with anti-hallucination guardrails, signs a report,
 * and writes it to the AnywhereDoorReceiver contract on-chain.
 */
import {
  HTTPCapability,
  HTTPClient,
  EVMClient,
  handler,
  Runner,
  type Runtime,
  type HTTPPayload,
} from "@chainlink/cre-sdk";
import { json, ok, consensusIdenticalAggregation } from "@chainlink/cre-sdk";
import { prepareReportRequest } from "@chainlink/cre-sdk";
import { encodeAbiParameters, parseAbiParameters, type Hex } from "viem";

// ─── Config ──────────────────────────────────────────────────────────

export type Config = {
  maxGasUsd: number;
  maxSlippagePercent: number;
  receiverAddress: string;
};

// ─── Types ───────────────────────────────────────────────────────────

export interface BridgeRequest {
  sourceChain: string;
  destChain: string;
  token: string;
  amount: string;
  userAddress: string;
}

export interface RouteResult {
  bridgeProvider: string;
  estimatedOutput: string;
  estimatedGasUsd: number;
  slippagePercent: number;
  txData: string;
  txTo: string;
}

// ─── Constants ───────────────────────────────────────────────────────

const ALLOWED_CHAIN_IDS = [
  // Testnets
  "421614", "84532", "11155111", "11155420",
  // Mainnets (for simulation/production)
  "42161", "8453", "1", "10",
];
const LIFI_API_URL = "https://li.quest/v1/quote";

// ─── Validation ──────────────────────────────────────────────────────

export function validateAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function validateRequest(req: BridgeRequest): void {
  if (!validateAddress(req.userAddress)) throw new Error(`Invalid user address: ${req.userAddress}`);
  if (!validateAddress(req.token)) throw new Error(`Invalid token address: ${req.token}`);
  if (!ALLOWED_CHAIN_IDS.includes(req.sourceChain)) throw new Error(`Unsupported source chain: ${req.sourceChain}`);
  if (!ALLOWED_CHAIN_IDS.includes(req.destChain)) throw new Error(`Unsupported dest chain: ${req.destChain}`);
  if (req.sourceChain === req.destChain) throw new Error("Source and destination must differ");
  if (BigInt(req.amount) <= 0n) throw new Error("Amount must be positive");
}

export function validateRoute(route: RouteResult, maxGas: number, maxSlip: number): void {
  if (route.estimatedGasUsd > maxGas) throw new Error(`Gas $${route.estimatedGasUsd} exceeds max $${maxGas}`);
  if (route.slippagePercent > maxSlip) throw new Error(`Slippage ${route.slippagePercent}% exceeds max ${maxSlip}%`);
  if (!validateAddress(route.txTo)) throw new Error(`Invalid route target: ${route.txTo}`);
}

// ─── Report Encoding ────────────────────────────────────────────────

export function encodeReport(req: BridgeRequest, route: RouteResult): Hex {
  return encodeAbiParameters(
    parseAbiParameters(
      "address userAddress, uint256 sourceChain, uint256 destChain, address token, uint256 amount, string bridgeProvider, uint256 estimatedOutput, bytes txData, address txTo"
    ),
    [
      req.userAddress as `0x${string}`,
      BigInt(req.sourceChain),
      BigInt(req.destChain),
      req.token as `0x${string}`,
      BigInt(req.amount),
      route.bridgeProvider,
      BigInt(route.estimatedOutput),
      route.txData as `0x${string}`,
      route.txTo as `0x${string}`,
    ]
  );
}

// ─── Workflow Handler ────────────────────────────────────────────────

const httpCapability = new HTTPCapability();
const httpClient = new HTTPClient();
// Target: Arbitrum Sepolia
const evmClient = new EVMClient(EVMClient.SUPPORTED_CHAIN_SELECTORS["ethereum-testnet-sepolia-arbitrum-1"]);

export const onHttpTrigger = (
  runtime: Runtime<Config>,
  triggerPayload: HTTPPayload
): string => {
  // 1. Parse request from HTTP trigger input
  const bodyStr = new TextDecoder().decode(triggerPayload.input);
  const request: BridgeRequest = JSON.parse(bodyStr);

  runtime.log(`🚪 Bridge request: ${request.sourceChain} → ${request.destChain}`);
  validateRequest(request);

  // 2. Fetch route from Li.Fi via HTTPClient (consensus across nodes)
  const fetchRoute = httpClient.sendRequest(
    runtime,
    (sendRequester) => {
      const url =
        `${LIFI_API_URL}?` +
        `fromChain=${request.sourceChain}` +
        `&toChain=${request.destChain}` +
        `&fromToken=${request.token}` +
        `&toToken=${request.token}` +
        `&fromAmount=${request.amount}` +
        `&fromAddress=${request.userAddress}`;

      const response = sendRequester.sendRequest({ url, method: "GET" });
      const result = response.result();

      if (!ok(result)) {
        throw new Error(`Li.Fi API error: ${result.statusCode}`);
      }

      const data = json(result) as Record<string, any>;

      return JSON.stringify({
        bridgeProvider: data.toolDetails?.name || "unknown",
        estimatedOutput: data.estimate?.toAmount || "0",
        estimatedGasUsd: parseFloat(data.estimate?.gasCosts?.[0]?.amountUSD || "0"),
        slippagePercent: parseFloat(data.action?.slippage || "0") * 100,
        txData: data.transactionRequest?.data || "0x",
        txTo: data.transactionRequest?.to || "0x0000000000000000000000000000000000000000",
      } satisfies RouteResult);
    },
    consensusIdenticalAggregation<string>()
  );

  const route: RouteResult = JSON.parse(fetchRoute().result());
  runtime.log(`✅ Route: ${route.bridgeProvider} | Gas: $${route.estimatedGasUsd}`);

  // 3. Anti-hallucination validation
  validateRoute(route, runtime.config.maxGasUsd, runtime.config.maxSlippagePercent);

  // 4. Encode payload and create DON-signed report
  const reportPayload = encodeReport(request, route);
  const reportRequest = prepareReportRequest(reportPayload);
  const report = runtime.report(reportRequest).result();

  runtime.log("📦 Report signed, submitting to receiver contract...");

  // 5. Write report to EVM
  evmClient.writeReport(runtime, {
    receiver: runtime.config.receiverAddress,
    report,
  });

  runtime.log("✅ Bridge report submitted on-chain");
  return "Bridge workflow complete";
};

// ─── Init ────────────────────────────────────────────────────────────

export const initWorkflow = (config: Config) => {
  return [handler(httpCapability.trigger({}), onHttpTrigger)];
};

export async function main() {
  const runner = await Runner.newRunner<Config>();
  await runner.run(initWorkflow);
}
