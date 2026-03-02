import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContractsClient } from '../blockchain/contracts.client';
import { TriggerBridgeDto } from './dto';
import axios from 'axios';

/**
 * Service for the Anywhere Door cross-chain bridging feature.
 * Triggers CRE workflows and reads bridge reports from on-chain.
 */
@Injectable()
export class AnywhereDoorService {
    private readonly logger = new Logger(AnywhereDoorService.name);
    private readonly creEndpoint: string;

    constructor(
        private readonly configService: ConfigService,
        private readonly contractsClient: ContractsClient,
    ) {
        this.creEndpoint =
            this.configService.get<string>('CRE_WORKFLOW_ENDPOINT') || '';
    }

    /**
     * Triggers the CRE "anywhere-door" workflow via its HTTP endpoint.
     */
    async triggerBridge(dto: TriggerBridgeDto) {
        if (!this.creEndpoint) {
            throw new HttpException(
                'CRE workflow endpoint not configured',
                HttpStatus.SERVICE_UNAVAILABLE,
            );
        }

        this.logger.log(
            `Triggering bridge: ${dto.sourceChain} → ${dto.destChain} for ${dto.userAddress}`,
        );

        try {
            const response = await axios.post(this.creEndpoint, {
                sourceChain: dto.sourceChain,
                destChain: dto.destChain,
                token: dto.token,
                amount: dto.amount,
                userAddress: dto.userAddress,
            });

            this.logger.log(`CRE workflow triggered — ID: ${response.data?.workflowId}`);

            return {
                success: true,
                workflowId: response.data?.workflowId,
                message: 'Bridge workflow triggered. Check status for updates.',
            };
        } catch (error) {
            this.logger.error(`CRE trigger failed: ${error.message}`);
            throw new HttpException(
                'Failed to trigger bridge workflow',
                HttpStatus.BAD_GATEWAY,
            );
        }
    }

    /**
     * Reads the latest bridge report for a user from the on-chain receiver contract.
     */
    async getBridgeStatus(userAddress: string) {
        this.logger.log(`Fetching bridge status for ${userAddress}`);

        try {
            const report =
                await this.contractsClient.getLatestBridgeReport(userAddress);

            if (!report || report.timestamp === 0n) {
                return { found: false, message: 'No bridge report found for this address' };
            }

            return {
                found: true,
                report: {
                    userAddress: report.userAddress,
                    sourceChain: report.sourceChain.toString(),
                    destChain: report.destChain.toString(),
                    token: report.token,
                    amount: report.amount.toString(),
                    bridgeProvider: report.bridgeProvider,
                    estimatedOutput: report.estimatedOutput.toString(),
                    txTo: report.txTo,
                    timestamp: Number(report.timestamp),
                },
            };
        } catch (error) {
            this.logger.error(`Failed to read bridge report: ${error.message}`);
            throw new HttpException(
                'Failed to fetch bridge status',
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}
