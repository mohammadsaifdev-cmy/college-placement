import React, { useState, useEffect } from 'react';
import {
  getStudentsList,
  getStudentDetails,
  verifyStudentAcademic,
  updateStudentStatus
} from '../../services/adminService';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Filters & Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Review Modal State
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [decisionReason, setDecisionReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load students list
  useEffect(() => {
    let isMounted = true;
    const params = { page, limit: 10 };
    if (debouncedSearch) params.search = debouncedSearch;
    if (branchFilter) params.branch = branchFilter;
    if (yearFilter) params.graduationYear = yearFilter;
    if (verificationFilter) params.academicVerificationStatus = verificationFilter;

    getStudentsList(params)
      .then((data) => {
        if (isMounted) {
          setStudents(data.students || []);
          setTotalPages(data.totalPages || 1);
          setTotalCount(data.total || 0);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Failed to load students:', err);
          setError(err.response?.data?.message || 'Failed to load students list.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [page, debouncedSearch, branchFilter, yearFilter, verificationFilter, refreshTrigger]);

  const handleOpenReview = async (studentId) => {
    setReviewLoading(true);
    setShowRejectInput(false);
    setDecisionReason('');
    try {
      const data = await getStudentDetails(studentId);
      setSelectedStudent(data.student);
      setReviewLoading(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to load student details.');
      setReviewLoading(false);
    }
  };

  const handleVerify = async (status) => {
    if (!selectedStudent) return;
    if (status === 'rejected' && !decisionReason.trim()) {
      alert('Please provide a reason for rejecting academic verification.');
      return;
    }

    setActionLoading(true);
    try {
      await verifyStudentAcademic(selectedStudent._id, status, decisionReason);
      setSuccessMessage(`Academic verification status set to '${status}'.`);
      setActionLoading(false);
      setSelectedStudent(null);
      setRefreshTrigger((v) => v + 1);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update verification status.');
      setActionLoading(false);
    }
  };

  const handleToggleActive = async (userId, currentActive) => {
    try {
      await updateStudentStatus(userId, !currentActive);
      setStudents((prev) =>
        prev.map((s) =>
          s.user?._id === userId ? { ...s, user: { ...s.user, isActive: !currentActive } } : s
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update account status.');
    }
  };

  const getVerificationBadge = (status) => {
    switch (status) {
      case 'verified':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            ✓ Verified
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
            ✕ Rejected
          </span>
        );
      case 'unverified':
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            ⏳ Unverified
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <span>🎓</span> Student Directory & Academic Verification
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review self-reported academics, verify official credentials, and manage student accounts.
          </p>
        </div>
        <div className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 self-start sm:self-auto">
          Total Candidates: <strong className="text-slate-900">{totalCount}</strong>
        </div>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
          {error}
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-3">
        {/* Search Input */}
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search student by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Branch Filter */}
        <select
          value={branchFilter}
          onChange={(e) => {
            setBranchFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none"
        >
          <option value="">All Branches</option>
          <option value="COMPUTER SCIENCE">Computer Science</option>
          <option value="INFORMATION TECHNOLOGY">Information Technology</option>
          <option value="ELECTRONICS">Electronics</option>
          <option value="ELECTRICAL">Electrical</option>
          <option value="MECHANICAL">Mechanical</option>
          <option value="CIVIL">Civil</option>
        </select>

        {/* Graduation Year */}
        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none"
        >
          <option value="">All Batches</option>
          <option value="2025">Batch 2025</option>
          <option value="2026">Batch 2026</option>
          <option value="2027">Batch 2027</option>
          <option value="2028">Batch 2028</option>
        </select>

        {/* Verification Status */}
        <select
          value={verificationFilter}
          onChange={(e) => {
            setVerificationFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none"
        >
          <option value="">All Verification Statuses</option>
          <option value="unverified">Unverified</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading student directory...</div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No students found matching the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs min-w-[720px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-3">Branch & Degree</th>
                  <th className="py-3 px-3">CGPA / Backlogs</th>
                  <th className="py-3 px-3">Academic Verification</th>
                  <th className="py-3 px-3">Account Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {students.map((student) => (
                  <tr key={student._id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{student.user?.name}</div>
                      <div className="text-[11px] text-slate-500">{student.user?.email}</div>
                      {student.phoneNumber && (
                        <div className="text-[10px] text-slate-400">{student.phoneNumber}</div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-800">{student.branch || 'N/A'}</div>
                      <div className="text-[11px] text-slate-500">
                        {student.degree || 'B.Tech'} • Batch {student.graduationYear || '2026'}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-blue-700">
                        {student.cgpa !== undefined ? `${student.cgpa} / 10.0` : '—'}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Active Backlogs:{' '}
                        <span className={student.activeBacklogs > 0 ? 'text-rose-600 font-bold' : ''}>
                          {student.activeBacklogs ?? 0}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {getVerificationBadge(student.academicVerificationStatus)}
                      {student.verificationNotes && (
                        <div className="text-[10px] text-slate-500 truncate max-w-[150px] mt-0.5" title={student.verificationNotes}>
                          {student.verificationNotes}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <button
                        onClick={() => handleToggleActive(student.user?._id, student.user?.isActive)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${
                          student.user?.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-rose-50 hover:text-rose-700'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                        title="Click to toggle account status"
                      >
                        {student.user?.isActive ? 'Active' : 'Deactivated'}
                      </button>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleOpenReview(student._id)}
                        className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold rounded-lg text-xs border border-blue-200 transition cursor-pointer"
                      >
                        Review Academics
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer font-semibold"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer font-semibold"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Loading Overlay */}
      {reviewLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-xs">
          <div className="bg-white p-4 rounded-xl shadow-lg flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-slate-700">Loading student profile details...</span>
          </div>
        </div>
      )}

      {/* ACADEMIC VERIFICATION REVIEW MODAL */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 sm:space-y-5 animate-in fade-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 break-words">
                  Academic Verification: {selectedStudent.user?.name}
                </h3>
                <p className="text-xs text-slate-500 break-all">
                  {selectedStudent.user?.email} • {selectedStudent.collegeName || 'National Engineering College'}
                </p>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Self-reported Academic Details */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">CGPA</span>
                <span className="text-base font-extrabold text-blue-700 block mt-0.5">
                  {selectedStudent.cgpa !== undefined ? selectedStudent.cgpa : '—'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">10th %</span>
                <span className="text-base font-bold text-slate-800 block mt-0.5">
                  {selectedStudent.tenthPercentage ? `${selectedStudent.tenthPercentage}%` : '—'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">12th %</span>
                <span className="text-base font-bold text-slate-800 block mt-0.5">
                  {selectedStudent.twelfthPercentage ? `${selectedStudent.twelfthPercentage}%` : '—'}
                </span>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="block text-[10px] font-bold text-slate-500 uppercase">Active Backlogs</span>
                <span className="text-base font-bold text-slate-800 block mt-0.5">
                  {selectedStudent.activeBacklogs ?? 0}
                </span>
              </div>
            </div>

            {/* Degree & Resume */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div>
                Degree:{' '}
                <strong className="text-slate-900">
                  {selectedStudent.degree} in {selectedStudent.branch} (Batch {selectedStudent.graduationYear})
                </strong>
              </div>
              {selectedStudent.resume?.url && (
                <div className="pt-1">
                  <a
                    href={selectedStudent.resume.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:text-blue-800 font-bold underline"
                  >
                    📄 View Uploaded Resume ({selectedStudent.resume.originalName || 'Resume.pdf'})
                  </a>
                </div>
              )}
            </div>

            {/* Verification Audit History */}
            {selectedStudent.academicVerificationHistory && selectedStudent.academicVerificationHistory.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <h4 className="font-bold text-slate-800 uppercase text-[10px] tracking-wider">
                  Verification Audit History
                </h4>
                <div className="max-h-32 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-slate-50 p-2">
                  {selectedStudent.academicVerificationHistory.map((h, idx) => (
                    <div key={idx} className="py-1.5 flex items-center justify-between text-[11px]">
                      <div>
                        <span className="font-bold capitalize">{h.status}</span> by {h.decidedBy?.name || 'Admin'}
                        {h.reason && <p className="text-slate-500 text-[10px]">"{h.reason}"</p>}
                      </div>
                      <span className="text-slate-400 text-[10px]">
                        {new Date(h.decidedAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rejection input prompt */}
            {showRejectInput && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-rose-700">Rejection Reason (Required):</label>
                <textarea
                  rows="2"
                  value={decisionReason}
                  onChange={(e) => setDecisionReason(e.target.value)}
                  placeholder="State discrepancies in self-reported grades or marks sheet..."
                  className="w-full p-2.5 bg-rose-50/50 border border-rose-200 rounded-xl text-xs text-slate-800 focus:outline-none"
                />
              </div>
            )}

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                onClick={() => setSelectedStudent(null)}
                className="w-full sm:w-auto px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer text-center"
              >
                Close
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {!showRejectInput ? (
                  <button
                    onClick={() => setShowRejectInput(true)}
                    className="w-full sm:w-auto px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                  >
                    Reject Records
                  </button>
                ) : (
                  <button
                    onClick={() => handleVerify('rejected')}
                    disabled={actionLoading || !decisionReason.trim()}
                    className="w-full sm:w-auto px-3.5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition cursor-pointer text-center"
                  >
                    {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
                  </button>
                )}

                <button
                  onClick={() => handleVerify('verified')}
                  disabled={actionLoading}
                  className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition cursor-pointer text-center"
                >
                  {actionLoading ? 'Verifying...' : '✓ Approve & Verify'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
