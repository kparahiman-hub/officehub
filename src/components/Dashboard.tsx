import { useCallback, useEffect, useState } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  Clock,
  LogOut,
  Loader2,
  CheckCircle2,
  MapPin,
  Coffee,
  Sun,
  Plane,
  History,
  AlertTriangle,
  Briefcase,
} from 'lucide-react';
import { supabase, todayISO, type Attendance, type AttendanceStatus, type WorkProgress } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

const STATUS_META: Record<AttendanceStatus, { label: string; icon: typeof Sun; classes: string }> = {
  present: { label: 'Present', icon: MapPin, classes: 'bg-teal-600 text-white border-teal-600' },
  remote: { label: 'Remote', icon: Clock, classes: 'bg-sky-600 text-white border-sky-600' },
  half_day: { label: 'Half day', icon: Coffee, classes: 'bg-amber-500 text-white border-amber-500' },
  leave: { label: 'On leave', icon: Plane, classes: 'bg-slate-500 text-white border-slate-500' },
};

const STATUS_OPTIONS: AttendanceStatus[] = ['present', 'remote', 'half_day', 'leave'];

function formatTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso: string): string {
  return new Date(iso + 'T00:00:00').toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [attendance, setAttendance] = useState<Attendance | null>(null);
  const [progress, setProgress] = useState<WorkProgress | null>(null);
  const [history, setHistory] = useState<(Attendance | WorkProgress)[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [notes, setNotes] = useState('');
  const [tasksDone, setTasksDone] = useState('');
  const [hours, setHours] = useState('8');
  const [blockers, setBlockers] = useState('');

  const load = useCallback(async () => {
    setError(null);
    const today = todayISO();
    const [attRes, progRes, attHist, progHist] = await Promise.all([
      supabase.from('attendance').select('*').eq('date', today).maybeSingle(),
      supabase.from('work_progress').select('*').eq('date', today).maybeSingle(),
      supabase.from('attendance').select('*').neq('date', today).order('date', { ascending: false }).limit(15),
      supabase.from('work_progress').select('*').neq('date', today).order('date', { ascending: false }).limit(15),
    ]);
    if (attRes.error || progRes.error || attHist.error || progHist.error) {
      setError('Could not load your records. Please refresh.');
      setLoading(false);
      return;
    }
    const att = attRes.data as Attendance | null;
    const prog = progRes.data as WorkProgress | null;
    setAttendance(att);
    setProgress(prog);
    if (att) {
      setStatus(att.status);
      setNotes(att.notes ?? '');
    }
    if (prog) {
      setTasksDone(prog.tasks_done);
      setHours(String(prog.hours_worked));
      setBlockers(prog.blockers ?? '');
    }
    const merged: (Attendance | WorkProgress)[] = [
      ...(attHist.data as Attendance[]),
      ...(progHist.data as WorkProgress[]),
    ];
    merged.sort((a, b) => b.date.localeCompare(a.date));
    setHistory(merged);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function flash(msg: string) {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  }

  async function saveAttendance() {
    setSaving(true);
    setError(null);
    const today = todayISO();
    const payload = { date: today, status, notes: notes.trim() || null };
    const res = attendance
      ? await supabase.from('attendance').update(payload).eq('id', attendance.id).select().maybeSingle()
      : await supabase.from('attendance').insert(payload).select().maybeSingle();
    setSaving(false);
    if (res.error) {
      setError('Could not save attendance: ' + res.error.message);
      return;
    }
    setAttendance(res.data as Attendance);
    flash('Attendance saved');
    load();
  }

  async function checkOut() {
    if (!attendance) return;
    setSaving(true);
    const res = await supabase
      .from('attendance')
      .update({ check_out: new Date().toISOString() })
      .eq('id', attendance.id)
      .select()
      .maybeSingle();
    setSaving(false);
    if (res.error) {
      setError('Could not check out: ' + res.error.message);
      return;
    }
    setAttendance(res.data as Attendance);
    flash('Checked out. See you tomorrow!');
  }

  async function saveProgress() {
    if (!tasksDone.trim()) {
      setError('Please describe what you worked on today.');
      return;
    }
    setSaving(true);
    setError(null);
    const today = todayISO();
    const payload = {
      date: today,
      tasks_done: tasksDone.trim(),
      hours_worked: Number(hours) || 0,
      blockers: blockers.trim() || null,
    };
    const res = progress
      ? await supabase.from('work_progress').update(payload).eq('id', progress.id).select().maybeSingle()
      : await supabase.from('work_progress').insert(payload).select().maybeSingle();
    setSaving(false);
    if (res.error) {
      setError('Could not save progress: ' + res.error.message);
      return;
    }
    setProgress(res.data as WorkProgress);
    flash('Progress saved');
    load();
  }

  const fullName = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? 'there';
  const firstName = fullName.split(' ')[0];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-700 flex items-center justify-center">
              <Briefcase className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-slate-900 font-semibold tracking-tight">OfficeHub</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:block text-sm text-slate-500">{user?.email}</span>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Greeting */}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Good to see you, {firstName}.</h1>
            <p className="mt-1 text-sm text-slate-500">
              {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
          {message && (
            <div className="flex items-center gap-1.5 text-sm font-medium text-teal-700">
              <CheckCircle2 className="w-4 h-4" />
              {message}
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-16 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-teal-700" />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Attendance card */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center">
                  <CalendarCheck className="w-4.5 h-4.5 text-teal-700" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">Daily attendance</h2>
                  <p className="text-xs text-slate-500">Mark your status for today</p>
                </div>
              </div>

              {attendance?.check_out ? (
                <div className="mt-5 rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
                  Checked in at <span className="font-semibold text-slate-900">{formatTime(attendance.check_in)}</span>{' '}
                  and out at <span className="font-semibold text-slate-900">{formatTime(attendance.check_out)}</span>.
                  Day complete.
                </div>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const meta = STATUS_META[opt];
                    const Icon = meta.icon;
                    const selected = status === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setStatus(opt)}
                        className={
                          'flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium transition ' +
                          (selected
                            ? meta.classes
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50')
                        }
                      >
                        <Icon className="w-4 h-4" />
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {!attendance?.check_out && (
                <>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    placeholder="Optional note (e.g. leaving early for an appointment)"
                    className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition resize-none"
                  />
                  <button
                    onClick={saveAttendance}
                    disabled={saving}
                    className="mt-3 w-full flex items-center justify-center gap-2 rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition disabled:opacity-60"
                  >
                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {attendance ? 'Update attendance' : 'Mark attendance'}
                  </button>
                  {attendance?.check_in && (
                    <button
                      onClick={checkOut}
                      disabled={saving}
                      className="mt-2 w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
                    >
                      <Clock className="w-4 h-4" />
                      Check out ({formatTime(attendance.check_in)} in)
                    </button>
                  )}
                </>
              )}
            </section>

            {/* Progress card */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-sky-50 flex items-center justify-center">
                  <ClipboardList className="w-4.5 h-4.5 text-sky-700" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">Work progress</h2>
                  <p className="text-xs text-slate-500">What did you get done today?</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <textarea
                  value={tasksDone}
                  onChange={(e) => setTasksDone(e.target.value)}
                  rows={4}
                  placeholder="Tasks completed today..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition resize-none"
                />
                <div className="flex gap-3">
                  <div className="w-28">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Hours</label>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={0.5}
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Blockers (optional)</label>
                    <input
                      type="text"
                      value={blockers}
                      onChange={(e) => setBlockers(e.target.value)}
                      placeholder="Anything blocking you?"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition"
                    />
                  </div>
                </div>
                <button
                  onClick={saveProgress}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-sky-700 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 transition disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {progress ? 'Update progress' : 'Save progress'}
                </button>
              </div>
            </section>

            {/* History */}
            <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center">
                  <History className="w-4.5 h-4.5 text-slate-600" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900">Recent history</h2>
                  <p className="text-xs text-slate-500">Your last entries</p>
                </div>
              </div>

              {history.length === 0 ? (
                <p className="mt-5 text-sm text-slate-500">
                  Nothing yet — your attendance and progress entries will appear here.
                </p>
              ) : (
                <ul className="mt-5 divide-y divide-slate-100">
                  {history.map((entry) => {
                    const isAttendance = 'status' in entry;
                    const daysAgo = Math.round(
                      (Date.now() - new Date(entry.date + 'T00:00:00').getTime()) / 86400000,
                    );
                    return (
                      <li key={entry.id} className="py-3 flex items-start gap-3">
                        <span
                          className={
                            'mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ' +
                            (isAttendance ? 'bg-teal-600' : 'bg-sky-600')
                          }
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2">
                            <span className="text-sm font-medium text-slate-900">{formatDate(entry.date)}</span>
                            <span className="text-xs text-slate-400">
                              {daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm text-slate-600 line-clamp-2">
                            {isAttendance
                              ? `${STATUS_META[(entry as Attendance).status].label}${
                                  (entry as Attendance).notes ? ' — ' + (entry as Attendance).notes : ''
                                }`
                              : `${(entry as WorkProgress).tasks_done} (${(entry as WorkProgress).hours_worked}h)`}
                          </p>
                        </div>
                        <span
                          className={
                            'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ' +
                            (isAttendance ? 'bg-teal-50 text-teal-700' : 'bg-sky-50 text-sky-700')
                          }
                        >
                          {isAttendance ? 'Attendance' : 'Progress'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
