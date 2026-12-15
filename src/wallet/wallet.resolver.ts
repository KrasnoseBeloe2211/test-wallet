import { Args, Int, Mutation, Resolver } from '@nestjs/graphql';
import { Transaction as GraphQLTransaction } from './transaction.model.js';
import { WalletService } from './wallet.service.js';

@Resolver()
export class WalletResolver {
  constructor(private readonly walletService: WalletService) {}

  @Mutation(() => GraphQLTransaction)
  async transfer(
    @Args('fromAccountId', { type: () => Int }) fromAccountId: number,
    @Args('toAccountId', { type: () => Int }) toAccountId: number,
    @Args('amount', { type: () => String }) amount: string,
    @Args('idempotencyKey', { type: () => String }) idempotencyKey: string,
  ): Promise<GraphQLTransaction> {
    const tr = await this.walletService.transfer(
      fromAccountId,
      amount,
      toAccountId,
      idempotencyKey,
    );
    return {
      amount: tr.amount.toFixed(2),
      createdAt: tr.createdAt,
      status: tr.status,
    };
  }

  @Mutation(() => GraphQLTransaction)
  async deposit(
    @Args('toAccountId', { type: () => Int }) toAccountId: number,
    @Args('amount', { type: () => String }) amount: string,
    @Args('idempotencyKey', { type: () => String }) idempotencyKey: string,
  ): Promise<GraphQLTransaction> {
    const tr = await this.walletService.deposit(
      toAccountId,
      amount,
      idempotencyKey,
    );
    return {
      amount: tr.amount.toFixed(2),
      createdAt: tr.createdAt,
      status: tr.status,
    };
  }

  @Mutation(() => GraphQLTransaction)
  async withdraw(
    @Args('fromAccountId', { type: () => Int }) fromAccountId: number,
    @Args('amount', { type: () => String }) amount: string,
    @Args('idempotencyKey', { type: () => String }) idempotencyKey: string,
  ): Promise<GraphQLTransaction> {
    const tr = await this.walletService.withdraw(
      fromAccountId,
      amount,
      idempotencyKey,
    );
    return {
      amount: tr.amount.toFixed(2),
      createdAt: tr.createdAt,
      status: tr.status,
    };
  }
}
