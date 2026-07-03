import { useEffect, useRef, useState } from 'react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import { getErrorMessage } from '../api/client';
import type { AppNotification } from '../types/notifications';

type NotificationBellProps = {
  variant?: 'default' | 'admin';
};

export default function NotificationBell({ variant = 'default' }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);

  async function loadNotifications() {
    setLoading(true);
    setError('');
    try {
      const response = await fetchNotifications();
      setNotifications(response.data);
      setUnreadCount(response.meta.unread_count);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
    const interval = window.setInterval(loadNotifications, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      loadNotifications();
    }

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  async function handleMarkRead(notification: AppNotification) {
    if (notification.read_at) {
      return;
    }

    try {
      const updated = await markNotificationRead(notification.id);
      setNotifications((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((current) =>
        current.map((item) => ({ ...item, read_at: item.read_at ?? new Date().toISOString() })),
      );
      setUnreadCount(0);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div
      className={
        variant === 'admin'
          ? 'notification-bell notification-bell--admin'
          : 'notification-bell'
      }
      ref={panelRef}
    >
      <button
        type="button"
        className="notification-bell__trigger"
        onClick={() => setOpen((value) => !value)}
        aria-label="Notifications"
      >
        <span aria-hidden="true">🔔</span>
        {unreadCount > 0 && <span className="notification-bell__badge">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-bell__panel">
          <div className="notification-bell__head">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button type="button" className="link-quiet" onClick={handleMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>

          {error && <p className="notification-bell__error">{error}</p>}
          {loading && notifications.length === 0 ? (
            <p className="notification-bell__empty">Loading…</p>
          ) : notifications.length === 0 ? (
            <p className="notification-bell__empty">No notifications yet.</p>
          ) : (
            <ul className="notification-bell__list">
              {notifications.map((notification) => (
                <li
                  key={notification.id}
                  className={
                    notification.read_at
                      ? 'notification-bell__item'
                      : 'notification-bell__item notification-bell__item--unread'
                  }
                >
                  <button
                    type="button"
                    className="notification-bell__item-btn"
                    onClick={() => handleMarkRead(notification)}
                  >
                    <span className="notification-bell__title">{notification.title}</span>
                    <span className="notification-bell__body">{notification.body}</span>
                    <span className="notification-bell__time">
                      {new Date(notification.created_at).toLocaleString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
