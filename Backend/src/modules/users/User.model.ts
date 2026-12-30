import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt"
import type { IUser } from "../auth/auth.types.js";


const userSchema = new Schema<IUser>({
    role: { type: String, enum: ["USER", "ADMIN", "SUPER_ADMIN"], default: "USER" },
    adminAuthVersion: { type: Number, default: 0, select: false },
    accountStatus: { type: String, enum: ["ACTIVE","INACTIVE","SUSPENDED"], default: "ACTIVE" },
    isBlocked: { type: Boolean, default: false },
    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true,
        select: false
    }
}, { timestamps: true })

userSchema.pre("save", async function() {
    if(!this.isModified("password")) return;
    
    this.password = await bcrypt.hash(this.password, 12)
} )

const User = mongoose.model<IUser>("User", userSchema)


export default User
