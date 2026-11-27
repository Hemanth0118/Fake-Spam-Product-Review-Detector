import React, { useCallback, useEffect, useState } from 'react';
import { apiClient, DashboardPayload, SavedReviewRecord } from './services/apiClient';
import { Sidebar, NavSection } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ReviewDetectorPage } from './pages/ReviewDetectorPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { HistoryPage } from './pages/HistoryPage';

export function AppShell() {
  const [showLanding, setShowLanding] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [activeRecord, setActiveRecord] = useState<SavedReviewRecord | null>(null);
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const payload = await apiClient.getDashboard();
      setDashboardData(payload);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : 'Failed to load dashboard.');
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!showLanding) {
      loadDashboard();
    }
  }, [showLanding, loadDashboard]);

  const handleAnalysisComplete = (saved: SavedReviewRecord) => {
    setActiveRecord(saved);
    setHistoryRefreshToken((t) => t + 1);
    loadDashboard();
  };

  const handleDataChanged = () => {
    setHistoryRefreshToken((t) => t + 1);
    loadDashboard();
  };

  const navigateToSection = (section: NavSection) => {
    setShowLanding(false);
    setActiveSection(section);
  };

  if (showLanding) {
    return (
      <LandingPage
        onGetStarted={() => navigateToSection('dashboard')}
        onNavigateSection={navigateToSection}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F3] text-[#242424] flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => setActiveSection(sec)}
        onReturnLanding={() => setShowLanding(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAnalyze={() => setActiveSection('detector')}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1280px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardPage
              data={dashboardData}
              loading={dashboardLoading}
              error={dashboardError}
              onRefresh={loadDashboard}
              onNavigateToDetector={() => setActiveSection('detector')}
              onOpenSavedReview={(record) => {
                setActiveRecord(record);
                setActiveSection('analysis');
              }}
            />
          )}

          {activeSection === 'detector' && (
            <ReviewDetectorPage
              activeResult={activeRecord}
              onAnalysisComplete={handleAnalysisComplete}
              onOpenNlpAnalysis={() => setActiveSection('analysis')}
            />
          )}

          {activeSection === 'analysis' && (
            <AnalysisPage
              record={activeRecord}
              onGoToDetector={() => setActiveSection('detector')}
            />
          )}

          {activeSection === 'history' && (
            <HistoryPage
              refreshToken={historyRefreshToken}
              onOpenSavedResult={(record) => {
                setActiveRecord(record);
                setActiveSection('detector');
              }}
              onOpenSavedAnalysis={(record) => {
                setActiveRecord(record);
                setActiveSection('analysis');
              }}
              onDataChanged={handleDataChanged}
              onGoToDetector={() => setActiveSection('detector')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
