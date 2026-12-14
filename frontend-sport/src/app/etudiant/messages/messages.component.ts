import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { Message } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-etudiant-messages',
  standalone: true,
  imports: [NgIf, NgClass, DatePipe, FormsModule, ReactiveFormsModule, IconComponent],
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.css']
})
export class EtudiantMessagesComponent implements OnInit, OnDestroy {
  private messageService = inject(MessageService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);
  private fb = inject(FormBuilder);
  private refreshInterval: any;
  private loadSub?: Subscription;

  messages = signal<Message[]>([]);
  loading = signal(true);
  sending = signal(false);
  showForm = signal(false);

  reponsesRecues = computed(() => this.messages().filter(m => m.reponse).length);

  messagesForDisplay = computed(() => {
    this.lang.getLang(); // track language signal for reactivity
    return this.messages().map(m => ({
      ...m,
      _sujet: this.formatSystemContent(m.sujet || ''),
      _contenu: this.formatSystemContent(m.contenu || ''),
      _reponse: this.formatSystemContent(m.reponse || '')
    }));
  });

  formatSystemContent(content: string): string {
    if (!content) return content;
    const t = (key: string) => this.lang.t(key);

    // Reservation request subject (FR/EN)
    let m = content.match(/^R[ée]servation d'espace\s+[—-]\s+(.+)$/);
    if (m) return t('messages.sys_reserv_subject') + m[1];
    m = content.match(/^Space reservation\s+[—-]\s+(.+)$/);
    if (m) return t('messages.sys_reserv_subject') + m[1];

    // Reservation request content (FR/EN), with or without "d'espace"
    m = content.match(/^Demande de r[ée]servation(?: d'espace)? pour (.+), du (.+) au (.+)\.?$/);
    if (m) return t('messages.sys_reserv_for') + m[1] + t('messages.sys_reserv_from') + m[2] + t('messages.sys_reserv_to') + m[3] + '.';
    m = content.match(/^Space reservation request for (.+), from (.+) to (.+)\.?$/);
    if (m) return t('messages.sys_reserv_for') + m[1] + t('messages.sys_reserv_from') + m[2] + t('messages.sys_reserv_to') + m[3] + '.';

    // Approval (FR/EN)
    m = content.match(/^Bonne nouvelle ! Votre r[ée]servation "(.+)" a [ée]t[ée] valid[ée]e par l'administration\.[\s\S]*$/);
    if (m) return t('msg.sys.res_approved').replace('{name}', m[1]);
    m = content.match(/^Good news! Your reservation "(.+)" has been approved by the administration\.[\s\S]*$/);
    if (m) return t('msg.sys.res_approved').replace('{name}', m[1]);

    // Refusal (FR/EN)
    m = content.match(/^Votre r[ée]servation "(.+)" a [ée]t[ée] refus[ée]e par l'administration\.[\s\S]*$/);
    if (m) return t('msg.sys.res_refused').replace('{name}', m[1]);
    m = content.match(/^Your reservation "(.+)" has been declined by the administration\.[\s\S]*$/);
    if (m) return t('msg.sys.res_refused').replace('{name}', m[1]);

    return content;
  }

  form = this.fb.group({
    sujet: ['', Validators.required],
    contenu: ['', Validators.required]
  });

  ngOnInit(): void {
    this.load();
    this.refreshInterval = setInterval(() => this.load(), 15000);
  }

  ngOnDestroy(): void {
    clearInterval(this.refreshInterval);
    this.loadSub?.unsubscribe();
  }

  load(): void {
    this.loadSub?.unsubscribe();
    this.loading.set(true);
    this.loadSub = this.messageService.mesMessages().subscribe({
      next: data => {
        this.messages.set([...data]);
        this.loading.set(false);
        this.messageService.marquerCommeLues(data);
      },
      error: () => { this.loading.set(false); }
    });
  }

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.sending.set(true);
    const { sujet, contenu } = this.form.value;
    this.messageService.send({ sujet: sujet!, contenu: contenu! }).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('messages.toast_sent'));
        this.form.reset();
        this.showForm.set(false);
        this.load();
        this.sending.set(false);
      },
      error: () => { this.toastService.error(this.lang.t('messages.toast_err_send')); this.sending.set(false); }
    });
  }

  f(name: string) { return this.form.get(name)!; }
}
