const mongoose = require('mongoose');

const gigSchema = new mongoose.Schema(
  {
    seller:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title:       { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category:    {
      type: String,
      required: true,
      enum: ['design', 'dev', 'writing', 'marketing', 'video', 'music'],
    },
    price:     { type: Number, required: true, min: 100 },
    delivery:  { type: String, required: true },
    revisions: { type: Number, default: 3 },
    skills:    [{ type: String }],
    portfolio: [{ type: String }], // Uploaded image/file URLs

    level:    { type: String, enum: ['New', 'Rising', 'Pro', 'Top Rated'], default: 'New' },
    isActive: { type: Boolean, default: true },

    // Stats
    rating:       { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    views:        { type: Number, default: 0 },
    clicks:       { type: Number, default: 0 },
    orders:       { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Virtual: Click-through rate
gigSchema.virtual('ctr').get(function () {
  return this.views > 0 ? ((this.clicks / this.views) * 100).toFixed(1) : 0;
});

gigSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Gig', gigSchema);
