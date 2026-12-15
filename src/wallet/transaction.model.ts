import { Field, GraphQLISODateTime, ObjectType } from '@nestjs/graphql';
import { TransactionStatus } from '../generated/prisma/enums.js';

@ObjectType()
export class Transaction {
  @Field(() => String)
  amount!: string;
  @Field(() => GraphQLISODateTime)
  createdAt!: Date;
  @Field(()=> String)
  status!:TransactionStatus
}
