import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createJob } from '../../services/jobService';
import { getMyCompany } from '../../services/recruiterService';

const COMMON_BRANCHES = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'Civil', 'Chemical', 'Data Science', 'AI & ML'];
const GRAD_YEARS = [2025, 2026, 2027, 2028];

export default function CreateJob() {
  const navigate = useNavigate();

  // Company verification state
  const [company, setCompany] = useState(null);
  const [companyLoading, setCompanyLoading] = useState(true);

  // Form states
  const [title, setTitle] = useState('');
  const [jobType, setJobType] = useState('full-time');
  const [workMode, setWorkMode] = useState('onsite');
  const [location, setLocation] = useState('');
  const [salary, setSalary] = useState('');
  const [stipend, setStipend] = useState('');
  const [openings, setOpenings] = useState(1);
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [description, setDescription] = useState('');

  // Responsibilities dynamic array
  const [responsibilities, setResponsibilities] = useState(['']);

  // Required skills dynamic array
  const [skillInput, setSkillInput] = useState('');
  const [requiredSkills, setRequiredSkills] = useState([]);

  // Eligibility criteria
  const [minCgpa, setMinCgpa] = useState(0);
  const [maxBacklogs, setMaxBacklogs] = useState(0);
  const [minTenthPercentage, setMinTenthPercentage] = useState(0);
  const [minTwelfthPercentage, setMinTwelfthPercentage] = useState(0);
  const [eligibleBranches, setEligibleBranches] = useState([]);
  const [eligibleGraduationYears, setEligibleGraduationYears] = useState([2026, 2027]);

  // Submission feedback
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    getMyCompany()
      .then((data) => {
        if (isMounted) {
          setCompany(data.company);
          if (data.company?.location) {
            setLocation(data.company.location);
          }
          setCompanyLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setCompany(null);
          setCompanyLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Skill chip handlers
  const handleAddSkill = (e) => {
    e.preventDefault();
    const trimmed = skillInput.trim();
    if (trimmed && !requiredSkills.includes(trimmed)) {
      setRequiredSkills([...requiredSkills, trimmed]);
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setRequiredSkills(requiredSkills.filter((s) => s !== skillToRemove));
  };

  // Responsibilities handlers
  const handleAddResponsibility = () => {
    setResponsibilities([...responsibilities, '']);
  };

  const handleResponsibilityChange = (index, value) => {
    const updated = [...responsibilities];
    updated[index] = value;
    setResponsibilities(updated);
  };

  const handleRemoveResponsibility = (index) => {
    setResponsibilities(responsibilities.filter((_, idx) => idx !== index));
  };

  // Branch toggle
  const toggleBranch = (branch) => {
    if (eligibleBranches.includes(branch)) {
      setEligibleBranches(eligibleBranches.filter((b) => b !== branch));
    } else {
      setEligibleBranches([...eligibleBranches, branch]);
    }
  };

  // Graduation year toggle
  const toggleYear = (year) => {
    if (eligibleGraduationYears.includes(year)) {
      setEligibleGraduationYears(eligibleGraduationYears.filter((y) => y !== year));
    } else {
      setEligibleGraduationYears([...eligibleGraduationYears, year]);
    }
  };

  const handleSubmit = async (targetStatus) => {
    setError(null);

    // Validation
    if (!title.trim() || !description.trim() || !location.trim() || !applicationDeadline) {
      setError('Please fill in all required fields: Title, Description, Location, and Application Deadline.');
      return;
    }

    if (new Date(applicationDeadline) <= new Date()) {
      setError('Application deadline must be a future date.');
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        title: title.trim(),
        jobType,
        workMode,
        location: location.trim(),
        salary: salary.trim(),
        stipend: stipend.trim(),
        openings: Number(openings) || 1,
        applicationDeadline,
        description: description.trim(),
        responsibilities: responsibilities.map((r) => r.trim()).filter(Boolean),
        requiredSkills,
        eligibilityCriteria: {
          minCgpa: Number(minCgpa) || 0,
          maxBacklogs: Number(maxBacklogs) || 0,
          minTenthPercentage: Number(minTenthPercentage) || 0,
          minTwelfthPercentage: Number(minTwelfthPercentage) || 0,
          eligibleBranches,
          eligibleGraduationYears
        },
        status: targetStatus
      };

      await createJob(payload);
      navigate('/recruiter/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create job posting.');
      setSubmitting(false);
    }
  };

  if (companyLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm text-slate-500">Checking company credentials...</p>
      </div>
    );
  }

  // Guard: No company associated
  if (!company) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-14 h-14 mx-auto bg-amber-50 text-amber-600 rounded-full flex items-center justify-center font-bold text-2xl mb-4">
          🏢
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-2">Company Association Required</h2>
        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          You must register your company details before you can publish campus recruitment job postings.
        </p>
        <Link
          to="/recruiter/company"
          className="px-5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 transition"
        >
          Register Company Profile →
        </Link>
      </div>
    );
  }

  // Guard: Company not yet verified
  if (company.verificationStatus !== 'verified') {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-14 h-14 mx-auto bg-amber-50 text-amber-600 rounded-full flex items-center justify-center font-bold text-2xl mb-4">
          ⏳
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-2">Company Verification Pending</h2>
        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          Your company profile for <strong>{company.companyName}</strong> is currently{' '}
          <span className="font-semibold text-amber-700 uppercase">{company.verificationStatus}</span>. Placement officers must verify your company before you can create job postings for students.
        </p>
        <Link
          to="/recruiter/dashboard"
          className="px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Create Job Posting</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Posting on behalf of <strong className="text-blue-700">{company.companyName}</strong> (Verified)
          </p>
        </div>
        <Link
          to="/recruiter/dashboard"
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex-shrink-0"
        >
          Cancel
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
        {/* Core Details Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            1. Core Position Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="title" className="block text-xs font-semibold text-slate-700 mb-1">
                Job Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Graduate Software Engineer, Cloud DevOps Specialist..."
                required
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="jobType" className="block text-xs font-semibold text-slate-700 mb-1">
                Job Type <span className="text-rose-500">*</span>
              </label>
              <select
                id="jobType"
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="full-time">Full-time</option>
                <option value="internship">Internship</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
              </select>
            </div>

            <div>
              <label htmlFor="workMode" className="block text-xs font-semibold text-slate-700 mb-1">
                Work Mode <span className="text-rose-500">*</span>
              </label>
              <select
                id="workMode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label htmlFor="location" className="block text-xs font-semibold text-slate-700 mb-1">
                Job Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Bangalore, IN or San Jose, CA"
                required
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="openings" className="block text-xs font-semibold text-slate-700 mb-1">
                Number of Openings <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                id="openings"
                min="1"
                value={openings}
                onChange={(e) => setOpenings(e.target.value)}
                required
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="salary" className="block text-xs font-semibold text-slate-700 mb-1">
                Annual Salary (Full-time)
              </label>
              <input
                type="text"
                id="salary"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="e.g. 12-16 LPA or $100k-$120k"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="stipend" className="block text-xs font-semibold text-slate-700 mb-1">
                Internship Monthly Stipend
              </label>
              <input
                type="text"
                id="stipend"
                value={stipend}
                onChange={(e) => setStipend(e.target.value)}
                placeholder="e.g. ₹35,000 / month"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="deadline" className="block text-xs font-semibold text-slate-700 mb-1">
                Application Deadline <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                id="deadline"
                value={applicationDeadline}
                onChange={(e) => setApplicationDeadline(e.target.value)}
                required
                className="w-full sm:w-1/2 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Description & Responsibilities */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            2. Role Overview & Responsibilities
          </h2>

          <div>
            <label htmlFor="desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Detailed Job Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a comprehensive description of the role, engineering environment, and projects..."
              required
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Key Responsibilities (One per line)
            </label>
            <div className="space-y-2">
              {responsibilities.map((resp, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={resp}
                    onChange={(e) => handleResponsibilityChange(idx, e.target.value)}
                    placeholder={`Responsibility #${idx + 1}`}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
                  />
                  {responsibilities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveResponsibility(idx)}
                      className="px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 rounded"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleAddResponsibility}
              className="mt-2 text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              + Add Another Responsibility
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Required Technical Skills
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                placeholder="Type skill (e.g. React, AWS) and click Add"
                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3.5 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-900 text-white rounded-lg transition"
              >
                Add Skill
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {requiredSkills.map((skill, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="ml-1.5 text-blue-500 hover:text-blue-700 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Eligibility Criteria */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            3. Academic Eligibility Criteria
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="cgpa" className="block text-xs font-semibold text-slate-700 mb-1">
                Minimum CGPA (0 - 10)
              </label>
              <input
                type="number"
                id="cgpa"
                step="0.1"
                min="0"
                max="10"
                value={minCgpa}
                onChange={(e) => setMinCgpa(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="backlogs" className="block text-xs font-semibold text-slate-700 mb-1">
                Max Active Backlogs
              </label>
              <input
                type="number"
                id="backlogs"
                min="0"
                value={maxBacklogs}
                onChange={(e) => setMaxBacklogs(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="tenth" className="block text-xs font-semibold text-slate-700 mb-1">
                Min 10th % (0 - 100)
              </label>
              <input
                type="number"
                id="tenth"
                min="0"
                max="100"
                value={minTenthPercentage}
                onChange={(e) => setMinTenthPercentage(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="twelfth" className="block text-xs font-semibold text-slate-700 mb-1">
                Min 12th % (0 - 100)
              </label>
              <input
                type="number"
                id="twelfth"
                min="0"
                max="100"
                value={minTwelfthPercentage}
                onChange={(e) => setMinTwelfthPercentage(e.target.value)}
                className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Eligible Engineering Branches
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_BRANCHES.map((b) => {
                const isSelected = eligibleBranches.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBranch(b)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isSelected ? `✓ ${b}` : b}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Eligible Graduation Batches
            </label>
            <div className="flex flex-wrap gap-2">
              {GRAD_YEARS.map((y) => {
                const isSelected = eligibleGraduationYears.includes(y);
                return (
                  <button
                    key={y}
                    type="button"
                    onClick={() => toggleYear(y)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isSelected ? `✓ Class of ${y}` : `Class of ${y}`}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4">
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('draft')}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition cursor-pointer disabled:opacity-50 text-center"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('pending_approval')}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50 text-center"
          >
            {submitting ? 'Submitting...' : 'Submit for Placement Officer Review →'}
          </button>
        </div>
      </form>
    </div>
  );
}
