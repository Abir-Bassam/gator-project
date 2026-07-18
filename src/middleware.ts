import { readConfig } from "./config.js";
import { getUserByName } from "./lib/db/queries/users.js";
import type { User } from "./schema.js";
import type { CommandHandler } from "./commands.js";

export type UserCommandHandler = (cmdName: string, user: User, ...args: string[]) => Promise<void>;

export type MiddlewareLoggedIn = (handler: UserCommandHandler) => CommandHandler;

export const middlewareLoggedIn: MiddlewareLoggedIn = (handler) => {
  return async (cmdName: string, ...args: string[]) => {
    const config = readConfig();
    if (!config.currentUserName) {
      throw new Error("You must be logged in to use this command. Use 'register' or 'login' first.");
    }
    
    const user = await getUserByName(config.currentUserName);
    if (!user) {
      throw new Error(`User '${config.currentUserName}' not found in database.`);
    }
    
    return handler(cmdName, user, ...args);
  };
};