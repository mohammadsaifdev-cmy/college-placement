import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  getDashboardOverview,
  getPlacementAnalytics,
  downloadReportCsv
} from '../../services/adminService';

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // CSV export state
  const [exportType, setExportType] = useState('students');
  const [exportFilter, setExportFilter] = useState({
    branch: '',
    graduationYear: '',
    academicVerificationStatus: '',
    status: '',
    verificationStatus: ''
  });
  const [exportLoading, setExportLoading] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(null);

  // Active view tab
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' | 'reports'

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [overviewRes, analyticsRes] = await Promise.all([
          getDashboardOverview(),
          getPlacementAnalytics()
        ]);

        if (isMounted) {
          if (overviewRes && overviewRes.metrics) {
            setOverview(overviewRes.metrics);
          }
          if (analyticsRes && analyticsRes.analytics) {
            setAnalytics(analyticsRes.analytics);
          }
        }
      } catch (err) {
        console.error('Failed to load admin dashboard:', err);
        if (isMounted) {
          setError(err.response?.data?.message || 'Failed to load dashboard data. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDownloadReport = async (e) => {
    e.preventDefault();
    try {
      setExportLoading(true);
      setExportSuccess(null);
      const params = {};
      if (exportType === 'students') {
        if (exportFilter.branch) params.branch = exportFilter.branch;
        if (exportFilter.graduationYear) params.graduationYear = exportFilter.graduationYear;
        if (exportFilter.academicVerificationStatus) {
          params.academicVerificationStatus = exportFilter.academicVerificationStatus;
        }
      } else if (exportType === 'applications') {
        if (exportFilter.status) params.status = exportFilter.status;
      } else if (exportType === 'companies') {
        if (exportFilter.verificationStatus) {
          params.verificationStatus = exportFilter.verificationStatus;
        }
      }

      await downloadReportCsv(exportType, params);
      setExportSuccess(`Successfully generated and downloaded ${exportType} CSV report.`);
      setTimeout(() => setExportSuccess(null), 4000);
    } catch (err) {
      console.error('CSV export failed:', err);
      alert(err.response?.data?.message || 'Failed to generate CSV export.');
    } finally {
      setExportLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading placement dashboard & analytics...</p>
      </div>
    );
  }

  const m = overview || {
    students: { total: 0, active: 0, inactive: 0 },
    recruiters: { total: 0 },
    companies: { total: 0, pending: 0, verified: 0, rejected: 0 },
    jobs: { total: 0, pending: 0, published: 0, closed: 0, expired: 0 },
    applications: {
      total: 0,
      applied: 0,
      under_review: 0,
      shortlisted: 0,
      interview_scheduled: 0,
      selected: 0,
      rejected: 0,
      uniqueShortlistedStudents: 0,
      uniqueSelectedStudents: 0,
      totalSelectedApplications: 0
    },
    rates: { applicationConversionRate: 0, studentPlacementRate: 0 }
  };

  const a = analytics || {
    summary: {},
    applicationsByStatus: [],
    selectionsByBranch: [],
    companyPlacementStats: [],
    jobPlacementStats: [],
    graduationYearStats: []
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
            🛡️ Placement Officer & Admin Console
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 break-words">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 break-words">
            {user?.email} • Campus Placement & Analytics Portal • Live Session Active
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <Link
            to="/admin/students"
            className="flex-1 sm:flex-none justify-center px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg shadow-sm transition text-center"
          >
            🎓 Students ({m.students.total})
          </Link>
          <Link
            to="/admin/jobs"
            className="flex-1 sm:flex-none justify-center px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition text-center"
          >
            💼 Review Jobs ({m.jobs.pending})
          </Link>
          <Link
            to="/admin/companies"
            className="flex-1 sm:flex-none justify-center px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-lg shadow-sm transition text-center"
          >
            🏢 Companies ({m.companies.pending})
          </Link>
          <button
            onClick={logout}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Primary KPI Placement Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Placement Rate */}
        <div className="bg-gradient-to-br from-purple-700 to-indigo-800 p-6 rounded-2xl text-white shadow-md space-y-2">
          <div className="flex justify-between items-center text-purple-200">
            <span className="text-xs font-bold uppercase tracking-wider">Placement Rate</span>
            <span className="text-lg">🎯</span>
          </div>
          <p className="text-4xl font-extrabold">
            {m.rates?.studentPlacementRate ?? 0}%
          </p>
          <p className="text-xs text-purple-200">
            {m.applications?.uniqueSelectedStudents || 0} unique of {m.students?.total || 0} students placed
          </p>
        </div>

        {/* Offers & Unique Students */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Placement Offers</span>
            <span className="text-lg">📜</span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-extrabold text-slate-900">
              {m.applications?.totalSelectedApplications || 0}
            </p>
            <span className="text-xs text-slate-500">offers total</span>
          </div>
          <p className="text-xs text-emerald-600 font-medium">
            {m.applications?.uniqueSelectedStudents || 0} distinct candidates placed
            {m.applications?.totalSelectedApplications > m.applications?.uniqueSelectedStudents && (
              <span className="text-slate-500 block text-[11px]">
                ({m.applications.totalSelectedApplications - m.applications.uniqueSelectedStudents} multiple offers)
              </span>
            )}
          </p>
        </div>

        {/* Total Applications & Conversion */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Application Pool</span>
            <span className="text-lg">📨</span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-extrabold text-slate-900">
              {m.applications?.total || 0}
            </p>
            <span className="text-xs text-slate-500">total applied</span>
          </div>
          <p className="text-xs text-blue-600 font-medium">
            {m.rates?.applicationConversionRate ?? 0}% offer conversion rate
          </p>
        </div>

        {/* Corporate & Drives */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Drive Ecosystem</span>
            <span className="text-lg">🏢</span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-3xl font-extrabold text-slate-900">
              {m.companies?.verified || 0}
            </p>
            <span className="text-xs text-slate-500">verified partners</span>
          </div>
          <p className="text-xs text-slate-500">
            {m.jobs?.published || 0} active jobs • {m.companies?.pending || 0} pending companies
          </p>
        </div>
      </div>

      {/* Secondary Quick Metrics Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Student Accounts</p>
          <p className="text-xl font-bold text-slate-800">{m.students?.total || 0}</p>
          <div className="flex gap-2 text-[11px] text-slate-500 mt-1">
            <span className="text-emerald-600 font-semibold">{m.students?.active || 0} Active</span>
            <span>•</span>
            <span className="text-rose-600 font-semibold">{m.students?.inactive || 0} Inactive</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Pending Approvals</p>
          <p className="text-xl font-bold text-amber-600">
            {(m.jobs?.pending || 0) + (m.companies?.pending || 0)}
          </p>
          <div className="flex gap-2 text-[11px] text-slate-500 mt-1">
            <span>{m.jobs?.pending || 0} Jobs</span>
            <span>•</span>
            <span>{m.companies?.pending || 0} Companies</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Shortlisted Pool</p>
          <p className="text-xl font-bold text-indigo-600">
            {m.applications?.uniqueShortlistedStudents || 0}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Candidates in active interview stages</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Recruiter Accounts</p>
          <p className="text-xl font-bold text-slate-800">{m.recruiters?.total || 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">Registered hiring managers</p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 sm:gap-4">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`pb-2.5 sm:pb-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer ${
              activeTab === 'analytics'
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            📊 Placement Analytics & Breakdown
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`pb-2.5 sm:pb-3 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer ${
              activeTab === 'reports'
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            📑 Export CSV Reports & Auditing
          </button>
        </div>

        <Link
          to="/admin/students"
          className="text-xs font-semibold text-purple-700 hover:text-purple-900 pb-2 sm:pb-0 flex items-center gap-1"
        >
          View Full Student Directory →
        </Link>
      </div>

      {/* TAB 1: PLACEMENT ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Top Row: Branch Breakdown & Status Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Selections by Branch */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>🎓</span> Placements by Branch
                </h2>
                <span className="text-xs text-slate-400">Unique selected students</span>
              </div>

              {a.selectionsByBranch && a.selectionsByBranch.length > 0 ? (
                <div className="space-y-3">
                  {a.selectionsByBranch.map((item, idx) => {
                    const totalSelected = m.applications?.uniqueSelectedStudents || 1;
                    const pct = Math.round((item.selectedCount / totalSelected) * 100);
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-800">{item.branch}</span>
                          <span className="text-purple-700 font-bold">
                            {item.selectedCount} placed ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="bg-purple-600 h-2.5 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-6 text-center">
                  No branch selections recorded yet.
                </p>
              )}
            </div>

            {/* Application Pipeline Status Distribution */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>📊</span> Application Pipeline Funnel
                </h2>
                <span className="text-xs text-slate-400">Total: {m.applications?.total || 0}</span>
              </div>

              {a.applicationsByStatus && a.applicationsByStatus.length > 0 ? (
                <div className="space-y-3">
                  {a.applicationsByStatus.map((item, idx) => {
                    const statusColors = {
                      applied: 'bg-blue-500',
                      under_review: 'bg-amber-500',
                      shortlisted: 'bg-purple-500',
                      interview_scheduled: 'bg-indigo-500',
                      selected: 'bg-emerald-500',
                      rejected: 'bg-rose-500'
                    };
                    const colorClass = statusColors[item.status] || 'bg-slate-400';
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="capitalize text-slate-700">
                            {item.status.replace(/_/g, ' ')}
                          </span>
                          <span className="text-slate-900 font-bold">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`${colorClass} h-2.5 rounded-full transition-all duration-500`}
                            style={{ width: `${Math.min(item.percentage, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-6 text-center">
                  No applications recorded in the system yet.
                </p>
              )}
            </div>
          </div>

          {/* Batch Placement Stats */}
          {a.graduationYearStats && a.graduationYearStats.length > 0 && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>🗓️</span> Placement Rate by Graduation Batch
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[500px]">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-4">Graduation Batch</th>
                      <th className="py-2.5 px-4">Total Students</th>
                      <th className="py-2.5 px-4">Placed Students</th>
                      <th className="py-2.5 px-4">Batch Placement Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {a.graduationYearStats.map((batch, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-4 font-bold text-slate-900">
                          Class of {batch.graduationYear}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">{batch.totalStudents}</td>
                        <td className="py-2.5 px-4 text-emerald-600 font-semibold">
                          {batch.selectedStudents}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">{batch.placementRate}%</span>
                            <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-emerald-500 h-1.5 rounded-full"
                                style={{ width: `${Math.min(batch.placementRate, 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Bottom Grid: Company Stats & Job Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Company Placement Stats */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>🏢</span> Top Hiring Partners
                </h2>
                <Link to="/admin/companies" className="text-xs text-purple-600 hover:underline">
                  All Companies →
                </Link>
              </div>

              {a.companyPlacementStats && a.companyPlacementStats.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[500px]">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Company</th>
                        <th className="py-2.5 px-3">Jobs</th>
                        <th className="py-2.5 px-3">Applications</th>
                        <th className="py-2.5 px-3">Selected</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {a.companyPlacementStats.map((c, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">
                            {c.companyName}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{c.totalJobs}</td>
                          <td className="py-2.5 px-3 text-slate-600">{c.totalApplications}</td>
                          <td className="py-2.5 px-3 font-bold text-emerald-600">
                            {c.selectedCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-6 text-center">
                  No company placement statistics available.
                </p>
              )}
            </div>

            {/* Job Placement Stats */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>💼</span> Job Performance
                </h2>
                <Link to="/admin/jobs" className="text-xs text-blue-600 hover:underline">
                  Job Approvals →
                </Link>
              </div>

              {a.jobPlacementStats && a.jobPlacementStats.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[500px]">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Position</th>
                        <th className="py-2.5 px-3">Company</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Applicants</th>
                        <th className="py-2.5 px-3">Selected</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {a.jobPlacementStats.map((j, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900 max-w-[130px] truncate">
                            {j.title}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 max-w-[100px] truncate">
                            {j.companyName}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                j.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : j.status === 'pending_approval'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {j.status.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{j.applicationCount}</td>
                          <td className="py-2.5 px-3 font-bold text-emerald-600">
                            {j.selectedCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-6 text-center">
                  No job placement statistics available.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXPORT CSV REPORTS */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>📑</span> Placement Office Official CSV Reports
            </h2>
            <p className="text-xs text-slate-500">
              Generate spreadsheet exports with RFC 4180 escaping and formula injection protection (prevents CSV injection vulnerabilities).
            </p>
          </div>

          {exportSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-700 flex items-center gap-2">
              <span>✓</span> {exportSuccess}
            </div>
          )}

          <form onSubmit={handleDownloadReport} className="space-y-6">
            {/* Report Type Radio Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label
                className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between ${
                  exportType === 'students'
                    ? 'border-purple-600 bg-purple-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-slate-900">🎓 Student Profiles</span>
                  <input
                    type="radio"
                    name="exportType"
                    value="students"
                    checked={exportType === 'students'}
                    onChange={(e) => setExportType(e.target.value)}
                    className="text-purple-600"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Export complete student records, CGPA, backlogs, branch, verification status, and account activity.
                </p>
              </label>

              <label
                className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between ${
                  exportType === 'applications'
                    ? 'border-purple-600 bg-purple-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-slate-900">📨 Job Applications</span>
                  <input
                    type="radio"
                    name="exportType"
                    value="applications"
                    checked={exportType === 'applications'}
                    onChange={(e) => setExportType(e.target.value)}
                    className="text-purple-600"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Export application tracking ledger including candidate names, target companies, job titles, and statuses.
                </p>
              </label>

              <label
                className={`p-4 rounded-xl border-2 cursor-pointer transition flex flex-col justify-between ${
                  exportType === 'companies'
                    ? 'border-purple-600 bg-purple-50/30'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-slate-900">🏢 Corporate Directory</span>
                  <input
                    type="radio"
                    name="exportType"
                    value="companies"
                    checked={exportType === 'companies'}
                    onChange={(e) => setExportType(e.target.value)}
                    className="text-purple-600"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Export participating companies, official websites, industry domain, verification status, and contact.
                </p>
              </label>
            </div>

            {/* Dynamic Filter Controls based on Selected Type */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Optional Report Filters ({exportType})
              </h3>

              {exportType === 'students' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Filter by Branch
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Computer Science"
                      value={exportFilter.branch}
                      onChange={(e) =>
                        setExportFilter({ ...exportFilter, branch: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Graduation Year
                    </label>
                    <input
                      type="number"
                      placeholder="e.g. 2026"
                      value={exportFilter.graduationYear}
                      onChange={(e) =>
                        setExportFilter({ ...exportFilter, graduationYear: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-purple-500 focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Academic Verification
                    </label>
                    <select
                      value={exportFilter.academicVerificationStatus}
                      onChange={(e) =>
                        setExportFilter({
                          ...exportFilter,
                          academicVerificationStatus: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-purple-500 focus:border-purple-500"
                    >
                      <option value="">All Verification Statuses</option>
                      <option value="verified">Verified Only</option>
                      <option value="unverified">Unverified Only</option>
                      <option value="rejected">Rejected Only</option>
                    </select>
                  </div>
                </div>
              )}

              {exportType === 'applications' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Application Status
                    </label>
                    <select
                      value={exportFilter.status}
                      onChange={(e) =>
                        setExportFilter({ ...exportFilter, status: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-purple-500 focus:border-purple-500"
                    >
                      <option value="">All Application Statuses</option>
                      <option value="applied">Applied</option>
                      <option value="under_review">Under Review</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="interview_scheduled">Interview Scheduled</option>
                      <option value="selected">Selected (Offers Placed)</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              )}

              {exportType === 'companies' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Corporate Verification Status
                    </label>
                    <select
                      value={exportFilter.verificationStatus}
                      onChange={(e) =>
                        setExportFilter({ ...exportFilter, verificationStatus: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-purple-500 focus:border-purple-500"
                    >
                      <option value="">All Verification States</option>
                      <option value="verified">Verified Partners</option>
                      <option value="pending">Pending Approval</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400">
                Exports are streamed as UTF-8 CSV with automated filename timestamps.
              </span>
              <button
                type="submit"
                disabled={exportLoading}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-sm transition flex items-center gap-2 cursor-pointer"
              >
                {exportLoading ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Generating CSV...
                  </>
                ) : (
                  <>
                    <span>📥</span>
                    Download {exportType.toUpperCase()} CSV
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
