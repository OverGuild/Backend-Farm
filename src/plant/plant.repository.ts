import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from "@prisma/client";

@Injectable()
export class PlantRepository {
    constructor(private readonly prisma: PrismaService) { }

    async create(data: Prisma.PlantUncheckedCreateInput, include?: Prisma.PlantInclude) {
        return this.prisma.plant.create({
            data,
            include,
        });
    }

    async findById(id: string, include?: Prisma.PlantInclude) {
        return this.prisma.plant.findUnique({
            where: { id },
            include,
        });
    }

    async update(id: string, data: Prisma.PlantUpdateInput, include?: Prisma.PlantInclude) {
        return this.prisma.plant.update({
            where: { id },
            data,
            include,
        });
    }

    async delete(id: string) {
        return this.prisma.plant.delete({
            where: { id },
        });
    }

    async findMany(args: Prisma.PlantFindManyArgs) {
        return this.prisma.plant.findMany(args);
    }
}
