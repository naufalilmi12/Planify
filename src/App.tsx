import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from '@/src/components/feedback/ErrorBoundary';
import { ToastContainer } from '@/src/components/feedback/ToastContainer';
import { OfflineIndicator } from '@/src/components/feedback/OfflineIndicator';
import { NotificationOrchestrator } from '@/src/components/notifications/NotificationOrchestrator';
import { ProtectedRoute } from '@/src/components/auth/ProtectedRoute';
import { AuthProvider } from '@/src/contexts/AuthContext';
import { ToastProvider } from '@/src/contexts/ToastContext';
import { WorkspaceDataProvider } from '@/src/contexts/WorkspaceDataContext';
import { SplashPage } from '@/src/pages/SplashPage';
import { OnboardingPage } from '@/src/pages/OnboardingPage';
import { LoginPage } from '@/src/pages/LoginPage';
import { RegisterPage } from '@/src/pages/RegisterPage';
import { ForgotPasswordPage } from '@/src/pages/ForgotPasswordPage';
import { EmailVerificationPage } from '@/src/pages/EmailVerificationPage';
import { ProfileSetupPage } from '@/src/pages/ProfileSetupPage';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { SettingsProfilePage } from '@/src/pages/SettingsProfilePage';
import { PlannerTasksPage } from '@/src/pages/planner/PlannerTasksPage';
import { PlannerCalendarPage } from '@/src/pages/planner/PlannerCalendarPage';
import { PlannerSchedulePage } from '@/src/pages/planner/PlannerSchedulePage';
import { PlannerRemindersPage } from '@/src/pages/planner/PlannerRemindersPage';
import { HabitTrackerPage } from '@/src/pages/growth/HabitTrackerPage';
import { HabitDetailPage } from '@/src/pages/growth/HabitDetailPage';
import { GoalsPage } from '@/src/pages/growth/GoalsPage';
import { GoalDetailPage } from '@/src/pages/growth/GoalDetailPage';
import { JournalPage } from '@/src/pages/growth/JournalPage';
import { WorkoutPlannerPage } from '@/src/pages/health/WorkoutPlannerPage';
import { ActivityTrackerPage } from '@/src/pages/health/ActivityTrackerPage';
import { SleepTrackerPage } from '@/src/pages/health/SleepTrackerPage';
import { NotesPage } from '@/src/pages/organization/NotesPage';
import { NoteDetailPage } from '@/src/pages/organization/NoteDetailPage';
import { CollectionsPage } from '@/src/pages/organization/CollectionsPage';
import { CollectionDetailPage } from '@/src/pages/organization/CollectionDetailPage';
import { ChecklistsPage } from '@/src/pages/organization/ChecklistsPage';
import { InsightsDashboardPage } from '@/src/pages/insights/InsightsDashboardPage';
import { WeeklyReviewPage } from '@/src/pages/insights/WeeklyReviewPage';
import { MonthlyReviewPage } from '@/src/pages/insights/MonthlyReviewPage';

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <AuthProvider>
            <WorkspaceDataProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<SplashPage />} />
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/verify-email" element={<EmailVerificationPage />} />

                  <Route
                    path="/profile-setup"
                    element={
                      <ProtectedRoute requireVerified={true} requireProfileComplete={false}>
                        <ProfileSetupPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/planner"
                    element={
                      <ProtectedRoute>
                        <PlannerTasksPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/planner/tasks"
                    element={
                      <ProtectedRoute>
                        <PlannerTasksPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/planner/calendar"
                    element={
                      <ProtectedRoute>
                        <PlannerCalendarPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/planner/schedule"
                    element={
                      <ProtectedRoute>
                        <PlannerSchedulePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/planner/reminders"
                    element={
                      <ProtectedRoute>
                        <PlannerRemindersPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/growth"
                    element={
                      <ProtectedRoute>
                        <HabitTrackerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/growth/habits"
                    element={
                      <ProtectedRoute>
                        <HabitTrackerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/growth/habits/:habitId"
                    element={
                      <ProtectedRoute>
                        <HabitDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/growth/goals"
                    element={
                      <ProtectedRoute>
                        <GoalsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/growth/goals/:goalId"
                    element={
                      <ProtectedRoute>
                        <GoalDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/growth/journal"
                    element={
                      <ProtectedRoute>
                        <JournalPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/health"
                    element={
                      <ProtectedRoute>
                        <WorkoutPlannerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/health/workouts"
                    element={
                      <ProtectedRoute>
                        <WorkoutPlannerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/health/activities"
                    element={
                      <ProtectedRoute>
                        <ActivityTrackerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/health/sleep"
                    element={
                      <ProtectedRoute>
                        <SleepTrackerPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization"
                    element={
                      <ProtectedRoute>
                        <NotesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/notes"
                    element={
                      <ProtectedRoute>
                        <NotesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/notes/new"
                    element={
                      <ProtectedRoute>
                        <NoteDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/notes/:noteId"
                    element={
                      <ProtectedRoute>
                        <NoteDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/collections"
                    element={
                      <ProtectedRoute>
                        <CollectionsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/collections/:collectionId"
                    element={
                      <ProtectedRoute>
                        <CollectionDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/checklists"
                    element={
                      <ProtectedRoute>
                        <ChecklistsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/organization/checklists/:checklistId"
                    element={
                      <ProtectedRoute>
                        <ChecklistsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/insights"
                    element={
                      <ProtectedRoute>
                        <InsightsDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/insights/weekly"
                    element={
                      <ProtectedRoute>
                        <WeeklyReviewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/insights/monthly"
                    element={
                      <ProtectedRoute>
                        <MonthlyReviewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>

                <NotificationOrchestrator />
                <ToastContainer />
                <OfflineIndicator />
              </BrowserRouter>
            </WorkspaceDataProvider>
          </AuthProvider>
        </ToastProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
