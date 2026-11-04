import React, { Suspense, lazy, useState, useEffect, type ComponentType } from 'react';
import { TeacherControls } from '../components/TeacherControls';
import { ClassSelection } from '../components/ClassSelection';
import { StudentSection } from '../components/StudentSection';
import { Status } from '../components/Status';
import { AuthPage } from '../components/AuthPage';
import { useStudentData } from '../hooks/useStudentData';
import { useStatus } from '../hooks/useStatus';
import { useAudio } from '../hooks/useAudio';
import { useAuth } from '../contexts/AuthContext';
import { sessionRequiresAuth } from '../config/authSessions';
import type { CurrentClass, MusicQuestion } from '../types';

const ControllerImageSession = lazy(() =>
  import('../components/ControllerImageSession').then((m) => ({ default: m.ControllerImageSession }))
);
const FreesoundSession = lazy(() =>
  import('../components/FreesoundSession').then((m) => ({ default: m.FreesoundSession }))
);
const SoundMatchingSession = lazy(() =>
  import('../components/SoundMatchingSession').then((m) => ({ default: m.SoundMatchingSession }))
);
const HowAreYouFeelingSession = lazy(() =>
  import('../components/HowAreYouFeelingSession').then((m) => ({ default: m.HowAreYouFeelingSession }))
);
const HandGestureSession = lazy(() =>
  import('../components/HandGestureSession').then((m) => ({ default: m.HandGestureSession }))
);
const ColourTrackerSession = lazy(() =>
  import('../components/ColourTrackerSession').then((m) => ({ default: m.ColourTrackerSession }))
);
const MiniGamesSession = lazy(() =>
  import('../components/MiniGamesSession').then((m) => ({ default: m.MiniGamesSession }))
);
const TestSpaceSession = lazy(() =>
  import('../components/TestSpaceSession').then((m) => ({ default: m.TestSpaceSession }))
);
const DroneBeatSession = lazy(() =>
  import('../components/DroneBeatSession').then((m) => ({ default: m.DroneBeatSession }))
);
const NatureBingoSession = lazy(() =>
  import('../components/NatureBingoSession').then((m) => ({ default: m.NatureBingoSession }))
);
const CreativeActivitySession = lazy(() =>
  import('../components/CreativeActivitySession').then((m) => ({ default: m.CreativeActivitySession }))
);

// Dev-only sessions: dynamic imports live inside this branch so production builds drop them.
const DevSessions = import.meta.env.DEV
  ? {
      CreativitySession: lazy(() =>
        import('../components/CreativitySession').then((m) => ({ default: m.CreativitySession }))
      ),
      ClassPlanningSession: lazy(() =>
        import('../components/ClassPlanningSession').then((m) => ({ default: m.ClassPlanningSession }))
      ),
      NowNextSession: lazy(() =>
        import('../components/NowNextSession').then((m) => ({ default: m.NowNextSession }))
      ),
      MusicWhoAreYouSession: lazy(() =>
        import('../components/MusicWhoAreYouSession').then((m) => ({
          default: m.MusicWhoAreYouSession
        }))
      ),
      InstrumentLibrarySession: lazy(() =>
        import('../components/InstrumentLibrarySession').then((m) => ({
          default: m.InstrumentLibrarySession
        }))
      ),
      TeachingAssistantTasksSession: lazy(() =>
        import('../components/TeachingAssistantTasksSession').then((m) => ({
          default: m.TeachingAssistantTasksSession
        }))
      ),
      DocumentaryPlanningSession: lazy(() =>
        import('../components/DocumentaryPlanningSession').then((m) => ({
          default: m.DocumentaryPlanningSession
        }))
      ),
      AutoScrollSession: lazy(() =>
        import('../components/AutoScrollSession').then((m) => ({ default: m.AutoScrollSession }))
      )
    }
  : null;

// Sessions that require a class to be selected
const SESSIONS_REQUIRING_CLASS = [
  'Sound Matching Session',
  'Creative Activity',
  ...(import.meta.env.DEV
    ? ([
        'Music Who Are You?',
        'My Creativity',
        'Class Planning Session',
        'Now & Next'
      ] as const)
    : [])
];

const SessionLoadingFallback = () => (
  <div className="auth-loading">
    <div className="spinner" />
    <p>Loading session…</p>
  </div>
);

/**
 * Main teacher interface for managing classes and sessions
 */
