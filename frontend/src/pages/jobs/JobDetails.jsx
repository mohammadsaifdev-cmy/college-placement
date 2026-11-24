import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getJobById, deleteJob, updateJob, getJobEligibility } from '../../services/jobService';
import { submitApplication, checkJobApplication } from '../../services/applicationService';
import { useAuth } from '../../hooks/useAuth';

export default function JobDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [job, setJob] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Application submission modal & states
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);
  const [appError, setAppError] = useState(null);
  const [appSuccess, setAppSuccess] = useState(null);

  useEffect(() => {
    let isMounted = true;

    getJobById(id)
      .then((data) => {
        if (isMounted) {
          setJob(data.job);
          if (data.job?.eligibility) {
            setEligibility(data.job.eligibility);
          } else if (user?.role === 'student') {
            // Fetch eligibility if not directly attached
            getJobEligibility(id)
              .then((eligData) => {
                if (isMounted && eligData?.eligibility) {
                  setEligibility(eligData.eligibility);
                }
              })
              .catch(() => {});
          }

          if (data.job?.application) {
            setApplication(data.job.application);
          } else if (user?.role === 'student') {
            // Check application status if not attached
            checkJobApplication(id)
              .then((checkData) => {
                if (isMounted && checkData?.applied) {
                  setApplication(checkData.application);
                }
              })
              .catch(() => {});
          }

          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load job details or job is no longer available.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id, user]);

  const handleCloseJob = async () => {
    if (!window.confirm('Are you sure you want to close this job posting? No new applications will be allowed.')) {
      return;
    }
    setActionLoading(true);
    try {
      const res = await updateJob(id, { status: 'closed' });
      setJob(res.job);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to close job posting.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteJob = async () => {
    if (!window.confirm('Are you sure you want to permanently delete this job posting? This action cannot be undone.')) {
      return;
    }
    setActionLoading(true);
    try {
      await deleteJob(id);
      navigate('/recruiter/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete job posting.');
      setActionLoading(false);
    }
  };

  const handleOpenApplyModal = () => {
    setCoverLetter('');
    setAppError(null);
    setAppSuccess(null);
    setApplyModalOpen(true);
  };

  const handleCloseApplyModal = () => {
    if (submittingApp) return;
    setApplyModalOpen(false);
    setAppError(null);
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setSubmittingApp(true);
    setAppError(null);
    try {
      const res = await submitApplication({
        jobId: id,
        coverLetter: coverLetter.trim()
      });
      setApplication(res.application);
      setAppSuccess('Your application has been submitted successfully! You can track its status under My Applications.');
      setApplyModalOpen(false);
    } catch (err) {
      setAppError(err.response?.data?.message || 'Failed to submit application. Please verify your eligibility and profile.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm text-slate-500">Loading job posting...</p>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-12 h-12 mx-auto bg-rose-50 text-rose-600 rounded-full flex items-center justify-center font-bold text-xl mb-4">
          !
        </div>
        <h2 className="text-lg font-bold text-slate-900 mb-2">Job Posting Unavailable</h2>
        <p className="text-sm text-slate-600 mb-6">{error || 'The requested job posting could not be located.'}</p>
        <Link
          to="/jobs"
          className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700 transition"
        >
          ← Browse Available Jobs
        </Link>
      </div>
    );
  }

  const isRecruiterOwner =
    user?.role === 'recruiter' &&
    (job.createdBy?._id === user._id || job.createdBy === user._id);

  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/jobs"
          className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-blue-600 transition"
        >
          ← Back to All Openings
        </Link>
        {isRecruiterOwner && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/recruiter/jobs/${job._id}/edit`}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition"
            >
              ✎ Edit Job
            </Link>
            {job.status !== 'closed' && (
              <button
                onClick={handleCloseJob}
                disabled={actionLoading}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 rounded-lg transition cursor-pointer"
              >
                Close Job
              </button>
            )}
            <button
              onClick={handleDeleteJob}
              disabled={actionLoading}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 rounded-lg transition cursor-pointer"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Review Status Banner for Recruiter/Admin */}
      {job.status === 'pending_approval' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start space-x-3 text-amber-900">
          <span className="text-lg">⏳</span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider">Awaiting Placement Officer Review</h4>
            <p className="text-xs text-amber-700 mt-0.5">
              This job posting is pending formal review. It will become visible to eligible students once approved.
            </p>
          </div>
        </div>
      )}

      {job.status === 'rejected' && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start space-x-3 text-rose-900">
          <span className="text-lg">⚠️</span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider">Job Posting Rejected</h4>
            <p className="text-xs text-rose-700 mt-0.5 font-medium">
              Reason provided by placement officer: "{job.rejectionReason || 'Requires revision'}"
            </p>
            {isRecruiterOwner && (
              <p className="text-xs text-rose-600 mt-1">
                You can edit and resubmit this job posting to initiate a new review.
              </p>
            )}
          </div>
        </div>
      )}

      {job.status === 'draft' && (
        <div className="bg-slate-100 border border-slate-300 rounded-xl p-4 flex items-start space-x-3 text-slate-800">
          <span className="text-lg">📝</span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider">Draft Posting</h4>
            <p className="text-xs text-slate-600 mt-0.5">
              This job is saved as a private draft and is not visible to candidates.
            </p>
          </div>
        </div>
      )}

      {job.status === 'closed' && (
        <div className="bg-slate-100 border border-slate-300 rounded-xl p-4 flex items-start space-x-3 text-slate-800">
          <span className="text-lg">🔒</span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider">Position Closed</h4>
            <p className="text-xs text-slate-600 mt-0.5">
              The application window for this job posting has closed.
            </p>
          </div>
        </div>
      )}

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2 mb-2">
              {job.company?._id ? (
                <Link
                  to={`/companies/${job.company._id}`}
                  className="text-sm font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                  title="View Company Profile & Openings"
                >
                  {job.company?.companyName}
                </Link>
              ) : (
                <span className="text-sm font-semibold text-blue-700">
                  {job.company?.companyName}
                </span>
              )}
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-bold border border-emerald-200">
                ✓ Verified Partner
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {job.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Posted on {formatDate(job.createdAt)} • Associated with {job.company?.location}
            </p>
          </div>

          <div className="sm:text-right">
            <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
              Application Deadline
            </span>
            <span className="inline-block px-3 py-1 bg-rose-50 text-rose-700 rounded-lg text-xs font-bold border border-rose-200">
              📅 {formatDate(job.applicationDeadline)}
            </span>
          </div>
        </div>

        {/* Quick Highlights Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <span className="block text-[11px] font-semibold text-slate-500 uppercase">Employment Type</span>
            <span className="text-xs font-bold text-slate-800 capitalize mt-0.5 block">{job.jobType}</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <span className="block text-[11px] font-semibold text-slate-500 uppercase">Work Mode</span>
            <span className="text-xs font-bold text-slate-800 capitalize mt-0.5 block">{job.workMode}</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <span className="block text-[11px] font-semibold text-slate-500 uppercase">Location</span>
            <span className="text-xs font-bold text-slate-800 mt-0.5 block truncate">📍 {job.location}</span>
          </div>
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
            <span className="block text-[11px] font-semibold text-slate-500 uppercase">Compensation</span>
            <span className="text-xs font-bold text-emerald-700 mt-0.5 block truncate">
              💰 {job.salary || job.stipend || 'Competitive'}
            </span>
          </div>
        </div>
      </div>

      {/* STUDENT ELIGIBILITY BREAKDOWN CARD (Phase 6) */}
      {isStudent && eligibility && (
        <div
          className={`rounded-2xl border p-6 sm:p-8 shadow-sm transition-all ${
            eligibility.status === 'eligible'
              ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-200'
              : eligibility.status === 'incomplete_profile'
              ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200'
              : 'bg-gradient-to-r from-rose-50 to-red-50 border-rose-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xl">
                  {eligibility.status === 'eligible' ? '🎯' : eligibility.status === 'incomplete_profile' ? '📝' : '🚫'}
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Your Placement Eligibility Status
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                {eligibility.summary}
              </p>
            </div>

            <div>
              {eligibility.status === 'eligible' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-600 text-white shadow-sm">
                  <span>✓</span> You Are Eligible
                </span>
              ) : eligibility.status === 'incomplete_profile' ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-amber-500 text-white shadow-sm">
                  <span>⚠️</span> Profile Incomplete
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-rose-600 text-white shadow-sm">
                  <span>✕</span> Not Eligible
                </span>
              )}
            </div>
          </div>

          {/* Academic Verification Notice */}
          <div className="py-3 text-xs text-slate-600 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">Verification Status:</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold capitalize ${
                  eligibility.academicVerificationStatus === 'verified'
                    ? 'bg-emerald-100 text-emerald-800'
                    : eligibility.academicVerificationStatus === 'rejected'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {eligibility.academicVerificationStatus}
              </span>
            </span>
            <span className="text-[11px] text-slate-500 italic hidden sm:inline">
              {eligibility.verificationMessage}
            </span>
          </div>

          {/* Missing Fields Banner */}
          {eligibility.missingFields && eligibility.missingFields.length > 0 && (
            <div className="my-3 p-3.5 bg-white/80 rounded-xl border border-amber-300 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="text-xs text-amber-900">
                <span className="font-bold">Missing Information: </span>
                Please provide your {eligibility.missingFields.join(', ')} to determine full eligibility for this position.
              </div>
              <Link
                to="/student/profile"
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg shadow-sm transition whitespace-nowrap"
              >
                Complete Profile →
              </Link>
            </div>
          )}

          {/* Criterion-by-Criterion Checks */}
          {eligibility.checks && eligibility.checks.length > 0 && (
            <div className="mt-4 bg-white/90 rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wider flex justify-between">
                <span>Criteria Evaluation Breakdown</span>
                <span>Result</span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {eligibility.checks.map((c, idx) => (
                  <div key={idx} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/50 transition">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{c.label}</span>
                        {!c.configured && (
                          <span className="text-[10px] text-slate-400 italic">(Not configured by company)</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600">{c.message}</p>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center">
                      <div className="text-right text-[11px] text-slate-500">
                        {c.required !== null && c.required !== undefined && (
                          <div>
                            Req: <strong className="text-slate-700">{Array.isArray(c.required) ? c.required.join(', ') : c.required}</strong>
                          </div>
                        )}
                        <div>
                          Your: <strong className="text-slate-700">{c.actual !== null && c.actual !== undefined ? (Array.isArray(c.actual) ? c.actual.join(', ') : String(c.actual)) : 'Missing'}</strong>
                        </div>
                      </div>

                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                          c.missing
                            ? 'bg-amber-100 text-amber-700'
                            : c.passed
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {c.missing ? '?' : c.passed ? '✓' : '✕'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Application Success Notification */}
      {appSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-base">🎉</span>
            <span className="font-semibold">{appSuccess}</span>
          </div>
          <Link
            to="/student/applications"
            className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg transition"
          >
            View Applications →
          </Link>
        </div>
      )}

      {/* STUDENT APPLICATION ACTION CARD (Phase 7) */}
      {isStudent && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <span>Placement Drive Application</span>
              {application && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 capitalize">
                  Status: {application.status.replace('_', ' ')}
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-600">
              {application
                ? `You applied for this position on ${formatDate(application.appliedAt || application.createdAt)}. Track application updates in your portal.`
                : isExpired
                ? 'The deadline for submitting applications has passed.'
                : job.status === 'closed'
                ? 'This position is currently closed to new applications.'
                : eligibility?.status === 'eligible'
                ? 'You qualify for this drive! Submit your profile and optional cover note to the recruitment team.'
                : eligibility?.status === 'incomplete_profile'
                ? 'Please complete all required academic fields on your profile before applying.'
                : 'You do not meet the minimum academic criteria configured for this position.'}
            </p>
          </div>

          <div>
            {application ? (
              <div className="flex items-center gap-2">
                <span className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
                  <span>✓</span> Already Applied
                </span>
                <Link
                  to="/student/applications"
                  className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold border border-blue-200 transition whitespace-nowrap"
                >
                  Track Status →
                </Link>
              </div>
            ) : isExpired || job.status === 'closed' ? (
              <button
                disabled
                className="px-5 py-2.5 bg-slate-100 text-slate-400 rounded-xl text-xs font-bold cursor-not-allowed border border-slate-200"
              >
                Applications Closed
              </button>
            ) : eligibility?.status === 'incomplete_profile' ? (
              <Link
                to="/student/profile"
                className="inline-block px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm whitespace-nowrap"
              >
                Complete Profile to Apply
              </Link>
            ) : eligibility?.status === 'not_eligible' ? (
              <button
                disabled
                className="px-5 py-2.5 bg-rose-50 text-rose-400 rounded-xl text-xs font-bold cursor-not-allowed border border-rose-200"
              >
                Not Eligible to Apply
              </button>
            ) : (
              <button
                onClick={handleOpenApplyModal}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition transform active:scale-95 whitespace-nowrap cursor-pointer"
              >
                Apply for Position →
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Job Description & Responsibilities */}
        <div className="lg:col-span-2 space-y-6">
          {/* Detailed Description */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-3 pb-2 border-b border-slate-100">
              About the Role
            </h2>
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {job.description}
            </div>
          </div>

          {/* Key Responsibilities */}
          {job.responsibilities && job.responsibilities.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-3 pb-2 border-b border-slate-100">
                Key Responsibilities
              </h2>
              <ul className="space-y-2.5">
                {job.responsibilities.map((resp, idx) => (
                  <li key={idx} className="flex items-start text-xs sm:text-sm text-slate-700">
                    <span className="text-blue-600 mr-2.5 font-bold">✓</span>
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Required Skills */}
          {job.requiredSkills && job.requiredSkills.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 mb-3 pb-2 border-b border-slate-100">
                Required Technical Skills
              </h2>
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-blue-50 text-blue-800 rounded-lg text-xs font-semibold border border-blue-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Eligibility Criteria & Company Summary */}
        <div className="space-y-6">
          {/* Eligibility Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100 mb-4 flex items-center justify-between">
              <span>Configured Criteria</span>
              <span className="text-blue-600 text-base">📋</span>
            </h3>

            <dl className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-50">
                <dt className="text-slate-500 font-medium">Minimum CGPA</dt>
                <dd className="font-bold text-slate-800">
                  {job.eligibilityCriteria?.minCgpa > 0 ? `${job.eligibilityCriteria.minCgpa} / 10` : 'No Minimum'}
                </dd>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-slate-50">
                <dt className="text-slate-500 font-medium">Max Active Backlogs</dt>
                <dd className="font-bold text-slate-800">
                  {job.eligibilityCriteria?.maxBacklogs !== undefined && job.eligibilityCriteria.maxBacklogs !== null
                    ? `${job.eligibilityCriteria.maxBacklogs} allowed`
                    : 'No limit configured'}
                </dd>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-slate-50">
                <dt className="text-slate-500 font-medium">Min 10th Percentage</dt>
                <dd className="font-bold text-slate-800">
                  {job.eligibilityCriteria?.minTenthPercentage > 0
                    ? `${job.eligibilityCriteria.minTenthPercentage}%`
                    : 'No Minimum'}
                </dd>
              </div>

              <div className="flex justify-between items-center py-1 border-b border-slate-50">
                <dt className="text-slate-500 font-medium">Min 12th Percentage</dt>
                <dd className="font-bold text-slate-800">
                  {job.eligibilityCriteria?.minTwelfthPercentage > 0
                    ? `${job.eligibilityCriteria.minTwelfthPercentage}%`
                    : 'No Minimum'}
                </dd>
              </div>

              {job.eligibilityCriteria?.eligibleBranches && job.eligibilityCriteria.eligibleBranches.length > 0 && (
                <div className="pt-2">
                  <dt className="text-slate-500 font-medium mb-1.5">Eligible Branches</dt>
                  <dd className="flex flex-wrap gap-1">
                    {job.eligibilityCriteria.eligibleBranches.map((branch, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium"
                      >
                        {branch}
                      </span>
                    ))}
                  </dd>
                </div>
              )}

              {job.eligibilityCriteria?.eligibleGraduationYears && job.eligibilityCriteria.eligibleGraduationYears.length > 0 && (
                <div className="pt-2">
                  <dt className="text-slate-500 font-medium mb-1.5">Eligible Graduation Years</dt>
                  <dd className="flex flex-wrap gap-1">
                    {job.eligibilityCriteria.eligibleGraduationYears.map((year, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[11px] font-semibold border border-indigo-100"
                      >
                        {year}
                      </span>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Company Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100 mb-3 flex items-center justify-between">
              <span>Hiring Company</span>
              <span className="text-blue-600 text-base">🏢</span>
            </h3>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-800 text-sm">{job.company?.companyName}</p>
              {job.company?.industry && (
                <p className="text-slate-600">Industry: {job.company.industry}</p>
              )}
              {job.company?.location && (
                <p className="text-slate-600">Headquarters: {job.company.location}</p>
              )}
              {job.company?.companySize && (
                <p className="text-slate-600">Team Size: {job.company.companySize} employees</p>
              )}
              {job.company?._id && (
                <div className="pt-3">
                  <Link
                    to={`/companies/${job.company._id}`}
                    className="inline-block text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                  >
                    View Complete Company Profile →
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Admin Review Action (if Admin and Pending) */}
          {isAdmin && job.status === 'pending_approval' && (
            <div className="bg-purple-50 border border-purple-200 rounded-xl p-5 text-xs text-purple-900">
              <h4 className="font-bold uppercase tracking-wider mb-1">Placement Officer Action</h4>
              <p className="mb-3 text-purple-700">
                You can approve or reject this posting from the placement administration panel.
              </p>
              <Link
                to="/admin/jobs"
                className="inline-block w-full text-center px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-lg font-semibold shadow-sm transition"
              >
                Go to Review Panel
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* APPLICATION CONFIRMATION MODAL */}
      {applyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
                  📝
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Submit Job Application
                  </h3>
                  <p className="text-xs text-slate-500">
                    {job.company?.companyName} • {job.title}
                  </p>
                </div>
              </div>
              <button
                disabled={submittingApp}
                onClick={handleCloseApplyModal}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg disabled:opacity-50 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-100 space-y-2 text-xs text-blue-900">
              <div className="font-bold flex items-center gap-1.5 text-blue-800">
                <span>✓</span> Placement Eligibility Confirmed
              </div>
              <p className="text-[11px] text-blue-700 leading-relaxed">
                Your academic profile satisfies all requirements configured for this position. Your verified profile details and latest uploaded resume will be attached to this submission.
              </p>
            </div>

            {appError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
                {appError}
              </div>
            )}

            <form onSubmit={handleSubmitApplication} className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Cover Letter or Note to Recruiter (Optional)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {coverLetter.length} / 2000
                  </span>
                </div>
                <textarea
                  rows="4"
                  maxLength={2000}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Introduce yourself, mention key relevant projects, or explain why you are excited about this role..."
                  className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                ></textarea>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingApp}
                  onClick={handleCloseApplyModal}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition disabled:opacity-50 text-center cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApp}
                  className="w-full sm:w-auto px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submittingApp ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Confirm & Apply</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
