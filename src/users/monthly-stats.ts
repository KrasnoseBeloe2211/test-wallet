import { Account, Prisma, Transaction } from '../generated/prisma/client.js';
import { monthlyStats } from './monthly-stats.model.js';

const formatTotals = (
  totals: Map<string, Prisma.Decimal>,
): Record<string, string> => {
  return Object.fromEntries(
    Array.from(totals, ([currency, amount]) => [currency, amount?.toFixed(2)]),
  );
};

interface IMonthTotal {
  income: Map<string, Prisma.Decimal>;
  expense: Map<string, Prisma.Decimal>;
  count: number;
}

export const calculateMonthlyStats = (
  accounts: Account[],
  transactions: Transaction[],
): monthlyStats[] => {
  let currencyAccs = new Map(accounts.map((a) => [a.id, a.currency] as const));

  let months: Map<string, IMonthTotal> = new Map<string, IMonthTotal>();

  for (const t of transactions) {
    if (t.status != 'COMPLETED') {
      continue;
    }

    const from =
      t.accountFromId === null ? undefined : currencyAccs.get(t.accountFromId);

    const to =
      t.accountToId === null ? undefined : currencyAccs.get(t.accountToId);
    if (from && to) continue;

    const currency = to ?? from;

    if (!currency) continue;
    let month: string = t.createdAt.toISOString().slice(0, 7);

    let total = months.get(month);

    if (!total) {
      total = {
        income: new Map<string, Prisma.Decimal>(),
        expense: new Map<string, Prisma.Decimal>(),
        count: 0,
      };
      months.set(month, total);
    }

    const amount = to ? total.income : total.expense;

    amount.set(
      currency,
      (amount.get(currency) ?? new Prisma.Decimal(0)).plus(t.amount),
    );

    total.count += 1;
  }

  return Array.from(months, ([month, total]) => ({
    month,
    income: formatTotals(total.income),
    expense: formatTotals(total.expense),
    count: total.count,
  })).sort((a, b) => b.month.localeCompare(a.month));
};
