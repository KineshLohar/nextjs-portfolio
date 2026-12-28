import mongoose from "mongoose";

const rateLimitSchema = new mongoose.Schema({
    _id: String,
    count: { type: Number, default: 0 },
    // MongoDB deletes the record once this time has passed.
    expiresAt: { type: Date, expires: 0 },
});

const RateLimit = mongoose.models.RateLimit || mongoose.model("RateLimit", rateLimitSchema);

export default RateLimit;
