import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { getRecruiterProfile, updateRecruiterProfile } from '../../services/recruiterService';

export default function RecruiterProfile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    designation: '',
    phoneNumber: ''
  });
  const [company, setCompany] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchProfile = async () => {
      try {
        const data = await getRecruiterProfile();
        if (isMounted && data && data.profile) {
          setFormData({
            designation: data.profile.designation || '',
            phoneNumber: data.profile.phoneNumber || ''
          });
          setCompany(data.profile.company || null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || err.message || 'Failed to load profile');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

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
      const res = await updateRecruiterProfile(formData);
      if (res && res.success) {
        setMessage('Recruiter profile updated successfully!');
        if (res.profile?.company) {
          setCompany(res.profile.company);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-500">Loading recruiter profile...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Breadcrumb & Header */}
      <div>
        <div className="flex items-center space-x-2 text-xs font-semibold text-blue-600 mb-1">
          <Link to="/recruiter/dashboard" className="hover:underline">
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-slate-500">Recruiter Profile</span>
        </div>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 break-words">
          Recruiter Profile Management
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Manage your personal corporate credentials and view your company affiliation.
        </p>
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

      {/* Profile Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-6">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <span>👤</span> Professional Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Full Name
              </label>
              <input
                type="text"
                disabled
                value={user?.name || ''}
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-600 cursor-not-allowed"
              />
              <span className="text-[11px] text-slate-400">Managed via login account</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Official Email
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-slate-600 cursor-not-allowed"
              />
              <span className="text-[11px] text-slate-400">Login credential</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Designation / Title
              </label>
              <input
                type="text"
                name="designation"
                value={formData.designation}
                onChange={handleChange}
                placeholder="e.g. Senior Talent Acquisition Specialist"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Direct Contact Phone
              </label>
              <input
                type="text"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="e.g. +1 555-019-2834"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg shadow-sm transition cursor-pointer text-center"
            >
              {saving ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </div>
      </form>

      {/* Associated Company Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 md:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <span>🏢</span> Associated Company
          </h2>
          {company && (
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                company.verificationStatus === 'verified'
                  ? 'bg-emerald-100 text-emerald-800'
                  : company.verificationStatus === 'rejected'
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {company.verificationStatus === 'verified'
                ? '✓ Verified'
                : company.verificationStatus === 'rejected'
                ? '✕ Rejected'
                : '⏳ Verification Pending'}
            </span>
          )}
        </div>

        {company ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Company Name</p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{company.companyName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Industry</p>
                <p className="text-sm font-medium text-slate-800 mt-0.5">{company.industry}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Location</p>
                <p className="text-sm font-medium text-slate-800 mt-0.5">{company.location}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-semibold uppercase">Official Website</p>
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-blue-600 hover:underline mt-0.5 block truncate"
                >
                  {company.website} ↗
                </a>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/recruiter/company"
                className="inline-block px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
              >
                Manage Company Profile →
              </Link>
            </div>
          </div>
        ) : (
          <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-3">
            <p className="text-xs text-slate-500">You have not registered a company yet.</p>
            <Link
              to="/recruiter/company"
              className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              + Register Your Company Now
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
