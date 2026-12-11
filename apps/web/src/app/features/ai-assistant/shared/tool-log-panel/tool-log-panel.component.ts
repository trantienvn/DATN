import { Component, OnInit } from '@angular/core';
import { AiAssistantService } from '../../ai-assistant.service';

@Component({
  selector: 'app-tool-log-panel',
  standalone: true,
  templateUrl: './tool-log-panel.component.html',
  styleUrls: ['./tool-log-panel.component.css'],
})
export class ToolLogPanelComponent implements OnInit {
  logs: any[] = [];
  constructor(public aiService: AiAssistantService) {}
  ngOnInit(): void {
    // Sẽ lấy logs từ backend nếu cần
    // this.aiService.listToolLogs(...).then(...)
  }
}