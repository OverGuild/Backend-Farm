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
import {
  validateAddress,
  validateRequest,
  validateRoute,
  encodeReport,
  type BridgeRequest,
  type RouteResult,
} from "./utils";

// ─── Config ──────────────────────────────────────────────────────────

export type Config = {
  maxGasUsd: number;
  maxSlippagePercent: number;
  receiverAddress: string;
};

// ─── Constants ───────────────────────────────────────────────────────

const LIFI_API_URL = "https://li.quest/v1/quote";

// ─── Workflow Handler ────────────────────────────────────────────────

const httpCapability = new HTTPCapability();
const httpClient = new HTTPClient();
// Target: Arbitrum Sepolia
const evmClient = new EVMClient(EVMClient.SUPPORTED_CHAIN_SELECTORS["ethereum-testnet-sepolia-arbitrum-1"]);

const onHttpTrigger = (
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
      const fetchToken = request.token.toLowerCase() === "0x754c83162976222a70fc258caf941aa892f225a9".toLowerCase() ? "0x0000000000000000000000000000000000000000" : request.token;
      const url =
        `${LIFI_API_URL}?` +
        `fromChain=${request.sourceChain}` +
        `&toChain=${request.destChain}` +
        `&fromToken=${fetchToken}` +
        `&toToken=${fetchToken}` +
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

const initWorkflow = (config: Config) => {
  return [handler(httpCapability.trigger({}), onHttpTrigger)];
};

export async function main() {
  const runner = await Runner.newRunner<Config>();
  await runner.run(initWorkflow);
}
