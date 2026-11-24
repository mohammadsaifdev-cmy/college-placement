import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getStudentProfile } from '../../services/studentService';
import { getEligibleJobs } from '../../services/jobService';
import { getApplicationStats } from '../../services/applicationService';

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [completion, setCompletion] = useState({ percentage: 0 });
  const [eligibleJobs, setEligibleJobs] = useState([]);
  const [appStats, setAppStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    // Fetch student profile and completion
    getStudentProfile()
      .then((data) => {
        if (isMounted) {
          if (data && data.profile) {
            setProfile(data.profile);
          }
          if (data && data.completion) {
            setCompletion(data.completion);
          }
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Error fetching dashboard profile:', err);
          setLoading(false);
        }
      });

    // Fetch eligible jobs
    getEligibleJobs({ limit: 6 })
      .then((jobsData) => {
        if (isMounted) {
          setEligibleJobs(jobsData.jobs || []);
          setJobsLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setJobsError(err.response?.data?.message || 'Failed to evaluate eligible jobs.');
          setJobsLoading(false);
        }
      });

    // Fetch application stats
    getApplicationStats()
      .then((data) => {
        if (isMounted && data?.stats) {
          setAppStats(data.stats);
        }
      })
      .catch((err) => {
        console.error('Error fetching application stats:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading placement dashboard...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
            🎓 Student Role Verified
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 break-words">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 break-all">
            {user?.email} • Account ID: <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">{user?._id}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
          <Link
            to="/messages"
            className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs sm:text-sm font-semibold rounded-lg border border-blue-200 transition flex items-center gap-1.5"
          >
            <span>💬</span> Messages
          </Link>
          <Link
            to="/jobs"
            className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-lg transition text-center"
          >
            All Campus Jobs
          </Link>
          <Link
            to="/companies"
            className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-lg transition text-center"
          >
            🏢 Companies
          </Link>
          <Link
            to="/student/profile"
            className="w-full sm:w-auto text-center px-3.5 sm:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm transition"
          >
            {profile ? 'Edit Placement Profile' : 'Set Up Placement Profile'}
          </Link>
          <button
            onClick={logout}
            className="px-3.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* APPLICATIONS SUMMARY CARD (Phase 7) */}
      <div className="bg-white rounded-2xl p-5 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>📑</span> Application Tracking
              </h2>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-bold border border-blue-200">
                Phase 7 Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live status overview of your campus placement applications, shortlists, and selections.
            </p>
          </div>
          <Link
            to="/student/applications"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 transition"
          >
            <span>View All Applications →</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 pt-1">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">
              {appStats ? appStats.total : 0}
            </span>
          </div>
          <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200">
            <span className="block text-[11px] font-bold text-blue-700 uppercase tracking-wider">Applied</span>
            <span className="text-2xl font-black text-blue-700 mt-1 block">
              {appStats ? appStats.applied : 0}
            </span>
          </div>
          <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200">
            <span className="block text-[11px] font-bold text-amber-700 uppercase tracking-wider">Under Review</span>
            <span className="text-2xl font-black text-amber-700 mt-1 block">
              {appStats ? appStats.under_review : 0}
            </span>
          </div>
          <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-200">
            <span className="block text-[11px] font-bold text-purple-700 uppercase tracking-wider">Shortlisted</span>
            <span className="text-2xl font-black text-purple-700 mt-1 block">
              {appStats ? appStats.shortlisted : 0}
            </span>
          </div>
          <div className="p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200">
            <span className="block text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Selected</span>
            <span className="text-2xl font-black text-emerald-700 mt-1 block">
              {appStats ? appStats.selected : 0}
            </span>
          </div>
          <div className="p-3.5 bg-slate-100/70 rounded-xl border border-slate-200">
            <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Withdrawn</span>
            <span className="text-2xl font-black text-slate-600 mt-1 block">
              {appStats ? appStats.withdrawn : 0}
            </span>
          </div>
        </div>
      </div>

      {/* ELIGIBLE JOBS SECTION (Phase 6) */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>🎯</span> Jobs You Qualify For
              </h2>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold border border-emerald-200">
                Phase 6 Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Positions matching your current CGPA, branch, backlogs, and graduation year criteria.
            </p>
          </div>

          <Link
            to="/jobs"
            className="text-xs font-bold text-blue-600 hover:text-blue-800 transition"
          >
            View All Campus Jobs →
          </Link>
        </div>

        {/* Loading state */}
        {jobsLoading && (
          <div className="p-8 text-center text-xs text-slate-500 animate-pulse">
            Evaluating active placement drives against your academic profile...
          </div>
        )}

        {/* Error state */}
        {jobsError && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {jobsError}
          </div>
        )}

        {/* Incomplete profile warning */}
        {!profile && !jobsLoading && (
          <div className="p-6 text-center bg-amber-50/60 border border-amber-200 rounded-xl space-y-3">
            <span className="text-2xl">📝</span>
            <h3 className="text-sm font-bold text-slate-900">Academic Profile Incomplete</h3>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Please complete your branch, CGPA, graduation year, and percentage details so the eligibility engine can match you with eligible jobs.
            </p>
            <Link
              to="/student/profile"
              className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              Set Up Academic Details →
            </Link>
          </div>
        )}

        {/* Empty state: No eligible jobs found */}
        {profile && !jobsLoading && !jobsError && eligibleJobs.length === 0 && (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-2">
            <span className="text-2xl">🔍</span>
            <p className="text-sm font-bold text-slate-800">No Matching Openings Found</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              There are currently no active placement postings matching your specific branch or CGPA range. Check the all-jobs directory or update your profile details.
            </p>
            <Link
              to="/jobs"
              className="inline-block mt-2 px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition"
            >
              Browse General Campus Job Board
            </Link>
          </div>
        )}

        {/* Eligible Jobs Grid */}
        {profile && !jobsLoading && eligibleJobs.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {eligibleJobs.map((j) => (
              <div
                key={j._id}
                className="bg-white rounded-xl border border-emerald-200 hover:border-emerald-400 p-5 shadow-sm transition hover:shadow-md flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    {j.company?._id ? (
                      <Link
                        to={`/companies/${j.company._id}`}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline truncate max-w-[70%]"
                        title={`View ${j.company.companyName} profile and campus openings`}
                      >
                        {j.company.companyName || 'Verified Partner'}
                      </Link>
                    ) : (
                      <span className="text-xs font-semibold text-blue-700 truncate max-w-[70%]">
                        {j.company?.companyName || 'Verified Partner'}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      ✓ Eligible
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                    {j.title}
                  </h3>

                  <div className="flex items-center text-xs text-slate-500 space-x-2">
                    <span>📍 {j.location}</span>
                    <span>•</span>
                    <span className="capitalize">{j.jobType}</span>
                  </div>

                  {(j.salary || j.stipend) && (
                    <div className="text-xs font-bold text-emerald-700">
                      💰 {j.salary || `Stipend: ${j.stipend}`}
                    </div>
                  )}

                  {/* Criteria snippet */}
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px] space-y-1">
                    <div className="flex justify-between text-slate-600">
                      <span>Min CGPA:</span>
                      <strong className="text-slate-800">
                        {j.eligibilityCriteria?.minCgpa > 0 ? `${j.eligibilityCriteria.minCgpa} / 10` : 'None'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Max Backlogs:</span>
                      <strong className="text-slate-800">
                        {j.eligibilityCriteria?.maxBacklogs !== undefined && j.eligibilityCriteria.maxBacklogs !== null
                          ? j.eligibilityCriteria.maxBacklogs
                          : 'Any'}
                      </strong>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Deadline:</span>
                      <strong className="text-slate-800">{formatDate(j.applicationDeadline)}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-emerald-700 font-semibold">
                    ✓ All criteria passed
                  </span>
                  <Link
                    to={`/jobs/${j._id}`}
                    className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm transition"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Placement Profile Overview Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>📋</span> Placement Profile Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated profile evaluation for upcoming campus recruitment drives.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500">
              Score: <strong className="text-blue-600">{completion.percentage}%</strong>
            </span>
            {profile?.academicVerificationStatus === 'verified' ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                ✓ Verified
              </span>
            ) : profile?.academicVerificationStatus === 'rejected' ? (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                ✕ Rejected
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                ⏳ Unverified
              </span>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-slate-600 font-medium">
            <span>Profile Completeness</span>
            <span>{completion.percentage}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                completion.percentage >= 80
                  ? 'bg-emerald-500'
                  : completion.percentage >= 50
                  ? 'bg-blue-600'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
        </div>

        {/* Profile Metrics Grid */}
        {profile ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-2">
            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Branch</p>
              <p className="text-sm sm:text-base font-bold text-slate-900 mt-1 truncate">{profile.branch || '—'}</p>
            </div>
            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">CGPA</p>
              <p className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                {profile.cgpa !== undefined ? `${profile.cgpa} / 10.0` : '—'}
              </p>
            </div>
            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Active Backlogs</p>
              <p className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                {profile.activeBacklogs !== undefined ? profile.activeBacklogs : 0}
              </p>
            </div>
            <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Graduation Year</p>
              <p className="text-sm sm:text-base font-bold text-slate-900 mt-1">{profile.graduationYear || '—'}</p>
            </div>
          </div>
        ) : (
          <div className="p-6 text-center bg-blue-50/50 border border-blue-200 rounded-xl space-y-3">
            <p className="text-sm text-slate-700 font-medium">
              You haven't set up your academic placement profile yet.
            </p>
            <Link
              to="/student/profile"
              className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              Fill Academic & Placement Information →
            </Link>
          </div>
        )}
      </div>

      {/* Placement Roadmap Card */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 sm:p-6 md:p-8 space-y-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center text-lg font-bold flex-shrink-0">
            ⚡
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">Placement Roadmap</h2>
            <p className="text-xs text-slate-600">
              PlaceMate connects your profile with company criteria in real time.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 pt-4 border-t border-blue-200/60">
          <div className="bg-white/80 backdrop-blur rounded-xl p-4 border border-blue-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
              <span>✓</span> Phase 3 Active
            </div>
            <h3 className="text-sm font-bold text-slate-900 mt-1">Profile & Academics</h3>
            <p className="text-xs text-slate-600 mt-1">
              Store verified CGPA, 10th & 12th percentages, backlogs, technical skills, and projects.
            </p>
          </div>
          <div className="bg-white/80 backdrop-blur rounded-xl p-4 border border-blue-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
              <span>✓</span> Phase 6 Active
            </div>
            <h3 className="text-sm font-bold text-slate-900 mt-1">Eligibility Engine</h3>
            <p className="text-xs text-slate-600 mt-1">
              Automated CGPA, branch, and backlog filters ensure you only apply for jobs you qualify for.
            </p>
          </div>
          <div className="bg-white/80 backdrop-blur rounded-xl p-4 border border-blue-100">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
              <span>✓</span> Phase 7 Active
            </div>
            <h3 className="text-sm font-bold text-slate-900 mt-1">Direct Applications</h3>
            <p className="text-xs text-slate-600 mt-1">
              Direct application submission, recruiter resume reviews, and shortlist notifications.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
