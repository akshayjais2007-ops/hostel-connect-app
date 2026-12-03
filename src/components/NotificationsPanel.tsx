import React, { useState, useEffect, useRef } from 'react';
import {
  Bell,
  CheckCheck,
  Wrench,
  AlertOctagon,
  Megaphone,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AppNotification } from '../types';
import {
  subscribeToUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService';

export const NotificationsPanel: React.FC = () => {
  const { currentUser } = useAuth();
  const { isDark } = useTheme();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [latestToast, setLatestToast] = useState<AppNotification | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastSeenCountRef = useRef<number>(0);

  useEffect(() => {
    if (!currentUser) return;

    const unsubscribe = subscribeToUserNotifications(currentUser.uid, (data) => {
      // Check for incoming new unread notifications to trigger floating toast
      const unreadItems = data.filter((n) => !n.read);
      if (unreadItems.length > lastSeenCountRef.current && unreadItems.length > 0) {
        setLatestToast(unreadItems[0]);
        // Auto-dismiss floating toast after 5 seconds
        const timer = setTimeout(() => {
          setLatestToast(null);
        }, 5000);
        return () => clearTimeout(timer);
      }
      lastSeenCountRef.current = unreadItems.length;
      setNotifications(data);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = async () => {
    if (!currentUser) return;
    await markAllNotificationsAsRead(currentUser.uid);
  };

  const getNotificationIcon = (type?: string) => {
    switch (type) {
      case 'sos':
        return <AlertOctagon className="w-4 h-4 text-red-500" />;
      case 'assignment':
      case 'status_change':
      case 'new_complaint':
        return <Wrench className="w-4 h-4 text-[#C08A3E]" />;
      case 'notice':
        return <Megaphone className="w-4 h-4 text-[#C08A3E]" />;
      default:
        return <Wrench className="w-4 h-4 text-[#8B8B92]" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-lg border transition-colors cursor-pointer ${
          isDark
            ? 'bg-[#131316] border-[#232327] text-[#8B8B92] hover:text-[#F5F5F5] hover:border-[#8B8B92]'
            : 'bg-white border-[#E4E4E7] text-[#6B6B72] hover:text-[#111113] hover:border-[#6B6B72]'
        }`}
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C08A3E] text-white font-mono-data font-bold text-[9px] flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Floating Real-time Toast notification */}
      {latestToast && (
        <div
          className={`fixed top-4 right-4 z-50 max-w-sm w-full border rounded-xl p-3.5 shadow-xl flex items-start gap-3 transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
              : 'bg-white border-[#E4E4E7] text-[#111113]'
          }`}
        >
          <div className="p-1.5 rounded-md bg-[#C08A3E]/15 text-[#C08A3E] shrink-0 mt-0.5">
            {getNotificationIcon(latestToast.type)}
          </div>
          <div className="flex-1">
            <h5 className="text-xs font-heading font-semibold">
              {latestToast.title}
            </h5>
            <p className="text-[11px] mt-0.5 text-[#8B8B92] dark:text-[#8B8B92]">
              {latestToast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLatestToast(null)}
            className="text-[#8B8B92] hover:text-[#F5F5F5] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dropdown Drawer */}
      {isOpen && (
        <div
          className={`absolute right-0 mt-2 w-80 sm:w-96 border rounded-xl p-4 shadow-xl z-50 max-h-[460px] flex flex-col transition-colors ${
            isDark
              ? 'bg-[#131316] border-[#232327] text-[#F5F5F5]'
              : 'bg-white border-[#E4E4E7] text-[#111113]'
          }`}
        >
          <div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#232327]' : 'border-[#E4E4E7]'}`}>
            <div className="flex items-center gap-2">
              <span className={`font-heading font-semibold text-sm ${isDark ? 'text-[#F5F5F5]' : 'text-[#111113]'}`}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono-data bg-[#C08A3E] text-white font-bold">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-[11px] text-[#C08A3E] hover:underline font-medium flex items-center gap-1 cursor-pointer transition-colors"
              >
                <CheckCheck className="w-3 h-3" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          <div className={`overflow-y-auto flex-1 divide-y ${isDark ? 'divide-[#232327]' : 'divide-[#E4E4E7]'} py-1`}>
            {notifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8B8B92]">
                No notifications yet.
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => !item.read && markNotificationAsRead(item.id)}
                  className={`py-2.5 px-2 flex items-start gap-2.5 rounded-lg transition-colors cursor-pointer ${
                    !item.read
                      ? isDark
                        ? 'bg-[#0A0A0C]'
                        : 'bg-[#FAFAFA]'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className={`p-1.5 rounded-md border shrink-0 mt-0.5 ${
                    isDark ? 'bg-[#0A0A0C] border-[#232327]' : 'bg-[#FAFAFA] border-[#E4E4E7]'
                  }`}>
                    {getNotificationIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h6 className="text-xs font-semibold truncate">
                        {item.title}
                      </h6>
                      <span className="text-[10px] shrink-0 text-[#8B8B92] font-mono-data">
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] mt-0.5 line-clamp-2 leading-relaxed text-[#8B8B92]">
                      {item.message}
                    </p>
                  </div>
                  {!item.read && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C08A3E] shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
