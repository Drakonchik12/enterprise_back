import mongoose from "mongoose";

const { Schema } = mongoose;

const tenderLinkSchema = new Schema(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "Request",
      required: true,
    },

    tenderId: {
      type: String,
      required: true,
      trim: true,
    },

    tenderData: {
      type: Object,  // кэшируем детальную информацию о тендере
      default: {},
    }
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("TenderLink", tenderLinkSchema);
