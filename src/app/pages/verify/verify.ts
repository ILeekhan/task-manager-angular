import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AuthShell } from '../../shared/auth-shell';
import { safeReturnUrl } from '../login/login';

@Component({
  selector: 'app-verify',
  imports: [FormsModule, AuthShell],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './verify.html',
})
export class VerifyPage {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly voltar = input<string>();

  protected readonly code = signal('');
  protected readonly error = signal('');
  protected readonly loading = signal(false);
  private readonly now = signal(Date.now());

  protected readonly ch = this.auth.challenge;
  protected readonly heading = computed(() => {
    const p = this.ch()?.purpose;
    return p === 'register'
      ? 'Confirme sua conta 🔐'
      : p === 'reset'
        ? 'Recuperar senha 🔑'
        : 'Verificação em 2 etapas 🔐';
  });
  protected readonly expiresIn = computed(() =>
    Math.max(0, Math.ceil(((this.ch()?.expiresAt ?? 0) - this.now()) / 1000)),
  );
  protected readonly resendIn = computed(() =>
    Math.max(0, Math.ceil(((this.ch()?.resendAt ?? 0) - this.now()) / 1000)),
  );

  constructor() {
    const t = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
  }

  protected mmss(s: number): string {
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  protected onCode(value: string): void {
    const digits = value.replace(/\D/g, '').slice(0, 6);
    this.code.set(digits);
    this.error.set('');
    if (digits.length === 6) void this.submit();
  }

  protected async submit(): Promise<void> {
    if (this.loading()) return;
    if (this.code().length !== 6) {
      this.error.set('Digite os 6 números do código.');
      return;
    }
    const purpose = this.ch()?.purpose;
    this.loading.set(true);
    const r = await this.auth.verifyCode(this.code());
    this.loading.set(false);
    if (r.status === 'ok') {
      void this.router.navigateByUrl(
        purpose === 'reset' ? '/recuperar-senha' : safeReturnUrl(this.voltar()),
      );
    } else if (r.status === 'error') {
      this.error.set(r.message);
      this.code.set('');
      if (!this.ch()) setTimeout(() => void this.router.navigate(['/login']), 1500);
    }
  }

  protected async resend(): Promise<void> {
    const r = await this.auth.resendCode();
    this.code.set('');
    this.error.set(r.status === 'error' ? r.message : '');
    this.now.set(Date.now());
  }

  protected cancel(): void {
    this.auth.cancelChallenge();
    void this.router.navigate(['/login']);
  }
}
