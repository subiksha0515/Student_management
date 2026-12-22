import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '@/src/components/common/BrandMark';

export const ADMIN_ILLUSTRATION_URL = '/src/assets/images/academic_admin_navy_1797845528092.jpg';
export const STUDENT_ILLUSTRATION_URL = '/src/assets/images/academic_student_navy_1797845528239.jpg';

interface AuthLayoutProps {
  illustrationSrc: string;
  illustrationAlt: string;
  panelTitle: string;
  panelDescription: string;
  title: string;
  subtitle: string;
  portalSwitch?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  illustrationSrc,
  illustrationAlt,
  panelTitle,
  panelDescription,
  title,
  subtitle,
  portalSwitch,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left deep navy branding and academic illustration panel */}
      <aside className="hidden lg:flex lg:col-span-6 flex-col justify-between bg-[#0F2544] text-white p-10 xl:p-14">
        <Link to="/student/login" className="inline-flex w-fit rounded-md focus-visible:ring-white/80 focus-visible:ring-offset-[#0F2544]">
          <BrandMark tone="light" />
        </Link>

        <div className="my-8 flex flex-col items-center justify-center flex-1">
          <div className="w-full max-w-[380px] aspect-[3/4] flex items-center justify-center">
            <img
              src={illustrationSrc}
              alt={illustrationAlt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain select-none"
            />
          </div>
        </div>

        <div className="space-y-2.5 max-w-md">
          <h2 className="font-display text-2xl font-semibold tracking-tight leading-snug text-white text-balance">
            {panelTitle}
          </h2>
          <p className="text-sm text-[#cbd5e1] leading-relaxed">
            {panelDescription}
          </p>
        </div>
      </aside>

      {/* Right clean white form column */}
      <div className="lg:col-span-6 flex flex-col min-h-screen bg-white">
        {/* Compact navy mobile branding bar */}
        <div className="flex lg:hidden items-center justify-between bg-[#0F2544] px-5 py-4 text-white">
          <Link to="/student/login" className="inline-flex rounded-md">
            <BrandMark tone="light" />
          </Link>
          <span className="text-xs text-[#cbd5e1]">Fall 2026</span>
        </div>

        {/* Optional desktop top row */}
        <div className="hidden lg:flex items-center justify-end px-10 pt-8">
          <span className="text-xs text-muted-foreground">Meridian Academic Portal</span>
        </div>

        {/* Main centered form container */}
        <main className="flex flex-1 flex-col justify-center px-5 py-8 sm:px-10 lg:px-14">
          <div className="mx-auto w-full max-w-[400px] space-y-6">
            {portalSwitch}

            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[#0F2544]">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {subtitle}
              </p>
            </div>

            {children}

            {footer && (
              <div className="pt-1 text-center text-sm text-muted-foreground">
                {footer}
              </div>
            )}
          </div>
        </main>

        {/* Quiet footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4 sm:px-10 lg:px-14 text-xs text-muted-foreground">
          <span>Meridian Assessment Management</span>
          <span>Simulated client-side auth</span>
        </footer>
      </div>
    </div>
  );
}
