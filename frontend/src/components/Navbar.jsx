import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getUnreadNotificationCount } from '../services/notificationService';
import { getUnreadMessageCount } from '../services/messageService';

export default function Navbar({ backendStatus }) {
  const { user, logout, getDashboardPath } = useAuth();
  const location = useLocation();
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!user) {
      return;
    }

    const fetchCounts = () => {
      getUnreadNotificationCount()
        .then((data) => setUnreadNotifs(data.unreadCount || 0))
        .catch(() => {});

      getUnreadMessageCount()
        .then((data) => setUnreadMsgs(data.unreadCount || 0))
        .catch(() => {});
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 12000);
    return () => clearInterval(interval);
  }, [user]);

  const displayUnreadNotifs = user ? unreadNotifs : 0;
  const displayUnreadMsgs = user ? unreadMsgs : 0;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo & Platform Tag */}
          <div className="flex items-center space-x-3">
            <Link
              to="/"
              className="flex items-center space-x-2 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg p-0.5"
              aria-label="PlaceMate Home"
            >
              <span className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xl shadow-xs">
                P
              </span>
              <span className="text-xl font-bold tracking-tight text-slate-900">
                Place<span className="text-blue-600">Mate</span>
              </span>
            </Link>
            <span className="hidden sm:inline-block px-2.5 py-0.5 text-xs font-semibold bg-emerald-50 text-emerald-700 rounded-full border border-emerald-200">
              Campus Placement Portal
            </span>
          </div>

          {/* DESKTOP NAVIGATION (Hidden on mobile/tablet < lg) */}
          <nav className="hidden lg:flex items-center space-x-5" aria-label="Desktop Navigation">
            <Link
              to="/"
              className={`text-sm font-medium transition ${
                location.pathname === '/' ? 'text-blue-600 font-bold' : 'text-slate-700 hover:text-blue-600'
              }`}
            >
              Overview
            </Link>

            <Link
              to="/jobs"
              className={`text-sm font-semibold transition flex items-center gap-1 ${
                location.pathname.startsWith('/jobs') ? 'text-blue-700 font-bold' : 'text-blue-700 hover:text-blue-900'
              }`}
            >
              <span>Jobs</span>
              <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded-full text-[10px] font-bold">
                New
              </span>
            </Link>

            <Link
              to="/companies"
              className={`text-sm font-semibold transition flex items-center gap-1 ${
                location.pathname.startsWith('/companies') ? 'text-blue-600 font-bold' : 'text-slate-700 hover:text-blue-600'
              }`}
            >
              <span>Companies</span>
            </Link>

            {user ? (
              <div className="flex items-center space-x-4">
                {/* Role-specific Nav Links */}
                {user.role === 'student' && (
                  <>
                    <Link
                      to="/student/applications"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/student/applications' ? 'text-blue-600 font-bold' : 'text-slate-700 hover:text-blue-600'
                      }`}
                    >
                      My Applications
                    </Link>
                    <Link
                      to="/student/profile"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/student/profile' ? 'text-blue-600 font-bold' : 'text-slate-700 hover:text-blue-600'
                      }`}
                    >
                      My Profile
                    </Link>
                  </>
                )}

                {user.role === 'recruiter' && (
                  <>
                    <Link
                      to="/recruiter/profile"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/recruiter/profile' ? 'text-blue-600 font-bold' : 'text-slate-700 hover:text-blue-600'
                      }`}
                    >
                      Profile
                    </Link>
                    <Link
                      to="/recruiter/company"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/recruiter/company' ? 'text-blue-600 font-bold' : 'text-slate-700 hover:text-blue-600'
                      }`}
                    >
                      Company
                    </Link>
                    <Link
                      to="/recruiter/jobs/create"
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 transition"
                    >
                      + Post Job
                    </Link>
                  </>
                )}

                {user.role === 'admin' && (
                  <>
                    <Link
                      to="/admin/students"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/admin/students' ? 'text-purple-700 font-bold' : 'text-purple-700 hover:text-purple-900'
                      }`}
                    >
                      Students
                    </Link>
                    <Link
                      to="/admin/companies"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/admin/companies' ? 'text-purple-700 font-bold' : 'text-purple-700 hover:text-purple-900'
                      }`}
                    >
                      Companies
                    </Link>
                    <Link
                      to="/admin/jobs"
                      className={`text-xs font-semibold transition ${
                        location.pathname === '/admin/jobs' ? 'text-purple-700 font-bold' : 'text-purple-700 hover:text-purple-900'
                      }`}
                    >
                      Job Approvals
                    </Link>
                  </>
                )}

                {/* Messages Link with Unread Badge */}
                <Link
                  to="/messages"
                  className="relative text-xs font-semibold text-slate-700 hover:text-blue-600 transition flex items-center gap-1 p-1 rounded-md"
                  title="Direct Messages"
                  aria-label={`Messages, ${displayUnreadMsgs} unread`}
                >
                  <span>Messages</span>
                  {displayUnreadMsgs > 0 && (
                    <span className="px-1.5 py-0.2 bg-blue-600 text-white rounded-full text-[10px] font-bold">
                      {displayUnreadMsgs}
                    </span>
                  )}
                </Link>

                {/* Notifications Bell with Unread Badge */}
                <Link
                  to="/notifications"
                  className="relative p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="Notifications"
                  aria-label={`Notifications, ${displayUnreadNotifs} unread`}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                  {displayUnreadNotifs > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center min-w-4 h-4 px-1 text-[10px] font-bold text-white bg-rose-500 rounded-full border-2 border-white">
                      {displayUnreadNotifs > 9 ? '9+' : displayUnreadNotifs}
                    </span>
                  )}
                </Link>

                {/* Dashboard Pill */}
                <Link
                  to={getDashboardPath(user.role)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold border border-blue-200 transition"
                >
                  <span>Dashboard</span>
                  <span className="capitalize px-1.5 py-0.2 bg-blue-200/70 rounded text-[10px]">
                    {user.role}
                  </span>
                </Link>

                {/* Sign Out Button */}
                <button
                  onClick={logout}
                  className="text-xs font-medium text-slate-600 hover:text-rose-600 transition cursor-pointer px-1 py-1"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-xs transition"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Backend Health Badge */}
            <div className="flex items-center space-x-2 px-2.5 py-1 rounded-full text-xs font-medium border bg-slate-50 border-slate-200">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendStatus === 'connected'
                    ? 'bg-emerald-500 animate-pulse'
                    : backendStatus === 'connecting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-500'
                }`}
                aria-hidden="true"
              />
              <span className="text-slate-600 text-[11px]">
                {backendStatus === 'connected' ? 'Online' : backendStatus === 'connecting' ? 'Checking...' : 'Offline'}
              </span>
            </div>
          </nav>

          {/* MOBILE & TABLET HEADER ACTIONS (< lg) */}
          <div className="flex lg:hidden items-center space-x-2 sm:space-x-3">
            {user && (
              <>
                {/* Messages Icon */}
                <Link
                  to="/messages"
                  className="relative p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                  aria-label={`Messages (${displayUnreadMsgs} unread)`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                  {displayUnreadMsgs > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-4 h-4 px-1 text-[9px] font-bold text-white bg-blue-600 rounded-full border-2 border-white">
                      {displayUnreadMsgs}
                    </span>
                  )}
                </Link>

                {/* Notifications Bell */}
                <Link
                  to="/notifications"
                  className="relative p-2 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                  aria-label={`Notifications (${displayUnreadNotifs} unread)`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                  {displayUnreadNotifs > 0 && (
                    <span className="absolute top-1 right-1 flex items-center justify-center min-w-4 h-4 px-1 text-[9px] font-bold text-white bg-rose-500 rounded-full border-2 border-white">
                      {displayUnreadNotifs > 9 ? '9+' : displayUnreadNotifs}
                    </span>
                  )}
                </Link>
              </>
            )}

            {/* Mobile Hamburger Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-700 hover:text-blue-600 hover:bg-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE COLLAPSIBLE MENU DRAWER (< lg) */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-4 shadow-lg animate-in fade-in slide-in-from-top-2 duration-150 max-h-[calc(100vh-4rem)] overflow-y-auto"
          role="region"
          aria-label="Mobile Navigation Menu"
        >
          {/* User Session Banner or Guest Sign-in */}
          {user ? (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
              <div className="space-y-0.5 min-w-0 pr-2">
                <p className="text-sm font-bold text-slate-900 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
              <span className="capitalize px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-bold shrink-0">
                {user.role}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1 pb-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 px-3 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 px-3 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition"
              >
                Register
              </Link>
            </div>
          )}

          {/* Navigation Links List */}
          <div className="space-y-1">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                location.pathname === '/' ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>🏠</span> Overview
            </Link>

            <Link
              to="/jobs"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                location.pathname.startsWith('/jobs')
                  ? 'bg-blue-50 text-blue-700 font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span>💼</span> Campus Jobs
              </div>
              <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded-full text-[10px] font-bold">
                New
              </span>
            </Link>

            <Link
              to="/companies"
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                location.pathname.startsWith('/companies')
                  ? 'bg-blue-50 text-blue-700 font-bold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>🏢</span> Partner Companies
            </Link>

            {/* Student Role Links */}
            {user?.role === 'student' && (
              <>
                <Link
                  to="/student/applications"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/student/applications'
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>📑</span> My Applications
                </Link>
                <Link
                  to="/student/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/student/profile'
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>🎓</span> My Placement Profile
                </Link>
              </>
            )}

            {/* Recruiter Role Links */}
            {user?.role === 'recruiter' && (
              <>
                <Link
                  to="/recruiter/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/recruiter/profile'
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>👤</span> Recruiter Profile
                </Link>
                <Link
                  to="/recruiter/company"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/recruiter/company'
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>🏢</span> Company Profile
                </Link>
                <Link
                  to="/recruiter/jobs/create"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50/70 hover:bg-emerald-100 transition"
                >
                  <span>➕</span> Post a New Job
                </Link>
              </>
            )}

            {/* Admin Role Links */}
            {user?.role === 'admin' && (
              <>
                <Link
                  to="/admin/students"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/admin/students'
                      ? 'bg-purple-50 text-purple-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>🎓</span> Student Directory & Verification
                </Link>
                <Link
                  to="/admin/companies"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/admin/companies'
                      ? 'bg-purple-50 text-purple-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>🏢</span> Company Approvals
                </Link>
                <Link
                  to="/admin/jobs"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/admin/jobs'
                      ? 'bg-purple-50 text-purple-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>💼</span> Job Approvals
                </Link>
              </>
            )}

            {/* Messages & Notifications Links */}
            {user && (
              <>
                <Link
                  to="/messages"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname.startsWith('/messages')
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span>💬</span> Messages
                  </div>
                  {displayUnreadMsgs > 0 && (
                    <span className="px-2 py-0.5 bg-blue-600 text-white rounded-full text-xs font-bold">
                      {displayUnreadMsgs} new
                    </span>
                  )}
                </Link>

                <Link
                  to="/notifications"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    location.pathname === '/notifications'
                      ? 'bg-blue-50 text-blue-700 font-bold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span>🔔</span> Notifications
                  </div>
                  {displayUnreadNotifs > 0 && (
                    <span className="px-2 py-0.5 bg-rose-500 text-white rounded-full text-xs font-bold">
                      {displayUnreadNotifs} new
                    </span>
                  )}
                </Link>
              </>
            )}
          </div>

          {/* User Dashboard & Sign Out in Drawer */}
          {user && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <Link
                to={getDashboardPath(user.role)}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-xs transition flex items-center justify-center gap-2"
              >
                <span>Go to {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard</span>
                <span>→</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full py-2 px-4 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}

          {/* Backend Status in Mobile Menu */}
          <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
            <span>API Server Connectivity</span>
            <div className="flex items-center gap-1.5 font-semibold">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendStatus === 'connected'
                    ? 'bg-emerald-500 animate-pulse'
                    : backendStatus === 'connecting'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-slate-700 capitalize">{backendStatus}</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
