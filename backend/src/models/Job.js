import mongoose from 'mongoose';

const eligibilityCriteriaSchema = new mongoose.Schema(
  {
    minCgpa: {
      type: Number,
      min: [0, 'Minimum CGPA cannot be negative'],
      max: [10, 'Minimum CGPA cannot exceed 10'],
      default: 0
    },
    eligibleBranches: {
      type: [String],
      default: []
    },
    maxBacklogs: {
      type: Number,
      min: [0, 'Maximum backlogs cannot be negative'],
      default: null
    },
    minTenthPercentage: {
      type: Number,
      min: [0, '10th percentage cannot be negative'],
      max: [100, '10th percentage cannot exceed 100'],
      default: 0
    },
    minTwelfthPercentage: {
      type: Number,
      min: [0, '12th percentage cannot be negative'],
      max: [100, '12th percentage cannot exceed 100'],
      default: 0
    },
    eligibleGraduationYears: {
      type: [Number],
      default: []
    }
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Associated company reference is required']
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recruiter user reference is required']
    },
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [3, 'Job title must be at least 3 characters'],
      maxlength: [150, 'Job title cannot exceed 150 characters']
    },
    description: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
      minlength: [10, 'Job description must be at least 10 characters'],
      maxlength: [10000, 'Job description cannot exceed 10000 characters']
    },
    responsibilities: {
      type: [String],
      default: []
    },
    jobType: {
      type: String,
      enum: {
        values: ['full-time', 'internship', 'part-time', 'contract'],
        message: '{VALUE} is not a valid job type'
      },
      default: 'full-time'
    },
    workMode: {
      type: String,
      enum: {
        values: ['onsite', 'remote', 'hybrid'],
        message: '{VALUE} is not a valid work mode'
      },
      default: 'onsite'
    },
    location: {
      type: String,
      required: [true, 'Job location is required'],
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters']
    },
    salary: {
      type: String,
      trim: true,
      default: ''
    },
    stipend: {
      type: String,
      trim: true,
      default: ''
    },
    requiredSkills: {
      type: [String],
      default: []
    },
    eligibilityCriteria: {
      type: eligibilityCriteriaSchema,
      default: () => ({})
    },
    applicationDeadline: {
      type: Date,
      required: [true, 'Application deadline is required']
    },
    openings: {
      type: Number,
      required: [true, 'Number of openings is required'],
      min: [1, 'Number of openings must be at least 1'],
      default: 1
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'pending_approval', 'published', 'rejected', 'closed'],
        message: '{VALUE} is not a valid job status'
      },
      default: 'pending_approval'
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    reviewedAt: {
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

// Indexes for fast querying
jobSchema.index({ company: 1 });
jobSchema.index({ status: 1 });
jobSchema.index({ applicationDeadline: 1 });
jobSchema.index({ status: 1, applicationDeadline: 1 });
jobSchema.index({ title: 'text', description: 'text', requiredSkills: 'text' });

const Job = mongoose.model('Job', jobSchema);

export default Job;
