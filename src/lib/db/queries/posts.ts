import { db } from "../index.js";
import { posts, feeds, feedFollows } from "../../../schema.js";
import { eq, desc } from "drizzle-orm";

export async function createPost(title: string, url: string, description: string | undefined, publishedAt: Date | undefined, feedId: string) {
  try {
    const [result] = await db.insert(posts).values({
      title, url, description: description || null, publishedAt: publishedAt || null, feedId,
    }).returning();
    return result;
  } catch (error: any) {
    if (error.code === "23505") return null;
    throw error;
  }
}

export async function getPostsForUser(userId: string, limit: number = 2) {
  return await db
    .select({ postTitle: posts.title, postUrl: posts.url, postPublishedAt: posts.publishedAt, feedName: feeds.name })
    .from(posts)
    .innerJoin(feeds, eq(posts.feedId, feeds.id))
    .innerJoin(feedFollows, eq(feeds.id, feedFollows.feedId))
    .where(eq(feedFollows.userId, userId))
    .orderBy(desc(posts.publishedAt))
    .limit(limit);
}