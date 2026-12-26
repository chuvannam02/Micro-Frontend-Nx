import { initFederation } from '@angular-architects/native-federation-v4';

// Remote không cần manifest: nó chỉ đăng ký thư viện dùng chung của chính mình.
initFederation({}, { hostRemoteEntry: { url: './remoteEntry.json' } })
  .then(() => import('./bootstrap'))
  .catch((err) => console.error(err));
