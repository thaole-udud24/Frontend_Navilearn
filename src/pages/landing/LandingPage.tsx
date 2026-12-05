import { useState } from 'react';
import { EDITORIAL_STYLES } from './landingStyles';
import { LandingHeader } from './components/LandingHeader';
import { HeroSection } from './components/HeroSection';
import { QuickStartSection } from './components/QuickStartSection';
import { ProblemSection } from './components/ProblemSection';
import { EcosystemSection } from './components/EcosystemSection';
import { JourneySection } from './components/JourneySection';
import { LearningExperienceSection } from './components/LearningExperienceSection';
import { MasterySection } from './components/MasterySection';
import { FinalCTASection } from './components/FinalCTASection';
import { LandingFooter } from './components/LandingFooter';
import { SectionSeam } from './components/MotionPrimitives';

// ============================================================================
// MAIN LANDING PAGE EXPORT — composes each section component
// ============================================================================

export default function App() {
  const [ecosystemBranch, setEcosystemBranch] = useState('goals');

  const handleJumpToEcosystem = (branchId: string) => {
    setEcosystemBranch(branchId);
    const el = document.getElementById('ecosystem');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="tw-scope nl-editorial min-h-screen selection:bg-[#eaf2ff] selection:text-[#172b4d] dark:selection:bg-[#1c2b4a] dark:selection:text-[#f1f5fc]">
      <style>{EDITORIAL_STYLES}</style>

      <LandingHeader />

      <main className="overflow-x-hidden">
        <HeroSection onJumpToEcosystem={handleJumpToEcosystem} />
        <ProblemSection />
        <SectionSeam from="deep" to="grid" variant="dual-stagger" />
        <EcosystemSection externalBranchId={ecosystemBranch} />
        <SectionSeam from="grid" to="deep" variant="right-tab" />
        <JourneySection />
        <SectionSeam from="deep" to="grid" variant="triple-wave" />
        <LearningExperienceSection />
        <SectionSeam from="grid" to="deep" variant="soft-dip" />
        <MasterySection />
        <SectionSeam from="deep" to="elevated" variant="left-tab" />
        <FinalCTASection />
        <SectionSeam from="elevated" to="deep" variant="right-tab" />
        <QuickStartSection />
        <SectionSeam from="deep" to="footer" variant="left-tab" />
      </main>

      <LandingFooter />
    </div>
  );
}
