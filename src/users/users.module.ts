import { Module } from '@nestjs/common';
import { WalletService } from '../wallet/wallet.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { WalletModule } from '../wallet/wallet.module.js';
import { UserService } from './user.service.js';
import { UserResolver } from './users.resolver.js';

@Module({ providers: [UserService, UserResolver], imports: [WalletModule] })
export class UserModule {}
