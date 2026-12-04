import { TestBed } from '@angular/core/testing';
import { TaskService, todayIso } from './task.service';

describe('TaskService', () => {
  let svc: TaskService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    svc = TestBed.inject(TaskService);
    svc.load('u1');
  });

  it('adiciona, ignora vazias e persiste por usuário', () => {
    expect(svc.add('   ')).toBeNull();
    svc.add('  Estudar   Angular ', 'alta');
    expect(svc.tasks()[0].title).toBe('Estudar Angular');
    svc.load('u2');
    expect(svc.tasks()).toEqual([]);
    svc.load('u1');
    expect(svc.tasks().length).toBe(1);
  });

  it('conclui, edita, remove e desfaz', () => {
    const t = svc.add('A')!;
    svc.toggle(t.id);
    expect(svc.stats()).toMatchObject({ total: 1, done: 1, percent: 100 });
    expect(svc.update(t.id, { title: '  ' })).toBe(false);
    svc.update(t.id, { title: 'B' });
    expect(svc.tasks()[0].title).toBe('B');
    const removed = svc.remove(t.id)!;
    expect(svc.tasks()).toEqual([]);
    svc.restore(removed.task, removed.index);
    expect(svc.tasks()[0].id).toBe(t.id);
  });

  it('filtra, busca sem acento e ordena', () => {
    svc.add('Comprar pão', 'baixa', '2099-01-02');
    svc.add('Reunião', 'alta', '2099-01-01');
    const done = svc.add('Feito', 'media')!;
    svc.toggle(done.id);

    svc.search.set('reuniao');
    expect(svc.visible().map((t) => t.title)).toEqual(['Reunião']);
    svc.search.set('');

    svc.filter.set('pendentes');
    expect(svc.visible().length).toBe(2);
    svc.filter.set('concluidas');
    expect(svc.visible().map((t) => t.title)).toEqual(['Feito']);
    svc.filter.set('todas');

    svc.sortBy.set('prazo');
    expect(svc.visible().map((t) => t.title)).toEqual(['Reunião', 'Comprar pão', 'Feito']);
    svc.sortBy.set('prioridade');
    expect(svc.visible()[0].title).toBe('Reunião');
  });

  it('conta atrasadas e limpa concluídas', () => {
    svc.add('Atrasada', 'media', '2000-01-01');
    svc.add('Hoje', 'media', todayIso());
    const d = svc.add('Ok')!;
    svc.toggle(d.id);
    expect(svc.stats().overdue).toBe(1);
    expect(svc.clearCompleted().length).toBe(1);
    expect(svc.tasks().length).toBe(2);
  });
});
