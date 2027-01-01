import type { Metadata } from 'next';
import { SuperAdminDashboardClient } from '@/components/admin/SuperAdminDashboardClient';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <SuperAdminDashboardClient />;
}
