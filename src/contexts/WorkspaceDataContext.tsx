import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { isFirebaseConfigured } from '@/src/config/firebase';
import { useAuth } from '@/src/contexts/AuthContext';
import { subscribeUserTasks } from '@/src/services/taskService';
import { subscribeHabitLogs, subscribeHabits } from '@/src/services/habitService';
import { subscribeGoals, subscribeMilestones } from '@/src/services/goalService';
import { subscribeJournals } from '@/src/services/journalService';
import { subscribeWorkouts } from '@/src/services/workoutService';
import { subscribeActivities } from '@/src/services/activityService';
import { subscribeSleepLogs } from '@/src/services/sleepService';
import { subscribeNotes } from '@/src/services/noteService';
import { subscribeCollections } from '@/src/services/collectionService';
import { subscribeChecklistItems, subscribeChecklists } from '@/src/services/checklistService';
import { subscribeMonthlyReviews, subscribeWeeklyReviews } from '@/src/services/reviewService';
import type { PlannerTask } from '@/src/types/planner';
import type { Goal, Habit, HabitLog, JournalEntry, Milestone } from '@/src/types/growth';
import type { ActivityLog, SleepLog, Workout } from '@/src/types/health';
import type { MonthlyReview, WeeklyReview } from '@/src/types/insights';
import type {
  Checklist,
  ChecklistItem,
  Note,
  PersonalCollection,
} from '@/src/types/organization';
import { getTodayDateString } from '@/src/utils/date';
import { getUserFriendlyErrorMessage } from '@/src/utils/firestoreError';
import { isHabitScheduledOnDate } from '@/src/utils/habits';

interface WorkspaceDataContextValue {
  tasks: PlannerTask[];
  habits: Habit[];
  habitLogs: HabitLog[];
  goals: Goal[];
  milestones: Milestone[];
  journals: JournalEntry[];
  workouts: Workout[];
  activities: ActivityLog[];
  sleepLogs: SleepLog[];
  notes: Note[];
  collections: PersonalCollection[];
  checklists: Checklist[];
  checklistItemsMap: Record<string, ChecklistItem[]>;
  weeklyReviews: WeeklyReview[];
  monthlyReviews: MonthlyReview[];
  loading: boolean;
  growthLoading: boolean;
  healthLoading: boolean;
  organizationLoading: boolean;
  insightsLoading: boolean;
  dataError: string | null;
  todayStats: {
    totalForToday: number;
    completedToday: number;
    activeTotal: number;
    overdueCount: number;
    reminderCount: number;
    completionPercent: number;
  };
  todayHabitStats: {
    totalActive: number;
    scheduledTodayCount: number;
    completedTodayCount: number;
    completionPercent: number;
  };
}

const WorkspaceDataContext = createContext<WorkspaceDataContextValue | undefined>(undefined);

