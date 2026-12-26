import { Type } from '@angular/core';
import { Routes } from '@angular/router';

export interface Lesson {
  path: string;
  title: string;
  goal: string;
  experimental?: boolean;
  load: () => Promise<Type<unknown>>;
  /** Các trang con, nếu bài có. */
  children?: () => Promise<Routes>;
}

/** Thứ tự trong danh sách cũng là thứ tự nên học. */
export const LESSONS: Lesson[] = [
  {
    path: 'signal',
    title: '1. signal',
    goal: 'Giữ dữ liệu và báo cho Angular khi dữ liệu đổi.',
    load: () => import('./lessons/01-signal').then((m) => m.SignalLesson),
  },
  {
    path: 'computed',
    title: '2. computed',
    goal: 'Tính giá trị từ signal khác, tự cập nhật và có nhớ kết quả.',
    load: () => import('./lessons/02-computed').then((m) => m.ComputedLesson),
  },
  {
    path: 'effect',
    title: '3. effect',
    goal: 'Làm việc với bên ngoài (localStorage, log) khi signal đổi.',
    load: () => import('./lessons/03-effect').then((m) => m.EffectLesson),
  },
  {
    path: 'linked-signal',
    title: '4. linkedSignal',
    goal: 'Giá trị sửa được, nhưng tự đặt lại khi nguồn đổi.',
    load: () =>
      import('./lessons/04-linked-signal').then((m) => m.LinkedSignalLesson),
  },
  {
    path: 'component-io',
    title: '5. input, output, model',
    goal: 'Component cha và con trao đổi dữ liệu bằng signal.',
    load: () =>
      import('./lessons/05-component-io').then((m) => m.ComponentIoLesson),
  },
  {
    path: 'control-flow',
    title: '6. @if, @for, @defer',
    goal: 'Cú pháp template mới và tải trễ một phần trang.',
    load: () =>
      import('./lessons/06-control-flow').then((m) => m.ControlFlowLesson),
  },
  {
    path: 'rxjs',
    title: '7. signal và RxJS',
    goal: 'Tìm kiếm có debounce bằng toObservable và toSignal.',
    load: () => import('./lessons/07-rxjs').then((m) => m.RxjsLesson),
  },
  {
    path: 'resource',
    title: '8. httpResource',
    goal: 'Tải dữ liệu kèm trạng thái đang tải và lỗi.',
    experimental: true,
    load: () => import('./lessons/08-resource').then((m) => m.ResourceLesson),
  },
  {
    path: 'zoneless',
    title: '9. zoneless',
    goal: 'Vì sao đổi biến thường mà màn hình đứng yên.',
    load: () => import('./lessons/09-zoneless').then((m) => m.ZonelessLesson),
  },
  {
    path: 'signal-forms',
    title: '10. Signal Forms',
    goal: 'Form dựa trên signal, có kiểu và kiểm tra lỗi.',
    experimental: true,
    load: () =>
      import('./lessons/10-signal-forms').then((m) => m.SignalFormsLesson),
  },
  {
    path: 'inject',
    title: '11. inject()',
    goal: 'Lấy service bằng một hàm, và tự viết hàm dùng lại được.',
    load: () => import('./lessons/11-inject').then((m) => m.InjectLesson),
  },
  {
    path: 'guard-interceptor',
    title: '12. Guard và interceptor',
    goal: 'Chặn trang và xử lý mọi request bằng hàm thay cho class.',
    load: () =>
      import('./lessons/12-guard-interceptor').then(
        (m) => m.GuardInterceptorLesson,
      ),
    children: () =>
      import('./lessons/12-guard-interceptor').then((m) => m.routes),
  },
  {
    path: 'after-render-effect',
    title: '13. afterRenderEffect',
    goal: 'Đọc hoặc sửa DOM sau khi Angular đã vẽ xong.',
    load: () =>
      import('./lessons/13-after-render-effect').then(
        (m) => m.AfterRenderEffectLesson,
      ),
  },
  {
    path: 'animate',
    title: '14. animate.enter, animate.leave',
    goal: 'Hiệu ứng khi phần tử xuất hiện và biến mất, chỉ cần CSS.',
    load: () => import('./lessons/14-animate').then((m) => m.AnimateLesson),
  },
];
