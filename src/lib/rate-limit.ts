import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";

import connectDB from "@/db/connectDB";
import RateLimit from "@/models/RateLimitModel";

/**
 * Counts this visitor's attempts at an action in a fixed time window.
 * Counts live in MongoDB because serverless instances do not share memory.
 */
export async function isRateLimited(
    action: string,
    limit: number,
    windowMs: number
): Promise<boolean> {
    const requestHeaders = await headers();
    // Vercel sets both headers itself, so visitors cannot forge them there.
    const ip =
        requestHeaders.get("x-real-ip") ??
        requestHeaders.get("x-forwarded-for")?.split(",")[0].trim() ??
        "unknown";
    const windowStart = Math.floor(Date.now() / windowMs) * windowMs;

    // Store a keyed hash, not the address itself.
    const key = createHmac("sha256", process.env.TOKEN_SECRET ?? "")
        .update(`${action}:${ip}:${windowStart}`)
        .digest("hex");

    await connectDB();

    const record = await RateLimit.findOneAndUpdate(
        { _id: key },
        {
            $inc: { count: 1 },
            $setOnInsert: { expiresAt: new Date(windowStart + windowMs) },
        },
        { upsert: true, returnDocument: "after" }
    );

    return record.count > limit;
}
