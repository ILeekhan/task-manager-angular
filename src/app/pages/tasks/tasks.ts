import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import {
  Filter,
  MAX_TITLE,
  Priority,
  SortBy,
  Task,
  TaskService,
  todayIso,
} from '../../core/task.service';
import { ToastService } from '../../core/toast.service';
import { AppHeader } from '../../shared/app-header';

@Component({
  selector: 'app-tasks',
  imports: [FormsModule, AppHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tasks.html',
})
export class TasksPage {
  protected readonly auth = inject(AuthService);
  protected readonly tasks = inject(TaskService);
  private readonly toast = inject(ToastService);

  protected readonly maxTitle = MAX_TITLE;
  protected readonly today = todayIso();
  protected readonly newTitle = signal('');
  protected readonly newPriority = signal<Priority>('media');
  protected readonly newDue = signal('');
  protected readonly editingId = signal<string | null>(null);
  protected readonly editTitle = signal('');

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'todas', label: 'Todas' },
    { value: 'pendentes', label: 'Pendentes' },
    { value: 'concluidas', label: 'Concluídas' },
  ];
  protected readonly priorities: { value: Priority; label: string }[] = [
    { value: 'alta', label: 'Alta' },
    { value: 'media', label: 'Média' },
    { value: 'baixa', label: 'Baixa' },
  ];
  protected readonly sorts: { value: SortBy; label: string }[] = [
    { value: 'recentes', label: 'Mais recentes' },
    { value: 'prazo', label: 'Prazo' },
    { value: 'prioridade', label: 'Prioridade' },
  ];

  protected readonly greeting = computed(() => {
    const h = new Date().getHours();
    const first = this.auth.currentUser()?.name.split(' ')[0] ?? '';
    return `${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}, ${first}!`;
  });

  constructor() {
    effect(() => {
      const id = this.auth.currentUser()?.id;
      if (id) this.tasks.load(id);
    });
  }

  protected add(): void {
    const t = this.tasks.add(this.newTitle(), this.newPriority(), this.newDue() || null);
    if (!t) {
      this.toast.error('Digite o nome da tarefa.');
      return;
    }
    this.newTitle.set('');
    this.newDue.set('');
    this.newPriority.set('media');
  }

  protected toggle(t: Task): void {
    this.tasks.toggle(t.id);
    if (!t.done && this.tasks.stats().pending === 0)
      this.toast.success('🎉 Tudo concluído! Mandou bem!');
  }

  protected remove(t: Task): void {
    const removed = this.tasks.remove(t.id);
    if (!removed) return;
    this.toast.show(`Tarefa "${t.title}" removida.`, 'info', {
      actionLabel: 'Desfazer',
      action: () => this.tasks.restore(removed.task, removed.index),
      duration: 6000,
    });
  }

  protected startEdit(t: Task): void {
    this.editingId.set(t.id);
    this.editTitle.set(t.title);
    queueMicrotask(() =>
      (document.getElementById('edit-' + t.id) as HTMLInputElement | null)?.select(),
    );
  }

  protected saveEdit(t: Task): void {
    if (this.editingId() !== t.id) return;
    if (!this.tasks.update(t.id, { title: this.editTitle() })) {
      this.toast.error('O título não pode ficar vazio.');
      return;
    }
    this.editingId.set(null);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected setPriority(t: Task, p: Priority): void {
    this.tasks.update(t.id, { priority: p });
  }

  protected setDue(t: Task, due: string): void {
    this.tasks.update(t.id, { dueDate: due || null });
  }

  protected clearCompleted(): void {
    const removed = this.tasks.clearCompleted();
    if (!removed.length) return;
    this.toast.show(`${removed.length} tarefa(s) concluída(s) removida(s).`, 'info', {
      actionLabel: 'Desfazer',
      action: () => this.tasks.restoreMany(removed),
      duration: 6000,
    });
  }

  protected dueLabel(t: Task): string {
    if (!t.dueDate) return '';
    if (t.dueDate === this.today) return 'Hoje';
    const [y, m, d] = t.dueDate.split('-');
    return `${d}/${m}/${y}`;
  }

  protected isOverdue(t: Task): boolean {
    return !t.done && !!t.dueDate && t.dueDate < this.today;
  }

  protected priorityLabel(p: Priority): string {
    return p === 'alta' ? 'Alta' : p === 'media' ? 'Média' : 'Baixa';
  }
}
