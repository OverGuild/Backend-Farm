/**
 * Cyber-Cat Anywhere Door — CRE Workflow
 *
 * Runs on Chainlink DON to find optimal cross-chain bridge routes,
 * validate them with anti-hallucination guardrails, and submit
 * signed reports to the AnywhereDoorReceiver contract.
 *
 * @see https://docs.chain.link/cre
 */
import * as cre from "@chainlink/cre-sdk";
import { encodeAbiParameters, parseAbiParameters } from "viem";

// ─── Types ───────────────────────────────────────────────────────────

interface BridgeRequest {
    sourceChain: string;
    destChain: string;
    token: string;
    amount: string;
    userAddress: string;
}

interface RouteResult {
    bridgeProvider: string;
    estimatedOutput: string;
    estimatedGasUsd: number;
    slippagePercent: number;
    txData: string;
    txTo: string;
}

// ─── Constants ───────────────────────────────────────────────────────

const ALLOWED_CHAIN_IDS = ["421614", "84532", "11155111", "11155420"];
const MAX_GAS_USD = 50;
const MAX_SLIPPAGE_PERCENT = 3;
const LIFI_API_URL = "https://li.quest/v1/quote";

// ─── Validation ──────────────────────────────────────────────────────

function validateAddress(address: string): boolean {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
}

function validateChainId(chainId: string): boolean {
    return ALLOWED_CHAIN_IDS.includes(chainId);
}

function validateRequest(request: BridgeRequest): void {
    if (!validateAddress(request.userAddress)) {
        throw new Error(`Invalid user address: ${request.userAddress}`);
    }
    if (!validateAddress(request.token)) {
        throw new Error(`Invalid token address: ${request.token}`);
    }
    if (!validateChainId(request.sourceChain)) {
        throw new Error(`Unsupported source chain: ${request.sourceChain}`);
    }
    if (!validateChainId(request.destChain)) {
        throw new Error(`Unsupported dest chain: ${request.destChain}`);
    }
    if (request.sourceChain === request.destChain) {
        throw new Error("Source and destination chains must be different");
    }

    const amount = BigInt(request.amount);
    if (amount <= 0n) {
        throw new Error("Amount must be positive");
    }
}

function validateRoute(route: RouteResult): void {
    if (route.estimatedGasUsd > MAX_GAS_USD) {
        throw new Error(
            `Gas cost $${route.estimatedGasUsd} exceeds max $${MAX_GAS_USD}`,
        );
    }
    if (route.slippagePercent > MAX_SLIPPAGE_PERCENT) {
        throw new Error(
            `Slippage ${route.slippagePercent}% exceeds max ${MAX_SLIPPAGE_PERCENT}%`,
        );
    }
    if (!validateAddress(route.txTo)) {
        throw new Error(`Invalid route target address: ${route.txTo}`);
    }
}

// ─── Route Fetching ──────────────────────────────────────────────────

function fetchOptimalRoute(
    runtime: cre.Runtime,
    request: BridgeRequest,
): RouteResult {
    const apiKey = runtime.secrets.get("LIFI_API_KEY");

    const url =
        `${LIFI_API_URL}?` +
        `fromChain=${request.sourceChain}` +
        `&toChain=${request.destChain}` +
        `&fromToken=${request.token}` +
        `&toToken=${request.token}` +
        `&fromAmount=${request.amount}` +
        `&fromAddress=${request.userAddress}`;

    const response = runtime.http.fetch(url, {
        method: "GET",
        headers: {
            "x-lifi-api-key": apiKey,
            Accept: "application/json",
        },
    });

    if (response.statusCode !== 200) {
        throw new Error(`Li.Fi API error: ${response.statusCode}`);
    }

    const data = JSON.parse(response.body);

    return {
        bridgeProvider: data.toolDetails?.name || "unknown",
        estimatedOutput: data.estimate?.toAmount || "0",
        estimatedGasUsd: parseFloat(data.estimate?.gasCosts?.[0]?.amountUSD || "0"),
        slippagePercent: parseFloat(data.action?.slippage || "0") * 100,
        txData: data.transactionRequest?.data || "0x",
        txTo: data.transactionRequest?.to || "0x0000000000000000000000000000000000000000",
    };
}

// ─── Report Generation ───────────────────────────────────────────────

function encodeReport(request: BridgeRequest, route: RouteResult): string {
    return encodeAbiParameters(
        parseAbiParameters(
            "address userAddress, uint256 sourceChain, uint256 destChain, address token, uint256 amount, string bridgeProvider, uint256 estimatedOutput, bytes txData, address txTo",
        ),
        [
            request.userAddress as `0x${string}`,
            BigInt(request.sourceChain),
            BigInt(request.destChain),
            request.token as `0x${string}`,
            BigInt(request.amount),
            route.bridgeProvider,
            BigInt(route.estimatedOutput),
            route.txData as `0x${string}`,
            route.txTo as `0x${string}`,
        ],
    );
}

// ─── Structured Logging ──────────────────────────────────────────────

function logMetric(
    runtime: cre.Runtime,
    metric: string,
    value: number,
    tags: Record<string, string> = {},
): void {
    runtime.log(
        JSON.stringify({
            timestamp: Date.now(),
            metric,
            value,
            tags: { ...tags, workflow: "anywhere-door" },
        }),
    );
}

// ─── Main Workflow ───────────────────────────────────────────────────

export default cre.workflow({
    id: "anywhere-door",
    trigger: cre.httpTrigger(),

    handler: (runtime: cre.Runtime, trigger: cre.HttpTrigger): cre.Output => {
        // 1. Parse and validate request
        const request: BridgeRequest = JSON.parse(trigger.body);
        runtime.log(`🚪 Bridge request: ${request.sourceChain} → ${request.destChain}`);
        validateRequest(request);

        // 2. Fetch optimal route from Li.Fi
        runtime.log("🔍 Fetching optimal route via Li.Fi...");
        const route = fetchOptimalRoute(runtime, request);
        runtime.log(`✅ Route found: ${route.bridgeProvider} | Gas: $${route.estimatedGasUsd}`);

        // 3. Anti-hallucination validation
        validateRoute(route);
        logMetric(runtime, "route.gas_usd", route.estimatedGasUsd, {
            source: request.sourceChain,
            dest: request.destChain,
        });
        logMetric(runtime, "route.slippage_percent", route.slippagePercent);

        // 4. Encode report for on-chain submission
        const reportData = encodeReport(request, route);
        runtime.log("📦 Report encoded, submitting to receiver contract...");

        // 5. Submit to AnywhereDoorReceiver via CRE writeEVM
        return cre.writeEVM({
            chain: request.sourceChain,
            data: reportData,
            gasLimit: "500000",
        });
    },
});
