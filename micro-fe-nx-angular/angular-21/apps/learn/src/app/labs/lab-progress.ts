import { Injectable, inject } from '@angular/core';
import { Progress } from '../study/progress';
import { Lab, Stage } from './lab';

/** Các chặng đã đánh dấu xong, lưu chung chỗ với tiến độ bài học. */
@Injectable({ providedIn: 'root' })
export class LabProgress {
  private readonly progress = inject(Progress);

  isDone(lab: Lab, stage: Stage): boolean {
    return this.progress.isTicked(`labs/${lab.path}`, stage.title);
  }

  toggle(lab: Lab, stage: Stage): void {
    this.progress.toggle(`labs/${lab.path}`, stage.title);
  }

  count(lab: Lab): number {
    return lab.stages.filter((stage) => this.isDone(lab, stage)).length;
  }
}
