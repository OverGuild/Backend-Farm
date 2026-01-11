import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

@Injectable()
export class LandRepository {
    constructor(private readonly prisma: PrismaService) { }

    async findLandsByUserId(userId: string, include?: Prisma.LandInclude) {
        return this.prisma.land.findMany({
            where: { userId },
            include,
            orderBy: { plotIndex: "asc" },
        });
    }

    async findLandById(id: string, userId: string, include?: Prisma.LandInclude) {
        return this.prisma.land.findFirst({
            where: { id, userId },
            include,
        });
    }

    async findLandByPlotIndex(userId: string, plotIndex: number) {
        return this.prisma.land.findFirst({
            where: { userId, plotIndex },
        });
    }

    async createLand(data: Prisma.LandUncheckedCreateInput) {
        return this.prisma.land.create({
            data,
        });
    }
}
