'use client';

import { useEffect, useState } from 'react';
import { useFirebase, useUser } from '@/firebase';
import { ref, onValue, off } from 'firebase/database';

export function ThemeWrapper({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const { db } = useFirebase();
  const [themeSettings, setThemeSettings] = useState<any>(null);

  useEffect(() => {
    if (!user || !db) return;

    const settingsRef = ref(db, `settings/${user.uid}`);
    const unsubscribe = onValue(settingsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setThemeSettings(data);
        // Apply theme to body
        if (data.theme) {
          document.body.setAttribute('data-theme', data.theme);
        }
        if (data.darkMode === false) {
          document.documentElement.classList.remove('dark');
          document.documentElement.classList.add('light');
        } else {
          document.documentElement.classList.remove('light');
          document.documentElement.classList.add('dark');
        }
      }
    });

    return () => off(settingsRef);
  }, [user, db]);

  return <>{children}</>;
}