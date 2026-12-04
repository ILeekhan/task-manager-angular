import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from './core/theme.service';
import { ToastContainer } from './shared/toast-container';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastContainer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#conteudo">Pular para o conteúdo</a>
    <div id="conteudo"><router-outlet /></div>
    <app-toasts />
  `,
})
export class App {
  // Instancia o tema logo na inicialização (aplica Dia/Noite antes da primeira tela).
  protected readonly theme = inject(ThemeService);
}
