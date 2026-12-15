import { Injectable, NotFoundException } from '@nestjs/common';
import { WalletService } from '../wallet/wallet.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Account } from '../wallet/account.model.js';
import { Transaction, User } from '../generated/prisma/client.js';
import { Account$incomingArgs } from '../generated/prisma/models.js';
import { User as GraphQLUser } from '../users/user.model.js';
import { calculateMonthlyStats } from './monthly-stats.js';

@Injectable()
export class UserService {
  constructor(
    private readonly walletService: WalletService,
    private readonly prisma: PrismaService,
  ) {}
  async findUserByName(name: string): Promise<User> {
    const user = await this.prisma.user.findFirst({ where: { name: name } });

    if (!user) throw new NotFoundException('User doesnt exist');

    return user;
  }

  async solveUserInfo(name): Promise<GraphQLUser> {
    const userId = (await this.findUserByName(name)).id;
    const accounts = await this.walletService.findAccountsByID(userId);
    const transactions: Transaction[] =
      await this.walletService.findTransactionsByAccountIds(
        accounts.map((a) => a.id),
      );
    const accountView = await Promise.all(
      accounts.map(async (a) => {
        const accountTransactions: Transaction[] = transactions.filter(
          (t) => t.accountToId === a.id || t.accountFromId === a.id,
        );

        const { balance, available } =
          await this.walletService.calculateAccountBalance(
            a.id,
            accountTransactions,
          );

        return {
          currency: a.currency,
          balance: balance.toFixed(2),
          available: available.toFixed(2),

          transactions: accountTransactions.map((transaction) => ({
            amount: transaction.amount.toFixed(2),
            createdAt: transaction.createdAt,
            status: transaction.status,
          })),
        };
      }),
    );
    const monthlyStats = calculateMonthlyStats(accounts, transactions);
    return { name: name, accounts: accountView, monthlyStats: monthlyStats };
  }
}
