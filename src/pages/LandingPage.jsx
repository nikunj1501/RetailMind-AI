import React, { useEffect } from 'react';
import LandingNavbar from '../components/landing/LandingNavbar';
import HeroSection from '../components/landing/HeroSection';
import PlatformOverview from '../components/landing/PlatformOverview';
import AlternatingFeatures from '../components/landing/AlternatingFeatures';
import WorkflowSection from '../components/landing/WorkflowSection';
import FeatureWalkthrough from '../components/landing/FeatureWalkthrough';
import TrustSection from '../components/landing/TrustSection';
import CTASection from '../components/landing/CTASection';
import LandingFooter from '../components/landing/LandingFooter';

export default function LandingPage({ onLaunchApp }) {
  // Update document title and meta description
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'RetailMind AI — Intelligent Supermarket ERP & Supply Chain Platform';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const handleLaunch = (mode = 'login') => {
    if (onLaunchApp) {
      onLaunchApp(mode);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#080808] text-[#101010] dark:text-white font-sans selection:bg-[#101010] selection:text-white dark:selection:bg-white dark:selection:text-black antialiased overflow-x-clip">
      {/* 1. Minimal Sticky Navigation Bar */}
      <LandingNavbar onLaunchApp={handleLaunch} />

      <main>
        {/* 2. Striking Monochromatic Hero Section with Concentric Rings */}
        <HeroSection 
          onLaunchApp={handleLaunch} 
          onExplorePlatform={() => {
            const el = document.getElementById('platform');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }} 
        />

        {/* 3. Platform Overview (6 Monochromatic Feature Cards) */}
        <PlatformOverview />

        {/* 5. Alternating Feature Sections (A, B, C, D, E) */}
        <AlternatingFeatures onLaunchApp={handleLaunch} />

        {/* 6. How RetailMind AI Works (01-05 Sequential Workflow) */}
        <WorkflowSection />

        {/* 7. Problem & Solution Interface Walkthrough */}
        <FeatureWalkthrough onLaunchApp={handleLaunch} />

        {/* 8. Trust, Transparency & Human Oversight (Full-Width Black) */}
        <TrustSection />

        {/* 9. Closing Conversion CTA (High-Impact White Section) */}
        <CTASection onLaunchApp={handleLaunch} />
      </main>

      {/* 10. Minimal Premium Footer */}
      <LandingFooter onLaunchApp={handleLaunch} />
    </div>
  );
}
