import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getCompanyById } from '../../services/recruiterService';
import { useAuth } from '../../hooks/useAuth';

export default function CompanyDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchCompany = async () => {
      try {
        const data = await getCompanyById(id);
        if (isMounted && data && data.company) {
          setCompany(data.company);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || err.message || 'Failed to load company details.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchCompany();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading company profile...</p>
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="max-w-2xl mx-auto my-16 p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-center space-y-4">
        <div className="w-12 h-12 mx-auto bg-rose-100 text-rose-600 rounded-full flex items-center justify-center text-xl font-bold">
          ⚠️
        </div>
        <h2 className="text-xl font-bold text-slate-900">Unable to Display Company</h2>
        <p className="text-sm text-slate-600">{error || 'Company not found or access is restricted.'}</p>
        <Link
          to="/"
          className="inline-block px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition"
        >
          Return Home
        </Link>
      </div>
    );
  }

  const isPrivilegedViewer = user && (user.role === 'admin' || user.role === 'recruiter');

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
        <Link to="/companies" className="hover:text-blue-600 transition flex items-center gap-1">
          <span>←</span> Back to Companies
        </Link>
        <span>•</span>
        <Link to="/jobs" className="hover:text-blue-600 transition">
          Campus Jobs
        </Link>
      </div>

      {/* Header */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
              {company.industry}
            </span>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 mt-1 break-words">
              {company.companyName}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Headquarters: {company.location} • Company Size: {company.companySize || '51-200'} Employees
            </p>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
              company.verificationStatus === 'verified'
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : company.verificationStatus === 'rejected'
                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                : 'bg-amber-100 text-amber-800 border border-amber-200'
            }`}
          >
            {company.verificationStatus === 'verified'
              ? '✓ Verified Corporate Partner'
              : company.verificationStatus === 'rejected'
              ? '✕ Verification Rejected'
              : '⏳ Verification Pending'}
          </span>
        </div>

        <div className="pt-2">
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
          >
            Visit Official Website ↗
          </a>
        </div>
      </div>

      {/* Description */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-3">
        <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
          About the Company
        </h2>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {company.description}
        </p>
      </div>

      {/* Active Campus Job Openings */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>💼</span> Active Campus Recruitment Openings
          </h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            {company.activeJobs ? company.activeJobs.length : 0} {company.activeJobs?.length === 1 ? 'Opening' : 'Openings'}
          </span>
        </div>

        {company.activeJobs && company.activeJobs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {company.activeJobs.map((j) => (
              <div
                key={j._id}
                className="p-4 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-xs transition bg-slate-50 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-blue-100 text-blue-800">
                      {j.jobType}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-200 text-slate-700">
                      {j.workMode}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {j.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    📍 {j.location} {j.salary ? `• 💰 ${j.salary}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Deadline: {new Date(j.applicationDeadline).toLocaleDateString()}
                  </p>
                </div>

                <Link
                  to={`/jobs/${j._id}`}
                  className="w-full text-center py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs flex items-center justify-center gap-1.5"
                >
                  <span>Apply & View Eligibility →</span>
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-3">
            <span className="text-3xl block">📋</span>
            <h3 className="text-sm font-bold text-slate-800">No Active Campus Recruitment Drives Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              This partner company is verified by the placement cell, but has not published an active job opening yet. Students apply to specific campus drives (roles) once posted by the company recruiter.
            </p>
            {user?.role === 'recruiter' ? (
              <Link
                to="/recruiter/jobs/create"
                className="inline-block mt-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition"
              >
                + Post a Campus Job Drive for this Company
              </Link>
            ) : (
              <Link
                to="/jobs"
                className="inline-block mt-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs transition"
              >
                Browse All Live Campus Drives →
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Privileged Audit Section (Admin/Associated Recruiter only) */}
      {isPrivilegedViewer && company.verificationHistory && company.verificationHistory.length > 0 && (
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2 flex items-center gap-2">
            <span>🛡️</span> Administrative Verification History
          </h2>
          <div className="space-y-2">
            {company.verificationHistory.map((item, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex flex-col sm:flex-row justify-between gap-2"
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
                </div>
                <span className="text-slate-400 text-[11px] whitespace-nowrap">
                  {new Date(item.decidedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
