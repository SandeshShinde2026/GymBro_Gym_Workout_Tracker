'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Dumbbell,
  Footprints,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { isAdminUser, supabase } from '@/lib/supabase';

type AdminTab = 'overview' | 'users' | 'exercises' | 'steps' | 'moderation';

interface UserRow {
  id: string;
  email: string;
  display_name: string | null;
  username: string | null;
  preferred_unit: string | null;
  share_stats_with_bros: boolean | null;
  created_at: string;
}

interface ExerciseRow {
  id: string;
  user_id: string | null;
  name: string;
  primary_muscle_group: string;
  equipment: string;
  category: string;
  instructions: string;
  is_custom: boolean;
  deleted_at: string | null;
  created_at: string;
}

interface WorkoutSessionRow {
  id: string;
  user_id: string;
  workout_name: string;
  workout_date: string;
  status: string;
  started_at: string;
  completed_at: string | null;
  deleted_at: string | null;
}

interface WorkoutSetRow {
  id: string;
  weight: number;
  actual_reps: number | null;
  is_completed: boolean;
  deleted_at: string | null;
}

interface PersonalRecordRow {
  id: string;
  user_id: string;
  exercise_id: string;
  record_type: string;
  weight: number | null;
  reps: number | null;
  value: number;
  achieved_at: string;
}

interface DailyStepRow {
  id: string;
  user_id: string;
  date: string;
  steps: number;
  goal: number;
  source: string;
  updated_at: string;
}

interface WeeklyPlanDayRow {
  id: string;
  user_id: string;
  day_of_week: number;
  day_name: string;
  is_rest_day: boolean;
}

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: string;
  created_at: string;
}

interface UserReportRow {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  details: string | null;
  created_at: string;
}

