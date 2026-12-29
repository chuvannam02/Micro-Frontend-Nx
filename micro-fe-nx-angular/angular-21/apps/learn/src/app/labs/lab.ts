import { EnvironmentProviders, Provider, Type } from '@angular/core';
import { Routes } from '@angular/router';

/** Một chặng của lab. Chữ trong dấu ` được hiện dạng code. */
export interface Stage {
  title: string;
  /** Những điều phải làm được sau chặng này. Test chấm đúng các điều này. */
  todo: string[];
  /** Gợi ý, ẩn cho tới khi bấm xem. */
  hints: string[];
}

/** Một component, hoặc nhiều trang con khi lab cần route và provider riêng. */
export type LabPage =
  | (() => Promise<Type<unknown>>)
  | { routes: () => Promise<Routes> };

/** Một bài thực hành lớn, làm theo từng chặng. */
export interface Lab {
  path: string;
  title: string;
  goal: string;
  /** Kiến thức cần dùng, ghi kèm số bài học. */
  uses: string[];
  /** Quy ước áp dụng cho mọi chặng, để test tìm được đúng phần tử. */
  rules: string[];
  experimental?: boolean;
  stages: Stage[];
  /** Provider chỉ dùng cho trang của lab này. */
  providers?: (Provider | EnvironmentProviders)[];
  solution: LabPage;
  myWork: LabPage;
}
