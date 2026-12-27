import mongoose, { Schema, model } from "mongoose";
import type { IBus } from "../types/bus.types.js";

const busSchema = new Schema<IBus>({
    isActive: { type: Boolean, default: true },
    amenities: { type: [String], default: [] },
    fare: { type: Number, min: 0, default: 850 },
    departureTime: { type: String, default: "08:00" },
    operatingDays: { type: [Number], default: [0,1,2,3,4,5,6] },
    unavailableDates: { type: [String], default: [] },
    inventoryVersion: { type: Number, default: 0 },
    operator: {
        type: String,
        required: true,
        trim: true,
    },

    busNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },

    busType: {
        type: String,
        enum: [
            "AC_SEATER",
            "NON_AC_SEATER",
            "AC_SLEEPER",
            "NON_AC_SLEEPER",
        ],
        required: true
    },

    totalSeats: {
        type: Number,
        required: true,
        min: 1
    },

    seatLayout: {
        type: [[String]],
        required: true,
    },

    route: {
        type: Schema.Types.ObjectId,
        ref: "Route",
        required: true
    }
}, { timestamps: true })

const Bus = model<IBus>("Bus", busSchema)

export default Bus