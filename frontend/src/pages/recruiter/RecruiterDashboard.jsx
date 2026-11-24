import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRecruiterProfile } from '../../services/recruiterService';
import { getRecruiterJobs, updateJob } from '../../services/jobService';

export default function RecruiterDashboard() {
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Job management states
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        const data = await getRecruiterProfile();
        if (isMounted && data && data.profile) {
          setProfile(data.profile);
          if (data.profile.company?.verificationStatus === 'verified' || data.profile.company) {
            setJobsLoading(true);
            const jobsData = await getRecruiterJobs();
            if (isMounted) {
              setJobs(jobsData.jobs || []);
              setJobsLoading(false);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load recruiter dashboard:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleFilterChange = async (newStatus) => {
    setStatusFilter(newStatus);
    setJobsLoading(true);
    try {
      const data = await getRecruiterJobs(newStatus ? { status: newStatus } : {});
      setJobs(data.jobs || []);
    } catch (err) {
      console.error('Failed to filter recruiter jobs:', err);
    } finally {
      setJobsLoading(false);
    }
  };

  const handleCloseJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to close this job posting? Candidates will no longer be able to apply.')) {
      return;
    }
    try {
      await updateJob(jobId, { status: 'closed' });
      // Refresh list
      const data = await getRecruiterJobs(statusFilter ? { status: statusFilter } : {});
      setJobs(data.jobs || []);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to close job posting.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading recruiter dashboard...</p>
      </div>
    );
  }

  const company = profile?.company;
  const isCompanyVerified = company?.verificationStatus === 'verified';

  const getStatusBadge = (st) => {
    switch (st) {
      case 'published':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            ● Published
          </span>
        );
      case 'pending_approval':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            ⏳ Pending Review
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            ✕ Rejected
          </span>
        );
      case 'closed':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
            🔒 Closed
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
            📝 Draft
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
            🏢 Recruiter Role Verified
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 break-words">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 break-all">
            {profile?.designation ? `${profile.designation} • ` : ''}
            {user?.email} • Account ID: <code className="text-xs bg-slate-100 px-1 py-0.5 rounded">{user?._id}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
          <Link
            to="/messages"
            className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs sm:text-sm font-semibold rounded-lg border border-blue-200 transition flex items-center gap-1.5"
          >
            <span>💬</span> Candidate Messages
          </Link>
          <Link
            to="/recruiter/profile"
            className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-lg transition text-center"
          >
            Edit Profile
          </Link>
          <button
            onClick={logout}
            className="px-3.5 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Corporate Verification & Status Banner */}
      <div>
        {!company ? (
          <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>📢</span> Step 1: Register Your Company Profile
              </h2>
              <p className="text-xs text-slate-600">
                To begin participating in campus placements, please submit your company details for faculty verification.
              </p>
            </div>
            <Link
              to="/recruiter/company"
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
            >
              + Register Company Now
            </Link>
          </div>
        ) : company.verificationStatus === 'verified' ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                  ✓
                </span>
                <h2 className="text-base font-bold text-emerald-950">
                  {company.companyName} — Corporate Partner Verified
                </h2>
              </div>
              <p className="text-xs text-emerald-800">
                Your company is verified by the Placement Cell. You are authorized to create job and internship postings.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Link
                to="/recruiter/company"
                className="px-4 py-2 bg-white border border-emerald-300 text-emerald-800 text-xs font-bold rounded-lg transition shadow-sm hover:bg-emerald-100"
              >
                Company Details
              </Link>
              <Link
                to="/recruiter/jobs/create"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition shadow-sm"
              >
                + Post a New Job
              </Link>
            </div>
          </div>
        ) : company.verificationStatus === 'rejected' ? (
          <div className="p-6 bg-rose-50 border border-rose-200 rounded-2xl space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold">
                ✕
              </span>
              <h2 className="text-base font-bold text-rose-950">Company Verification Rejected</h2>
            </div>
            <div className="text-xs text-rose-800 bg-white/80 p-3 rounded-lg border border-rose-100">
              <span className="font-bold">Faculty Notes: </span>
              {company.verificationNotes || 'No specific reason provided.'}
            </div>
            <div className="pt-1">
              <Link
                to="/recruiter/company"
                className="inline-block px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
              >
                Update Company Information & Re-apply →
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold">
                  ⏳
                </span>
                <h2 className="text-base font-bold text-amber-950">
                  {company.companyName} — Verification Pending
                </h2>
              </div>
              <p className="text-xs text-amber-800">
                Your company profile was submitted and is actively awaiting review by the college placement committee. Job postings will be unlocked once approved.
              </p>
            </div>
            <Link
              to="/recruiter/company"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg transition shadow-sm"
            >
              View Submitted Details
            </Link>
          </div>
        )}
      </div>

      {/* Job Postings Management Section */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>💼</span> Company Job Postings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage placement openings, check approval status, and edit requirements.
            </p>
          </div>

          {isCompanyVerified && (
            <Link
              to="/recruiter/jobs/create"
              className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              + Post a New Job
            </Link>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'All Jobs', val: '' },
            { label: 'Published', val: 'published' },
            { label: 'Pending Review', val: 'pending_approval' },
            { label: 'Drafts', val: 'draft' },
            { label: 'Closed', val: 'closed' },
            { label: 'Rejected', val: 'rejected' }
          ].map((tab) => (
            <button
              key={tab.val}
              type="button"
              onClick={() => handleFilterChange(tab.val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                statusFilter === tab.val
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Jobs List / Table */}
        {jobsLoading ? (
          <div className="p-8 text-center text-xs text-slate-500 animate-pulse">
            Loading job postings...
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3">
            <div className="text-2xl">📋</div>
            <p className="text-sm font-semibold text-slate-700">No job postings found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {isCompanyVerified
                ? 'You have not created any job postings yet, or none match the selected status filter.'
                : 'Job postings will appear here once your company verification is approved by the placement team.'}
            </p>
            {isCompanyVerified && (
              <Link
                to="/recruiter/jobs/create"
                className="inline-block mt-2 px-4 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition"
              >
                Create Your First Job Posting →
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-3">Position Title</th>
                  <th className="py-3 px-3">Type & Mode</th>
                  <th className="py-3 px-3">Openings</th>
                  <th className="py-3 px-3">Deadline</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Applicants</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {jobs.map((j) => (
                  <tr key={j._id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3.5 px-3 font-semibold text-slate-900">
                      <Link to={`/jobs/${j._id}`} className="hover:text-blue-600">
                        {j.title}
                      </Link>
                      {j.status === 'rejected' && j.rejectionReason && (
                        <p className="text-[11px] text-rose-600 font-normal mt-0.5">
                          Reason: {j.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 capitalize">
                      {j.jobType} • {j.workMode}
                    </td>
                    <td className="py-3.5 px-3 font-medium">
                      {j.openings}
                    </td>
                    <td className="py-3.5 px-3">
                      {j.applicationDeadline ? new Date(j.applicationDeadline).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-3.5 px-3">
                      {getStatusBadge(j.status)}
                    </td>
                    <td className="py-3.5 px-3">
                      <Link
                        to={`/recruiter/jobs/${j._id}/applications`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition"
                        title="View Candidates"
                      >
                        <span>👥</span>
                        <span>{j.applicationCount || 0}</span>
                      </Link>
                    </td>
                    <td className="py-3.5 px-3 text-right space-x-2">
                      <Link
                        to={`/recruiter/jobs/${j._id}/applications`}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        Applicants
                      </Link>
                      <Link
                        to={`/jobs/${j._id}`}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        View
                      </Link>
                      <Link
                        to={`/recruiter/jobs/${j._id}/edit`}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-800"
                      >
                        Edit
                      </Link>
                      {j.status !== 'closed' && (
                        <button
                          type="button"
                          onClick={() => handleCloseJob(j._id)}
                          className="text-xs font-semibold text-amber-600 hover:text-amber-800 cursor-pointer"
                        >
                          Close
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Company Details Card */}
      {company && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span>🏢</span> Registered Company Profile
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Primary information displayed on campus placement boards.</p>
            </div>
            <Link
              to="/recruiter/company"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Edit Details
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Company Name</p>
              <p className="text-base font-bold text-slate-900 mt-1">{company.companyName}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Industry</p>
              <p className="text-base font-bold text-slate-900 mt-1">{company.industry}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Location</p>
              <p className="text-base font-bold text-slate-900 mt-1">{company.location}</p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-500 uppercase">Company Size</p>
              <p className="text-base font-bold text-slate-900 mt-1">{company.companySize || '51-200'} Employees</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
