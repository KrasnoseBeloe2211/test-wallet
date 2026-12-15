import { Field, ObjectType } from '@nestjs/graphql';
import { Transaction } from './transaction.model.js';

@ObjectType()
export class Account {
  @Field(() => String)
  currency!: string;
  @Field(() => String)
  balance!: string;
  @Field(() => String)
  available!: string;
  @Field(() => [Transaction])
  transactions!: Transaction[];
}
