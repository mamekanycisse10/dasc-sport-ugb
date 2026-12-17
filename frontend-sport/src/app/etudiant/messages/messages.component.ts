import { Component, inject, signal, computed, OnInit, OnDestroy } from '@angular/core';
import { NgIf, NgClass, DatePipe } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { Message } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { formatSystemMessageContent } from '../../core/utils/system-message.util';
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
    return formatSystemMessageContent(content, (key) => this.lang.t(key));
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
