import { Field, Float, GraphQLISODateTime, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Transaction {
  @Field(() => Float)
  amount!: number;
  @Field(() => GraphQLISODateTime)
  createdAt!: Date;
}
