
import { model, Schema } from "mongoose";

const adminSessionSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, select: false },
    authVersion: { type: Number, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });

export default model("AdminSession", adminSessionSchema);
