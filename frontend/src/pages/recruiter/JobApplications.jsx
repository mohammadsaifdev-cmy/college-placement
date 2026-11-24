import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  getJobApplications,
  getJobApplicationSummary,
  updateApplicationStatus,
  getCandidateApplicationDetails
} from '../../services/recruiterService';
import { createOrGetConversation } from '../../services/messageService';

export default function JobApplications() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [jobInfo, setJobInfo] = useState(null);
  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Filters & Pagination
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Candidate Details Modal
  const [selectedCandidateApp, setSelectedCandidateApp] = useState(null);

  // Decision Modals
  const [decisionModal, setDecisionModal] = useState({
    isOpen: false,
    application: null,
    targetStatus: '',
    reason: '',
    loading: false,
    error: null
  });

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch applications list & summary
  useEffect(() => {
    let isMounted = true;
    const params = { page, limit: 10 };
    if (statusFilter) params.status = statusFilter;
    if (debouncedSearch) params.search = debouncedSearch;

    getJobApplications(jobId, params)
      .then((data) => {
        if (isMounted) {
          setJobInfo(data.job || null);
          setApplications(data.applications || []);
          setTotalPages(data.totalPages || 1);
          setTotalCount(data.total || 0);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load applications for this job.');
          setLoading(false);
        }
      });

    getJobApplicationSummary(jobId)
      .then((data) => {
        if (isMounted && data?.summary) {
          setSummary(data.summary);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [jobId, page, statusFilter, debouncedSearch, refreshTrigger]);

  const handleOpenDetailsModal = async (appId) => {
    try {
      const data = await getCandidateApplicationDetails(appId);
      setSelectedCandidateApp(data.application);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to fetch candidate details.');
    }
  };

  const handleMessageCandidate = async (applicationId) => {
    try {
      const res = await createOrGetConversation(applicationId);
      if (res && res.conversation) {
        navigate(`/messages/${res.conversation._id}`);
      }
    } catch (err) {
      console.error('Failed to start conversation:', err);
      alert(err.response?.data?.message || 'Failed to start conversation with candidate.');
    }
  };

  const handleOpenDecisionModal = (app, targetStatus) => {
    setDecisionModal({
      isOpen: true,
      application: app,
      targetStatus,
      reason: '',
      loading: false,
      error: null
    });
  };

  const handleCloseDecisionModal = () => {
    setDecisionModal({
      isOpen: false,
      application: null,
      targetStatus: '',
      reason: '',
      loading: false,
      error: null
    });
  };

  const handleExecuteDecision = async (e) => {
    e.preventDefault();
    if (!decisionModal.application || !decisionModal.targetStatus) return;

    setDecisionModal((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await updateApplicationStatus(decisionModal.application._id, {
        status: decisionModal.targetStatus,
        reason: decisionModal.reason.trim()
      });

      setSuccessMessage(res.message || `Application updated to '${decisionModal.targetStatus}'.`);
      handleCloseDecisionModal();

      // If details modal is open for this application, update it
      if (selectedCandidateApp && selectedCandidateApp._id === res.application?._id) {
        setSelectedCandidateApp(res.application);
      }

      setRefreshTrigger((c) => c + 1);
    } catch (err) {
      setDecisionModal((prev) => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || 'Failed to update application decision.'
      }));
    }
  };

  const handleDirectTransition = async (app, targetStatus) => {
    try {
      const res = await updateApplicationStatus(app._id, { status: targetStatus });
      setSuccessMessage(res.message || `Status updated to '${targetStatus}'.`);
      setRefreshTrigger((c) => c + 1);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const getStatusBadge = (st) => {
    switch (st) {
      case 'applied':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span> Applied
          </span>
        );
      case 'under_review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span> Under Review
          </span>
        );
      case 'shortlisted':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-600"></span> Shortlisted
          </span>
        );
      case 'selected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Selected 🎉
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Rejected
          </span>
        );
      case 'withdrawn':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span> Withdrawn
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
            {st}
          </span>
        );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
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

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs text-slate-500 mb-1">
            <Link to="/recruiter/dashboard" className="hover:text-blue-600">Recruiter Dashboard</Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">Applicant Management</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight break-words">
            {jobInfo ? jobInfo.title : 'Candidate Applications'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Review candidate qualifications, manage recruitment workflow stages, and shortlist applicants.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/jobs/${jobId}`}
            className="px-3 sm:px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            View Job Posting
          </Link>
          <Link
            to="/recruiter/dashboard"
            className="px-3 sm:px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold border border-blue-200 transition"
          >
            ← Back to Jobs
          </Link>
        </div>
      </div>

      {/* Summary Metrics Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3">
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
            <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total</span>
            <span className="text-2xl font-black text-slate-900 mt-0.5 block">{summary.total}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-blue-200 bg-blue-50/30 shadow-xs">
            <span className="block text-[11px] font-bold text-blue-700 uppercase tracking-wider">Applied</span>
            <span className="text-2xl font-black text-blue-700 mt-0.5 block">{summary.applied}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-amber-200 bg-amber-50/30 shadow-xs">
            <span className="block text-[11px] font-bold text-amber-700 uppercase tracking-wider">Reviewing</span>
            <span className="text-2xl font-black text-amber-700 mt-0.5 block">{summary.under_review}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-purple-200 bg-purple-50/30 shadow-xs">
            <span className="block text-[11px] font-bold text-purple-700 uppercase tracking-wider">Shortlisted</span>
            <span className="text-2xl font-black text-purple-700 mt-0.5 block">{summary.shortlisted}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-xs">
            <span className="block text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Selected</span>
            <span className="text-2xl font-black text-emerald-700 mt-0.5 block">{summary.selected}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-rose-200 bg-rose-50/30 shadow-xs">
            <span className="block text-[11px] font-bold text-rose-700 uppercase tracking-wider">Rejected</span>
            <span className="text-2xl font-black text-rose-700 mt-0.5 block">{summary.rejected}</span>
          </div>
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 shadow-xs">
            <span className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Withdrawn</span>
            <span className="text-2xl font-black text-slate-600 mt-0.5 block">{summary.withdrawn}</span>
          </div>
        </div>
      )}

      {/* Success Notification Banner */}
      {successMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>✓ {successMessage}</span>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 font-bold ml-2"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Alert Banner */}
      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="w-full md:w-72">
          <input
            type="text"
            placeholder="Search candidate by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs px-3.5 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {[
            { label: 'All', value: '' },
            { label: 'Applied', value: 'applied' },
            { label: 'Under Review', value: 'under_review' },
            { label: 'Shortlisted', value: 'shortlisted' },
            { label: 'Selected', value: 'selected' },
            { label: 'Rejected', value: 'rejected' },
            { label: 'Withdrawn', value: 'withdrawn' }
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === tab.value
                  ? 'bg-blue-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Applications Table */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
          <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-xs text-slate-500">Loading candidate applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs space-y-2">
          <span className="text-3xl block">👥</span>
          <h3 className="text-sm font-bold text-slate-800">No applications found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {statusFilter || debouncedSearch
              ? 'No candidate applications match the selected status filter or search query.'
              : 'No students have applied to this placement posting yet.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-3">Branch & Degree</th>
                  <th className="py-3 px-3">CGPA / Academics</th>
                  <th className="py-3 px-3">Applied Date</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions & Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-slate-50/70 transition">
                    {/* Candidate */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{app.student?.name}</div>
                      <div className="text-[11px] text-slate-500">{app.student?.email}</div>
                      {app.studentProfile?.phoneNumber && (
                        <div className="text-[10px] text-slate-400">📞 {app.studentProfile.phoneNumber}</div>
                      )}
                    </td>

                    {/* Branch & Degree */}
                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-slate-800">{app.studentProfile?.branch || 'N/A'}</span>
                      <div className="text-[11px] text-slate-500">
                        {app.studentProfile?.degree || 'B.Tech'} • Batch {app.studentProfile?.graduationYear || '2026'}
                      </div>
                    </td>

                    {/* CGPA / Academics */}
                    <td className="py-3.5 px-3">
                      <div className="font-extrabold text-blue-700">
                        {app.studentProfile?.cgpa ? `${app.studentProfile.cgpa} / 10.0` : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Backlogs: <strong className={app.studentProfile?.activeBacklogs > 0 ? 'text-rose-600' : 'text-slate-700'}>{app.studentProfile?.activeBacklogs ?? 0}</strong>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        10th: {app.studentProfile?.tenthPercentage ? `${app.studentProfile.tenthPercentage}%` : '—'} | 12th: {app.studentProfile?.twelfthPercentage ? `${app.studentProfile.twelfthPercentage}%` : '—'}
                      </div>
                    </td>

                    {/* Applied Date */}
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-slate-800">{formatDate(app.appliedAt)}</div>
                      {app.resume?.url && (
                        <a
                          href={app.resume.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 mt-0.5"
                        >
                          <span>📄</span> Resume
                        </a>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-3">
                      {getStatusBadge(app.status)}
                      {app.rejectionReason && (
                        <div className="text-[10px] text-rose-600 max-w-[130px] truncate mt-0.5" title={app.rejectionReason}>
                          Reason: {app.rejectionReason}
                        </div>
                      )}
                    </td>

                    {/* Workflow Decisions & Actions */}
                    <td className="py-3.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* Candidate Details Modal Trigger */}
                        <button
                          onClick={() => handleOpenDetailsModal(app._id)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-[11px] font-semibold transition cursor-pointer"
                        >
                          Profile
                        </button>

                        {/* Direct Message Candidate */}
                        <button
                          onClick={() => handleMessageCandidate(app._id)}
                          className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-md text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
                          title="Direct Message Candidate"
                        >
                          <span>💬</span> Message
                        </button>

                        {/* State Transitions for 'applied' */}
                        {app.status === 'applied' && (
                          <>
                            <button
                              onClick={() => handleDirectTransition(app, 'under_review')}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-md text-[11px] font-semibold transition"
                              title="Mark Under Review"
                            >
                              Review
                            </button>
                            <button
                              onClick={() => handleDirectTransition(app, 'shortlisted')}
                              className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-md text-[11px] font-semibold transition"
                              title="Shortlist for Interviews"
                            >
                              Shortlist
                            </button>
                            <button
                              onClick={() => handleOpenDecisionModal(app, 'rejected')}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-md text-[11px] font-semibold transition"
                              title="Reject Application"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {/* State Transitions for 'under_review' */}
                        {app.status === 'under_review' && (
                          <>
                            <button
                              onClick={() => handleDirectTransition(app, 'shortlisted')}
                              className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded-md text-[11px] font-semibold transition"
                              title="Shortlist for Interviews"
                            >
                              Shortlist
                            </button>
                            <button
                              onClick={() => handleOpenDecisionModal(app, 'rejected')}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-md text-[11px] font-semibold transition"
                              title="Reject Application"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {/* State Transitions for 'shortlisted' */}
                        {app.status === 'shortlisted' && (
                          <>
                            <button
                              onClick={() => handleOpenDecisionModal(app, 'selected')}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-bold shadow-xs transition"
                              title="Final Offer Selection"
                            >
                              Select Offer 🎉
                            </button>
                            <button
                              onClick={() => handleOpenDecisionModal(app, 'rejected')}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-md text-[11px] font-semibold transition"
                              title="Reject Application"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {/* Terminal statuses (selected, rejected, withdrawn) */}
                        {['selected', 'rejected', 'withdrawn'].includes(app.status) && (
                          <span className="text-[11px] text-slate-400 italic px-2 py-1">
                            Completed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="bg-slate-50 p-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} total applicants)
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold transition shadow-2xs cursor-pointer"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-semibold transition shadow-2xs cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CANDIDATE DETAILS MODAL */}
      {selectedCandidateApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 sm:space-y-5 animate-in fade-in zoom-in duration-150">
            {/* Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 break-words">
                  {selectedCandidateApp.student?.name}
                </h3>
                <p className="text-xs text-slate-500 break-all">
                  {selectedCandidateApp.student?.email} • {selectedCandidateApp.studentProfile?.collegeName || 'National Institute of Engineering'}
                </p>
              </div>
              <button
                onClick={() => setSelectedCandidateApp(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Academic Overview Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">Degree & Branch</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                  {selectedCandidateApp.studentProfile?.degree} ({selectedCandidateApp.studentProfile?.branch})
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">CGPA</span>
                <span className="text-xs font-extrabold text-blue-700 mt-0.5 block">
                  {selectedCandidateApp.studentProfile?.cgpa} / 10.0
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">Active Backlogs</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                  {selectedCandidateApp.studentProfile?.activeBacklogs ?? 0}
                </span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">Graduation Batch</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">
                  {selectedCandidateApp.studentProfile?.graduationYear || '2026'}
                </span>
              </div>
            </div>

            {/* Cover Letter */}
            {selectedCandidateApp.coverLetter && (
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Cover Note from Candidate</h4>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed italic">
                  "{selectedCandidateApp.coverLetter}"
                </div>
              </div>
            )}

            {/* Technical Skills */}
            {selectedCandidateApp.studentProfile?.skills && selectedCandidateApp.studentProfile.skills.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Technical Skills</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedCandidateApp.studentProfile.skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-semibold border border-blue-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Projects */}
            {selectedCandidateApp.studentProfile?.projects && selectedCandidateApp.studentProfile.projects.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Highlighted Projects</h4>
                <div className="space-y-2">
                  {selectedCandidateApp.studentProfile.projects.map((proj, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                      <div className="font-bold text-slate-900">{proj.title}</div>
                      <p className="text-slate-600 text-[11px]">{proj.description}</p>
                      {proj.techStack && proj.techStack.length > 0 && (
                        <div className="text-[10px] text-slate-500">Tech: {proj.techStack.join(', ')}</div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Resume Link */}
            {selectedCandidateApp.resume?.url && (
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between text-xs text-blue-900">
                <div className="flex items-center gap-2">
                  <span className="text-base">📄</span>
                  <div>
                    <span className="font-bold block">Candidate Resume Attached</span>
                    <span className="text-[11px] text-blue-700">{selectedCandidateApp.resume.originalName || 'Resume.pdf'}</span>
                  </div>
                </div>
                <a
                  href={selectedCandidateApp.resume.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs transition"
                >
                  Open Resume ↗
                </a>
              </div>
            )}

            {/* Status History Audit Trail */}
            {selectedCandidateApp.statusHistory && selectedCandidateApp.statusHistory.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Decision & Status History</h4>
                <div className="space-y-2 text-xs">
                  {selectedCandidateApp.statusHistory.map((h, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start justify-between">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-bold capitalize text-slate-900">{h.status.replace('_', ' ')}</span>
                          <span className="text-[10px] text-slate-400">
                            by {h.changedBy?.name || 'Recruiter'} ({h.changedBy?.role || 'Staff'})
                          </span>
                        </div>
                        {h.reason && <p className="text-[11px] text-slate-600 italic">"{h.reason}"</p>}
                      </div>
                      <span className="text-[10px] text-slate-400">{formatDate(h.changedAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                onClick={() => handleMessageCandidate(selectedCandidateApp._id)}
                className="w-full sm:w-auto justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>💬</span> Direct Message Candidate
              </button>
              <button
                onClick={() => setSelectedCandidateApp(null)}
                className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer text-center"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DECISION / REJECTION CONFIRMATION MODAL */}
      {decisionModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 capitalize">
                Confirm Decision: {decisionModal.targetStatus.replace('_', ' ')}
              </h3>
              <button
                disabled={decisionModal.loading}
                onClick={handleCloseDecisionModal}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg disabled:opacity-50 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              You are updating candidate <strong className="text-slate-900">{decisionModal.application?.student?.name}</strong> to{' '}
              <strong className="text-slate-900 capitalize">{decisionModal.targetStatus.replace('_', ' ')}</strong>.
            </p>

            {decisionModal.targetStatus === 'selected' && (
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <span className="font-bold block">🎉 Final Offer Stage:</span>
                <p className="text-[11px] text-emerald-800">
                  Selecting this candidate marks their placement drive as successful. This is a terminal outcome and locks in the candidate offer.
                </p>
              </div>
            )}

            {decisionModal.targetStatus === 'rejected' && (
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-900 space-y-1">
                <span className="font-bold block">⚠️ Rejection Stage:</span>
                <p className="text-[11px] text-rose-800">
                  Marking an application as rejected is a terminal decision. You can optionally record feedback or a decision rationale below.
                </p>
              </div>
            )}

            {decisionModal.error && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                {decisionModal.error}
              </div>
            )}

            <form onSubmit={handleExecuteDecision} className="space-y-4">
              {decisionModal.targetStatus === 'rejected' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Rejection Reason / Feedback (Optional)
                  </label>
                  <textarea
                    rows="3"
                    value={decisionModal.reason}
                    onChange={(e) => setDecisionModal((prev) => ({ ...prev, reason: e.target.value }))}
                    placeholder="e.g. Technical round cutoff not reached, limited openings..."
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  ></textarea>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={decisionModal.loading}
                  onClick={handleCloseDecisionModal}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition disabled:opacity-50 text-center cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={decisionModal.loading}
                  className={`px-5 py-2 text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50 text-center cursor-pointer ${
                    decisionModal.targetStatus === 'rejected'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : decisionModal.targetStatus === 'selected'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {decisionModal.loading ? 'Updating...' : `Confirm ${decisionModal.targetStatus.replace('_', ' ')}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
