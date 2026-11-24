import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from '../../services/notificationService';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' or 'unread'
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchNotifications = (targetPage = page, targetFilter = filter) => {
    setLoading(true);
    setError(null);
    const params = { page: targetPage, limit: 10 };
    if (targetFilter === 'unread') {
      params.unread = 'true';
    }

    getNotifications(params)
      .then((data) => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
        setPage(data.page || 1);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.total || 0);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load notifications:', err);
        setError(err.response?.data?.message || 'Failed to load notifications.');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchNotifications(page, filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filter]);

  const handleMarkAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setActionLoading(true);
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, readAt: new Date() })));
      setUnreadCount(0);
      setActionLoading(false);
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      setActionLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const getEntityLink = (notif) => {
    const { relatedEntity, type } = notif;
    if (type === 'new_message') {
      return '/messages';
    }
    if (relatedEntity?.entityType === 'Job' && relatedEntity?.entityId) {
      return `/jobs/${relatedEntity.entityId}`;
    }
    if (relatedEntity?.entityType === 'Application') {
      return '/student/applications';
    }
    return null;
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'application_submitted':
        return <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-700 rounded-full">Application</span>;
      case 'application_status_changed':
        return <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-700 rounded-full">Status Update</span>;
      case 'application_withdrawn':
        return <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-700 rounded-full">Withdrawal</span>;
      case 'new_message':
        return <span className="px-2 py-0.5 text-[10px] font-semibold bg-purple-100 text-purple-700 rounded-full">Message</span>;
      case 'job_published':
        return <span className="px-2 py-0.5 text-[10px] font-semibold bg-indigo-100 text-indigo-700 rounded-full">Job Alert</span>;
      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 text-xs font-bold bg-blue-600 text-white rounded-full">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Stay updated with applications, job drives, status updates, and recruiter communications.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              disabled={actionLoading}
              className="px-3.5 py-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition cursor-pointer disabled:opacity-50"
            >
              {actionLoading ? 'Marking...' : 'Mark all as read'}
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mt-4 sm:mt-6">
        <button
          onClick={() => {
            setFilter('all');
            setPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
            filter === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          All ({totalCount})
        </button>
        <button
          onClick={() => {
            setFilter('unread');
            setPage(1);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
            filter === 'unread'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="mt-6 space-y-3">
        {loading ? (
          <div className="p-8 text-center bg-white border border-slate-200 rounded-xl">
            <div className="animate-spin inline-block w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full mb-2"></div>
            <p className="text-sm text-slate-500">Loading notifications...</p>
          </div>
        ) : error ? (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm">
            {error}
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center bg-white border border-slate-200 rounded-xl">
            <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-400">
              🔔
            </div>
            <h3 className="text-sm font-semibold text-slate-900">No notifications found</h3>
            <p className="text-xs text-slate-500 mt-1">
              {filter === 'unread'
                ? 'You have caught up with all notifications.'
                : 'Activity and recruitment alerts will appear here.'}
            </p>
          </div>
        ) : (
          notifications.map((notif) => {
            const link = getEntityLink(notif);
            return (
              <div
                key={notif._id}
                className={`p-3.5 sm:p-4 rounded-xl border transition flex items-start gap-2.5 sm:gap-4 ${
                  notif.isRead
                    ? 'bg-white border-slate-200 opacity-80'
                    : 'bg-blue-50/40 border-blue-200 shadow-xs'
                }`}
              >
                {/* Unread indicator dot */}
                <div className="pt-1 flex-shrink-0">
                  <span
                    className={`block w-2.5 h-2.5 rounded-full ${
                      notif.isRead ? 'bg-transparent' : 'bg-blue-600'
                    }`}
                  />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    {getTypeBadge(notif.type)}
                    <h4 className="text-sm font-semibold text-slate-900">{notif.title}</h4>
                    <span className="text-[11px] text-slate-400 ml-auto">
                      {formatDate(notif.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{notif.message}</p>

                  {/* Actions */}
                  <div className="flex items-center gap-3 mt-3 pt-2 border-t border-slate-100">
                    {link && (
                      <Link
                        to={link}
                        onClick={() => {
                          if (!notif.isRead) handleMarkAsRead(notif._id);
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition"
                      >
                        View Details →
                      </Link>
                    )}
                    {!notif.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(notif._id)}
                        className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer ml-auto"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200 text-xs">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg border border-slate-200 font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-slate-500">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 rounded-lg border border-slate-200 font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
