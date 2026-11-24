import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      enum: ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn', null],
      default: null
    },
    status: {
      type: String,
      enum: {
        values: ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'],
        message: '{VALUE} is not a valid status'
      },
      required: true
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    changedAt: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student user reference is required']
    },
    studentProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile'
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: [true, 'Job reference is required']
    },
    status: {
      type: String,
      enum: {
        values: ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'],
        message: '{VALUE} is not a valid application status'
      },
      default: 'applied'
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    resume: {
      url: {
        type: String,
        trim: true,
        default: ''
      },
      originalName: {
        type: String,
        trim: true,
        default: ''
      }
    },
    coverLetter: {
      type: String,
      trim: true,
      maxlength: [2000, 'Cover letter cannot exceed 2000 characters'],
      default: ''
    },
    statusHistory: [statusHistorySchema],
    withdrawnAt: {
      type: Date,
      default: null
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

// Compound unique index to prevent multiple submissions by same student to same job
applicationSchema.index({ student: 1, job: 1 }, { unique: true });

// Supporting query indexes
applicationSchema.index({ job: 1, status: 1 });
applicationSchema.index({ student: 1, status: 1 });
applicationSchema.index({ appliedAt: -1 });

const Application = mongoose.model('Application', applicationSchema);

export default Application;
