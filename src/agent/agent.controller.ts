import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AgentService } from './agent.service';
import { UpsertContentDto } from './dto/upsert-content.dto';
import { Public } from '../auth/decorators/public.decorator';

@ApiTags('Agent')
@Controller('api/agent')
export class AgentController {
    constructor(private readonly agentService: AgentService) { }

    @Public()
    @Post('content')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Upsert markdown content from AI agent' })
    @ApiResponse({ status: 200, description: 'Content successfully upserted.' })
    async upsertContent(@Body() dto: UpsertContentDto) {
        const result = await this.agentService.upsertContent(dto);
        return {
            success: true,
            data: result,
        };
    }
}
