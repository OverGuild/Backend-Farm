import { Module } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import { LobbyService } from "./lobby.service";
import { LobbyGateway } from "./lobby.gateway";
import { AuthModule } from "../auth/auth.module";
import { UserModule } from "../user/user.module";

@Module({
    imports: [AuthModule, UserModule],
    providers: [LobbyService, LobbyGateway, PrismaClient],
    exports: [LobbyService],
})
export class LobbyModule { }
