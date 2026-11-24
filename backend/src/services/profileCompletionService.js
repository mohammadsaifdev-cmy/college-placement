/**
 * Profile Completion Calculation Engine
 * Evaluates completeness of a student's profile across structured categories.
 *
 * Scoring Breakdown (Total: 100%):
 * 1. Personal Information (Phone, College, Degree): 20%
 * 2. Academic Core (Branch, Grad Year, CGPA, 10th %, 12th %): 30%
 * 3. Technical Skills (at least 1 technical skill): 15%
 * 4. Projects (at least 1 project added): 15%
 * 5. Professional Links (GitHub or LinkedIn): 10%
 * 6. Experience & Certifications (Internship, Certification, or Portfolio): 10%
 *
 * @param {Object} profile - Student profile document or data
 * @returns {Object} Completion assessment with score, breakdown, and missing fields
 */
export const calculateProfileCompletion = (profile) => {
  if (!profile) {
    return {
      percentage: 0,
      isComplete: false,
      completedSections: [],
      missingSections: [
        'Personal Information',
        'Academic Details',
        'Technical Skills',
        'Projects',
        'Professional Links'
      ],
      details: {
        personal: false,
        academic: false,
        skills: false,
        projects: false,
        links: false,
        experience: false
      }
    };
  }

  let score = 0;
  const completedSections = [];
  const missingSections = [];
  const missingFields = [];

  // 1. Personal Information (20%)
  const hasPhone = Boolean(profile.phoneNumber && profile.phoneNumber.trim().length >= 7);
  const hasCollege = Boolean(profile.collegeName && profile.collegeName.trim().length > 0);
  const hasDegree = Boolean(profile.degree && profile.degree.trim().length > 0);

  if (hasPhone && hasCollege && hasDegree) {
    score += 20;
    completedSections.push('Personal Information');
  } else {
    missingSections.push('Personal Information');
    if (!hasPhone) missingFields.push('Phone Number');
    if (!hasCollege) missingFields.push('College Name');
    if (!hasDegree) missingFields.push('Degree');
  }

  // 2. Academic Core (30%)
  const hasBranch = Boolean(profile.branch && profile.branch.trim().length > 0);
  const hasGradYear = typeof profile.graduationYear === 'number' && profile.graduationYear >= 2000;
  const hasCgpa = typeof profile.cgpa === 'number' && profile.cgpa >= 0 && profile.cgpa <= 10;
  const hasTenth = typeof profile.tenthPercentage === 'number' && profile.tenthPercentage >= 0 && profile.tenthPercentage <= 100;
  const hasTwelfth = typeof profile.twelfthPercentage === 'number' && profile.twelfthPercentage >= 0 && profile.twelfthPercentage <= 100;

  if (hasBranch && hasGradYear && hasCgpa && hasTenth && hasTwelfth) {
    score += 30;
    completedSections.push('Academic Details');
  } else {
    missingSections.push('Academic Details');
    if (!hasBranch) missingFields.push('Branch / Department');
    if (!hasGradYear) missingFields.push('Graduation Year');
    if (!hasCgpa) missingFields.push('CGPA');
    if (!hasTenth) missingFields.push('10th Percentage');
    if (!hasTwelfth) missingFields.push('12th Percentage');
  }

  // 3. Technical Skills (15%)
  const hasSkills = Array.isArray(profile.skills) && profile.skills.length > 0;
  if (hasSkills) {
    score += 15;
    completedSections.push('Technical Skills');
  } else {
    missingSections.push('Technical Skills');
    missingFields.push('At least one technical skill');
  }

  // 4. Projects (15%)
  const hasProjects = Array.isArray(profile.projects) && profile.projects.length > 0;
  if (hasProjects) {
    score += 15;
    completedSections.push('Projects');
  } else {
    missingSections.push('Projects');
    missingFields.push('At least one project');
  }

  // 5. Professional Links (10%)
  const hasLinks = Boolean(
    (profile.githubUrl && profile.githubUrl.trim().length > 0) ||
    (profile.linkedinUrl && profile.linkedinUrl.trim().length > 0)
  );
  if (hasLinks) {
    score += 10;
    completedSections.push('Professional Links');
  } else {
    missingSections.push('Professional Links');
    missingFields.push('LinkedIn or GitHub Profile URL');
  }

  // 6. Experience & Certifications (10%)
  const hasExperience =
    (Array.isArray(profile.internships) && profile.internships.length > 0) ||
    (Array.isArray(profile.certifications) && profile.certifications.length > 0) ||
    Boolean(profile.portfolioUrl && profile.portfolioUrl.trim().length > 0);

  if (hasExperience) {
    score += 10;
    completedSections.push('Experience & Certifications');
  } else {
    // Optional section: only recorded in missing if user wants 100% completion
    missingSections.push('Experience & Certifications (Optional)');
  }

  const percentage = Math.min(100, Math.max(0, score));
  // Profile is considered minimally complete for placement applications if core sections are done
  const isComplete =
    percentage >= 75 &&
    hasBranch &&
    hasCgpa &&
    hasTenth &&
    hasTwelfth &&
    hasSkills;

  return {
    percentage,
    isComplete,
    completedSections,
    missingSections,
    missingFields,
    details: {
      personal: hasPhone && hasCollege && hasDegree,
      academic: hasBranch && hasGradYear && hasCgpa && hasTenth && hasTwelfth,
      skills: hasSkills,
      projects: hasProjects,
      links: hasLinks,
      experience: hasExperience
    }
  };
};
