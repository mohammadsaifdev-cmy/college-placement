import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyCompany, createCompany, updateMyCompany } from '../../services/recruiterService';

export default function CompanyForm() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [company, setCompany] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    companyName: '',
    website: '',
    industry: '',
    description: '',
    location: '',
    companySize: '51-200'
  });

  useEffect(() => {
    let isMounted = true;

    const fetchCompany = async () => {
      try {
        const data = await getMyCompany();
        if (isMounted && data && data.company) {
          setCompany(data.company);
          setFormData({
            companyName: data.company.companyName || '',
            website: data.company.website || '',
            industry: data.company.industry || '',
            description: data.company.description || '',
            location: data.company.location || '',
            companySize: data.company.companySize || '51-200'
          });
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || err.message || 'Failed to load company details');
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
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setSaving(true);

    try {
      if (company) {
        // Update existing company details
        const res = await updateMyCompany(formData);
        if (res && res.success) {
          setMessage('Company details updated successfully!');
          setCompany(res.company);
        }
      } else {
        // Create new company
        const res = await createCompany(formData);
        if (res && res.success) {
          setMessage('Company registered successfully! Your profile is pending placement faculty review.');
          setCompany(res.company);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save company information');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading company information...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 mb-1">
          <Link to="/recruiter/dashboard" className="hover:underline">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-slate-500">Corporate Profile</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {company ? 'Manage Company Profile' : 'Register Corporate Profile'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          {company
            ? 'Update company details and review college placement verification status.'
            : 'Register your organization to post job openings and access eligible student talent.'}
        </p>
      </div>

      {/* Verification Status Alert Banner */}
      {company && (
        <div>
          {company.verificationStatus === 'verified' ? (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3">
              <span className="text-emerald-600 text-xl font-bold">✓</span>
              <div>
                <h2 className="text-sm font-bold text-emerald-900">Company Verified & Approved</h2>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Your organization is verified by the college placement faculty. You are eligible to post jobs and review student candidates.
                </p>
              </div>
            </div>
          ) : company.verificationStatus === 'rejected' ? (
            <div className="p-5 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3">
              <span className="text-rose-600 text-xl font-bold">✕</span>
              <div>
                <h2 className="text-sm font-bold text-rose-900">Verification Rejected</h2>
                <p className="text-xs text-rose-700 mt-0.5">
                  <strong>Faculty Feedback:</strong> {company.verificationNotes || 'Information could not be verified.'}
                </p>
                <p className="text-xs text-rose-600 mt-2">
                  Update your company details below and click Save to re-submit for faculty review.
                </p>
              </div>
            </div>
          ) : (
            <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
              <span className="text-amber-600 text-xl font-bold">⏳</span>
              <div>
                <h2 className="text-sm font-bold text-amber-900">Verification Pending Review</h2>
                <p className="text-xs text-amber-700 mt-0.5">
                  Your company profile was submitted and is currently awaiting approval from the campus placement faculty.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feedback Messages */}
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

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <span>🏢</span> Company Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Company Name *
              </label>
              <input
                type="text"
                name="companyName"
                disabled={Boolean(company)}
                required
                value={formData.companyName}
                onChange={handleChange}
                placeholder="e.g. Acme Cloud Solutions"
                className={`w-full px-3.5 py-2.5 rounded-lg text-sm ${
                  company
                    ? 'bg-slate-100 border border-slate-200 text-slate-600 cursor-not-allowed'
                    : 'bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600'
                }`}
              />
              {company && (
                <span className="text-[11px] text-slate-400">
                  Company name cannot be edited once created. Contact admin if a legal name change is needed.
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Official Website *
              </label>
              <input
                type="url"
                name="website"
                required
                value={formData.website}
                onChange={handleChange}
                placeholder="https://example.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Industry Domain *
              </label>
              <input
                type="text"
                name="industry"
                required
                value={formData.industry}
                onChange={handleChange}
                placeholder="e.g. FinTech, Artificial Intelligence, SaaS"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Primary Location / Headquarters *
              </label>
              <input
                type="text"
                name="location"
                required
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. Bangalore, India or San Francisco, CA"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Company Size
              </label>
              <select
                name="companySize"
                value={formData.companySize}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="1-10">1-10 Employees (Early Startup)</option>
                <option value="11-50">11-50 Employees (Small Business)</option>
                <option value="51-200">51-200 Employees (Mid-size)</option>
                <option value="201-500">201-500 Employees (Growing Enterprise)</option>
                <option value="501-1000">501-1000 Employees (Large Enterprise)</option>
                <option value="1000+">1000+ Employees (Global Corporation)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Company Description *
              </label>
              <textarea
                name="description"
                required
                rows={4}
                value={formData.description}
                onChange={handleChange}
                placeholder="Detailed description of your company, mission, work culture, and domain."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-8 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-sm transition cursor-pointer text-center"
            >
              {saving
                ? 'Submitting...'
                : company
                ? company.verificationStatus === 'rejected'
                  ? 'Re-submit for Verification'
                  : 'Update Company Details'
                : 'Register Company for Verification'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
