import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-tool-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './tool-step.component.html',
  styleUrls: ['./tool-step.component.css'],
})
export class ToolStepComponent implements OnInit, OnChanges {
  @Input() step!: any;
  ngOnChanges(changes: SimpleChanges): void {
    // Cập nhật nếu cần
  }
  ngOnInit(): void {}
}