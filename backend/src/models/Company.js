import mongoose from 'mongoose';

// Sub-schema: Audit trail for verification events
const verificationAuditSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: {
        values: ['pending', 'verified', 'rejected'],
        message: '{VALUE} is not a valid verification status'
      },
      required: true
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reason: {
      type: String,
      trim: true,
      default: ''
    },
    decidedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: true }
);

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Company name must be at least 2 characters'],
      maxlength: [120, 'Company name cannot exceed 120 characters']
    },
    website: {
      type: String,
      required: [true, 'Official website is required'],
      trim: true
    },
    industry: {
      type: String,
      required: [true, 'Industry classification is required'],
      trim: true,
      maxlength: [100, 'Industry cannot exceed 100 characters']
    },
    description: {
      type: String,
      required: [true, 'Company description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters']
    },
    location: {
      type: String,
      required: [true, 'Primary location / headquarters is required'],
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters']
    },
    companySize: {
      type: String,
      enum: {
        values: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
        message: '{VALUE} is not a valid company size range'
      },
      default: '51-200'
    },
    recruiters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator user reference is required']
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['pending', 'verified', 'rejected'],
        message: '{VALUE} is not a valid verification status'
      },
      default: 'pending'
    },
    verificationNotes: {
      type: String,
      trim: true,
      default: ''
    },
    verificationHistory: [verificationAuditSchema]
  },
  {
    timestamps: true
  }
);

// Performance indexes for admin verification queue and recruiter lookups
companySchema.index({ verificationStatus: 1 });
companySchema.index({ recruiters: 1 });

const Company = mongoose.model('Company', companySchema);

export default Company;
