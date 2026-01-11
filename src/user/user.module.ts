import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { JwtModule } from "@nestjs/jwt";
import { UserController } from "./user.controller";
import { UserRepository } from './user.repository';
import { UserService } from "./user.service";
import { WalletModule } from "../wallet/wallet.module";

@Module({
  imports: [JwtModule, WalletModule, PrismaModule],
  controllers: [UserController],
  providers: [UserService, UserRepository],
  exports: [UserService, UserRepository],
})
export class UserModule { }
