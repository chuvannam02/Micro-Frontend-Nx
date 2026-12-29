import { AUTH } from './auth/brief';
import { CHAT } from './chat/brief';
import { FILE_UPLOAD } from './file-upload/brief';
import { KANBAN } from './kanban/brief';
import { Lab } from './lab';
import { MULTI_STEP_FORM } from './multi-step-form/brief';
import { PRODUCT_TABLE } from './product-table/brief';

/** Thứ tự trong danh sách cũng là thứ tự nên làm. */
export const LABS: Lab[] = [
  MULTI_STEP_FORM,
  KANBAN,
  PRODUCT_TABLE,
  AUTH,
  FILE_UPLOAD,
  CHAT,
];
