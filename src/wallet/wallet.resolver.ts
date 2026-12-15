import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { WalletService } from './wallet.service.js';
import { Account } from './account.model.js';

@Resolver()
export class WalletResolver {
  constructor(private readonly walletService: WalletService) {}
  
}
