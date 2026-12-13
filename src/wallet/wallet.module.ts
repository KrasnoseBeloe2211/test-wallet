import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { WalletResolver } from './wallet.resolver.js';

@Module({
  imports: [PrismaModule],
  providers: [WalletResolver],
})
export class WalletModule {}
