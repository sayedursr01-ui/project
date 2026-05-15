
"use client"

import { useEffect } from 'react';
import { ref, onValue, set, onDisconnect, serverTimestamp } from 'firebase/database';
import { useFirebase, useUser } from '@/firebase';

export function usePresence() {
  const { db } = useFirebase();
  const { user } = useUser();

  useEffect(() => {
    if (!user || !db) return;

    // References for presence tracking
    const userStatusRef = ref(db, `users/${user.uid}/onlineStatus`);
    const lastSeenRef = ref(db, `users/${user.uid}/lastSeen`);
    const presenceRef = ref(db, `presence/${user.uid}`);
    const connectedRef = ref(db, '.info/connected');

    const unsubscribe = onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        // We are connected (or reconnected)!
        // Set up onDisconnect behavior
        onDisconnect(userStatusRef).set('offline');
        onDisconnect(lastSeenRef).set(serverTimestamp());
        onDisconnect(presenceRef).set({
          status: 'offline',
          lastSeen: serverTimestamp()
        });

        // Mark as online now
        set(userStatusRef, 'online');
        set(presenceRef, {
          status: 'online',
          lastSeen: serverTimestamp()
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [user, db]);
}
