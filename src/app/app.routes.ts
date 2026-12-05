import { Routes } from '@angular/router';
import { authGuard, challengeGuard, guestGuard } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tarefas' },
  {
    path: 'login',
    title: 'Entrar · Task Manager',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'cadastro',
    title: 'Criar conta · Task Manager',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register/register').then((m) => m.RegisterPage),
  },
  {
    path: 'social/:provider',
    title: 'Entrar · Task Manager',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/social/social').then((m) => m.SocialPage),
  },
  {
    path: 'verificar',
    title: 'Verificação · Task Manager',
    canActivate: [challengeGuard],
    loadComponent: () => import('./pages/verify/verify').then((m) => m.VerifyPage),
  },
  {
    path: 'recuperar-senha',
    title: 'Recuperar senha · Task Manager',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/forgot/forgot').then((m) => m.ForgotPage),
  },
  {
    path: 'tarefas',
    title: 'Minhas tarefas · Task Manager',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/tasks/tasks').then((m) => m.TasksPage),
  },
  {
    path: 'perfil',
    title: 'Meu perfil · Task Manager',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile').then((m) => m.ProfilePage),
  },
  { path: '**', redirectTo: 'tarefas' },
];
