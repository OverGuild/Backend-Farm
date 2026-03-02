import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertContentDto } from './dto/upsert-content.dto';

@Injectable()
export class AgentService {
    private readonly logger = new Logger(AgentService.name);

    constructor(private readonly prisma: PrismaService) { }

    async upsertContent(dto: UpsertContentDto) {
        this.logger.log(`Received request to upsert agent content for reference: ${dto.reference || 'none'}`);

        if (dto.reference) {
            return this.prisma.agentContent.upsert({
                where: { reference: dto.reference },
                update: {
                    agentId: dto.agentId,
                    title: dto.title,
                    content: dto.content,
                    category: dto.category,
                },
                create: {
                    agentId: dto.agentId,
                    title: dto.title,
                    content: dto.content,
                    category: dto.category,
                    reference: dto.reference,
                },
            });
        } else {
            return this.prisma.agentContent.create({
                data: {
                    agentId: dto.agentId,
                    title: dto.title,
                    content: dto.content,
                    category: dto.category,
                },
            });
        }
    }

    async getContent(category?: string) {
        return this.prisma.agentContent.findMany({
            where: category ? { category } : undefined,
            orderBy: { createdAt: 'desc' },
        });
    }
}