export function WorkspaceDataProvider({ children }: { children: ReactNode }) {
  const { user, authRevision, userAccount, authReady } = useAuth();

  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [collections, setCollections] = useState<PersonalCollection[]>([]);
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [checklistItemsMap, setChecklistItemsMap] = useState<Record<string, ChecklistItem[]>>({});
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [monthlyReviews, setMonthlyReviews] = useState<MonthlyReview[]>([]);

  const [tasksLoaded, setTasksLoaded] = useState(false);
  const [habitsLoaded, setHabitsLoaded] = useState(false);
  const [logsLoaded, setLogsLoaded] = useState(false);
  const [goalsLoaded, setGoalsLoaded] = useState(false);
  const [milestonesLoaded, setMilestonesLoaded] = useState(false);
  const [journalsLoaded, setJournalsLoaded] = useState(false);
  const [workoutsLoaded, setWorkoutsLoaded] = useState(false);
  const [activitiesLoaded, setActivitiesLoaded] = useState(false);
  const [sleepLoaded, setSleepLoaded] = useState(false);
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [collectionsLoaded, setCollectionsLoaded] = useState(false);
  const [checklistsLoaded, setChecklistsLoaded] = useState(false);
  const [weeklyReviewsLoaded, setWeeklyReviewsLoaded] = useState(false);
  const [monthlyReviewsLoaded, setMonthlyReviewsLoaded] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const canSubscribe = Boolean(
    authReady &&
      authRevision >= 0 &&
      user &&
      user.emailVerified &&
      userAccount?.profile?.profileCompleted &&
      isFirebaseConfigured
  );

  useEffect(() => {
    if (!canSubscribe || !user) {
      setTasks([]);
      setHabits([]);
      setHabitLogs([]);
      setGoals([]);
      setMilestones([]);
      setJournals([]);
      setWorkouts([]);
      setActivities([]);
      setSleepLogs([]);
      setNotes([]);
      setCollections([]);
      setChecklists([]);
      setChecklistItemsMap({});
      setWeeklyReviews([]);
      setMonthlyReviews([]);
      setTasksLoaded(false);
      setHabitsLoaded(false);
      setLogsLoaded(false);
      setGoalsLoaded(false);
      setMilestonesLoaded(false);
      setJournalsLoaded(false);
      setWorkoutsLoaded(false);
      setActivitiesLoaded(false);
      setSleepLoaded(false);
      setNotesLoaded(false);
      setCollectionsLoaded(false);
      setChecklistsLoaded(false);
      setWeeklyReviewsLoaded(false);
      setMonthlyReviewsLoaded(false);
      setDataError(null);
      return;
    }

    setTasksLoaded(false);
    setHabitsLoaded(false);
    setLogsLoaded(false);
    setGoalsLoaded(false);
    setMilestonesLoaded(false);
    setJournalsLoaded(false);
    setWorkoutsLoaded(false);
    setActivitiesLoaded(false);
    setSleepLoaded(false);
    setNotesLoaded(false);
    setCollectionsLoaded(false);
    setChecklistsLoaded(false);
    setWeeklyReviewsLoaded(false);
    setMonthlyReviewsLoaded(false);
    setDataError(null);

    const unsubTasks = subscribeUserTasks(
      user.uid,
      (items) => {
        setTasks(items);
        setTasksLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setTasksLoaded(true);
      }
    );

    const unsubHabits = subscribeHabits(
      user.uid,
      (items) => {
        setHabits(items);
        setHabitsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setHabitsLoaded(true);
      }
    );

    const unsubLogs = subscribeHabitLogs(
      user.uid,
      (items) => {
        setHabitLogs(items);
        setLogsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setLogsLoaded(true);
      }
    );

    const unsubGoals = subscribeGoals(
      user.uid,
      (items) => {
        setGoals(items);
        setGoalsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setGoalsLoaded(true);
      }
    );

    const unsubMilestones = subscribeMilestones(
      user.uid,
      (items) => {
        setMilestones(items);
        setMilestonesLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setMilestonesLoaded(true);
      }
    );

    const unsubJournals = subscribeJournals(
      user.uid,
      (items) => {
        setJournals(items);
        setJournalsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setJournalsLoaded(true);
      }
    );

    const unsubWorkouts = subscribeWorkouts(
      user.uid,
      (items) => {
        setWorkouts(items);
        setWorkoutsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setWorkoutsLoaded(true);
      }
    );

    const unsubActivities = subscribeActivities(
      user.uid,
      (items) => {
        setActivities(items);
        setActivitiesLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setActivitiesLoaded(true);
      }
    );

    const unsubSleep = subscribeSleepLogs(
      user.uid,
      (items) => {
        setSleepLogs(items);
        setSleepLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setSleepLoaded(true);
      }
    );

    const unsubNotes = subscribeNotes(
      user.uid,
      (items) => {
        setNotes(items);
        setNotesLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setNotesLoaded(true);
      }
    );

    const unsubCollections = subscribeCollections(
      user.uid,
      (items) => {
        setCollections(items);
        setCollectionsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setCollectionsLoaded(true);
      }
    );

    const unsubChecklists = subscribeChecklists(
      user.uid,
      (items) => {
        setChecklists(items);
        setChecklistsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setChecklistsLoaded(true);
      }
    );

    const unsubWeeklyReviews = subscribeWeeklyReviews(
      user.uid,
      (items) => {
        setWeeklyReviews(items);
        setWeeklyReviewsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setWeeklyReviewsLoaded(true);
      }
    );

    const unsubMonthlyReviews = subscribeMonthlyReviews(
      user.uid,
      (items) => {
        setMonthlyReviews(items);
        setMonthlyReviewsLoaded(true);
      },
      (err) => {
        setDataError(getUserFriendlyErrorMessage(err));
        setMonthlyReviewsLoaded(true);
      }
    );

    return () => {
      unsubTasks();
      unsubHabits();
      unsubLogs();
      unsubGoals();
      unsubMilestones();
      unsubJournals();
      unsubWorkouts();
      unsubActivities();
      unsubSleep();
      unsubNotes();
      unsubCollections();
      unsubChecklists();
      unsubWeeklyReviews();
      unsubMonthlyReviews();
    };
  }, [canSubscribe, user]);

  const checklistIdsKey = useMemo(
    () =>
      checklists
        .map((c) => c.id)
        .sort()
        .join('|'),
    [checklists]
  );

  useEffect(() => {
    if (!canSubscribe || !user) {
      setChecklistItemsMap({});
      return;
    }

    const ids = checklistIdsKey ? checklistIdsKey.split('|') : [];
    const idSet = new Set(ids);

    setChecklistItemsMap((prev) => {
      const next: Record<string, ChecklistItem[]> = {};
      for (const id of idSet) {
        if (prev[id]) next[id] = prev[id];
      }
      return next;
    });

    if (ids.length === 0) return;

    const unsubs = ids.map((checklistId) =>
      subscribeChecklistItems(
        user.uid,
        checklistId,
        (items) => {
          setChecklistItemsMap((prev) => ({ ...prev, [checklistId]: items }));
        },
        (err) => {
          setDataError(getUserFriendlyErrorMessage(err));
        }
      )
    );

    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [canSubscribe, user, checklistIdsKey]);

  const todayStats = useMemo(() => {
    const todayStr = getTodayDateString();
    const activeTasks = tasks.filter((t) => t.status === 'active');
    const dueTodayTasks = tasks.filter((t) => t.dueDate === todayStr);
    const completedToday = tasks.filter((t) => {
      if (t.status !== 'completed') return false;
      if (t.dueDate === todayStr) return true;
      if (t.completedAt?.toDate) {
        return getTodayDateString(t.completedAt.toDate()) === todayStr;
      }
      return false;
    }).length;

    const overdueCount = activeTasks.filter(
      (t) => Boolean(t.dueDate) && t.dueDate < todayStr
    ).length;

    const reminderCount = activeTasks.filter((t) => t.reminderEnabled).length;

    const denominator = dueTodayTasks.length > 0 ? dueTodayTasks.length : tasks.length;
    const numerator =
      dueTodayTasks.length > 0
        ? dueTodayTasks.filter((t) => t.status === 'completed').length
        : tasks.filter((t) => t.status === 'completed').length;

    const completionPercent = denominator > 0 ? Math.round((numerator / denominator) * 100) : 0;

    return {
      totalForToday: dueTodayTasks.length,
      completedToday,
      activeTotal: activeTasks.length,
      overdueCount,
      reminderCount,
      completionPercent,
    };
  }, [tasks]);

  const todayHabitStats = useMemo(() => {
    const todayStr = getTodayDateString();
    const scheduledToday = habits.filter((h) => isHabitScheduledOnDate(h, todayStr));
    const completedIds = new Set(
      habitLogs.filter((l) => l.date === todayStr).map((l) => l.habitId)
    );
    const completedTodayCount = scheduledToday.filter((h) => completedIds.has(h.id)).length;
    const completionPercent =
      scheduledToday.length > 0
        ? Math.round((completedTodayCount / scheduledToday.length) * 100)
        : 0;

    return {
      totalActive: habits.length,
      scheduledTodayCount: scheduledToday.length,
      completedTodayCount,
      completionPercent,
    };
  }, [habits, habitLogs]);

  const loading = canSubscribe ? !tasksLoaded : false;
  const growthLoading = canSubscribe
    ? !(habitsLoaded && logsLoaded && goalsLoaded && milestonesLoaded && journalsLoaded)
    : false;
  const healthLoading = canSubscribe
    ? !(workoutsLoaded && activitiesLoaded && sleepLoaded)
    : false;
  const organizationLoading = canSubscribe
    ? !(notesLoaded && collectionsLoaded && checklistsLoaded)
    : false;
  const insightsLoading = canSubscribe
    ? !(
        tasksLoaded &&
        habitsLoaded &&
        logsLoaded &&
        goalsLoaded &&
        milestonesLoaded &&
        workoutsLoaded &&
        activitiesLoaded &&
        sleepLoaded &&
        journalsLoaded &&
        weeklyReviewsLoaded &&
        monthlyReviewsLoaded
      )
    : false;

  return (
    <WorkspaceDataContext.Provider
      value={{
        tasks,
        habits,
        habitLogs,
        goals,
        milestones,
        journals,
        workouts,
        activities,
        sleepLogs,
        notes,
        collections,
        checklists,
        checklistItemsMap,
        weeklyReviews,
        monthlyReviews,
        loading,
        growthLoading,
        healthLoading,
        organizationLoading,
        insightsLoading,
        dataError,
        todayStats,
        todayHabitStats,
      }}
    >
      {children}
    </WorkspaceDataContext.Provider>
  );
}

export function useWorkspaceData() {
  const ctx = useContext(WorkspaceDataContext);
  if (!ctx) {
    throw new Error('useWorkspaceData must be used within WorkspaceDataProvider');
  }
  return ctx;
}
