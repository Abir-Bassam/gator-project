import { db } from "../index.js";
import { feeds, users, feedFollows } from "../../../schema.js";
import { eq, and } from "drizzle-orm";
import { asc, eq, desc, and, sql } from "drizzle-orm";

export async function createFeed(name: string, url: string, userId: string) {
  const [result] = await db.insert(feeds).values({ name, url, userId }).returning();
  return result;
}

export async function getFeedsWithUsers() {
  return await db
    .select({ feedName: feeds.name, feedUrl: feeds.url, userName: users.name })
    .from(feeds)
    .innerJoin(users, eq(feeds.userId, users.id));
}

export async function getFeedByUrl(url: string) {
  const [result] = await db.select().from(feeds).where(eq(feeds.url, url));
  return result || null;
}

export async function createFeedFollow(userId: string, feedId: string) {
  const [followResult] = await db.insert(feedFollows).values({ userId, feedId }).returning();
  
  const [joinedResult] = await db
    .select({
      id: feedFollows.id,
      userId: feedFollows.userId,
      feedId: feedFollows.feedId,
      userName: users.name,
      feedName: feeds.name,
      feedUrl: feeds.url,
    })
    .from(feedFollows)
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.id, followResult.id));
    
  return joinedResult;
}

export async function getFeedFollowsForUser(userId: string) {
  return await db
    .select({ feedName: feeds.name, feedUrl: feeds.url })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .where(eq(feedFollows.userId, userId));
}

export async function deleteFeedFollow(userId: string, feedUrl: string) {
  const feed = await getFeedByUrl(feedUrl);
  if (!feed) throw new Error("Feed not found");
  
  await db.delete(feedFollows).where(
    and(eq(feedFollows.userId, userId), eq(feedFollows.feedId, feed.id))
  );
}
export async function markFeedFetched(feedId: string) {
  await db.update(feeds).set({ lastFetchedAt: new Date(), updatedAt: new Date() }).where(eq(feeds.id, feedId));
}

export async function getNextFeedToFetch() {
  const [feed] = await db.select().from(feeds).orderBy(asc(feeds.lastFetchedAt, { nulls: "first" })).limit(1);
  return feed || null;
}