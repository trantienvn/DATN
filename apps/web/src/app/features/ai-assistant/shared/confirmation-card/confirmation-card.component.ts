import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-confirmation-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirmation-card.component.html',
  styleUrls: ['./confirmation-card.component.css'],
})
export class ConfirmationCardComponent {
  @Input() kind: 'exam' | 'assignment' = 'exam';
  @Input() id: string = '';
  @Input() summary: string = '';
  @Output() confirm = new EventEmitter<void>();
  @Output() abort = new EventEmitter<void>();

  onConfirm(): void {
    this.confirm.emit();
  }

  onAbort(): void {
    this.abort.emit();
  }
}