import mongoose from 'mongoose';

// Sub-schema: Project
const projectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    techStack: [
      {
        type: String,
        trim: true
      }
    ],
    projectUrl: {
      type: String,
      trim: true
    },
    githubUrl: {
      type: String,
      trim: true
    }
  },
  { _id: true }
);

// Sub-schema: Internship
const internshipSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters']
    },
    role: {
      type: String,
      required: [true, 'Role title is required'],
      trim: true,
      maxlength: [100, 'Role cannot exceed 100 characters']
    },
    startDate: {
      type: Date
    },
    endDate: {
      type: Date
    },
    isCurrent: {
      type: Boolean,
      default: false
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    }
  },
  { _id: true }
);

// Sub-schema: Certification
const certificationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Certification name is required'],
      trim: true,
      maxlength: [150, 'Certification name cannot exceed 150 characters']
    },
    issuingOrganization: {
      type: String,
      trim: true,
      maxlength: [100, 'Issuing organization cannot exceed 100 characters']
    },
    issueDate: {
      type: Date
    },
    credentialUrl: {
      type: String,
      trim: true
    }
  },
  { _id: true }
);

// Sub-schema: Academic Verification Audit
const academicVerificationAuditSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: {
        values: ['unverified', 'verified', 'rejected'],
        message: '{VALUE} is not a valid status'
      },
      required: true
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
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

// Main Student Profile Schema
const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true
    },
    phoneNumber: {
      type: String,
      trim: true
    },
    collegeName: {
      type: String,
      trim: true,
      maxlength: [150, 'College name cannot exceed 150 characters']
    },
    degree: {
      type: String,
      trim: true,
      maxlength: [50, 'Degree cannot exceed 50 characters']
    },
    branch: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [50, 'Branch cannot exceed 50 characters']
    },
    graduationYear: {
      type: Number,
      min: [2000, 'Graduation year cannot be earlier than 2000'],
      max: [2040, 'Graduation year cannot exceed 2040']
    },
    cgpa: {
      type: Number,
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10.0']
    },
    tenthPercentage: {
      type: Number,
      min: [0, '10th percentage cannot be negative'],
      max: [100, '10th percentage cannot exceed 100%']
    },
    twelfthPercentage: {
      type: Number,
      min: [0, '12th percentage cannot be negative'],
      max: [100, '12th percentage cannot exceed 100%']
    },
    activeBacklogs: {
      type: Number,
      min: [0, 'Active backlogs cannot be negative'],
      default: 0
    },
    totalBacklogs: {
      type: Number,
      min: [0, 'Total backlogs cannot be negative'],
      default: 0
    },
    skills: [
      {
        type: String,
        trim: true
      }
    ],
    projects: [projectSchema],
    internships: [internshipSchema],
    certifications: [certificationSchema],
    githubUrl: {
      type: String,
      trim: true
    },
    linkedinUrl: {
      type: String,
      trim: true
    },
    portfolioUrl: {
      type: String,
      trim: true
    },
    resume: {
      url: { type: String, trim: true },
      originalName: { type: String, trim: true },
      uploadedAt: { type: Date }
    },
    profileCompletion: {
      percentage: { type: Number, default: 0, min: 0, max: 100 },
      isComplete: { type: Boolean, default: false },
      completedSections: [{ type: String }],
      missingSections: [{ type: String }]
    },
    academicVerificationStatus: {
      type: String,
      enum: {
        values: ['unverified', 'verified', 'rejected'],
        message: '{VALUE} is not a valid academic verification status'
      },
      default: 'unverified'
    },
    verificationNotes: {
      type: String,
      trim: true
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: {
      type: Date
    },
    academicVerificationHistory: [academicVerificationAuditSchema]
  },
  {
    timestamps: true
  }
);

// Performance indexes for directory filters and analytics
studentProfileSchema.index({ branch: 1 });
studentProfileSchema.index({ graduationYear: 1 });
studentProfileSchema.index({ academicVerificationStatus: 1 });

const StudentProfile = mongoose.model('StudentProfile', studentProfileSchema);

export default StudentProfile;
