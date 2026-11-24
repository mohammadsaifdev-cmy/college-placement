import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAllCompanies, verifyCompany } from '../../services/adminService';

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  // Rejection modal state
  const [rejectingCompany, setRejectingCompany] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState(null);

  // Audit history expanded state
  const [expandedAuditId, setExpandedAuditId] = useState(null);

  const fetchCompanies = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAllCompanies(filter);
      if (data && data.companies) {
        setCompanies(data.companies);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch companies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    getAllCompanies(filter)
      .then((data) => {
        if (isMounted && data && data.companies) {
          setCompanies(data.companies);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || err.message || 'Failed to fetch companies');
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [filter]);

  const handleApprove = async (companyId) => {
    setActionLoading(true);
    setMessage(null);
    setError(null);

    try {
      const res = await verifyCompany(companyId, {
        status: 'verified',
        reason: 'Approved by Placement Faculty'
      });
      if (res && res.success) {
        setMessage('Company verified and approved successfully!');
        fetchCompanies();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to verify company');
    } finally {
      setActionLoading(false);
    }
  };

  const openRejectModal = (company) => {
    setRejectingCompany(company);
    setRejectReason('');
    setRejectError(null);
  };

  const closeRejectModal = () => {
    setRejectingCompany(null);
    setRejectReason('');
    setRejectError(null);
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectReason || rejectReason.trim().length === 0) {
      setRejectError('Please provide a mandatory reason explaining the rejection to the recruiter.');
      return;
    }

    setActionLoading(true);
    setRejectError(null);

    try {
      const res = await verifyCompany(rejectingCompany._id, {
        status: 'rejected',
        reason: rejectReason.trim()
      });
      if (res && res.success) {
        setMessage(`Company "${rejectingCompany.companyName}" was rejected.`);
        closeRejectModal();
        fetchCompanies();
      }
    } catch (err) {
      setRejectError(err.response?.data?.message || err.message || 'Failed to reject company');
    } finally {
      setActionLoading(false);
    }
  };

  const toggleAudit = (id) => {
    setExpandedAuditId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-purple-600 mb-1">
            <Link to="/admin/dashboard" className="hover:underline">
              Admin Console
            </Link>
            <span>/</span>
            <span className="text-slate-500">Company Verifications</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 break-words">
            Corporate Partner Verification
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Audit company credentials, official websites, and approve organizations for campus drives.
          </p>
        </div>

        <button
          onClick={fetchCompanies}
          disabled={loading || actionLoading}
          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition cursor-pointer"
        >
          ↻ Refresh List
        </button>
      </div>

      {/* Notifications */}
      {message && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm font-semibold flex items-center justify-between">
          <span>✓ {message}</span>
          <button onClick={() => setMessage(null)} className="text-xs text-emerald-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-sm font-semibold flex items-center justify-between">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="text-xs text-rose-600 hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { label: 'All Companies', val: 'all' },
          { label: 'Pending Review', val: 'pending' },
          { label: 'Verified Partners', val: 'verified' },
          { label: 'Rejected', val: 'rejected' }
        ].map((tab) => (
          <button
            key={tab.val}
            onClick={() => setFilter(tab.val)}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              filter === tab.val
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Company List */}
      {loading ? (
        <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-3">
          <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500">Loading company records...</p>
        </div>
      ) : companies.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2">
          <p className="text-sm font-bold text-slate-700">No companies found</p>
          <p className="text-xs text-slate-500">
            {filter === 'pending'
              ? 'There are currently no companies awaiting verification.'
              : `No companies matching status filter "${filter}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {companies.map((comp) => (
            <div
              key={comp._id}
              className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-5 sm:space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <h2 className="text-base sm:text-lg font-bold text-slate-900 break-words">{comp.companyName}</h2>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        comp.verificationStatus === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : comp.verificationStatus === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {comp.verificationStatus === 'verified'
                        ? '✓ Verified'
                        : comp.verificationStatus === 'rejected'
                        ? '✕ Rejected'
                        : '⏳ Pending Review'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 break-words">
                    Registered on: {new Date(comp.createdAt).toLocaleDateString()} • Submitter:{' '}
                    <strong>{comp.createdBy?.name || 'Recruiter'}</strong> ({comp.createdBy?.email})
                  </p>
                </div>

                {/* Verification Actions */}
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {comp.verificationStatus !== 'verified' && (
                    <button
                      onClick={() => handleApprove(comp._id)}
                      disabled={actionLoading}
                      className="flex-1 sm:flex-none px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition shadow-sm cursor-pointer text-center"
                    >
                      Approve Company
                    </button>
                  )}

                  {comp.verificationStatus !== 'rejected' && (
                    <button
                      onClick={() => openRejectModal(comp)}
                      disabled={actionLoading}
                      className="flex-1 sm:flex-none px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-50 text-xs font-bold rounded-lg border border-rose-200 transition cursor-pointer text-center"
                    >
                      Reject Company
                    </button>
                  )}
                </div>
              </div>

              {/* Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Industry</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{comp.industry}</p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Location</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{comp.location}</p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Size Range</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{comp.companySize || '51-200'} Employees</p>
                </div>

                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase">Website</p>
                  <a
                    href={comp.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold text-blue-600 hover:underline mt-0.5 block truncate"
                  >
                    {comp.website} ↗
                  </a>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase mb-1">Company Description</p>
                <p className="text-xs text-slate-700 bg-slate-50 p-3.5 rounded-xl border border-slate-200 leading-relaxed">
                  {comp.description}
                </p>
              </div>

              {/* Verification Notes if any */}
              {comp.verificationNotes && (
                <div className="p-3.5 bg-slate-100 rounded-xl border border-slate-200 text-xs space-y-1">
                  <span className="font-bold text-slate-700">Latest Verification Note: </span>
                  <span className="text-slate-600">{comp.verificationNotes}</span>
                </div>
              )}

              {/* Audit History Expander */}
              <div className="border-t border-slate-100 pt-3 flex justify-between items-center text-xs">
                <button
                  onClick={() => toggleAudit(comp._id)}
                  className="font-semibold text-purple-600 hover:underline cursor-pointer"
                >
                  {expandedAuditId === comp._id ? '▲ Hide Verification Audit Trail' : '▼ View Verification Audit Trail'}
                </button>
                <span className="text-slate-400">ID: {comp._id}</span>
              </div>

              {expandedAuditId === comp._id && (
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <p className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Audit Decision Records ({comp.verificationHistory?.length || 0})
                  </p>
                  {comp.verificationHistory && comp.verificationHistory.length > 0 ? (
                    <div className="space-y-2">
                      {comp.verificationHistory.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 bg-white rounded-lg border border-slate-200 text-xs flex flex-col sm:flex-row justify-between gap-2"
                        >
                          <div>
                            <span
                              className={`font-bold capitalize ${
                                item.status === 'verified'
                                  ? 'text-emerald-700'
                                  : item.status === 'rejected'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              [{item.status}]
                            </span>{' '}
                            <span className="text-slate-700">{item.reason || 'No note'}</span>
                            {item.decidedBy && (
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Decided by: {item.decidedBy.name || item.decidedBy.email || item.decidedBy}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 whitespace-nowrap">
                            {new Date(item.decidedAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No audit records recorded.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Rejection Modal */}
      {rejectingCompany && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-4 sm:p-6 md:p-8 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 break-words">
                Reject Company: {rejectingCompany.companyName}
              </h3>
              <button
                onClick={closeRejectModal}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Please state the specific reason for rejecting this company's verification. This feedback will be displayed to the recruiter so they can correct their credentials.
            </p>

            {rejectError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-lg">
                {rejectError}
              </div>
            )}

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Rejection Reason (Required) *
                </label>
                <textarea
                  required
                  rows={4}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Invalid website URL, unverified corporate registration number, or domain mismatch with recruiter email."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeRejectModal}
                  disabled={actionLoading}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition text-center cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="w-full sm:w-auto px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm transition text-center cursor-pointer"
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
