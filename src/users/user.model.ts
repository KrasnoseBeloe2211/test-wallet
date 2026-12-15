import { Field, ObjectType } from '@nestjs/graphql';
import { Account } from '../wallet/account.model.js';
import { monthlyStats } from './monthly-stats.model.js';

@ObjectType()
export class User {
  @Field(() => String)
  name!: string;
  @Field(() => [Account])
  accounts!: Account[];
  @Field(() => [monthlyStats])
  monthlyStats!: monthlyStats[];
}
