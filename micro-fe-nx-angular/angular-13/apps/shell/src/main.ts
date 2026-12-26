import { setRemoteDefinitions } from '@nrwl/angular/mfe';

// Phải biết địa chỉ các remote TRƯỚC khi Angular khởi động và định tuyến,
// vì vậy phần khởi động Angular nằm riêng trong bootstrap.ts.
fetch('/assets/module-federation.manifest.json')
  .then((res) => res.json())
  .then((definitions) => setRemoteDefinitions(definitions))
  .then(() => import('./bootstrap'))
  .catch((err) => console.error(err));
