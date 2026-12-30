
import { model, Schema } from "mongoose";

const adminInviteSchema = new Schema({
    email: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    issuedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
    usedAt: Date,
}, { timestamps: true });

export default model("AdminInvite", adminInviteSchema);
