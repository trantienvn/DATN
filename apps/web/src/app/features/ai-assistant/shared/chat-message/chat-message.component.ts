import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-chat-message',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './chat-message.component.html',
  styleUrls: ['./chat-message.component.css'],
})
export class ChatMessageComponent implements OnChanges {
  @Input() msg!: { role: string; content: string; timestamp?: Date };
  @Input() isToolStarted = false;
  @Input() toolName?: string;

  ngOnChanges(changes: SimpleChanges): void {
    // Cập nhật trạng thái nếu cần
  }
}