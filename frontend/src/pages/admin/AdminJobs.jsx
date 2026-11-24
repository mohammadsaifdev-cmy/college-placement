import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPendingJobs, approveJob, rejectJob } from '../../services/adminService';

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Rejection modal states
  const [rejectingJobId, setRejectingJobId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const reloadJobs = () => {
    setLoading(true);
    setError(null);
    getPendingJobs()
      .then((data) => {
        setJobs(data.jobs || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load pending job postings.');
        setLoading(false);
      });
  };

  useEffect(() => {
    let isMounted = true;
    getPendingJobs()
      .then((data) => {
        if (isMounted) {
          setJobs(data.jobs || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load pending job postings.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleApprove = async (jobId, jobTitle) => {
    if (!window.confirm(`Are you sure you want to approve "${jobTitle}"? It will be published to all eligible students.`)) {
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccessMessage('');

    try {
      await approveJob(jobId);
      setSuccessMessage(`Job posting "${jobTitle}" has been approved and published.`);
      reloadJobs();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve job posting.');
    } finally {
      setActionLoading(false);
    }
  };

  const openRejectModal = (jobId) => {
    setRejectingJobId(jobId);
    setRejectionReason('');
    setError(null);
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setError('A rejection reason is required to give feedback to the recruiter.');
      return;
    }

    setActionLoading(true);
    setError(null);
    setSuccessMessage('');

    try {
      await rejectJob(rejectingJobId, rejectionReason.trim());
      setSuccessMessage('Job posting was rejected and returned to recruiter with notes.');
      setRejectingJobId(null);
      setRejectionReason('');
      reloadJobs();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject job posting.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
              Admin & Placement Cell
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 mt-1 break-words">
            Job Posting Approvals
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review and publish campus job postings submitted by corporate partners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/companies"
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition"
          >
            Verify Companies
          </Link>
          <Link
            to="/admin/dashboard"
            className="px-3.5 py-2 text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-lg shadow-sm transition"
          >
            Admin Dashboard
          </Link>
        </div>
      </div>

      {/* Alert Messages */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold">
          ✓ {successMessage}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
          ✕ {error}
        </div>
      )}

      {/* Pending Queue Count */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">
          Pending Submissions ({jobs.length})
        </h2>
        <button
          onClick={reloadJobs}
          disabled={loading || actionLoading}
          className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer disabled:opacity-50"
        >
          ↻ Refresh List
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="p-12 text-center">
          <div className="inline-block w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-xs text-slate-500">Loading pending job submissions...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && jobs.length === 0 && (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 mx-auto bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center font-bold text-xl">
            ✓
          </div>
          <h3 className="text-base font-bold text-slate-900">All Job Postings Reviewed</h3>
          <p className="text-xs text-slate-500">
            There are currently no job postings waiting for placement cell approval.
          </p>
          <Link
            to="/jobs"
            className="inline-block mt-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition"
          >
            View Active Campus Job Board →
          </Link>
        </div>
      )}

      {/* Pending Job Cards */}
      {!loading && jobs.length > 0 && (
        <div className="space-y-4">
          {jobs.map((j) => (
            <div
              key={j._id}
              className="bg-white rounded-xl border border-slate-200 hover:border-purple-200 p-6 shadow-sm transition space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-blue-700">
                      {j.company?.companyName || 'Unknown Company'}
                    </span>
                    {j.company?.verificationStatus === 'verified' ? (
                      <span className="px-2 py-0.2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-semibold">
                        ✓ Verified Company
                      </span>
                    ) : (
                      <span className="px-2 py-0.2 bg-amber-50 text-amber-700 border border-amber-200 rounded text-[10px] font-semibold">
                        ⚠️ Company Unverified
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">{j.title}</h3>
                  <p className="text-xs text-slate-500">
                    Submitted by: {j.createdBy?.name} ({j.createdBy?.email}) • Location: {j.location}
                  </p>
                </div>

                <div className="sm:text-right">
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                    Deadline
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    {j.applicationDeadline ? new Date(j.applicationDeadline).toLocaleDateString() : 'N/A'}
                  </span>
                </div>
              </div>

              {/* Details grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3.5 rounded-lg border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Type & Mode</span>
                  <span className="font-bold text-slate-800 capitalize">{j.jobType} • {j.workMode}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Openings</span>
                  <span className="font-bold text-slate-800">{j.openings} positions</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Compensation</span>
                  <span className="font-bold text-emerald-700">{j.salary || j.stipend || 'Unspecified'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Min CGPA</span>
                  <span className="font-bold text-slate-800">
                    {j.eligibilityCriteria?.minCgpa > 0 ? `${j.eligibilityCriteria.minCgpa} / 10` : 'None'}
                  </span>
                </div>
              </div>

              {/* Description preview */}
              <p className="text-xs text-slate-600 line-clamp-2">
                {j.description}
              </p>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <Link
                  to={`/jobs/${j._id}`}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                >
                  View Full Job Posting Details →
                </Link>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => openRejectModal(j._id)}
                    disabled={actionLoading}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 rounded-lg transition cursor-pointer disabled:opacity-50 text-center"
                  >
                    Reject with Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApprove(j._id, j.title)}
                    disabled={actionLoading || j.company?.verificationStatus !== 'verified'}
                    className="flex-1 sm:flex-none px-4 py-2 text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg shadow-sm transition cursor-pointer disabled:opacity-50 text-center"
                  >
                    Approve & Publish
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingJobId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                Reject Job Posting
              </h3>
              <button
                type="button"
                onClick={() => setRejectingJobId(null)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Please state the reason for rejecting this job posting. The recruiter will receive this feedback and may address the issues before resubmitting.
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label htmlFor="reason" className="block text-xs font-semibold text-slate-700 mb-1">
                  Rejection Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="reason"
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Job description lacks details on core duties; minimum CGPA exceeds university recruitment cap..."
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRejectingJobId(null)}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg transition text-center cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || !rejectionReason.trim()}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-sm transition disabled:opacity-50 text-center cursor-pointer"
                >
                  {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
