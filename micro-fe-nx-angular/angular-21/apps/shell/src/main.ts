import { initFederation } from '@angular-architects/native-federation-v4';

// Import map phải sẵn sàng TRƯỚC khi Angular được nạp,
// vì vậy phần khởi động Angular nằm riêng trong bootstrap.ts.
initFederation('federation.manifest.json', {
  hostRemoteEntry: { url: './remoteEntry.json' },
})
  .then((nf) => import('./bootstrap').then((m) => m.bootstrap(nf)))
  .catch((err) => console.error(err));
