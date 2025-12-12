import React, { useState, useEffect } from 'react';
import { AppView, UserProfile, SessionData } from './types';
import { getProfile, getSessions, saveSession } from './services/storageService';
import { getCurrentUser, signOut } from './services/authService';
import Auth from './components/Auth';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import SessionSetup from './components/SessionSetup';
import InterviewSession from './components/InterviewSession';
import { Loader2, Moon, Sun, Mic } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.LOADING);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessions, setSessions] = useState<SessionData[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  
  // Session Setup State
  const [currentRole, setCurrentRole] = useState('');
  const [currentCompany, setCurrentCompany] = useState('');
  const [currentJD, setCurrentJD] = useState('');

  // Handle Dark Mode Side Effects
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Initial Load / Auth Check
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = () => {
    const user = getCurrentUser();
    if (!user) {
      setView(AppView.AUTH);
      return;
    }

    // User is logged in, load data
    const loadedProfile = getProfile();
    const loadedSessions = getSessions();
    setSessions(loadedSessions);

    if (loadedProfile) {
      setProfile(loadedProfile);
      setView(AppView.DASHBOARD);
    } else {
      setView(AppView.ONBOARDING);
    }
  };

  const handleAuthSuccess = () => {
    checkAuth();
  };

  const handleLogout = () => {
    signOut();
    setProfile(null);
    setSessions([]);
    setView(AppView.AUTH);
  };

  const handleOnboardingComplete = (newProfile: UserProfile) => {
    setProfile(newProfile);
    setView(AppView.DASHBOARD);
  };

  const handleStartSetup = () => {
    setView(AppView.SETUP);
  };

  const handleStartInterview = (role: string, company: string, jd: string) => {
    setCurrentRole(role);
    setCurrentCompany(company);
    setCurrentJD(jd);
    setView(AppView.INTERVIEW);
  };

  const handleFinishInterview = (history: any[]) => {
    if (history.length === 0) {
        setView(AppView.DASHBOARD);
        return;
    }

    const newSession: SessionData = {
      id: crypto.randomUUID(),
      username: getCurrentUser() || '',
      timestamp: Date.now(),
      role: currentRole,
      company: currentCompany,
      jobDescription: currentJD,
      interactions: history
    };

    saveSession(newSession);
    // Refresh sessions
    setSessions(getSessions());
    setView(AppView.DASHBOARD);
  };

  const handleUpdateResume = () => {
    setView(AppView.ONBOARDING);
  };

  // Render view
  const renderView = () => {
    switch (view) {
      case AppView.LOADING:
        return (
          <div className="h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950">
            <Loader2 className="w-10 h-10 text-teal-600 dark:text-teal-400 animate-spin" />
          </div>
        );
      case AppView.AUTH:
        return <Auth onAuthSuccess={handleAuthSuccess} />;
      case AppView.ONBOARDING:
        return (
          <Onboarding 
            onComplete={handleOnboardingComplete} 
            initialName={profile?.name} 
          />
        );
      case AppView.DASHBOARD:
        return profile ? (
          <Dashboard 
            profile={profile} 
            sessions={sessions} 
            onNewSession={handleStartSetup} 
            onUpdateResume={handleUpdateResume}
            onLogout={handleLogout}
          />
        ) : null;
      case AppView.SETUP:
        return (
          <SessionSetup 
            onStart={handleStartInterview} 
            onCancel={() => setView(AppView.DASHBOARD)} 
          />
        );
      case AppView.INTERVIEW:
        return profile ? (
          <InterviewSession
            profile={profile}
            role={currentRole}
            company={currentCompany}
            jd={currentJD}
            onFinish={handleFinishInterview}
          />
        ) : null;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-200">
      {/* Navbar - Only show if not on Auth page */}
      {view !== AppView.AUTH && (
        <nav className="bg-white dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-50 transition-colors duration-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center text-white font-bold text-lg shadow-sm">
              <Mic className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-zinc-900 dark:text-white">TalkTok</span>
          </div>
          
          <div className="flex items-center gap-4">
            {profile && (
              <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400 hidden sm:block">
                {profile.name}
              </div>
            )}
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              aria-label="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </nav>
      )}
      
      <main>
        {renderView()}
      </main>
    </div>
  );
};

export default App;
