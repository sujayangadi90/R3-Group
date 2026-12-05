import mongoose from 'mongoose';

const metaLeadSchema = new mongoose.Schema(
  {
    leadgen_id: {
      type: String,
      required: [true, 'leadgen_id is required'],
      unique: true,
      trim: true,
    },
    page_id: {
      type: String,
      default: null,
      trim: true,
    },
    form_id: {
      type: String,
      default: null,
      trim: true,
    },
    ad_id: {
      type: String,
      default: null,
      trim: true,
    },
    campaign_name: {
      type: String,
      default: null,
      trim: true,
    },
    ad_name: {
      type: String,
      default: null,
      trim: true,
    },
    platform: {
      type: String,
      default: 'fb',
      trim: true,
    },
    full_name: {
      type: String,
      default: null,
      trim: true,
    },
    phone_number: {
      type: String,
      default: null,
      trim: true,
    },
    email: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
    },
    raw_field_data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    lead_created_at: {
      type: Date,
      default: null,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'meta_leads',
  }
);

export default mongoose.model('MetaLead', metaLeadSchema);
