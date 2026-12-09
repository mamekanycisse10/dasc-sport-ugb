import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIf } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { NavbarComponent } from '../navbar/navbar.component';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [RouterLink, NgIf, FormsModule, ReactiveFormsModule, NavbarComponent, IconComponent],
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css']
})
export class ContactComponent {
  lang = inject(LanguageService);
  private messageService = inject(MessageService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);

  sending = signal(false);
  sent = signal(false);

  form = this.fb.group({
    nomExpediteur: ['', Validators.required],
    emailExpediteur: ['', [Validators.required, Validators.email]],
    sujet: ['', Validators.required],
    contenu: ['', Validators.required]
  });

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toastService.warning(this.lang.t('contact.toast_req'));
      return;
    }
    this.sending.set(true);
    const { nomExpediteur, emailExpediteur, sujet, contenu } = this.form.value;
    this.messageService.sendPublic({
      nomExpediteur: nomExpediteur!,
      emailExpediteur: emailExpediteur!,
      sujet: sujet!,
      contenu: contenu!
    }).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('contact.toast_success'));
        this.form.reset();
        this.sent.set(true);
        this.sending.set(false);
      },
      error: () => {
        this.toastService.error(this.lang.t('contact.toast_err'));
        this.sending.set(false);
      }
    });
  }

  resetForm(): void {
    this.sent.set(false);
    this.form.reset();
  }

  f(name: string) { return this.form.get(name)!; }
}
