import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck, CheckCircle2 } from 'lucide-react';
import AppShell from '../components/AppShell';
import { EmptyState, ErrorAlert, LoadingSpinner, StatusBadge } from '../components/UIPrimitives';
import { apiRequest } from '../api/client';

function emitNotificationSync(unreadCount) {
  window.dispatchEvent(new CustomEvent('hireready:notifications-updated', { detail: { unreadCount } }));
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setError('');
      const res = await apiRequest('/api/portal/notifications');
      setNotifications(res.notifications || []);
      setUnreadCount(res.unread_count || 0);
      emitNotificationSync(res.unread_count || 0);
    } catch (err) {
      setError(err.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest('/api/portal/notifications')
      .then((res) => {
        if (!active) return;
        setNotifications(res.notifications || []);
        setUnreadCount(res.unread_count || 0);
        emitNotificationSync(res.unread_count || 0);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load notifications.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleMarkRead = async (id) => {
    try {
      const res = await apiRequest(`/api/portal/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications(res.notifications || []);
      setUnreadCount(res.unread_count || 0);
      emitNotificationSync(res.unread_count || 0);
    } catch (err) {
      setError(err.message || 'Could not update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await apiRequest('/api/portal/notifications/read-all', { method: 'POST' });
      setNotifications(res.notifications || []);
      setUnreadCount(0);
      emitNotificationSync(0);
    } catch (err) {
      setError(err.message || 'Could not mark notifications as read.');
    }
  };

  const displayed = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <AppShell
      title="Notifications"
      breadcrumb="Notifications"
      subtitle="Stay updated on preparation recommendations, milestone alerts, and interview reminders"
    >
      <div className="space-y-6">
        <ErrorAlert message={error} onRetry={loadNotifications} />

        <div className="navy-card rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                filter === 'unread' ? 'bg-violet-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          )}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading notifications..." />
        ) : displayed.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'All caught up!' : 'No notifications'}
            description={
              filter === 'unread'
                ? 'You have zero unread notifications right now.'
                : 'New updates about your tests and interviews will appear here.'
            }
          />
        ) : (
          <div className="space-y-3">
            {displayed.map((n) => (
              <div
                key={n.id}
                className={`navy-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !n.read ? 'border-violet-400/45' : 'opacity-85'
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{n.title}</h3>
                    {!n.read && <StatusBadge label="New" variant="cyan" />}
                    <StatusBadge label={n.category || 'system'} variant="slate" />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{n.message}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {n.action_route && (
                    <Link
                      to={n.action_route}
                      className="inline-flex items-center gap-1 rounded-xl border border-blue-500/35 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-blue-500/20"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-400/50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
