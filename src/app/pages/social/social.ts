import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthResult, AuthService } from '../../core/auth.service';
import { PROVIDER_DOMAINS, SocialProvider } from '../../core/br';
import { errorMessage } from '../../core/validators';
import { AuthShell } from '../../shared/auth-shell';
import { buildProfileGroup, ProfileFields } from '../../shared/profile-fields';

/**
 * Login com Gmail (Google) ou Hotmail/Outlook (Microsoft) — fluxo simulado.
 * Na primeira vez pedimos CPF, nascimento (+18), celular e foto para completar o cadastro.
 */
@Component({
  selector: 'app-social',
  imports: [ReactiveFormsModule, RouterLink, AuthShell, ProfileFields],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './social.html',
})
export class SocialPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly provider = input.required<string>();

  protected readonly p = computed<SocialProvider>(() =>
    this.provider() === 'microsoft' ? 'microsoft' : 'google',
  );
  protected readonly label = computed(() =>
    this.p() === 'google' ? 'Google (Gmail)' : 'Microsoft (Hotmail/Outlook)',
  );
  protected readonly domains = computed(() =>
    PROVIDER_DOMAINS[this.p()].map((d) => '@' + d).join(', '),
  );

  protected readonly step = signal<'email' | 'profile'>('email');
  protected readonly emailForm = this.fb.group({ email: ['', Validators.required] });
  protected readonly email = this.emailForm.controls.email;
  protected readonly profileForm = this.fb.group({
    profile: buildProfileGroup(this.fb),
    terms: [false, Validators.requiredTrue],
  });
  protected readonly profile = this.profileForm.controls.profile;
  protected readonly terms = this.profileForm.controls.terms;
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly err = errorMessage;

  protected async continue(): Promise<void> {
    this.error.set('');
    if (this.email.invalid) {
      this.email.markAsTouched();
      return;
    }
    this.loading.set(true);
    const r = await this.auth.socialSignIn(this.p(), this.email.value);
    this.loading.set(false);
    if (r.status === 'needs-profile') {
      const local = r.email.split('@')[0].replace(/[._-]+/g, ' ');
      this.profile.controls.name.setValue(local.replace(/\b\w/g, (c) => c.toUpperCase()));
      this.step.set('profile');
    } else this.handle(r);
  }

  protected async finish(): Promise<void> {
    this.error.set('');
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.error.set('Revise os campos destacados.');
      return;
    }
    this.loading.set(true);
    const r = await this.auth.completeSocialProfile(
      this.p(),
      this.email.value,
      this.profile.getRawValue(),
    );
    this.loading.set(false);
    this.handle(r);
  }

  private handle(r: AuthResult): void {
    if (r.status === 'ok') void this.router.navigate(['/tarefas']);
    else if (r.status === 'challenge') void this.router.navigate(['/verificar']);
    else if (r.status === 'error') this.error.set(r.message);
  }
}
