import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';
import AdminDashboard from './AdminDashboard';
import AdminLogin from './AdminLogin';

/** Loaded only when the owner opens it, so visitors never download the admin code. */
export default function AdminPanel({ isDarkMode, onClose }: { isDarkMode: boolean; onClose: () => void }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) return null;
  if (!user) return <AdminLogin onClose={onClose} isDarkMode={isDarkMode} />;
  return <AdminDashboard isDarkMode={isDarkMode} />;
}
