import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

@Injectable()
export class PlantRepository {
    constructor(private readonly prisma: PrismaService) { }

    private getClient(tx?: Prisma.TransactionClient) {
        return tx || this.prisma;
    }

    async create(data: Prisma.PlantUncheckedCreateInput, include?: Prisma.PlantInclude, tx?: Prisma.TransactionClient) {
        return this.getClient(tx).plant.create({
            data,
            include,
        });
    }

    async findById(id: string, include?: Prisma.PlantInclude, tx?: Prisma.TransactionClient) {
        return this.getClient(tx).plant.findUnique({
            where: { id },
            include,
        });
    }

    async update(id: string, data: Prisma.PlantUpdateInput, include?: Prisma.PlantInclude, tx?: Prisma.TransactionClient) {
        return this.getClient(tx).plant.update({
            where: { id },
            data,
            include,
        });
    }

    async delete(id: string, tx?: Prisma.TransactionClient) {
        return this.getClient(tx).plant.delete({
            where: { id },
        });
    }

    async findMany(args: Prisma.PlantFindManyArgs, tx?: Prisma.TransactionClient) {
        return this.getClient(tx).plant.findMany(args);
    }
}
