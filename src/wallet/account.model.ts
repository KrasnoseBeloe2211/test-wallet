import { Field, ObjectType } from '@nestjs/graphql';
import { Transaction } from './transaction.model.js';
import { Prisma } from '../generated/prisma/client.js';

@ObjectType()
export class Account {
  @Field(() => String)
  currency!: string;
  @Field()
  balance!: Prisma.Decimal;
  @Field(() => [Transaction])
  transactions!: Transaction[];
}
