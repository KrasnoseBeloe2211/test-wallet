# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.

## Money type

Chosen: NUMERIC(18, 2) in PostgreSQL, Prisma.Decimal for calculations, and String in GraphQL.

I store monetary amounts as NUMERIC(18, 2) and use Prisma.Decimal to calculate balances and check available funds. The GraphQL API returns amounts as strings using .toFixed(2) to preserve their exact decimal value. Converting to a GraphQL Float can round the amount. For example, JavaScript represents 9999999999999999.99 as 10000000000000000 when converted to a number.

## Primary keys and seed data

Chosen: `SERIAL` ids.

The seed inserts transactions with explicit IDs from 1 to 70. PostgreSQL does not advance the sequence when an ID is supplied explicitly, so my first deposit failed because the generated ID was already in use.

I added the sync_serial_ids migration to set the transaction sequence to the highest existing ID. On a freshly seeded database, I verified that the next two transaction records received IDs 71 and 72. The migration synchronizes the transactions sequence, which is the one used by the wallet mutations.

## Balance and available

Chosen: Calculate both values from the transaction history

I calculate balance as completed incoming amounts minus completed outgoing amounts. To calculate available, I subtract active outgoing holds from that balance. A FAILED transaction has no effect on balance, but it can close a hold if its parentId points to that hold.

For example, transaction #5 completes hold #4, so the 45.67 USD is counted once as a completed debit. Hold #22 has no closing transaction, so it reduces the available amount on Alice’s account 101 by 300 USD. The resulting balance is 5723.68 USD, and available is 5423.68 USD.

## Monthly stats

Chosen: One entry per UTC month, with separate totals for each currency.

I group completed transactions by their createdAt timestamp in UTC. Incoming payments count toward income, outgoing payments count toward expense, and count is the number of included transactions. I exclude transfers between the same user’s accounts because they only move money within the wallet.
Each total uses a decimal string, such as {"USD": "100.00", "EUR": "50.00"}.

## Mutations and concurrency

Chosen: PostgreSQL row locks and unique idempotency keys

A withdrawal locks the source account with SELECT … FOR UPDATE. A transfer locks both accounts in ascending ID order. Reading the transaction history, checking available funds, and recording the outcome happen in the same database transaction. Both replicas use the same database, so the second request waits for the lock and then checks the updated balance.

## Nested data in GraphQL

Chosen: Three database queries and a shared set of transactions.

UserService finds the user by name, loads their accounts, and fetches all incoming and outgoing transactions for those accounts in a single query. It reuses that data to build each account’s history, calculate balances, and produce monthly statistics. Omitting transactions from the README query still results in the same three database queries because the balance and statistics calculations use the transaction history.

## Database initialization

Chosen: A dedicated migration service that runs before the app replicas start.

Docker Compose waits for PostgreSQL to become healthy and then starts a single migrate container that runs prisma migrate deploy. Both replicas wait for it to exit successfully. On subsequent starts, Prisma checks _prisma_migrations and applies only pending migrations. Both replicas share the same migration step.

## Dockerfile

Chosen: Node.js Alpine image.

The image includes OpenSSL, runtime and build dependencies, source files, the generated Prisma Client, SQL migrations, and the compiled NestJS application in dist/. The migrate service uses the same Dockerfile and needs Prisma CLI and the migration files.
The image was approximately 306 MB

## Template conventions

Chosen: Kept the template’s setup and adapted the parts that affected correctness.

I kept the existing Prisma models, SQL seed migrations, and code-first GraphQL setup. I used a single NestJS application because the account history already contains the data needed to calculate balances and monthly statistics. Both replicas use PostgreSQL to coordinate withdrawals and transfers, so a request can reach either replica without bypassing the balance check. I also moved migration execution into a dedicated Compose service so both replicas start after the database schema is ready.

## What I delegated

Chosen: Documentation and online research for implementation guidance, with manual API testing in Apollo Sandbox.

I used the official NestJS and Prisma documentation while working on the assignment. When the first insert after seeding tried to reuse an existing ID, I looked up how PostgreSQL sequences work. I used Apollo Sandbox at /graphql to run queries and mutations manually and inspect the JSON responses and error messages.
