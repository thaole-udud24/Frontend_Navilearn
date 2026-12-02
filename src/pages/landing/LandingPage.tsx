import { useState } from 'react';
import { EDITORIAL_STYLES } from './landingStyles';
import { LandingHeader } from './components/LandingHeader';
import { HeroSection } from './components/HeroSection';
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
    <div className="tw-scope nl-editorial min-h-screen selection:bg-[#eaf2ff] selection:text-[#172b4d]">
      <style>{EDITORIAL_STYLES}</style>

      <LandingHeader />

      <main className="overflow-x-hidden">
        <HeroSection onJumpToEcosystem={handleJumpToEcosystem} />
        <ProblemSection />
        <SectionSeam from="white" to="grid" />
        <EcosystemSection externalBranchId={ecosystemBranch} />
        <SectionSeam from="grid" to="white" />
        <JourneySection />
        <SectionSeam from="white" to="grid" />
        <LearningExperienceSection />
        <SectionSeam from="grid" to="white" />
        <MasterySection />
        <SectionSeam from="white" to="grid" />
        <FinalCTASection />
      </main>

      <LandingFooter />
    </div>
  );
}
