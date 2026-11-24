import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getJobById, updateJob } from '../../services/jobService';

const COMMON_BRANCHES = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'Civil', 'Chemical', 'Data Science', 'AI & ML'];
const GRAD_YEARS = [2025, 2026, 2027, 2028];

export default function EditJob() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [initialStatus, setInitialStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
  const [responsibilities, setResponsibilities] = useState(['']);
  const [skillInput, setSkillInput] = useState('');
  const [requiredSkills, setRequiredSkills] = useState([]);
  const [minCgpa, setMinCgpa] = useState(0);
  const [maxBacklogs, setMaxBacklogs] = useState(0);
  const [minTenthPercentage, setMinTenthPercentage] = useState(0);
  const [minTwelfthPercentage, setMinTwelfthPercentage] = useState(0);
  const [eligibleBranches, setEligibleBranches] = useState([]);
  const [eligibleGraduationYears, setEligibleGraduationYears] = useState([]);
  const [status, setStatus] = useState('pending_approval');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getJobById(id)
      .then((data) => {
        if (isMounted) {
          const j = data.job;
          setTitle(j.title || '');
          setJobType(j.jobType || 'full-time');
          setWorkMode(j.workMode || 'onsite');
          setLocation(j.location || '');
          setSalary(j.salary || '');
          setStipend(j.stipend || '');
          setOpenings(j.openings || 1);
          if (j.applicationDeadline) {
            setApplicationDeadline(j.applicationDeadline.substring(0, 10));
          }
          setDescription(j.description || '');
          setResponsibilities(j.responsibilities && j.responsibilities.length > 0 ? j.responsibilities : ['']);
          setRequiredSkills(j.requiredSkills || []);
          setMinCgpa(j.eligibilityCriteria?.minCgpa ?? 0);
          setMaxBacklogs(j.eligibilityCriteria?.maxBacklogs ?? 0);
          setMinTenthPercentage(j.eligibilityCriteria?.minTenthPercentage ?? 0);
          setMinTwelfthPercentage(j.eligibilityCriteria?.minTwelfthPercentage ?? 0);
          setEligibleBranches(j.eligibilityCriteria?.eligibleBranches || []);
          setEligibleGraduationYears(j.eligibilityCriteria?.eligibleGraduationYears || []);
          setStatus(j.status || 'pending_approval');
          setInitialStatus(j.status || '');
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load job details for editing.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleAddSkill = (e) => {
    e.preventDefault();
    const trimmed = skillInput.trim();
    if (trimmed && !requiredSkills.includes(trimmed)) {
      setRequiredSkills([...requiredSkills, trimmed]);
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill) => {
    setRequiredSkills(requiredSkills.filter((s) => s !== skill));
  };

  const handleAddResponsibility = () => {
    setResponsibilities([...responsibilities, '']);
  };

  const handleResponsibilityChange = (index, val) => {
    const updated = [...responsibilities];
    updated[index] = val;
    setResponsibilities(updated);
  };

  const handleRemoveResponsibility = (index) => {
    setResponsibilities(responsibilities.filter((_, idx) => idx !== index));
  };

  const toggleBranch = (branch) => {
    if (eligibleBranches.includes(branch)) {
      setEligibleBranches(eligibleBranches.filter((b) => b !== branch));
    } else {
      setEligibleBranches([...eligibleBranches, branch]);
    }
  };

  const toggleYear = (year) => {
    if (eligibleGraduationYears.includes(year)) {
      setEligibleGraduationYears(eligibleGraduationYears.filter((y) => y !== year));
    } else {
      setEligibleGraduationYears([...eligibleGraduationYears, year]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !description.trim() || !location.trim() || !applicationDeadline) {
      setError('Please fill in all required fields: Title, Description, Location, and Application Deadline.');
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
        status
      };

      await updateJob(id, payload);
      navigate(`/jobs/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update job posting.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm text-slate-500">Loading job details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Edit Job Posting</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Modify requirements, deadlines, or manage publishing state.
          </p>
        </div>
        <Link
          to={`/jobs/${id}`}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex-shrink-0"
        >
          Cancel
        </Link>
      </div>

      {initialStatus === 'published' && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-xs text-amber-900 flex items-start space-x-3">
          <span className="text-base">⚠️</span>
          <div>
            <h4 className="font-bold uppercase tracking-wider">Re-Verification Notice</h4>
            <p className="mt-0.5 text-amber-700">
              This job posting is currently published. If you modify core parameters (title, description, compensation, or eligibility criteria), its status will automatically revert to <strong>Pending Approval</strong> until placement officers re-approve it.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Details */}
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
                required
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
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
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="onsite">Onsite</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>

            <div>
              <label htmlFor="location" className="block text-xs font-semibold text-slate-700 mb-1">
                Location <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                id="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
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
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="salary" className="block text-xs font-semibold text-slate-700 mb-1">
                Salary
              </label>
              <input
                type="text"
                id="salary"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="stipend" className="block text-xs font-semibold text-slate-700 mb-1">
                Internship Stipend
              </label>
              <input
                type="text"
                id="stipend"
                value={stipend}
                onChange={(e) => setStipend(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="deadline" className="block text-xs font-semibold text-slate-700 mb-1">
                Application Deadline <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                id="deadline"
                value={applicationDeadline}
                onChange={(e) => setApplicationDeadline(e.target.value)}
                required
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="status" className="block text-xs font-semibold text-slate-700 mb-1">
                Job Status
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="pending_approval">Submit for Approval (pending_approval)</option>
                <option value="draft">Draft (private)</option>
                <option value="closed">Closed (disallow applications)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Description & Skills */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-2 border-b border-slate-100">
            2. Description & Responsibilities
          </h2>

          <div>
            <label htmlFor="desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Detailed Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Key Responsibilities
            </label>
            <div className="space-y-2">
              {responsibilities.map((resp, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={resp}
                    onChange={(e) => handleResponsibilityChange(idx, e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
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
              + Add Responsibility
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
                placeholder="Skill name"
                className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-800 text-white rounded-lg"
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
            3. Eligibility Criteria
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="cgpa" className="block text-xs font-semibold text-slate-700 mb-1">
                Min CGPA (0-10)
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
                Max Backlogs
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
                Min 10th %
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
                Min 12th %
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
              Eligible Branches
            </label>
            <div className="flex flex-wrap gap-2">
              {COMMON_BRANCHES.map((b) => {
                const isSelected = eligibleBranches.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleBranch(b)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border transition ${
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
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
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
          <Link
            to={`/jobs/${id}`}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition text-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition disabled:opacity-50 text-center cursor-pointer"
          >
            {submitting ? 'Saving Changes...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
