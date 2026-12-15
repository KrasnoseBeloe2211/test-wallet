import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { User } from './user.model.js';
import { WalletService } from '../wallet/wallet.service.js';
import { Transaction } from '../generated/prisma/client.js';
import { calculateMonthlyStats } from './monthly-stats.js';
import { Transaction as GraphQLTransaction } from '../wallet/transaction.model.js';
import { UserService } from './user.service.js';

@Resolver()
export class UserResolver {
  constructor(
    private readonly walletService: WalletService,
    private readonly userService: UserService,
  ) {}

  @Query(() => User)
  async user(@Args('name', { type: () => String }) name: string) {
    return await this.userService.solveUserInfo(name);
  }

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
