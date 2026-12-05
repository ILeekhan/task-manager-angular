import { computed, Injectable, signal } from '@angular/core';
import { randomId } from './crypto';
import { readJson, writeJson } from './storage';

export type Priority = 'baixa' | 'media' | 'alta';
export type Filter = 'todas' | 'pendentes' | 'concluidas';
export type SortBy = 'recentes' | 'prazo' | 'prioridade';

export interface Task {
  id: string;
  title: string;
  done: boolean;
  priority: Priority;
  dueDate: string | null; // AAAA-MM-DD
  createdAt: number;
  completedAt: number | null;
}

const PRIORITY_WEIGHT: Record<Priority, number> = { alta: 0, media: 1, baixa: 2 };
export const MAX_TITLE = 140;

export function todayIso(now = new Date()): string {
  const off = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - off).toISOString().slice(0, 10);
}

/** Tarefas salvas por usuário no navegador. */
@Injectable({ providedIn: 'root' })
export class TaskService {
  private userId: string | null = null;
  readonly tasks = signal<Task[]>([]);
  readonly filter = signal<Filter>('todas');
  readonly search = signal('');
  readonly sortBy = signal<SortBy>('recentes');

  readonly stats = computed(() => {
    const list = this.tasks();
    const done = list.filter((t) => t.done).length;
    const today = todayIso();
    const overdue = list.filter((t) => !t.done && t.dueDate && t.dueDate < today).length;
    return {
      total: list.length,
      done,
      pending: list.length - done,
      overdue,
      percent: list.length ? Math.round((done / list.length) * 100) : 0,
    };
  });

  readonly visible = computed(() => {
    const term = this.normalize(this.search());
    const f = this.filter();
    const sort = this.sortBy();
    return this.tasks()
      .filter((t) => (f === 'pendentes' ? !t.done : f === 'concluidas' ? t.done : true))
      .filter((t) => !term || this.normalize(t.title).includes(term))
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (sort === 'prioridade') {
          const d = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
          if (d) return d;
        }
        if (sort === 'prazo') {
          if (a.dueDate !== b.dueDate) {
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return a.dueDate < b.dueDate ? -1 : 1;
          }
        }
        return b.createdAt - a.createdAt;
      });
  });

  load(userId: string): void {
    this.userId = userId;
    const saved = readJson<Task[]>(this.key(), []);
    this.tasks.set(
      Array.isArray(saved) ? saved.filter((t) => t && typeof t.title === 'string') : [],
    );
  }

  add(title: string, priority: Priority = 'media', dueDate: string | null = null): Task | null {
    const clean = title.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE);
    if (!clean) return null;
    const task: Task = {
      id: randomId(),
      title: clean,
      done: false,
      priority,
      dueDate: dueDate || null,
      createdAt: Date.now(),
      completedAt: null,
    };
    this.commit([task, ...this.tasks()]);
    return task;
  }

  toggle(id: string): void {
    this.commit(
      this.tasks().map((t) =>
        t.id === id ? { ...t, done: !t.done, completedAt: t.done ? null : Date.now() } : t,
      ),
    );
  }

  update(id: string, patch: Partial<Pick<Task, 'title' | 'priority' | 'dueDate'>>): boolean {
    if (patch.title !== undefined) {
      patch.title = patch.title.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE);
      if (!patch.title) return false;
    }
    this.commit(this.tasks().map((t) => (t.id === id ? { ...t, ...patch } : t)));
    return true;
  }

  /** Remove e devolve a tarefa (para permitir "desfazer"). */
  remove(id: string): { task: Task; index: number } | null {
    const list = this.tasks();
    const index = list.findIndex((t) => t.id === id);
    if (index < 0) return null;
    this.commit(list.filter((t) => t.id !== id));
    return { task: list[index], index };
  }

  restore(task: Task, index: number): void {
    const list = [...this.tasks()];
    list.splice(Math.min(index, list.length), 0, task);
    this.commit(list);
  }

  clearCompleted(): Task[] {
    const removed = this.tasks().filter((t) => t.done);
    this.commit(this.tasks().filter((t) => !t.done));
    return removed;
  }

  restoreMany(tasks: Task[]): void {
    this.commit([...this.tasks(), ...tasks]);
  }

  private commit(list: Task[]): void {
    this.tasks.set(list);
    if (this.userId) writeJson(this.key(), list);
  }

  private key(): string {
    return `tm.tasks.${this.userId}`;
  }

  private normalize(s: string): string {
    return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  }
}
