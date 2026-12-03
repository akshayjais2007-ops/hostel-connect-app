import { useState, useEffect } from 'react';
import { subscribeToNotices, getReadNoticeIds } from '../services/complaintService';
import { useAuth } from '../context/AuthContext';

export function useUnreadNotices() {
  const { currentUser } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);

  useEffect(() => {
    const unsub = subscribeToNotices((items) => {
      const readSet = new Set(getReadNoticeIds(currentUser?.uid));
      const count = items.filter((item) => !readSet.has(item.id)).length;
      setUnreadCount(count);
    });

    return () => unsub();
  }, [currentUser?.uid]);

  return { unreadCount };
}
