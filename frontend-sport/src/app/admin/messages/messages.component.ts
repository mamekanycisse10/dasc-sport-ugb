import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { NgFor, NgIf, NgClass, DatePipe, SlicePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from '../../core/services/message.service';
import { ToastService } from '../../core/services/toast.service';
import { Message } from '../../core/models/models';
import { LanguageService } from '../../core/services/language.service';
import { formatSystemMessageContent } from '../../core/utils/system-message.util';
import { IconComponent } from '../../shared/ui/icon/icon.component';

@Component({
  selector: 'app-messages-admin',
  standalone: true,
  imports: [NgFor, NgIf, NgClass, DatePipe, SlicePipe, FormsModule, IconComponent],
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.css']
})
export class MessagesAdminComponent implements OnInit {
  private service = inject(MessageService);
  lang = inject(LanguageService);
  private toastService = inject(ToastService);

  messages = signal<Message[]>([]);
  loading = signal(true);
  selected = signal<Message | null>(null);
  reponse = signal('');
  sending = signal(false);

  // Google Translate gere la traduction — on traduit aussi les messages systeme FR/EN connus.
  messagesForDisplay = computed(() => {
    this.lang.getLang();
    return this.messages().map(m => ({
      ...m,
      _sujet: this.formatSystemContent(m.sujet || ''),
      _contenu: this.formatSystemContent(m.contenu || ''),
    }));
  });

  selectedForDisplay = computed(() => {
    this.lang.getLang();
    const m = this.selected();
    if (!m) return null;
    return {
      ...m,
      _sujet: this.formatSystemContent(m.sujet || ''),
      _contenu: this.formatSystemContent(m.contenu || ''),
      _reponse: this.formatSystemContent(m.reponse || ''),
    };
  });

  formatSystemContent(content: string): string {
    return formatSystemMessageContent(content, (key) => this.lang.t(key));
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.service.findAll().subscribe({
      next: data => { this.messages.set(data); this.loading.set(false); },
      error: () => this.loading.set(false)
    });
  }

  selectMessage(m: Message): void {
    this.selected.set(m);
    this.reponse.set('');
    if (!m.lu) {
      this.messages.update(list => list.map(msg => msg.id === m.id ? { ...msg, lu: true } : msg));
      this.selected.update(s => s ? { ...s, lu: true } : s);
      this.service.marquerCommeLuAdmin(m.id!);
    }
  }

  sendReponse(): void {
    if (!this.reponse().trim() || !this.selected()) return;
    this.sending.set(true);
    this.service.repondre(this.selected()!.id!, this.reponse()).subscribe({
      next: (updated) => {
        this.toastService.success(this.lang.t('adm.msg.toast_sent'));
        this.messages.update(list => list.map(m => m.id === updated.id ? updated : m));
        this.selected.set(updated);
        this.reponse.set('');
        this.sending.set(false);
      },
      error: () => { this.toastService.error(this.lang.t('adm.msg.toast_err')); this.sending.set(false); }
    });
  }

  delete(id: number): void {
    if (!confirm(this.lang.t('adm.msg.confirm_delete'))) return;
    this.service.delete(id).subscribe({
      next: () => {
        this.toastService.success(this.lang.t('adm.msg.toast_deleted'));
        this.messages.update(list => list.filter(m => m.id !== id));
        if (this.selected()?.id === id) this.selected.set(null);
      },
      error: () => this.toastService.error(this.lang.t('adm.msg.toast_err'))
    });
  }

  nonLusCount(): number {
    return this.messages().filter(m => !m.lu).length;
  }
}
