import { encodeAbiParameters, parseAbiParameters, type Hex } from "viem";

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

const ALLOWED_CHAIN_IDS = [
    // Testnets
    "421614", "84532", "11155111", "11155420",
    // Mainnets (for simulation/production)
    "42161", "8453", "1", "10",
];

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
