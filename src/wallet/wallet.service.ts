import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import {
  Account,
  Prisma,
  Transaction,
  TransactionStatus,
} from '../generated/prisma/client.js';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  private async recoverDuplicate(
    error: unknown,
    expected: {
      idempotencyKey: string;
      accountFromId: number | null;
      accountToId: number | null;
      amount: Prisma.Decimal;
    },
  ) {
    if (
      !(error instanceof PrismaClientKnownRequestError) ||
      error.code !== 'P2002'
    ) {
      throw error;
    }

    const existing = await this.prisma.transaction.findUnique({
      where: { idempotencyKey: expected.idempotencyKey },
    });

    if (!existing) throw error;

    if (
      existing.accountFromId !== expected.accountFromId ||
      existing.accountToId !== expected.accountToId ||
      !existing.amount.equals(expected.amount) ||
      (existing.status !== 'COMPLETED' && existing.status !== 'FAILED')
    ) {
      throw new ConflictException('Operation with this key is already exists');
    }

    return existing;
  }

  async findAccountsByID(userId: number): Promise<Account[]> {
    return this.prisma.account.findMany({ where: { userId: userId } });
  }

  findTransactionsByAccountIds(accountIds: number[]): Promise<Transaction[]> {
    return this.prisma.transaction.findMany({
      where: {
        OR: [
          { accountFromId: { in: accountIds } },
          { accountToId: { in: accountIds } },
        ],
      },
      orderBy: { createdAt: 'asc' },
    });
  }
  async calculateAccountBalance(
    accountId: number,
    accountsTransactions,
  ): Promise<IBalanceAvailable> {
    let b: Prisma.Decimal = new Prisma.Decimal(0);
    let heldsAmount: Prisma.Decimal = new Prisma.Decimal(0);

    // let accountsTransactions: Transaction[] =
    //   await this.findTransactionsByAccountId(accountId);
    let closedHelds = new Set(
      accountsTransactions
        .filter(
          (t: Transaction) =>
            (t.status === 'COMPLETED' || t.status === 'FAILED') &&
            t.parentId != null,
        )
        .map((t) => t.parentId),
    );
    for (const t of accountsTransactions) {
      if (
        t.status === 'HELD' &&
        t.accountFromId === accountId &&
        !closedHelds.has(t.id)
      ) {
        heldsAmount = heldsAmount.plus(t.amount);
      }
      if (t.status === 'COMPLETED') {
        b =
          t.accountFromId === accountId ? b.minus(t.amount) : b.plus(t.amount);
      }
    }

    return {
      balance: b,
      available: b.minus(heldsAmount),
    };
  }

  async deposit(accountToId: number, amount: string, idempotencyKey: string) {
    if (!/^\d{1,16}(\.\d{1,2})?$/.test(amount))
      throw new BadRequestException('Incorrect amount');
    if (Prisma.Decimal(amount).lte(0))
      throw new BadRequestException('amount must be > 0');

    try {
      return await this.prisma.$transaction(async (tx) => {
        const account = await tx.account.findUnique({
          where: { id: accountToId },
        });
        if (!account) {
          throw new Error('Account does not exist');
        }
        return await tx.transaction.create({
          data: {
            accountFromId: null,
            accountToId: accountToId,
            amount: new Prisma.Decimal(amount),
            idempotencyKey: idempotencyKey,
            status: 'COMPLETED',
            parentId: null,
            createdAt: new Date(),
          },
        });
      });
    } catch (err) {
      return await this.recoverDuplicate(err, {
        accountFromId: null,
        accountToId: accountToId,
        amount: new Prisma.Decimal(amount),
        idempotencyKey: idempotencyKey,
      });
    }
  }

  async withdraw(
    accountFromId: number,
    amount: string,
    idempotencyKey: string,
  ) {
    if (!/^\d{1,16}(\.\d{1,2})?$/.test(amount))
      throw new BadRequestException('Incorrect amount');
    if (Prisma.Decimal(amount).lte(0))
      throw new BadRequestException('amount must be > 0');
    let transaction: Transaction;
    try {
      transaction = await this.prisma.$transaction(async (tx) => {
        const [account] = await tx.$queryRaw<{ id: number }[]>`
        SELECT id FROM accounts
        WHERE id = ${accountFromId} FOR UPDATE`;
        if (!account) throw new Error('Account does not exist');

        const transactions: Transaction[] = await tx.transaction.findMany({
          where: {
            OR: [
              { accountFromId: accountFromId },
              { accountToId: accountFromId },
            ],
          },
        });
        const { available } = await this.calculateAccountBalance(
          accountFromId,
          transactions,
        );
        let status: TransactionStatus = 'COMPLETED';
        if (available.lessThan(Prisma.Decimal(amount))) {
          status = 'FAILED';
        }

        return tx.transaction.create({
          data: {
            amount: new Prisma.Decimal(amount),
            idempotencyKey: idempotencyKey,
            accountToId: null,
            accountFromId: accountFromId,
            status: status,
            parentId: null,
            createdAt: new Date(),
          },
        });
      });
    } catch (err) {
      transaction = await this.recoverDuplicate(err, {
        accountFromId,
        accountToId: null,
        amount: new Prisma.Decimal(amount),
        idempotencyKey,
      });
    }

    if (transaction.status === 'FAILED') {
      throw new ConflictException('Недостаточно средств');
    }

    return transaction;
  }

  async transfer(
    accountFromId: number,
    amount: string,
    accountToId: number,
    idempotencyKey: string,
  ) {
    if (!/^\d{1,16}(\.\d{1,2})?$/.test(amount))
      throw new BadRequestException('Incorrect amount');
    if (Prisma.Decimal(amount).lte(0))
      throw new BadRequestException('amount must be > 0');
    if (accountFromId === accountToId) {
      throw new BadRequestException('Cannot transfer to the same account');
    }

    let transaction: Transaction;
    try {
      transaction = await this.prisma.$transaction(async (tx) => {
        const account = await tx.$queryRaw<
          { id: number; currency: string }[]
        >`SELECT id, currency FROM accounts
        WHERE id IN (${accountFromId}, ${accountToId})
        ORDER BY id
        FOR UPDATE`;
        if (account.length < 2) throw new Error('Account does not exist');
        if (account[0].currency !== account[1].currency)
          throw new Error('Different currencies');
        const transactions: Transaction[] = await tx.transaction.findMany({
          where: {
            OR: [
              { accountFromId: accountFromId },
              { accountToId: accountFromId },
            ],
          },
        });
        const { available } = await this.calculateAccountBalance(
          accountFromId,
          transactions,
        );
        let status: TransactionStatus = 'COMPLETED';
        if (available.lessThan(Prisma.Decimal(amount))) {
          status = 'FAILED';
        }

        return tx.transaction.create({
          data: {
            amount: new Prisma.Decimal(amount),
            idempotencyKey: idempotencyKey,
            accountToId: accountToId,
            accountFromId: accountFromId,
            status: status,
            parentId: null,
            createdAt: new Date(),
          },
        });
      });
    } catch (err) {
      transaction = await this.recoverDuplicate(err, {
        accountFromId,
        accountToId,
        amount: new Prisma.Decimal(amount),
        idempotencyKey,
      });
    }

    if (transaction.status === 'FAILED') {
      throw new ConflictException('Недостаточно средств');
    }

    return transaction;
  }
}

interface IBalanceAvailable {
  balance: Prisma.Decimal;
  available: Prisma.Decimal;
}
