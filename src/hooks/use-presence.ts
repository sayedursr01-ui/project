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

    const unsubscribeConnected = onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        // We are connected (or reconnected)!
        // Set up onDisconnect behavior
        const onDisconnectRef = onDisconnect(userStatusRef);
        onDisconnectRef.set('offline');
        
        const onDisconnectLastSeen = onDisconnect(lastSeenRef);
        onDisconnectLastSeen.set(serverTimestamp());
        
        const onDisconnectPresence = onDisconnect(presenceRef);
        onDisconnectPresence.set({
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

    // Handle browser visibility to optimize resources
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        set(userStatusRef, 'online');
      } else {
        // Keep status as online but update presence data optionally
        // set(userStatusRef, 'away'); // Can add away state if needed
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      unsubscribeConnected();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, db]);
}
