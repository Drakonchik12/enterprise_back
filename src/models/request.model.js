import mongoose from "mongoose";

const { Schema } = mongoose;

const requestSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User", // reference to User model
      required: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    objectType: {
      type: String,
      required: true,
      trim: true,
    },
    problem: {
      type: String,
      required: true,
      trim: true,
    },
    budget: {
      type: Number,
      min: 0,
    },
    comment: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: [
        "submitted",      // оставлена
        "under_review",   // на рассмотрении
        "approved",       // подтверждена
        "rejected",       // отклонена
        "in_progress",    // в процессе
        "completed",      // завершена
      ],
      default: "submitted",
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
  }
);

export default mongoose.model("Request", requestSchema);
