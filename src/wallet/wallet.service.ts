import { Injectable } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { Account, Transaction } from '../generated/prisma/client.js';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async findAccountsByID(userId: number): Promise<Account[]> {
    return this.prisma.account.findMany({ where: { userId: userId } });
  }

  async findTransactionsByAccountId(accountId: number): Promise<Transaction[]> {
    return this.prisma.transaction.findMany({
      where: {
        OR: [{ accountFromId: accountId }, { accountToId: accountId }],
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async calculateAccountBalance(
    accountId: number,
  ): Promise<IBalanceAvailable | null> {
    let b: number = 0;
    let heldsAmount: number = 0;
    let incoming: boolean;

    let accountsTransacions: Transaction[] =
      await this.findTransactionsByAccountId(accountId);
    let closedHelds = new Set(
      accountsTransacions
        .filter(
          (t: Transaction) =>
            (t.status === 'COMPLETED' || t.status === 'FAILED') &&
            t.parentId != null,
        )
        .map((t) => t.parentId),
    );
    for (const t of accountsTransacions) {
      if (
        t.status === 'HELD' &&
        t.accountFromId === accountId &&
        !closedHelds.has(t.id)
      ) {
        heldsAmount += t.amount;
      }
      if (t.status === 'COMPLETED') {
        b += t.accountFromId === accountId ? -t.amount : t.amount;
      }
    }

    return { balance: b, available: b - heldsAmount };
  }
}

interface IBalanceAvailable {
  balance: number;
  available: number;
}
