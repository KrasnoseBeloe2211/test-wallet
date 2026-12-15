import { Field, Int, ObjectType } from '@nestjs/graphql';
import { GraphQLObjectType } from 'graphql';
import { jsonObjScalar } from '../utils/json.scalar.js';

@ObjectType()
export class monthlyStats {
  @Field(() => String)
  month!: string;
  @Field(() => jsonObjScalar)
  income!: Record<string, string>;
  @Field(() => jsonObjScalar)
  expense!: Record<string, string>;
  @Field(() => Int)
  count!: number;
}
