import { setUser, readConfig } from "./config.js";
import { createUser, getUserByName, resetUsers, getUsers } from "./lib/db/queries/users.js";
import { fetchFeed } from "./lib/rss.js";
import { createFeed, getFeedsWithUsers, getFeedByUrl, createFeedFollow, getFeedFollowsForUser, deleteFeedFollow, markFeedFetched, getNextFeedToFetch } from "./lib/db/queries/feeds.js";
import { createPost, getPostsForUser } from "./lib/db/queries/posts.js";
import { middlewareLoggedIn } from "./middleware.js";
import type { User } from "./schema.js";

export type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;
export type CommandsRegistry = Record<string, CommandHandler>;

export function registerCommand(registry: CommandsRegistry, cmdName: string, handler: CommandHandler) { registry[cmdName] = handler; }

export async function runCommand(registry: CommandsRegistry, cmdName: string, ...args: string[]) {
  const handler = registry[cmdName];
  if (!handler) { console.error(`Unknown command: ${cmdName}`); process.exit(1); }
  try { await handler(cmdName, ...args); } catch (error: any) { console.error(error.message); process.exit(1); }
}

export async function handlerLogin(cmdName: string, ...args: string[]) {
  const username = args[0]; if (!username) throw new Error("Username required");
  const user = await getUserByName(username); if (!user) throw new Error(`User '${username}' does not exist`);
  setUser(username); console.log(`Logged in as: ${username}`);
}

export async function handlerRegister(cmdName: string, ...args: string[]) {
  const username = args[0]; if (!username) throw new Error("Username required");
  if (await getUserByName(username)) throw new Error(`User '${username}' already exists`);
  const newUser = await createUser(username); setUser(username);
  console.log(`User registered successfully:`, newUser);
}

export async function handlerReset(cmdName: string, ...args: string[]) {
  await resetUsers(); console.log("Database reset successfully.");
}

export async function handlerUsers(cmdName: string, ...args: string[]) {
  const allUsers = await getUsers(); const currentUserName = readConfig().currentUserName;
  if (allUsers.length === 0) { console.log("No users found."); return; }
  for (const user of allUsers) console.log(`* ${user.name}${user.name === currentUserName ? " (current)" : ""}`);
}

function parseDuration(durationStr: string): number {
  const match = durationStr.match(/^(\d+)(ms|s|m|h)$/);
  if (!match) throw new Error("Invalid duration. Use e.g., 1s, 1m, 1h");
  const val = parseInt(match[1], 10), unit = match[2];
  if (unit === "ms") return val; if (unit === "s") return val * 1000;
  if (unit === "m") return val * 60 * 1000; if (unit === "h") return val * 60 * 60 * 1000;
  return val * 1000;
}

export async function handlerAgg(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Usage: agg <time> (e.g., 1s, 1m)");
  const timeBetweenRequests = parseDuration(args[0]);
  console.log(`Collecting feeds every ${args[0]}...`);

  const scrapeFeeds = async () => {
    const feed = await getNextFeedToFetch();
    if (!feed) { console.log("No feeds to fetch yet."); return; }
    console.log(`\nFetching: ${feed.name}`);
    try {
      const rssData = await fetchFeed(feed.url);
      await markFeedFetched(feed.id);
      for (const item of rssData.channel.item) {
        let pubDate: Date | undefined = undefined;
        if (item.pubDate) { const d = new Date(item.pubDate); if (!isNaN(d.getTime())) pubDate = d; }
        await createPost(item.title, item.link, item.description, pubDate, feed.id);
        console.log(`  ✓ Saved: ${item.title}`);
      }
    } catch (error: any) { console.error(`Error fetching ${feed.name}:`, error.message); }
  };

  await scrapeFeeds().catch(console.error);
  const interval = setInterval(() => { scrapeFeeds().catch(console.error); }, timeBetweenRequests);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => { console.log("\nShutting down feed aggregator..."); clearInterval(interval); resolve(); });
  });
}

export async function handlerAddFeed(cmdName: string, user: User, ...args: string[]) {
  if (args.length < 2) throw new Error("Usage: addfeed <name> <url>");
  const newFeed = await createFeed(args[0], args[1], user.id);
  await createFeedFollow(user.id, newFeed.id);
  console.log(`Feed added and followed: ${newFeed.name}`);
}

export async function handlerFollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length === 0) throw new Error("Usage: follow <url>");
  const feed = await getFeedByUrl(args[0]); if (!feed) throw new Error("Feed not found.");
  await createFeedFollow(user.id, feed.id); console.log(`Now following: ${feed.name}`);
}

export async function handlerFollowing(cmdName: string, user: User, ...args: string[]) {
  const follows = await getFeedFollowsForUser(user.id);
  if (follows.length === 0) { console.log("Not following any feeds."); return; }
  for (const f of follows) console.log(`* ${f.feedName} - ${f.feedUrl}`);
}

export async function handlerUnfollow(cmdName: string, user: User, ...args: string[]) {
  if (args.length === 0) throw new Error("Usage: unfollow <url>");
  await deleteFeedFollow(user.id, args[0]); console.log(`Unfollowed: ${args[0]}`);
}

export async function handlerBrowse(cmdName: string, user: User, ...args: string[]) {
  const limit = args[0] ? parseInt(args[0], 10) : 2;
  const userPosts = await getPostsForUser(user.id, isNaN(limit) ? 2 : limit);
  if (userPosts.length === 0) { console.log("No posts found. Run 'agg' first!"); return; }
  console.log(`\nLatest posts for ${user.name}:`);
  for (const p of userPosts) {
    console.log(`📰 [${p.feedName}] ${p.postTitle}`);
    console.log(`   🔗 ${p.postUrl}`);
    console.log(`   📅 ${p.postPublishedAt ? p.postPublishedAt.toLocaleDateString() : "Unknown"}\n`);
  }
}

export { middlewareLoggedIn };