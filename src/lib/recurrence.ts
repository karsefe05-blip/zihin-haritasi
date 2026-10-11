import { fromKey, weekdayIndex } from './dates';
import type { Task } from './types';

export function occursOn(task: Task, dateKey: string): boolean {
  if (dateKey < task.startDate) return false;
  switch (task.repeat) {
    case 'none':
      return dateKey === task.startDate;
    case 'daily':
      return true;
    case 'weekly':
      return (task.weekdays & (1 << weekdayIndex(fromKey(dateKey)))) !== 0;
  }
}

export function doneKey(taskId: number, dateKey: string): string {
  return `${taskId}|${dateKey}`;
}

export function describeRepeat(task: Task): string {
  if (task.repeat === 'daily') return 'Her gün';
  if (task.repeat === 'weekly') {
    const names = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
    return names.filter((_, i) => task.weekdays & (1 << i)).join(', ');
  }
  return '';
}