export const TeacherInterface: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const { studentData, addStudent, clearAllData } = useStudentData();
  const { status, showSuccess, hideStatus } = useStatus();
  useAudio();

  const [currentClass, setCurrentClass] = useState<CurrentClass | null>(null);
  const [currentSession, setCurrentSession] = useState<string | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<MusicQuestion[]>([]);
  const [isClassSelectionVisible, setIsClassSelectionVisible] = useState(true);
  const [pendingAuthSession, setPendingAuthSession] = useState<string | null>(null);
  const [showSignIn, setShowSignIn] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadQuestions = async () => {
      if (!currentClass || !currentSession || !SESSIONS_REQUIRING_CLASS.includes(currentSession)) {
        if (currentSession && !SESSIONS_REQUIRING_CLASS.includes(currentSession)) {
          setSessionQuestions([]);
        }
        return;
      }

      // Question bank is only needed for Music Who Are You? (dev-only).
      if (!import.meta.env.DEV || currentSession !== 'Music Who Are You?') {
        setSessionQuestions([]);
        return;
      }

      const { musicQuestionsData } = await import('../data/musicQuestions');
      if (cancelled) return;

      const questions = musicQuestionsData.filter(
        (q) =>
          q.session_type === currentSession && q.class_level === currentClass.soiMedian
      );
      questions.sort((a, b) => parseInt(a.question_number) - parseInt(b.question_number));
      setSessionQuestions(questions);

      showSuccess(
        `Music Who Are You? session for class "${currentClass.name}" (SoI Level: ${currentClass.soiMedian}) loaded successfully!`
      );
      setTimeout(() => {
        hideStatus();
      }, 3000);
    };

    void loadQuestions();
    return () => {
      cancelled = true;
    };
  }, [currentClass, currentSession, showSuccess, hideStatus]);

  useEffect(() => {
    if (!user || !pendingAuthSession) return;
    setCurrentSession(pendingAuthSession);
    if (!SESSIONS_REQUIRING_CLASS.includes(pendingAuthSession)) {
      setCurrentClass(null);
    }
    setPendingAuthSession(null);
    setShowSignIn(false);
  }, [user, pendingAuthSession]);

  const handleClassSelect = (selectedClass: CurrentClass) => {
    setCurrentClass(selectedClass);
  };

  const handleSessionSelect = (session: string) => {
    if (sessionRequiresAuth(session) && !user) {
      setPendingAuthSession(session);
      setShowSignIn(true);
      return;
    }

    setCurrentSession(session);
    // Clear class selection if switching to a session that doesn't require a class
    if (session && !SESSIONS_REQUIRING_CLASS.includes(session)) {
      setCurrentClass(null);
    }
  };

  const handleCancelSignIn = () => {
    setPendingAuthSession(null);
    setShowSignIn(false);
  };

  const handleSaveStudent = (studentData: any) => {
    addStudent(studentData);
    showSuccess(`Preferences for ${studentData.name} saved successfully!`);
    
    setTimeout(() => {
      hideStatus();
    }, 2000);
  };

  const handleClearAllData = () => {
    clearAllData();
    showSuccess('All data cleared successfully!');
    setTimeout(() => hideStatus(), 2000);
  };

  const handleToggleClassSelection = () => {
    setIsClassSelectionVisible(!isClassSelectionVisible);
  };

  const handleBackToSessions = () => {
    setCurrentSession(null);
    setSessionQuestions([]);
    // Note: We don't clear currentClass here as the user might want to keep it selected
    // The ClassSelection component will handle clearing it when switching sessions
  };

  const withSessionShell = (session: React.ReactNode) => (
    <div className="container">
      <Suspense fallback={<SessionLoadingFallback />}>{session}</Suspense>
      <Status message={status.message} type={status.type} />
    </div>
  );

  if (showSignIn && !user) {
    if (authLoading) {
      return <SessionLoadingFallback />;
    }
    return (
      <AuthPage
        reason={
          pendingAuthSession
            ? `Sign in to open “${pendingAuthSession}” — it needs your class or cloud data.`
            : 'Sign in to manage classes and cloud-saved teacher data.'
        }
        onCancel={handleCancelSignIn}
      />
    );
  }

  // Render Controller Image Play if selected
  if (currentSession === 'Controller Image Play') {
    return withSessionShell(<ControllerImageSession onBack={handleBackToSessions} />);
  }

  // Render Freesound Session if selected
  if (currentSession === 'Freesound Session') {
    return withSessionShell(<FreesoundSession onBack={handleBackToSessions} />);
  }

  // Render Sound Matching Session if selected
  if (currentSession === 'Sound Matching Session') {
    return withSessionShell(
      <SoundMatchingSession onBack={handleBackToSessions} currentClass={currentClass} />
    );
  }

  // Render How Are You Feeling if selected
  if (currentSession === 'How Are You Feeling') {
    return withSessionShell(<HowAreYouFeelingSession onBack={handleBackToSessions} />);
  }

  // Render Gesture Session if selected
  if (currentSession === 'Gesture Session') {
    return withSessionShell(<HandGestureSession onBack={handleBackToSessions} />);
  }

  // Render Colour Tracker Session if selected
  if (currentSession === 'Colour Tracker Session') {
    return withSessionShell(<ColourTrackerSession onBack={handleBackToSessions} />);
  }

  // Render Mini Games if selected
  if (currentSession === 'Mini Games') {
    return withSessionShell(<MiniGamesSession onBack={handleBackToSessions} />);
  }

  if (currentSession === 'Test Space') {
    return withSessionShell(<TestSpaceSession onBack={handleBackToSessions} />);
  }

  // Render Drone & Beat if selected
  if (currentSession === 'Drone & Beat') {
    return withSessionShell(<DroneBeatSession onBack={handleBackToSessions} />);
  }

  if (currentSession === 'Nature Bingo') {
    return withSessionShell(<NatureBingoSession onBack={handleBackToSessions} />);
  }

  if (currentSession === 'Creative Activity') {
    return withSessionShell(
      <CreativeActivitySession onBack={handleBackToSessions} currentClass={currentClass} />
    );
  }

  if (import.meta.env.DEV && DevSessions) {
    if (currentSession === 'My Creativity') {
      const Session = DevSessions.CreativitySession as ComponentType<{
        onBack: () => void;
        currentClass: CurrentClass | null;
      }>;
      return withSessionShell(
        <Session onBack={handleBackToSessions} currentClass={currentClass} />
      );
    }

    if (currentSession === 'Class Planning Session') {
      const Session = DevSessions.ClassPlanningSession as ComponentType<{
        onBack: () => void;
        currentClass: CurrentClass | null;
      }>;
      return withSessionShell(
        <Session onBack={handleBackToSessions} currentClass={currentClass} />
      );
    }

    if (currentSession === 'Now & Next') {
      const Session = DevSessions.NowNextSession as ComponentType<{
        onBack: () => void;
        currentClass: CurrentClass | null;
      }>;
      return withSessionShell(
        <Session onBack={handleBackToSessions} currentClass={currentClass} />
      );
    }

    if (currentSession === 'Music Who Are You?') {
      const Session = DevSessions.MusicWhoAreYouSession as ComponentType<{
        onBack: () => void;
        currentClass: CurrentClass | null;
        sessionQuestions: MusicQuestion[];
        onSaveStudent: (studentData: any) => void;
      }>;
      return withSessionShell(
        <Session
          onBack={handleBackToSessions}
          currentClass={currentClass}
          sessionQuestions={sessionQuestions}
          onSaveStudent={handleSaveStudent}
        />
      );
    }

    if (currentSession === 'Instrument Library') {
      const Session = DevSessions.InstrumentLibrarySession as ComponentType<{
        onBack: () => void;
      }>;
      return withSessionShell(<Session onBack={handleBackToSessions} />);
    }

    if (currentSession === 'Teaching Assistant Tasks') {
      const Session = DevSessions.TeachingAssistantTasksSession as ComponentType<{
        onBack: () => void;
        currentClass: CurrentClass | null;
      }>;
      return withSessionShell(
        <Session onBack={handleBackToSessions} currentClass={currentClass} />
      );
    }

    if (currentSession === 'Documentary Planning') {
      const Session = DevSessions.DocumentaryPlanningSession as ComponentType<{
        onBack: () => void;
      }>;
      return withSessionShell(<Session onBack={handleBackToSessions} />);
    }

    if (currentSession === 'Auto Scroll') {
      const Session = DevSessions.AutoScrollSession as ComponentType<{
        onBack: () => void;
      }>;
      return withSessionShell(<Session onBack={handleBackToSessions} />);
    }
  }

  return (
    <div className="container">
      <TeacherControls
        studentData={studentData}
        sessionQuestions={sessionQuestions}
        onClearAllData={handleClearAllData}
        onToggleClassSelection={handleToggleClassSelection}
        isClassSelectionVisible={isClassSelectionVisible}
        onRequestSignIn={() => {
          setPendingAuthSession(null);
          setShowSignIn(true);
        }}
      />

      {isClassSelectionVisible && (
        <ClassSelection
          onClassSelect={handleClassSelect}
          onSessionSelect={handleSessionSelect}
        />
      )}

      <StudentSection
        currentClass={currentClass}
        currentSession={currentSession}
        sessionQuestions={sessionQuestions}
        onSaveStudent={handleSaveStudent}
      />
      
      <Status message={status.message} type={status.type} />
      <div className="visual-feedback" id="visualFeedback">🎵</div>
    </div>
  );
};
