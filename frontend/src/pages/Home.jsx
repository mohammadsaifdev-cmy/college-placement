import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { checkHealth } from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function Home({ onStatusUpdate }) {
  const { user, getDashboardPath } = useAuth();
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    onStatusUpdate?.('connecting');
    try {
      const data = await checkHealth();
      setHealthData(data);
      onStatusUpdate?.('connected');
    } catch (err) {
      setError(err.message || 'Failed to connect to backend');
      onStatusUpdate?.('disconnected');
    } finally {
      setLoading(false);
    }
  }, [onStatusUpdate]);

  useEffect(() => {
    let ignore = false;

    const runCheck = async () => {
      try {
        const data = await checkHealth();
        if (!ignore) {
          setHealthData(data);
          onStatusUpdate?.('connected');
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Failed to connect to backend');
          onStatusUpdate?.('disconnected');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    runCheck();

    return () => {
      ignore = true;
    };
  }, [onStatusUpdate]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8 sm:space-y-10">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">
          <span>💼</span> Campus Placement & Recruitment System Active
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight">
          Welcome to <span className="text-blue-600">PlaceMate</span>
        </h1>
        <p className="text-sm sm:text-base md:text-lg text-slate-600">
          Automated College Placement and Recruitment Management System with verified corporate recruitment drives, academic eligibility criteria, and administrative approvals.
        </p>

        {/* Quick Auth Actions */}
        <div className="pt-2 flex flex-col sm:flex-row justify-center items-stretch sm:items-center gap-2.5 sm:gap-3 max-w-md sm:max-w-none mx-auto">
          <Link
            to="/jobs"
            className="px-5 sm:px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-sm transition text-center text-xs sm:text-sm"
          >
            Explore Campus Job Board →
          </Link>
          {user ? (
            <Link
              to={getDashboardPath(user.role)}
              className="px-5 sm:px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-xl border border-slate-300 shadow-sm transition text-center text-xs sm:text-sm"
            >
              My {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="px-5 sm:px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-800 font-semibold rounded-xl border border-slate-300 shadow-sm transition text-center text-xs sm:text-sm"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-5 sm:px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl transition text-center text-xs sm:text-sm"
              >
                Create Account
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Backend API Health Status Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 md:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <span>🩺</span> System Health Check (<code>GET /api/health</code>)
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Live verification of client-to-backend communication and database integration.
            </p>
          </div>
          <button
            onClick={fetchHealth}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition shadow-sm cursor-pointer"
          >
            {loading ? 'Pinging API...' : 'Ping API Again'}
          </button>
        </div>

        <div className="mt-6">
          {loading && !healthData ? (
            <div className="py-8 text-center text-slate-500 text-sm">
              Connecting to backend server at <code>{import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/health` : 'http://localhost:5000/api/health'}</code>...
            </div>
          ) : error ? (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl">
              <div className="flex items-start gap-3">
                <span className="text-rose-500 text-xl font-bold">⚠️</span>
                <div>
                  <h3 className="text-sm font-bold text-rose-800">Connection Failed</h3>
                  <p className="text-xs text-rose-700 mt-1">{error}</p>
                  <p className="text-xs text-rose-600 mt-2">
                    Make sure the backend server is running via <code>npm run dev:backend</code> or <code>npm run start</code> in the <code>backend/</code> directory.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Status</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <p className="text-lg font-bold text-slate-900">{healthData?.status}</p>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Service</p>
                <p className="mt-1 text-lg font-bold text-slate-900">{healthData?.service}</p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Environment</p>
                <p className="mt-1 text-lg font-bold text-slate-900 capitalize">{healthData?.environment}</p>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Uptime</p>
                <p className="mt-1 text-lg font-bold text-slate-900">{Math.round(healthData?.uptime || 0)}s</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Role-Based Access Control Architecture */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 text-lg font-bold">
            🎓
          </div>
          <h3 className="text-base font-bold text-slate-900">Student Role</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Publicly registrable. Protected dashboard guards academic profile, placement applications, and tailored recommendations.
          </p>
          <div className="pt-2">
            <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-blue-100 text-blue-800 rounded">
              Route: /student/dashboard
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 text-lg font-bold">
            🏢
          </div>
          <h3 className="text-base font-bold text-slate-900">Recruiter Role</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Publicly registrable. Protected dashboard for posting recruitment drives, inspecting applicant pools, and candidate status tracking.
          </p>
          <div className="pt-2">
            <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 text-emerald-800 rounded">
              Route: /recruiter/dashboard
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 text-lg font-bold">
            🛡️
          </div>
          <h3 className="text-base font-bold text-slate-900">Admin / Faculty Role</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Privileged role. Public registration blocked. Provisioned securely via CLI seed script with access to system-wide verification controls.
          </p>
          <div className="pt-2">
            <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-purple-100 text-purple-800 rounded">
              Route: /admin/dashboard
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
