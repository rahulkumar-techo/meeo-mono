'use client';

import React, { Suspense } from 'react';
import { usePathname } from 'next/navigation';
import { MeeoHeader } from '../meeo/MeeoHeader';
import { PageHeader } from './PageHeader';

const HeaderContent: React.FC = () => {
  const pathname = usePathname();

  // Show full navHeader only on the Home page; other pages use their own compact PageHeader
  if (pathname === '/') {
    return <MeeoHeader />;
  }

  return <PageHeader />;
};

export const Header: React.FC = () => {
  return (
    <Suspense fallback={<div className="h-16 w-full bg-[#FAF8F5] border-b border-[#E8E2DA]" />}>
      <HeaderContent />
    </Suspense>
  );
};
