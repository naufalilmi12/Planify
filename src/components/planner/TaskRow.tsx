import { motion, useReducedMotion } from 'motion/react';
import { Pencil, Trash2 } from 'lucide-react';
import type { PlannerTask } from '@/src/types/planner';
import type { TimeFormatOption } from '@/src/types/user';
import { AnimatedCheckbox } from '@/src/components/planner/AnimatedCheckbox';
import {
  formatShortIndonesianDate,
  formatTimePreference,
  getTodayDateString,
} from '@/src/utils/date';

interface TaskRowProps {
  task: PlannerTask;
  timeFormat?: TimeFormatOption;
  onToggleComplete: (task: PlannerTask) => void;
  onEdit: (task: PlannerTask) => void;
  onDelete: (task: PlannerTask) => void;
  compact?: boolean;
}

const PRIORITY_LABELS: Record<PlannerTask['priority'], string> = {
  low: 'Prioritas Rendah',
  medium: 'Prioritas Sedang',
  high: 'Prioritas Tinggi',
};

export function TaskRow({
  task,
  timeFormat = '24h',
  onToggleComplete,
  onEdit,
  onDelete,
  compact = false,
}: TaskRowProps) {
  const prefersReducedMotion = useReducedMotion();
  const isCompleted = task.status === 'completed';
  const todayStr = getTodayDateString();
  const isOverdue = !isCompleted && Boolean(task.dueDate) && task.dueDate < todayStr;

  const metadataParts: string[] = [PRIORITY_LABELS[task.priority]];
  if (task.dueDate) {
    metadataParts.push(
      task.dueDate === todayStr ? 'Hari ini' : formatShortIndonesianDate(task.dueDate)
    );
  }
  if (task.scheduledTime) {
    metadataParts.push(formatTimePreference(task.scheduledTime, timeFormat));
  }
  if (task.reminderEnabled && task.reminderTime) {
    metadataParts.push(`Pengingat ${formatTimePreference(task.reminderTime, timeFormat)}`);
  }

  return (
    <motion.div
      layout={!prefersReducedMotion}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={[
        'flex items-start justify-between gap-3 px-4 transition-colors hover:bg-[#F7F3EF]/60 dark:hover:bg-[#F7F3EF]/5',
        compact ? 'py-2.5' : 'py-3.5',
      ].join(' ')}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <AnimatedCheckbox
          checked={isCompleted}
          onChange={() => onToggleComplete(task)}
          label={isCompleted ? `Tandai ${task.title} belum selesai` : `Selesaikan ${task.title}`}
        />

        <div className="min-w-0 flex-1 pt-2 space-y-1">
          <p
            className={[
              'text-sm font-medium transition-opacity duration-150 break-words',
              isCompleted
                ? 'line-through text-[#29242A]/45 dark:text-[#F7F3EF]/45'
                : 'text-[#29242A] dark:text-[#F7F3EF]',
            ].join(' ')}
          >
            {task.title}
          </p>

          {task.notes && !compact && (
            <p className="text-xs text-[#29242A]/65 dark:text-[#F7F3EF]/68 line-clamp-2 leading-relaxed">
              {task.notes}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
            {isOverdue && (
              <>
                <span className="font-semibold text-[#783B4B] dark:text-[#F7F3EF] dark:bg-[#783B4B] dark:px-1.5 dark:py-0.5 dark:rounded">
                  Terlambat
                </span>
                <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                  ·
                </span>
              </>
            )}
            {metadataParts.map((part, idx) => (
              <span
                key={`${part}-${idx}`}
                className="inline-flex items-center gap-2 text-[#29242A]/58 dark:text-[#F7F3EF]/62"
              >
                <span>{part}</span>
                {idx < metadataParts.length - 1 && (
                  <span aria-hidden="true" className="text-[#29242A]/30 dark:text-[#F7F3EF]/30">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0 pt-0.5">
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Edit ${task.title}`}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/65 hover:bg-[#29242A]/8 dark:hover:bg-[#F7F3EF]/10 hover:text-[#29242A] dark:hover:text-[#F7F3EF] transition-colors"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task)}
          aria-label={`Hapus ${task.title}`}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#29242A]/55 dark:text-[#F7F3EF]/65 hover:bg-[#783B4B]/10 dark:hover:bg-[#783B4B]/40 hover:text-[#783B4B] dark:hover:text-[#F7F3EF] transition-colors"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}
