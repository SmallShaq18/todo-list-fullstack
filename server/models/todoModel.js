const mongoose = require("mongoose");

const todoSchema = new mongoose.Schema({
  text: { type: String, required: true },
  completed: { type: Boolean, default: false },
  itemId: { type: String, required: true },
  time: { type: Date, default: Date.now },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }  // 👈 link and tie todo to a user
}, { timestamps: true });

// ✅ Compound index: itemId must be unique per user
todoSchema.index({ itemId: 1, user: 1 }, { unique: true });

module.exports = mongoose.model("Todo", todoSchema);
