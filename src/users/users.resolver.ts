import { Args, Query, Resolver } from '@nestjs/graphql';
import { User } from './user.model.js';
import { UserService } from './user.service.js';

@Resolver()
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => User)
  async user(@Args('name', { type: () => String }) name: string) {
    return await this.userService.solveUserInfo(name);
  }
}
