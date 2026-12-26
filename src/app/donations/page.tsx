import { Suspense } from 'react';
import { CampusDonationsClient } from '@/components/donations/CampusDonationsClient';

export default function DonationsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-56 rounded-3xl shimmer-placeholder" />
          ))}
        </div>
      }
    >
      <CampusDonationsClient />
    </Suspense>
  );
}
