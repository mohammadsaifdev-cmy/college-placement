import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyApplications, withdrawApplication, getApplicationStats } from '../../services/applicationService';

export default function StudentApplications() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Withdrawal modal state
  const [withdrawModal, setWithdrawModal] = useState({
    isOpen: false,
    application: null,
    reason: '',
    loading: false,
    error: null
  });

  useEffect(() => {
    let isMounted = true;
    const params = { page, limit: 10 };
    if (statusFilter) {
      params.status = statusFilter;
    }

    getMyApplications(params)
      .then((data) => {
        if (isMounted) {
          setApplications(data.applications || []);
          setTotalPages(data.totalPages || 1);
          setTotalCount(data.total || 0);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load your applications.');
          setLoading(false);
        }
      });

    getApplicationStats()
      .then((data) => {
        if (isMounted && data && data.stats) {
          setStats(data.stats);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [page, statusFilter, refreshTrigger]);

  const handleOpenWithdrawModal = (app) => {
    setWithdrawModal({
      isOpen: true,
      application: app,
      reason: '',
      loading: false,
      error: null
    });
  };

  const handleCloseWithdrawModal = () => {
    setWithdrawModal({
      isOpen: false,
      application: null,
      reason: '',
      loading: false,
      error: null
    });
  };

  const handleConfirmWithdraw = async (e) => {
    e.preventDefault();
    if (!withdrawModal.application) return;

    setWithdrawModal((prev) => ({ ...prev, loading: true, error: null }));
    try {
      await withdrawApplication(withdrawModal.application._id, withdrawModal.reason);
      handleCloseWithdrawModal();
      setLoading(true);
      setRefreshTrigger((c) => c + 1);
    } catch (err) {
      setWithdrawModal((prev) => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || 'Failed to withdraw application.'
      }));
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'applied':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span> Applied
          </span>
        );
      case 'under_review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span> Under Review
          </span>
        );
      case 'shortlisted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-600"></span> Shortlisted
          </span>
        );
      case 'selected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Selected 🎉
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Not Selected
          </span>
        );
      case 'withdrawn':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Withdrawn
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-50 text-slate-700">
            {status}
          </span>
        );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not recorded';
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

  const isWithdrawable = (status) => {
    return status === 'applied' || status === 'under_review';
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <Link to="/student/dashboard" className="hover:text-blue-600">Dashboard</Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">My Applications</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            My Job Applications
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Track your recruitment drive progress, interview shortlists, and placement outcomes.
          </p>
        </div>
        <div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
          >
            <span>🔍 Browse Open Positions</span>
          </Link>
        </div>
      </div>

      {/* Stats Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total</span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5 block">{stats.total}</span>
          </div>
          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-blue-600 uppercase tracking-wider">Applied</span>
            <span className="text-xl sm:text-2xl font-black text-blue-700 mt-0.5 block">{stats.applied}</span>
          </div>
          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-amber-600 uppercase tracking-wider">Under Review</span>
            <span className="text-xl sm:text-2xl font-black text-amber-700 mt-0.5 block">{stats.under_review}</span>
          </div>
          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-purple-600 uppercase tracking-wider">Shortlisted</span>
            <span className="text-xl sm:text-2xl font-black text-purple-700 mt-0.5 block">{stats.shortlisted}</span>
          </div>
          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Selected</span>
            <span className="text-xl sm:text-2xl font-black text-emerald-700 mt-0.5 block">{stats.selected}</span>
          </div>
          <div className="bg-white p-3 sm:p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">Withdrawn</span>
            <span className="text-xl sm:text-2xl font-black text-slate-600 mt-0.5 block">{stats.withdrawn}</span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="bg-white p-1.5 sm:p-2 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-1.5 text-xs font-semibold">
        {[
          { label: 'All Applications', value: '' },
          { label: 'Applied', value: 'applied' },
          { label: 'Under Review', value: 'under_review' },
          { label: 'Shortlisted', value: 'shortlisted' },
          { label: 'Selected', value: 'selected' },
          { label: 'Not Selected', value: 'rejected' },
          { label: 'Withdrawn', value: 'withdrawn' }
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
            className={`px-2.5 sm:px-3 py-1.5 rounded-lg transition text-xs ${
              statusFilter === tab.value
                ? 'bg-blue-600 text-white font-bold shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      {/* Applications List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center shadow-xs">
          <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-xs text-slate-500">Loading your applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center shadow-xs">
          <span className="text-4xl block mb-2">📑</span>
          <h3 className="text-base font-bold text-slate-800">No applications found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {statusFilter
              ? `You don't have any applications currently matching the "${statusFilter.replace('_', ' ')}" filter.`
              : 'You have not submitted any placement applications yet. Explore published openings that match your academic eligibility.'}
          </p>
          <div className="mt-5">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
            >
              Explore Available Drives
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app._id}
              className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs hover:border-slate-300 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left Info */}
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {app.job?.company?._id ? (
                    <Link
                      to={`/companies/${app.job.company._id}`}
                      className="text-xs font-bold text-blue-700 hover:text-blue-900 hover:underline"
                      title={`View ${app.job.company.companyName} profile and campus openings`}
                    >
                      {app.job.company.companyName}
                    </Link>
                  ) : (
                    <span className="text-xs font-bold text-blue-700">
                      {app.job?.company?.companyName || 'Corporate Partner'}
                    </span>
                  )}
                  <span className="text-slate-300">•</span>
                  <span className="text-xs text-slate-500">{app.job?.location || 'Campus'}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs font-semibold text-emerald-700">
                    {app.job?.salary || app.job?.stipend || 'Competitive'}
                  </span>
                </div>

                <h3 className="text-base font-extrabold text-slate-900 hover:text-blue-600 transition break-words">
                  <Link to={`/jobs/${app.job?._id}`}>
                    {app.job?.title || 'Job Posting'}
                  </Link>
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                  <span>
                    Applied on: <strong className="text-slate-700 font-semibold">{formatDate(app.appliedAt)}</strong>
                  </span>
                  {app.withdrawnAt && (
                    <span>
                      Withdrawn on: <strong className="text-slate-600 font-semibold">{formatDate(app.withdrawnAt)}</strong>
                    </span>
                  )}
                  <span>
                    Job Type: <strong className="text-slate-700 capitalize">{app.job?.jobType || 'Full-time'}</strong>
                  </span>
                </div>

                {app.coverLetter && (
                  <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-lg border border-slate-100 line-clamp-2 mt-2 break-words">
                    "{app.coverLetter}"
                  </p>
                )}
              </div>

              {/* Right Status & Actions */}
              <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-2.5 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 w-full md:w-auto">
                <div>{getStatusBadge(app.status)}</div>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <Link
                    to="/messages"
                    className="px-2.5 sm:px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold border border-blue-200 transition flex items-center gap-1"
                    title="View Messages & Chat with Recruiters"
                  >
                    💬 Chat
                  </Link>

                  <Link
                    to={`/jobs/${app.job?._id}`}
                    className="px-2.5 sm:px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                  >
                    View Job
                  </Link>

                  {isWithdrawable(app.status) && (
                    <button
                      onClick={() => handleOpenWithdrawModal(app)}
                      className="px-2.5 sm:px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold border border-rose-200 transition cursor-pointer"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Showing page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold transition cursor-pointer"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold transition cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Withdrawal Confirmation Modal */}
      {withdrawModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-xl border border-slate-200 space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Confirm Application Withdrawal
              </h3>
              <button
                onClick={handleCloseWithdrawModal}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to withdraw your application for{' '}
              <strong className="text-slate-900 font-semibold">{withdrawModal.application?.job?.title}</strong> at{' '}
              <strong className="text-slate-900 font-semibold">{withdrawModal.application?.job?.company?.companyName}</strong>?
            </p>

            <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-[11px] text-amber-800 space-y-1">
              <p className="font-bold">⚠️ Important Placement Notice:</p>
              <p>
                Once withdrawn, your application cannot be restored. According to placement rules, self-withdrawal is only permitted prior to interview shortlisting.
              </p>
            </div>

            {withdrawModal.error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-medium">
                {withdrawModal.error}
              </div>
            )}

            <form onSubmit={handleConfirmWithdraw} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason for Withdrawal (Optional)
                </label>
                <textarea
                  rows="2"
                  value={withdrawModal.reason}
                  onChange={(e) => setWithdrawModal((prev) => ({ ...prev, reason: e.target.value }))}
                  placeholder="e.g. Accepted another offer, personal reasons..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                ></textarea>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={withdrawModal.loading}
                  onClick={handleCloseWithdrawModal}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition text-center cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawModal.loading}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50 text-center cursor-pointer"
                >
                  {withdrawModal.loading ? 'Withdrawing...' : 'Confirm Withdrawal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
