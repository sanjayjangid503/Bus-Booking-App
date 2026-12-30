import { Schema, model } from "mongoose";

export const Policy = model("AdminPolicy", new Schema({
    _id: String,
    permissions: { type: [String], default: undefined },
    acceptRequests: { type: Boolean, default: true },
}));
export const Application = model("AdminApplication", new Schema({
    name: { type: String, required: true },
    email: { type: String, unique: true, required: true },
    status: { type: String, default: "PENDING" },
}, { timestamps: true }));
export const Audit = model("AdminAudit", new Schema({
    actor: { type: String, required: true },
    action: { type: String, required: true },
    result: { type: Number, default: null },
}, { timestamps: true }));
