"use client";

import { useEffect, useState } from "react";

import { useFirebaseUser } from "@/providers/firebase-user-provider";

/**
 * Returns the total number of unread messages for the authenticated user.
 * Polls the conversations endpoint to stay in sync with new activity.
 */
export function useUnreadMessages(pollInterval = 10000) {
  const { user } = useFirebaseUser();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let isMounted = true;

    const fetchUnread = async () => {
      try {
        const response = await fetch(`/api/conversations?userId=${user.uid}`);
        if (!response.ok) {
          return;
        }

        const data = await response.json();
        const totalUnread = (data.conversations || []).reduce(
          (sum: number, conversation: { unreadCount?: number }) => sum + (conversation.unreadCount || 0),
          0
        );

        if (isMounted) {
          setUnreadCount(totalUnread);
        }
      } catch (error) {
        console.error("[useUnreadMessages] Failed to fetch unread conversations", error);
      }
    };

    fetchUnread();

    const interval = pollInterval > 0 ? setInterval(fetchUnread, pollInterval) : null;

    return () => {
      isMounted = false;
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [user?.uid, pollInterval]);

  return unreadCount;
}


