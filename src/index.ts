import { 
  registerCommand, 
  runCommand, 
  handlerLogin, 
  handlerRegister, 
  handlerReset, 
  handlerUsers, 
  handlerAgg, 
  handlerAddFeed, 
  handlerFollow, 
  handlerFollowing, 
  handlerUnfollow, 
  handlerBrowse, 
  middlewareLoggedIn, 
  CommandsRegistry 
} from "./commands.js";

async function main() {
  const registry: CommandsRegistry = {};

  registerCommand(registry, "login", handlerLogin);
  registerCommand(registry, "register", handlerRegister);
  registerCommand(registry, "reset", handlerReset);
  registerCommand(registry, "users", handlerUsers);
  registerCommand(registry, "agg", handlerAgg);

  // الأوامر التي تتطلب تسجيل دخول (محمية بـ Middleware)
  registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed));
  registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow));
  registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing));
  registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow));
  registerCommand(registry, "browse", middlewareLoggedIn(handlerBrowse)); // <-- أمر العرض الجديد

  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.error("Error: Not enough arguments provided.");
    process.exit(1);
  }

  const cmdName = args[0];
  const cmdArgs = args.slice(1);

  await runCommand(registry, cmdName, ...cmdArgs);
  process.exit(0);
}

main();