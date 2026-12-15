import { GraphQLError, GraphQLScalarType, valueFromASTUntyped } from 'graphql';

function asObj(value): Record<string, unknown> {
  if (value === null || typeof value !== 'object') {
    throw new GraphQLError('Не JSON Объект');
  }

  return value as Record<string, unknown>;
}

export const jsonObjScalar = new GraphQLScalarType({
  name: 'JSONObject',
  serialize: asObj,
  parseValue: asObj,
  parseLiteral: (node, variables) =>
    asObj(valueFromASTUntyped(node, variables)),
});