interface UserBlockRow {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

function formatRelative(iso: string | null | undefined): string {
  if (!iso) return '—';
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff) || diff < 0) return 'just now';
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // Data state
  const [users, setUsers] = useState<UserRow[]>([]);
  const [exercises, setExercises] = useState<ExerciseRow[]>([]);
  const [sessions, setSessions] = useState<WorkoutSessionRow[]>([]);
  const [sets, setSets] = useState<WorkoutSetRow[]>([]);
  const [prs, setPrs] = useState<PersonalRecordRow[]>([]);
  const [steps, setSteps] = useState<DailyStepRow[]>([]);
  const [planDays, setPlanDays] = useState<WeeklyPlanDayRow[]>([]);
  const [friendships, setFriendships] = useState<FriendshipRow[]>([]);
  const [reports, setReports] = useState<UserReportRow[]>([]);
  const [blocks, setBlocks] = useState<UserBlockRow[]>([]);

  // Filters & modals
  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [exSearch, setExSearch] = useState('');
  const [exFilter, setExFilter] = useState<'all' | 'builtin' | 'custom'>('all');
  const [showAddEx, setShowAddEx] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState('Chest');
  const [newExEquipment, setNewExEquipment] = useState('Barbell');
  const [newExCategory, setNewExCategory] = useState('Strength');
  const [newExInstructions, setNewExInstructions] = useState('');
  const [savingEx, setSavingEx] = useState(false);
  const [stepSourceFilter, setStepSourceFilter] = useState<string>('all');

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3200);
  };

  const loadAllData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [
        usersRes,
        exRes,
        sessRes,
        setsRes,
        prsRes,
        stepsRes,
        planRes,
        friendsRes,
        reportsRes,
        blocksRes,
      ] = await Promise.all([
        supabase.from('users').select('*').order('created_at', { ascending: false }),
        supabase.from('exercises').select('*').order('name', { ascending: true }),
        supabase
          .from('workout_sessions')
          .select('id, user_id, workout_name, workout_date, status, started_at, completed_at, deleted_at')
          .is('deleted_at', null)
          .order('workout_date', { ascending: false })
          .limit(500),
        supabase
          .from('workout_sets')
          .select('id, weight, actual_reps, is_completed, deleted_at')
          .is('deleted_at', null)
          .limit(2000),
        supabase
          .from('personal_records')
          .select('id, user_id, exercise_id, record_type, weight, reps, value, achieved_at')
          .order('achieved_at', { ascending: false })
          .limit(500),
        supabase
          .from('daily_steps')
          .select('*')
          .order('date', { ascending: false })
          .limit(500),
        supabase.from('weekly_plan_days').select('id, user_id, day_of_week, day_name, is_rest_day'),
        supabase.from('friendships').select('*').order('created_at', { ascending: false }),
        supabase.from('user_reports').select('*').order('created_at', { ascending: false }),
        supabase.from('user_blocks').select('*').order('created_at', { ascending: false }),
      ]);

      if (usersRes.error) throw usersRes.error;
      setUsers((usersRes.data as UserRow[]) ?? []);
      setExercises((exRes.data as ExerciseRow[]) ?? []);
      setSessions((sessRes.data as WorkoutSessionRow[]) ?? []);
      setSets((setsRes.data as WorkoutSetRow[]) ?? []);
      setPrs((prsRes.data as PersonalRecordRow[]) ?? []);
      setSteps((stepsRes.data as DailyStepRow[]) ?? []);
      setPlanDays((planRes.data as WeeklyPlanDayRow[]) ?? []);
      setFriendships((friendsRes.data as FriendshipRow[]) ?? []);
      setReports((reportsRes.data as UserReportRow[]) ?? []);
      setBlocks((blocksRes.data as UserBlockRow[]) ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function verifyAuth() {
      if (!supabase) {
        router.replace('/admin/login');
        return;
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;

      if (!session?.user || !isAdminUser(session.user)) {
        if (session) await supabase.auth.signOut();
        router.replace('/admin/login');
        return;
      }

      setAdminEmail(session.user.email ?? '');
      setAuthReady(true);
      void loadAllData();
    }

    void verifyAuth();

    const authSub = supabase?.auth.onAuthStateChange((_event, session) => {
      if (!session?.user || !isAdminUser(session.user)) {
        router.replace('/admin/login');
      }
    });

    return () => {
      active = false;
      authSub?.data.subscription.unsubscribe();
    };
  }, [loadAllData, router]);

  const userMap = useMemo(() => {
    const map = new Map<string, UserRow>();
    for (const u of users) map.set(u.id, u);
    return map;
  }, [users]);

  const exerciseMap = useMemo(() => {
    const map = new Map<string, ExerciseRow>();
    for (const ex of exercises) map.set(ex.id, ex);
    return map;
  }, [exercises]);

  const kpis = useMemo(() => {
    const completedWorkouts = sessions.filter((s) => s.status === 'completed').length;
    const completedSets = sets.filter((s) => s.is_completed);
    const totalVolume = completedSets.reduce(
      (sum, s) => sum + Number(s.weight ?? 0) * Number(s.actual_reps ?? 0),
      0
    );
    const totalStepsAll = steps.reduce((sum, s) => sum + Number(s.steps ?? 0), 0);
    const activeExercises = exercises.filter((e) => !e.deleted_at);
    const customExCount = activeExercises.filter((e) => e.is_custom).length;
    const builtinExCount = activeExercises.length - customExCount;
    const acceptedFriendships = friendships.filter((f) => f.status === 'accepted').length;

    return {
      totalUsers: users.length,
      completedWorkouts,
      totalSessions: sessions.length,
      completedSetsCount: completedSets.length,
      totalVolumeTons: (totalVolume / 1000).toFixed(1),
      totalPrs: prs.length,
      totalStepsAll,
      builtinExCount,
      customExCount,
      acceptedFriendships,
      openReports: reports.length,
    };
  }, [exercises, friendships, prs.length, reports.length, sessions, sets, steps, users.length]);

  const last14DaysActivity = useMemo(() => {
    const out: { date: string; label: string; workouts: number; steps: number }[] = [];
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const workouts = sessions.filter((s) => s.workout_date === iso).length;
      const daySteps = steps
        .filter((st) => st.date === iso)
        .reduce((acc, st) => acc + Number(st.steps ?? 0), 0);
      out.push({ date: iso, label, workouts, steps: daySteps });
    }
    return out;
  }, [sessions, steps]);

  const userStatsList = useMemo(() => {
    return users.map((u) => {
      const uSessions = sessions.filter((s) => s.user_id === u.id);
      const uPrs = prs.filter((p) => p.user_id === u.id);
      const uSteps = steps.filter((s) => s.user_id === u.id);
      const totalSteps = uSteps.reduce((sum, s) => sum + Number(s.steps ?? 0), 0);
      const latestStepSync = uSteps[0]?.updated_at ?? null;
      const uPlans = planDays.filter((p) => p.user_id === u.id && (p.day_name || p.is_rest_day));
      return {
        user: u,
        workoutsCount: uSessions.length,
        prsCount: uPrs.length,
        totalSteps,
        latestStepSync,
        planDaysCount: uPlans.length,
      };
    });
  }, [planDays, prs, sessions, steps, users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return userStatsList;
    return userStatsList.filter(
      ({ user }) =>
        (user.display_name ?? '').toLowerCase().includes(q) ||
        (user.username ?? '').toLowerCase().includes(q) ||
        user.email.toLowerCase().includes(q)
    );
  }, [userSearch, userStatsList]);

  const filteredExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (exFilter === 'builtin' && ex.is_custom) return false;
      if (exFilter === 'custom' && !ex.is_custom) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.primary_muscle_group.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q)
      );
    });
  }, [exFilter, exSearch, exercises]);

  const filteredSteps = useMemo(() => {
    if (stepSourceFilter === 'all') return steps;
    return steps.filter((s) => s.source === stepSourceFilter);
  }, [stepSourceFilter, steps]);

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    router.replace('/admin/login');
  };

  const handleCreateExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !newExName.trim()) return;
    setSavingEx(true);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase.from('exercises').insert({
        id: crypto.randomUUID(),
        user_id: null,
        name: newExName.trim(),
        primary_muscle_group: newExMuscle,
        secondary_muscle_groups: [],
        equipment: newExEquipment,
        category: newExCategory,
        instructions: newExInstructions.trim(),
        media_url: null,
        is_custom: false,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      });
      if (error) throw error;
      setNewExName('');
      setNewExInstructions('');
      setShowAddEx(false);
      showToast('Built-in exercise added.');
      await loadAllData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create exercise.');
    } finally {
      setSavingEx(false);
    }
  };

  const handlePromoteExercise = async (ex: ExerciseRow) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('exercises')
      .update({ is_custom: false, user_id: null, updated_at: new Date().toISOString() })
      .eq('id', ex.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    showToast(`Promoted "${ex.name}" to built-in library.`);
    await loadAllData();
  };

  const handleToggleDeleteExercise = async (ex: ExerciseRow) => {
    if (!supabase) return;
    const nextDeleted = ex.deleted_at ? null : new Date().toISOString();
    const { error } = await supabase
      .from('exercises')
      .update({ deleted_at: nextDeleted, updated_at: new Date().toISOString() })
      .eq('id', ex.id);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    showToast(nextDeleted ? `Archived "${ex.name}".` : `Restored "${ex.name}".`);
    await loadAllData();
  };

  const handleDismissReport = async (reportId: string) => {
    if (!supabase) return;
    const { error } = await supabase.from('user_reports').delete().eq('id', reportId);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    showToast('Report dismissed.');
    await loadAllData();
  };

  const handleRemoveBlock = async (blockerId: string, blockedId: string) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('user_blocks')
      .delete()
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    showToast('Block removed.');
    await loadAllData();
  };

  if (!authReady) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center gap-3 pt-24">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
        <p className="font-body text-body-sm text-on-surface-muted">
          Verifying administrator session...
        </p>
      </div>
    );
  }

  const maxChartWorkouts = Math.max(1, ...last14DaysActivity.map((d) => d.workouts));
  const maxChartSteps = Math.max(1, ...last14DaysActivity.map((d) => d.steps));

  return (
    <section className="max-w-[1280px] mx-auto px-5 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <span className="font-label text-label-sm uppercase text-accent-cyan">
            GymBroz Admin Console
          </span>
          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface mt-1">
            Operations &amp; Insights
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
            Signed in as <span className="text-on-surface">{adminEmail}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void loadAllData()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 font-label text-label-md text-on-surface transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 font-label text-label-md text-red-300 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Alerts / Toast */}
      {errorMsg && (
        <div className="mt-5 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-body-sm text-red-300 flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionToast && (
        <div className="mt-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-body-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-5 border-b border-white/[0.06]">
        {(
          [
            ['overview', 'Overview', BarChart3],
            ['users', `Users (${users.length})`, Users],
            ['exercises', `Exercises (${exercises.length})`, Dumbbell],
            ['steps', 'Step Syncs', Footprints],
            ['moderation', `Moderation (${reports.length})`, Shield],
          ] as const
        ).map(([key, label, Icon]) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full font-label text-label-md transition-colors cursor-pointer ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-on-surface-muted'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="mt-6 flex flex-col gap-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 tabular-nums">
            {[
              { label: 'Total Users', value: kpis.totalUsers.toLocaleString(), sub: `${kpis.acceptedFriendships} Bro links`, icon: Users },
              { label: 'Workouts', value: kpis.totalSessions.toLocaleString(), sub: `${kpis.completedWorkouts} completed`, icon: Activity },
              { label: 'Total Tonnage', value: `${kpis.totalVolumeTons}t`, sub: `${kpis.completedSetsCount} sets`, icon: Dumbbell },
              { label: 'Personal Records', value: kpis.totalPrs.toLocaleString(), sub: 'All-time PRs', icon: Trophy },
              { label: 'Steps Synced', value: kpis.totalStepsAll.toLocaleString(), sub: `${steps.length} day logs`, icon: Footprints },
              { label: 'Exercises', value: kpis.builtinExCount.toLocaleString(), sub: `+${kpis.customExCount} custom`, icon: Sparkles },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="glass-surface rounded-xl p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-on-surface-muted">
                    <span className="font-label text-label-sm">{item.label}</span>
                    <Icon className="w-4 h-4 text-accent-cyan" />
                  </div>
                  <p className="font-headline text-2xl font-bold text-on-surface">{item.value}</p>
                  <p className="font-body text-label-sm text-on-surface-muted">{item.sub}</p>
                </div>
              );
            })}
          </div>

          {/* 14-Day Dual Telemetry */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-surface rounded-xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline text-title-md text-on-surface">
                    14-Day Workout Sessions
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Daily sessions logged across all users
                  </p>
                </div>
                <span className="font-label text-label-sm text-accent-cyan tabular-nums">
                  {last14DaysActivity.reduce((a, b) => a + b.workouts, 0)} sessions
                </span>
              </div>
              <div className="grid grid-cols-14 gap-1.5 items-end h-36 pt-4 border-b border-white/[0.08] pb-2">
                {last14DaysActivity.map((d) => (
                  <div
                    key={d.date}
                    title={`${d.label}: ${d.workouts} workouts`}
                    className="flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <div
                      className="w-full rounded-t-sm bg-primary/85 hover:bg-accent-cyan transition-colors"
                      style={{ height: `${Math.max(8, (d.workouts / maxChartWorkouts) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-label-sm text-on-surface-muted">
                <span>{last14DaysActivity[0]?.label}</span>
                <span>{last14DaysActivity[last14DaysActivity.length - 1]?.label}</span>
              </div>
            </div>

            <div className="glass-surface rounded-xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-headline text-title-md text-on-surface">
                    14-Day Steps Volume
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Combined daily steps synced to Supabase
                  </p>
                </div>
                <span className="font-label text-label-sm text-accent-cyan tabular-nums">
                  {last14DaysActivity.reduce((a, b) => a + b.steps, 0).toLocaleString()} steps
                </span>
              </div>
              <div className="grid grid-cols-14 gap-1.5 items-end h-36 pt-4 border-b border-white/[0.08] pb-2">
                {last14DaysActivity.map((d) => (
                  <div
                    key={d.date}
                    title={`${d.label}: ${d.steps.toLocaleString()} steps`}
                    className="flex flex-col items-center gap-1 h-full justify-end"
                  >
                    <div
                      className="w-full rounded-t-sm bg-accent-cyan/80 hover:bg-accent-cyan transition-colors"
                      style={{ height: `${Math.max(8, (d.steps / maxChartSteps) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-label-sm text-on-surface-muted">
                <span>{last14DaysActivity[0]?.label}</span>
                <span>{last14DaysActivity[last14DaysActivity.length - 1]?.label}</span>
              </div>
            </div>
          </div>

          {/* Athlete Engagement Table */}
          <div className="glass-surface rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
              <h2 className="font-headline text-title-md text-on-surface">Athlete Overview</h2>
              <span className="font-label text-label-sm text-on-surface-muted">
                Click a user to inspect
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-white/[0.08] text-label-sm uppercase text-on-surface-muted">
                    <th className="py-3 px-5">User</th>
                    <th className="py-3 px-4">Workouts</th>
                    <th className="py-3 px-4">PRs</th>
                    <th className="py-3 px-4">Plan Days</th>
                    <th className="py-3 px-4">Total Steps</th>
                    <th className="py-3 px-5 text-right">Last Step Sync</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-body-sm">
                  {userStatsList.map((row) => (
                    <tr
                      key={row.user.id}
                      onClick={() => setSelectedUser(row.user)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-on-surface">
                          {row.user.display_name || 'Unnamed User'}
                        </p>
                        <p className="text-label-md text-on-surface-muted">
                          {row.user.username ? `@${row.user.username} · ` : ''}
                          {row.user.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface">{row.workoutsCount}</td>
                      <td className="py-3.5 px-4 text-accent-cyan">{row.prsCount}</td>
                      <td className="py-3.5 px-4 text-on-surface">{row.planDaysCount} / 7</td>
                      <td className="py-3.5 px-4 text-on-surface">
                        {row.totalSteps.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right text-on-surface-muted">
                        {formatRelative(row.latestStepSync)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS */}
      {activeTab === 'users' && (
        <div className="mt-6 flex flex-col gap-5">
          <div className="relative max-w-[420px]">
            <Search className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search by name, @username, or email..."
              className="w-full rounded-DEFAULT bg-surface-card border border-white/10 pl-10 pr-4 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:border-accent-cyan"
            />
          </div>

          <div className="glass-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-white/[0.08] text-label-sm uppercase text-on-surface-muted">
                    <th className="py-3 px-5">Athlete</th>
                    <th className="py-3 px-4">Unit</th>
                    <th className="py-3 px-4">Bro Sharing</th>
                    <th className="py-3 px-4">Workouts</th>
                    <th className="py-3 px-4">Steps</th>
                    <th className="py-3 px-5 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-body-sm">
                  {filteredUsers.map(({ user, workoutsCount, totalSteps }) => (
                    <tr
                      key={user.id}
                      onClick={() => setSelectedUser(user)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-on-surface">
                          {user.display_name || 'Unnamed User'}
                        </p>
                        <p className="text-label-md text-on-surface-muted">
                          {user.username ? `@${user.username} · ` : ''}
                          {user.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 uppercase text-on-surface-muted">
                        {user.preferred_unit ?? 'kg'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-label-sm ${
                            user.share_stats_with_bros !== false
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-white/[0.06] text-on-surface-muted'
                          }`}
                        >
                          {user.share_stats_with_bros !== false ? 'Enabled' : 'Private'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface">{workoutsCount}</td>
                      <td className="py-3.5 px-4 text-on-surface">{totalSteps.toLocaleString()}</td>
                      <td className="py-3.5 px-5 text-right text-on-surface-muted">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: EXERCISES */}
      {activeTab === 'exercises' && (
        <div className="mt-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative flex-1 min-w-[240px] max-w-[380px]">
                <Search className="w-4 h-4 text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder="Search exercises, muscle, equipment..."
                  className="w-full rounded-DEFAULT bg-surface-card border border-white/10 pl-10 pr-4 py-2.5 text-body-sm text-on-surface placeholder:text-on-surface-muted/60 focus:outline-none focus:border-accent-cyan"
                />
              </div>

              <div className="inline-flex bg-white/[0.04] border border-white/10 rounded-full p-1">
                {(['all', 'builtin', 'custom'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setExFilter(f)}
                    className={`px-3.5 py-1 rounded-full font-label text-label-sm capitalize cursor-pointer ${
                      exFilter === f ? 'bg-primary text-on-primary' : 'text-on-surface-muted'
                    }`}
                  >
                    {f === 'builtin' ? 'Built-in' : f}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAddEx((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-DEFAULT bg-primary hover:bg-primary-hover font-label text-label-md text-on-primary cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Built-in Exercise</span>
            </button>
          </div>

          {showAddEx && (
            <form
              onSubmit={handleCreateExercise}
              className="glass-surface rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4"
            >
              <input
                type="text"
                required
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                placeholder="Exercise Name (e.g., Pec Deck Fly)"
                className="rounded-DEFAULT bg-surface border border-white/10 px-3.5 py-2 text-body-sm text-on-surface"
              />
              <input
                type="text"
                required
                value={newExMuscle}
                onChange={(e) => setNewExMuscle(e.target.value)}
                placeholder="Primary Muscle (e.g., Chest)"
                className="rounded-DEFAULT bg-surface border border-white/10 px-3.5 py-2 text-body-sm text-on-surface"
              />
              <input
                type="text"
                required
                value={newExEquipment}
                onChange={(e) => setNewExEquipment(e.target.value)}
                placeholder="Equipment (e.g., Machine)"
                className="rounded-DEFAULT bg-surface border border-white/10 px-3.5 py-2 text-body-sm text-on-surface"
              />
              <input
                type="text"
                required
                value={newExCategory}
                onChange={(e) => setNewExCategory(e.target.value)}
                placeholder="Category (e.g., Isolation)"
                className="rounded-DEFAULT bg-surface border border-white/10 px-3.5 py-2 text-body-sm text-on-surface"
              />
              <input
                type="text"
                value={newExInstructions}
                onChange={(e) => setNewExInstructions(e.target.value)}
                placeholder="Optional form instructions..."
                className="md:col-span-3 rounded-DEFAULT bg-surface border border-white/10 px-3.5 py-2 text-body-sm text-on-surface"
              />
              <button
                type="submit"
                disabled={savingEx}
                className="rounded-DEFAULT bg-primary hover:bg-primary-hover px-4 py-2 font-label text-label-md text-on-primary cursor-pointer"
              >
                {savingEx ? 'Saving...' : 'Create Exercise'}
              </button>
            </form>
          )}

          <div className="glass-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-label-sm uppercase text-on-surface-muted">
                    <th className="py-3 px-5">Exercise</th>
                    <th className="py-3 px-4">Muscle</th>
                    <th className="py-3 px-4">Equipment</th>
                    <th className="py-3 px-4">Type / Owner</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-body-sm">
                  {filteredExercises.slice(0, 120).map((ex) => {
                    const owner = ex.user_id ? userMap.get(ex.user_id) : null;
                    return (
                      <tr key={ex.id} className={ex.deleted_at ? 'opacity-45' : ''}>
                        <td className="py-3 px-5 font-medium text-on-surface">{ex.name}</td>
                        <td className="py-3 px-4 text-accent-cyan">{ex.primary_muscle_group}</td>
                        <td className="py-3 px-4 text-on-surface-muted">{ex.equipment}</td>
                        <td className="py-3 px-4">
                          {ex.is_custom ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-label-sm">
                              Custom {owner ? `(${owner.display_name || owner.email})` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full bg-primary/15 text-accent-cyan text-label-sm">
                              Built-in
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            {ex.is_custom && !ex.deleted_at && (
                              <button
                                type="button"
                                onClick={() => void handlePromoteExercise(ex)}
                                className="px-2.5 py-1 rounded-sm bg-primary/20 hover:bg-primary/35 text-accent-cyan font-label text-label-sm cursor-pointer"
                              >
                                Promote
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleToggleDeleteExercise(ex)}
                              className="p-1.5 rounded-sm hover:bg-white/[0.06] text-on-surface-muted hover:text-red-300 cursor-pointer"
                              title={ex.deleted_at ? 'Restore' : 'Archive'}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STEP SYNCS */}
      {activeTab === 'steps' && (
        <div className="mt-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'healthkit', 'health_connect', 'fused', 'sensor'].map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setStepSourceFilter(src)}
                className={`px-3.5 py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                  stepSourceFilter === src
                    ? 'bg-primary text-on-primary'
                    : 'bg-white/[0.04] border border-white/10 text-on-surface-muted'
                }`}
              >
                {src === 'all' ? 'All Sources' : src}
              </button>
            ))}
          </div>

          <div className="glass-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse tabular-nums">
                <thead>
                  <tr className="border-b border-white/[0.08] text-label-sm uppercase text-on-surface-muted">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-4">Athlete</th>
                    <th className="py-3 px-4">Steps</th>
                    <th className="py-3 px-4">Goal</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-5 text-right">Synced</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-body-sm">
                  {filteredSteps.slice(0, 120).map((st) => {
                    const u = userMap.get(st.user_id);
                    return (
                      <tr key={st.id}>
                        <td className="py-3 px-5 text-on-surface">{st.date}</td>
                        <td className="py-3 px-4 text-on-surface">
                          {u?.display_name || u?.email || st.user_id.slice(0, 8)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-accent-cyan">
                          {st.steps.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-on-surface-muted">
                          {st.goal.toLocaleString()}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-label-sm text-on-surface-muted">
                            {st.source}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right text-on-surface-muted">
                          {formatRelative(st.updated_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MODERATION */}
      {activeTab === 'moderation' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-surface rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08]">
              <h2 className="font-headline text-title-md text-on-surface">
                User Reports ({reports.length})
              </h2>
            </div>
            {reports.length === 0 ? (
              <p className="p-6 text-body-sm text-on-surface-muted">No open user reports.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {reports.map((r) => (
                  <div key={r.id} className="p-5 flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium text-on-surface text-body-sm">
                        Reported:{' '}
                        {userMap.get(r.reported_user_id)?.email ?? r.reported_user_id.slice(0, 8)}
                      </p>
                      <p className="text-label-md text-amber-300 mt-0.5">Reason: {r.reason}</p>
                      {r.details && (
                        <p className="text-body-sm text-on-surface-muted mt-1">{r.details}</p>
                      )}
                      <p className="text-label-sm text-on-surface-muted mt-1.5">
                        By {userMap.get(r.reporter_id)?.email ?? r.reporter_id.slice(0, 8)} ·{' '}
                        {formatRelative(r.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDismissReport(r.id)}
                      className="shrink-0 px-3 py-1.5 rounded-DEFAULT bg-white/[0.06] hover:bg-white/[0.12] text-label-sm text-on-surface cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-surface rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.08]">
              <h2 className="font-headline text-title-md text-on-surface">
                Blocked Users ({blocks.length})
              </h2>
            </div>
            {blocks.length === 0 ? (
              <p className="p-6 text-body-sm text-on-surface-muted">No active blocks.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {blocks.map((b) => (
                  <div
                    key={`${b.blocker_id}-${b.blocked_id}`}
                    className="p-5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-body-sm text-on-surface">
                        {userMap.get(b.blocker_id)?.email ?? b.blocker_id.slice(0, 8)} blocked{' '}
                        {userMap.get(b.blocked_id)?.email ?? b.blocked_id.slice(0, 8)}
                      </p>
                      <p className="text-label-sm text-on-surface-muted mt-0.5">
                        {formatRelative(b.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleRemoveBlock(b.blocker_id, b.blocked_id)}
                      className="shrink-0 px-3 py-1.5 rounded-DEFAULT bg-white/[0.06] hover:bg-white/[0.12] text-label-sm text-on-surface cursor-pointer"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* USER INSPECTOR MODAL */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-[680px] max-h-[85vh] overflow-y-auto glass-surface rounded-2xl p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.08]">
              <div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  {selectedUser.display_name || 'Unnamed Athlete'}
                </h2>
                <p className="text-body-sm text-on-surface-muted">
                  {selectedUser.username ? `@${selectedUser.username} · ` : ''}
                  {selectedUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-DEFAULT hover:bg-white/[0.08] text-on-surface-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="font-label text-label-md uppercase text-accent-cyan mb-2">
                Recent Workouts
              </h3>
              <div className="divide-y divide-white/[0.06] text-body-sm">
                {sessions
                  .filter((s) => s.user_id === selectedUser.id)
                  .slice(0, 6)
                  .map((s) => (
                    <div key={s.id} className="py-2 flex justify-between">
                      <span className="text-on-surface">{s.workout_name}</span>
                      <span className="text-on-surface-muted tabular-nums">
                        {s.workout_date} · {s.status}
                      </span>
                    </div>
                  ))}
                {sessions.filter((s) => s.user_id === selectedUser.id).length === 0 && (
                  <p className="text-on-surface-muted py-2">No workouts logged.</p>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-label text-label-md uppercase text-accent-cyan mb-2">
                Weekly Plan
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-label-md">
                {planDays
                  .filter((p) => p.user_id === selectedUser.id)
                  .sort((a, b) => a.day_of_week - b.day_of_week)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="rounded-md bg-white/[0.04] border border-white/10 p-2.5"
                    >
                      <p className="text-label-sm text-on-surface-muted">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][p.day_of_week]}
                      </p>
                      <p className="text-on-surface truncate mt-0.5">
                        {p.is_rest_day ? 'Rest Day' : p.day_name || '—'}
                      </p>
                    </div>
                  ))}
              </div>
            </div>

            <div>
              <h3 className="font-label text-label-md uppercase text-accent-cyan mb-2">
                Top Personal Records
              </h3>
              <div className="divide-y divide-white/[0.06] text-body-sm tabular-nums">
                {prs
                  .filter((p) => p.user_id === selectedUser.id)
                  .slice(0, 6)
                  .map((p) => (
                    <div key={p.id} className="py-2 flex justify-between">
                      <span className="text-on-surface">
                        {exerciseMap.get(p.exercise_id)?.name ?? p.record_type}
                      </span>
                      <span className="text-accent-cyan font-medium">
                        {p.weight ? `${p.weight} kg × ${p.reps ?? 1}` : p.value}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
