"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidHHMM = isValidHHMM;
exports.sanitizeDispatchId = sanitizeDispatchId;
exports.normalizeNotificationSettings = normalizeNotificationSettings;
exports.dateAndTimeToLocalEpochMinutes = dateAndTimeToLocalEpochMinutes;
exports.getZonedLocalClock = getZonedLocalClock;
exports.collectDueNotificationCandidates = collectDueNotificationCandidates;
const WEEKDAY_MAP = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
};
function isValidHHMM(value) {
    return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
function sanitizeDispatchId(raw) {
    return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}
function normalizeNotificationSettings(input, legacyBrowserNotifications) {
    const leadRaw = Number(input?.leadTimeMinutes);
    const leadTimeMinutes = Number.isFinite(leadRaw)
        ? Math.max(0, Math.min(1440, Math.round(leadRaw)))
        : 15;
    return {
        enabled: typeof input?.enabled === 'boolean'
            ? input.enabled
            : Boolean(legacyBrowserNotifications),
        leadTimeMinutes,
        defaultReminderHour: isValidHHMM(input?.defaultReminderHour)
            ? input.defaultReminderHour
            : '08:00',
        habitReminderHour: isValidHHMM(input?.habitReminderHour)
            ? input.habitReminderHour
            : '08:00',
        types: {
            tasks: input?.types?.tasks ?? true,
            calendarSchedule: input?.types?.calendarSchedule ?? true,
            reminders: input?.types?.reminders ?? true,
            habits: input?.types?.habits ?? true,
            workouts: input?.types?.workouts ?? true,
            goals: input?.types?.goals ?? true,
        },
    };
}
function dateAndTimeToLocalEpochMinutes(dateStr, timeStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !isValidHHMM(timeStr)) {
        return null;
    }
    const [y, m, d] = dateStr.split('-').map(Number);
    const [hh, mm] = timeStr.split(':').map(Number);
    const utcMs = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
    return Math.floor(utcMs / 60000);
}
function getZonedLocalClock(date = new Date(), timeZone = 'Asia/Jakarta') {
    let effectiveTz = timeZone || 'Asia/Jakarta';
    try {
        Intl.DateTimeFormat('en-US', { timeZone: effectiveTz }).format(date);
    }
    catch {
        effectiveTz = 'Asia/Jakarta';
    }
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: effectiveTz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        weekday: 'short',
        hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const map = {};
    for (const part of parts) {
        if (part.type !== 'literal') {
            map[part.type] = part.value;
        }
    }
    const year = map.year || '1970';
    const month = map.month || '01';
    const day = map.day || '01';
    const hour = map.hour === '24' ? '00' : map.hour || '00';
    const minute = map.minute || '00';
    const weekday = WEEKDAY_MAP[map.weekday ?? 'Sun'] ?? 0;
    const dateStr = `${year}-${month}-${day}`;
    const timeStr = `${hour}:${minute}`;
    const epochMinutes = dateAndTimeToLocalEpochMinutes(dateStr, timeStr) ?? 0;
    return { dateStr, timeStr, weekday, epochMinutes };
}
function formatLeadTimeNotice(leadTimeMinutes) {
    if (leadTimeMinutes <= 0)
        return 'Sekarang';
    if (leadTimeMinutes < 60)
        return `Dalam ${leadTimeMinutes} menit`;
    if (leadTimeMinutes === 60)
        return 'Dalam 1 jam';
    if (leadTimeMinutes === 120)
        return 'Dalam 2 jam';
    if (leadTimeMinutes === 1440)
        return 'Besok';
    const hours = Math.round(leadTimeMinutes / 60);
    return `Dalam ${hours} jam`;
}
function collectDueNotificationCandidates(params) {
    const { settings } = params;
    if (!settings.enabled)
        return [];
    const clock = getZonedLocalClock(params.now ?? new Date(), params.timeZone);
    const windowMinutes = params.windowMinutes ?? 10;
    const maxTriggerEpoch = clock.epochMinutes;
    const minTriggerEpoch = clock.epochMinutes - windowMinutes;
    const candidates = [];
    const seenKeys = new Set();
    const pushCandidate = (candidate, dedupeSlotKey) => {
        if (candidate.triggerAtEpochMin < minTriggerEpoch ||
            candidate.triggerAtEpochMin > maxTriggerEpoch) {
            return;
        }
        if (seenKeys.has(dedupeSlotKey))
            return;
        seenKeys.add(dedupeSlotKey);
        candidates.push(candidate);
    };
    for (const task of params.tasks) {
        if (task.status !== 'active')
            continue;
        const dueDate = task.dueDate || '';
        const scheduledTime = task.scheduledTime || '';
        const reminderTime = task.reminderTime || '';
        const hasDueDate = /^\d{4}-\d{2}-\d{2}$/.test(dueDate);
        const hasScheduledTime = isValidHHMM(scheduledTime);
        const hasReminderTime = Boolean(task.reminderEnabled) && isValidHHMM(reminderTime);
        if (hasDueDate) {
            if (hasScheduledTime && (settings.types.calendarSchedule || settings.types.tasks)) {
                const eventEpoch = dateAndTimeToLocalEpochMinutes(dueDate, scheduledTime);
                if (eventEpoch !== null) {
                    const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
                    const isSchedulePrimary = settings.types.calendarSchedule;
                    const sourceType = isSchedulePrimary ? 'schedule' : 'task';
                    const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
                    const occurrenceKey = `${dueDate}_${scheduledTime.replace(':', '-')}_${leadSuffix}`;
                    const duration = Number(task.durationMinutes) || 0;
                    pushCandidate({
                        dispatchId: sanitizeDispatchId(`${sourceType}_${task.id}_${occurrenceKey}`),
                        sourceType,
                        sourceId: task.id,
                        occurrenceKey,
                        triggerAtEpochMin,
                        eventLabelTime: scheduledTime,
                        title: isSchedulePrimary ? `Jadwal: ${task.title}` : `Tugas: ${task.title}`,
                        body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Pukul ${scheduledTime}${duration > 0 ? ` (${duration} mnt)` : ''}`,
                        targetUrl: isSchedulePrimary ? '/planner/schedule' : '/planner/tasks',
                    }, `task_slot_${task.id}_${triggerAtEpochMin}`);
                }
            }
            else if (!hasScheduledTime && settings.types.tasks) {
                const eventEpoch = dateAndTimeToLocalEpochMinutes(dueDate, settings.defaultReminderHour);
                if (eventEpoch !== null) {
                    const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
                    const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
                    const occurrenceKey = `${dueDate}_due_${leadSuffix}`;
                    pushCandidate({
                        dispatchId: sanitizeDispatchId(`task_${task.id}_${occurrenceKey}`),
                        sourceType: 'task',
                        sourceId: task.id,
                        occurrenceKey,
                        triggerAtEpochMin,
                        eventLabelTime: settings.defaultReminderHour,
                        title: `Tenggat Tugas: ${task.title}`,
                        body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Jatuh tempo ${dueDate}`,
                        targetUrl: '/planner/tasks',
                    }, `task_slot_${task.id}_${triggerAtEpochMin}`);
                }
            }
        }
        if (hasReminderTime && settings.types.reminders) {
            const targetDate = hasDueDate ? dueDate : clock.dateStr;
            const eventEpoch = dateAndTimeToLocalEpochMinutes(targetDate, reminderTime);
            if (eventEpoch !== null) {
                const occurrenceKey = `${targetDate}_${reminderTime.replace(':', '-')}_rem`;
                pushCandidate({
                    dispatchId: sanitizeDispatchId(`reminder_${task.id}_${occurrenceKey}`),
                    sourceType: 'reminder',
                    sourceId: task.id,
                    occurrenceKey,
                    triggerAtEpochMin: eventEpoch,
                    eventLabelTime: reminderTime,
                    title: `Pengingat: ${task.title}`,
                    body: `Waktunya mengerjakan pengingat pribadi (${reminderTime})`,
                    targetUrl: '/planner/reminders',
                }, `task_slot_${task.id}_${eventEpoch}`);
            }
        }
    }
    if (settings.types.habits) {
        const completedToday = new Set(params.habitLogs
            .filter((log) => log.status === 'completed' && log.date === clock.dateStr)
            .map((log) => log.habitId));
        for (const habit of params.habits) {
            if (habit.status !== 'active')
                continue;
            const scheduledDays = Array.isArray(habit.scheduledDays) ? habit.scheduledDays : [];
            const isScheduledToday = habit.scheduleType === 'daily' || scheduledDays.includes(clock.weekday);
            if (!isScheduledToday || completedToday.has(habit.id))
                continue;
            const habitHour = habit.reminderEnabled && isValidHHMM(habit.reminderTime)
                ? habit.reminderTime
                : settings.habitReminderHour;
            const eventEpoch = dateAndTimeToLocalEpochMinutes(clock.dateStr, habitHour);
            if (eventEpoch !== null) {
                const occurrenceKey = `${clock.dateStr}_${habitHour.replace(':', '-')}`;
                pushCandidate({
                    dispatchId: sanitizeDispatchId(`habit_${habit.id}_${occurrenceKey}`),
                    sourceType: 'habit',
                    sourceId: habit.id,
                    occurrenceKey,
                    triggerAtEpochMin: eventEpoch,
                    eventLabelTime: habitHour,
                    title: `Kebiasaan Hari Ini: ${habit.title}`,
                    body: `Jangan lupa catat progres kebiasaan (${habit.category || 'Pribadi'}) pukul ${habitHour}.`,
                    targetUrl: `/growth/habits/${habit.id}`,
                }, `habit_${habit.id}_${occurrenceKey}`);
            }
        }
    }
    if (settings.types.workouts) {
        for (const workout of params.workouts) {
            if (workout.status !== 'active')
                continue;
            if (!/^\d{4}-\d{2}-\d{2}$/.test(workout.date || ''))
                continue;
            const workoutTime = workout.reminderEnabled && isValidHHMM(workout.reminderTime)
                ? workout.reminderTime
                : isValidHHMM(workout.scheduledTime)
                    ? workout.scheduledTime
                    : settings.defaultReminderHour;
            const eventEpoch = dateAndTimeToLocalEpochMinutes(workout.date, workoutTime);
            if (eventEpoch !== null) {
                const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
                const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
                const occurrenceKey = `${workout.date}_${workoutTime.replace(':', '-')}_${leadSuffix}`;
                pushCandidate({
                    dispatchId: sanitizeDispatchId(`workout_${workout.id}_${occurrenceKey}`),
                    sourceType: 'workout',
                    sourceId: workout.id,
                    occurrenceKey,
                    triggerAtEpochMin,
                    eventLabelTime: workoutTime,
                    title: `Latihan: ${workout.title}`,
                    body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · ${workout.category || 'Workout'} (${workout.durationMinutes || 30} mnt) pukul ${workoutTime}`,
                    targetUrl: '/health/workouts',
                }, `workout_${workout.id}_${occurrenceKey}`);
            }
        }
    }
    if (settings.types.goals) {
        for (const goal of params.goals) {
            if (goal.status !== 'active')
                continue;
            const targetDate = goal.targetDate || '';
            if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate))
                continue;
            const goalTime = goal.reminderEnabled && isValidHHMM(goal.reminderTime)
                ? goal.reminderTime
                : settings.defaultReminderHour;
            const eventEpoch = dateAndTimeToLocalEpochMinutes(targetDate, goalTime);
            if (eventEpoch !== null) {
                const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
                const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
                const occurrenceKey = `${targetDate}_${goalTime.replace(':', '-')}_${leadSuffix}`;
                pushCandidate({
                    dispatchId: sanitizeDispatchId(`goal_${goal.id}_${occurrenceKey}`),
                    sourceType: 'goal',
                    sourceId: goal.id,
                    occurrenceKey,
                    triggerAtEpochMin,
                    eventLabelTime: goalTime,
                    title: `Target Tujuan: ${goal.title}`,
                    body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Tenggat ${targetDate}`,
                    targetUrl: `/growth/goals/${goal.id}`,
                }, `goal_${goal.id}_${occurrenceKey}`);
            }
        }
        for (const ms of params.milestones) {
            if (ms.status !== 'active')
                continue;
            const dueDate = ms.dueDate || '';
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))
                continue;
            const eventEpoch = dateAndTimeToLocalEpochMinutes(dueDate, settings.defaultReminderHour);
            if (eventEpoch !== null) {
                const triggerAtEpochMin = eventEpoch - settings.leadTimeMinutes;
                const leadSuffix = settings.leadTimeMinutes > 0 ? `lead${settings.leadTimeMinutes}` : 'ontime';
                const occurrenceKey = `${dueDate}_${leadSuffix}`;
                pushCandidate({
                    dispatchId: sanitizeDispatchId(`goal_ms_${ms.id}_${occurrenceKey}`),
                    sourceType: 'goal',
                    sourceId: ms.id,
                    occurrenceKey,
                    triggerAtEpochMin,
                    eventLabelTime: settings.defaultReminderHour,
                    title: `Milestone Tujuan: ${ms.title}`,
                    body: `${formatLeadTimeNotice(settings.leadTimeMinutes)} · Jatuh tempo ${dueDate}`,
                    targetUrl: `/growth/goals/${ms.goalId}`,
                }, `goal_ms_${ms.id}_${occurrenceKey}`);
            }
        }
    }
    return candidates;
}
//# sourceMappingURL=notificationPlanner.js.map