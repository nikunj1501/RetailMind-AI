const mongoose = require('mongoose');

const aiHistorySchema = new mongoose.Schema(
  {
    module: { type: String, required: true }, // 'CAPTION_GENERATOR', 'BUSINESS_INSIGHTS', etc.
    promptInput: { type: String, required: true },
    aiResponse: { type: mongoose.Schema.Types.Mixed, required: true },
    tokensUsed: { type: Number, default: 0 },
    generatedBy: { type: mongoose.Schema.Types.Mixed, default: 'Admin' },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

module.exports = mongoose.model('AiHistory', aiHistorySchema, 'ai_history');
