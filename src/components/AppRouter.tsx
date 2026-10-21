import React, { Suspense, lazy } from 'react';
import { isStudentMode, parseRouteParams } from '../utils/routing';

const TeacherInterface = lazy(() =>
  import('../pages/TeacherInterface').then((m) => ({ default: m.TeacherInterface }))
);
const StudentJoinPage = lazy(() =>
  import('../pages/StudentJoinPage').then((m) => ({ default: m.StudentJoinPage }))
);
const StudentFeelingSession = lazy(() =>
  import('./StudentFeelingSession').then((m) => ({ default: m.StudentFeelingSession }))
);
const TeachingAssistantTasksStudent = import.meta.env.DEV
  ? lazy(() =>
      import('./TeachingAssistantTasksStudent').then((m) => ({
        default: m.TeachingAssistantTasksStudent
      }))
    )
  : null;

const RouteLoadingFallback = () => (
  <div className="auth-loading">
    <div className="spinner" />
    <p>Loading…</p>
  </div>
);

export const AppRouter: React.FC = () => {
  if (isStudentMode()) {
    const { mode } = parseRouteParams();
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        {mode === 'feeling' ? (
          <StudentFeelingSession />
        ) : mode === 'taTasks' && TeachingAssistantTasksStudent ? (
          <TeachingAssistantTasksStudent />
        ) : (
          <StudentJoinPage />
        )}
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <TeacherInterface />
    </Suspense>
  );
};
