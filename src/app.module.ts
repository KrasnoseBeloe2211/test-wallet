import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { AppResolver } from './app.resolver.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { WalletModule } from './wallet/wallet.module.js';
import { UserModule } from './users/users.module.js';
import { jsonObjScalar } from './utils/json.scalar.js';

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: false,
      resolvers: { JSONObject: jsonObjScalar },
      plugins: [ApolloServerPluginLandingPageLocalDefault()],
    }),
    PrismaModule,
    WalletModule,
    UserModule,
  ],

  providers: [AppResolver],
})
export class AppModule {}
