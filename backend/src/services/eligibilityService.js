/**
 * Placement Eligibility Evaluation Service
 * Evaluates a student profile against job eligibility criteria without modifying any state.
 */

/**
 * Criterion definitions and friendly labels
 */
const CRITERIA_METADATA = {
  minCgpa: {
    label: 'Minimum CGPA',
    type: 'numeric'
  },
  eligibleBranches: {
    label: 'Eligible Branches',
    type: 'array_string'
  },
  maxBacklogs: {
    label: 'Maximum Active Backlogs',
    type: 'numeric_max'
  },
  minTenthPercentage: {
    label: 'Class 10th Percentage',
    type: 'numeric'
  },
  minTwelfthPercentage: {
    label: 'Class 12th Percentage',
    type: 'numeric'
  },
  eligibleGraduationYears: {
    label: 'Eligible Graduation Years',
    type: 'array_numeric'
  }
};

/**
 * Evaluate a student profile against a job's eligibility criteria
 *
 * @param {Object|null} studentProfile - StudentProfile document or plain object
 * @param {Object} job - Job document or plain object
 * @returns {Object} Structured evaluation result
 */
export const evaluateEligibility = (studentProfile, job) => {
  const criteria = job?.eligibilityCriteria || {};
  const checks = [];
  const missingFields = [];

  // Verification status tracking
  const verificationStatus = studentProfile?.academicVerificationStatus || (studentProfile ? 'unverified' : 'no_profile');
  const isVerified = verificationStatus === 'verified';
  let verificationMessage = 'Academic records verified by placement faculty.';
  if (verificationStatus === 'unverified') {
    verificationMessage = 'Academic details are currently unverified. Eligibility evaluation is provisional until verified by placement faculty.';
  } else if (verificationStatus === 'rejected') {
    verificationMessage = 'Academic details were rejected during administrative review. Please review and update your profile.';
  } else if (verificationStatus === 'no_profile') {
    verificationMessage = 'No student profile exists. Please create your academic profile.';
  }

  // 1. Guard: Missing Student Profile
  if (!studentProfile) {
    const allAcademicFields = ['cgpa', 'branch', 'graduationYear', 'tenthPercentage', 'twelfthPercentage', 'activeBacklogs'];
    return {
      eligible: false,
      status: 'incomplete_profile',
      checks: [],
      missingFields: allAcademicFields,
      academicVerificationStatus: 'no_profile',
      isVerified: false,
      verificationMessage,
      summary: 'Student profile has not been created. Please complete your academic details to evaluate placement eligibility.'
    };
  }

  // 2. Minimum CGPA
  const cgpaConfigured = typeof criteria.minCgpa === 'number' && criteria.minCgpa > 0;
  if (cgpaConfigured) {
    const requiredCgpa = criteria.minCgpa;
    const actualCgpa = typeof studentProfile.cgpa === 'number' && !isNaN(studentProfile.cgpa) ? studentProfile.cgpa : null;

    if (actualCgpa === null) {
      missingFields.push('cgpa');
      checks.push({
        criterion: 'minCgpa',
        label: CRITERIA_METADATA.minCgpa.label,
        required: requiredCgpa,
        actual: null,
        passed: false,
        configured: true,
        missing: true,
        message: 'CGPA is missing from your profile but required for this position.'
      });
    } else {
      const passed = Number(actualCgpa) >= Number(requiredCgpa);
      checks.push({
        criterion: 'minCgpa',
        label: CRITERIA_METADATA.minCgpa.label,
        required: requiredCgpa,
        actual: actualCgpa,
        passed,
        configured: true,
        missing: false,
        message: passed
          ? `Your CGPA (${actualCgpa}) satisfies the minimum requirement of ${requiredCgpa}.`
          : `Your CGPA (${actualCgpa}) is below the required minimum of ${requiredCgpa}.`
      });
    }
  } else {
    checks.push({
      criterion: 'minCgpa',
      label: CRITERIA_METADATA.minCgpa.label,
      required: null,
      actual: studentProfile.cgpa ?? null,
      passed: true,
      configured: false,
      missing: false,
      message: 'No minimum CGPA configured for this position.'
    });
  }

  // 3. Eligible Branches
  const branchesConfigured = Array.isArray(criteria.eligibleBranches) && criteria.eligibleBranches.length > 0;
  if (branchesConfigured) {
    const rawStudentBranch = studentProfile.branch;
    const hasBranch = typeof rawStudentBranch === 'string' && rawStudentBranch.trim().length > 0;

    if (!hasBranch) {
      missingFields.push('branch');
      checks.push({
        criterion: 'eligibleBranches',
        label: CRITERIA_METADATA.eligibleBranches.label,
        required: criteria.eligibleBranches,
        actual: null,
        passed: false,
        configured: true,
        missing: true,
        message: 'Degree branch is missing from your profile but required for this position.'
      });
    } else {
      const normalizedStudentBranch = rawStudentBranch.trim().toUpperCase();
      const normalizedAllowed = criteria.eligibleBranches.map((b) => String(b).trim().toUpperCase());
      const passed = normalizedAllowed.includes(normalizedStudentBranch);

      checks.push({
        criterion: 'eligibleBranches',
        label: CRITERIA_METADATA.eligibleBranches.label,
        required: criteria.eligibleBranches,
        actual: rawStudentBranch.trim(),
        passed,
        configured: true,
        missing: false,
        message: passed
          ? `Your branch (${rawStudentBranch.trim()}) satisfies the requirement.`
          : `Your branch (${rawStudentBranch.trim()}) is not in the list of eligible branches: ${criteria.eligibleBranches.join(', ')}.`
      });
    }
  } else {
    checks.push({
      criterion: 'eligibleBranches',
      label: CRITERIA_METADATA.eligibleBranches.label,
      required: [],
      actual: studentProfile.branch || null,
      passed: true,
      configured: false,
      missing: false,
      message: 'All engineering/academic branches are eligible.'
    });
  }

  // 4. Maximum Active Backlogs
  const backlogsConfigured = typeof criteria.maxBacklogs === 'number' && criteria.maxBacklogs !== null;
  if (backlogsConfigured) {
    const allowedBacklogs = criteria.maxBacklogs;
    const actualBacklogs = typeof studentProfile.activeBacklogs === 'number' && !isNaN(studentProfile.activeBacklogs)
      ? studentProfile.activeBacklogs
      : null;

    if (actualBacklogs === null) {
      missingFields.push('activeBacklogs');
      checks.push({
        criterion: 'maxBacklogs',
        label: CRITERIA_METADATA.maxBacklogs.label,
        required: allowedBacklogs,
        actual: null,
        passed: false,
        configured: true,
        missing: true,
        message: 'Active backlogs count is missing from your profile.'
      });
    } else {
      const passed = Number(actualBacklogs) <= Number(allowedBacklogs);
      checks.push({
        criterion: 'maxBacklogs',
        label: CRITERIA_METADATA.maxBacklogs.label,
        required: allowedBacklogs,
        actual: actualBacklogs,
        passed,
        configured: true,
        missing: false,
        message: passed
          ? `Your active backlogs (${actualBacklogs}) satisfy the maximum limit of ${allowedBacklogs}.`
          : `Your active backlogs (${actualBacklogs}) exceed the maximum permitted limit of ${allowedBacklogs}.`
      });
    }
  } else {
    checks.push({
      criterion: 'maxBacklogs',
      label: CRITERIA_METADATA.maxBacklogs.label,
      required: null,
      actual: studentProfile.activeBacklogs ?? null,
      passed: true,
      configured: false,
      missing: false,
      message: 'No backlog limits configured.'
    });
  }

  // 5. Class 10th Percentage
  const tenthConfigured = typeof criteria.minTenthPercentage === 'number' && criteria.minTenthPercentage > 0;
  if (tenthConfigured) {
    const requiredTenth = criteria.minTenthPercentage;
    const actualTenth = typeof studentProfile.tenthPercentage === 'number' && !isNaN(studentProfile.tenthPercentage)
      ? studentProfile.tenthPercentage
      : null;

    if (actualTenth === null) {
      missingFields.push('tenthPercentage');
      checks.push({
        criterion: 'minTenthPercentage',
        label: CRITERIA_METADATA.minTenthPercentage.label,
        required: requiredTenth,
        actual: null,
        passed: false,
        configured: true,
        missing: true,
        message: 'Class 10th percentage is missing from your profile.'
      });
    } else {
      const passed = Number(actualTenth) >= Number(requiredTenth);
      checks.push({
        criterion: 'minTenthPercentage',
        label: CRITERIA_METADATA.minTenthPercentage.label,
        required: requiredTenth,
        actual: actualTenth,
        passed,
        configured: true,
        missing: false,
        message: passed
          ? `Your 10th percentage (${actualTenth}%) satisfies the requirement of ${requiredTenth}%.`
          : `Your 10th percentage (${actualTenth}%) is below the requirement of ${requiredTenth}%.`
      });
    }
  } else {
    checks.push({
      criterion: 'minTenthPercentage',
      label: CRITERIA_METADATA.minTenthPercentage.label,
      required: null,
      actual: studentProfile.tenthPercentage ?? null,
      passed: true,
      configured: false,
      missing: false,
      message: 'No 10th percentage minimum configured.'
    });
  }

  // 6. Class 12th Percentage
  const twelfthConfigured = typeof criteria.minTwelfthPercentage === 'number' && criteria.minTwelfthPercentage > 0;
  if (twelfthConfigured) {
    const requiredTwelfth = criteria.minTwelfthPercentage;
    const actualTwelfth = typeof studentProfile.twelfthPercentage === 'number' && !isNaN(studentProfile.twelfthPercentage)
      ? studentProfile.twelfthPercentage
      : null;

    if (actualTwelfth === null) {
      missingFields.push('twelfthPercentage');
      checks.push({
        criterion: 'minTwelfthPercentage',
        label: CRITERIA_METADATA.minTwelfthPercentage.label,
        required: requiredTwelfth,
        actual: null,
        passed: false,
        configured: true,
        missing: true,
        message: 'Class 12th percentage is missing from your profile.'
      });
    } else {
      const passed = Number(actualTwelfth) >= Number(requiredTwelfth);
      checks.push({
        criterion: 'minTwelfthPercentage',
        label: CRITERIA_METADATA.minTwelfthPercentage.label,
        required: requiredTwelfth,
        actual: actualTwelfth,
        passed,
        configured: true,
        missing: false,
        message: passed
          ? `Your 12th percentage (${actualTwelfth}%) satisfies the requirement of ${requiredTwelfth}%.`
          : `Your 12th percentage (${actualTwelfth}%) is below the requirement of ${requiredTwelfth}%.`
      });
    }
  } else {
    checks.push({
      criterion: 'minTwelfthPercentage',
      label: CRITERIA_METADATA.minTwelfthPercentage.label,
      required: null,
      actual: studentProfile.twelfthPercentage ?? null,
      passed: true,
      configured: false,
      missing: false,
      message: 'No 12th percentage minimum configured.'
    });
  }

  // 7. Eligible Graduation Years
  const yearsConfigured = Array.isArray(criteria.eligibleGraduationYears) && criteria.eligibleGraduationYears.length > 0;
  if (yearsConfigured) {
    const actualYear = typeof studentProfile.graduationYear === 'number' && !isNaN(studentProfile.graduationYear)
      ? studentProfile.graduationYear
      : null;

    if (actualYear === null) {
      missingFields.push('graduationYear');
      checks.push({
        criterion: 'eligibleGraduationYears',
        label: CRITERIA_METADATA.eligibleGraduationYears.label,
        required: criteria.eligibleGraduationYears,
        actual: null,
        passed: false,
        configured: true,
        missing: true,
        message: 'Graduation year is missing from your profile.'
      });
    } else {
      const normalizedAllowedYears = criteria.eligibleGraduationYears.map(Number);
      const passed = normalizedAllowedYears.includes(Number(actualYear));

      checks.push({
        criterion: 'eligibleGraduationYears',
        label: CRITERIA_METADATA.eligibleGraduationYears.label,
        required: criteria.eligibleGraduationYears,
        actual: actualYear,
        passed,
        configured: true,
        missing: false,
        message: passed
          ? `Your graduation year (${actualYear}) is eligible.`
          : `Your graduation year (${actualYear}) does not match the eligible batches: ${criteria.eligibleGraduationYears.join(', ')}.`
      });
    }
  } else {
    checks.push({
      criterion: 'eligibleGraduationYears',
      label: CRITERIA_METADATA.eligibleGraduationYears.label,
      required: [],
      actual: studentProfile.graduationYear ?? null,
      passed: true,
      configured: false,
      missing: false,
      message: 'All graduation batches are eligible.'
    });
  }

  // Determine overall status
  let status = 'eligible';
  let eligible = false;
  let summary = 'You satisfy all configured academic requirements for this job.';

  if (missingFields.length > 0) {
    status = 'incomplete_profile';
    eligible = false;
    summary = `Your profile is missing academic fields (${missingFields.join(', ')}) required to determine eligibility.`;
  } else {
    const allPassed = checks.every((c) => c.passed);
    if (allPassed) {
      status = 'eligible';
      eligible = true;
      summary = 'You meet all configured eligibility criteria for this position.';
    } else {
      status = 'not_eligible';
      eligible = false;
      const failedChecks = checks.filter((c) => !c.passed);
      summary = `You do not meet ${failedChecks.length} configured criteria: ${failedChecks.map((f) => f.label).join(', ')}.`;
    }
  }

  return {
    eligible,
    status,
    checks,
    missingFields,
    academicVerificationStatus: verificationStatus,
    isVerified,
    verificationMessage,
    summary
  };
};

/**
 * Fast boolean check if student is eligible
 *
 * @param {Object|null} studentProfile
 * @param {Object} job
 * @returns {boolean}
 */
export const isStudentEligible = (studentProfile, job) => {
  const result = evaluateEligibility(studentProfile, job);
  return result.eligible === true;
};
