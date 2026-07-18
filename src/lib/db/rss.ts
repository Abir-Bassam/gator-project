   import { XMLParser } from "fast-xml-parser";

   export type RSSItem = {
     title: string;
     link: string;
     description: string;
     pubDate: string;
   };

   export type RSSFeed = {
     channel: {
       title: string;
       link: string;
       description: string;
       item: RSSItem[];
     };
   };

   export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
     const response = await fetch(feedURL, {
       headers: { "User-Agent": "gator" },
     });
     
     if (!response.ok) {
       throw new Error(`Failed to fetch feed: ${response.statusText}`);
     }
     
     const xmlString = await response.text();

     const parser = new XMLParser({ processEntities: false });
     const parsed = parser.parse(xmlString);

     if (!parsed || !parsed.rss || !parsed.rss.channel) {
       throw new Error("Invalid RSS feed: missing channel");
     }

     const channel = parsed.rss.channel;

     const title = channel.title || "Unknown Title";
     const link = channel.link || "";
     const description = channel.description || "";

     let items: RSSItem[] = [];
     if (channel.item) {
       if (Array.isArray(channel.item)) {
         items = channel.item;
       } else {
         items = [channel.item];
       }
     }

     const validItems = items.filter(
       (item: any) => item.title && item.link && item.description && item.pubDate
     );

     return {
       channel: {
         title,
         link,
         description,
         item: validItems,
       },
     };
   }
