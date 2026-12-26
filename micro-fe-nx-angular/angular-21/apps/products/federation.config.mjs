import {
  fromPackageJson,
  withNativeFederation,
} from '@angular-architects/native-federation-v4/config';

export default withNativeFederation({
  // Phải trùng với key trong apps/shell/public/federation.manifest.json
  name: 'products',

  // Shell gọi loadRemoteModule('products', './Routes'). Đường dẫn tính từ gốc workspace.
  exposes: {
    './Routes': './apps/products/src/app/app.routes.ts',
  },

  // Thư viện npm: tải một lần, dùng chung cho mọi app.
  shared: fromPackageJson().patch(['@angular/*'], {
    includeSecondaries: { keepAll: true },
  }),

  // Thư viện nội bộ dùng chung một instance. Khai báo giống nhau ở MỌI app.
  // Chỉ những path liệt kê ở đây được chia sẻ, phần còn lại đóng gói vào từng app.
  sharedMappings: ['@shop/cart-state', '@shop/order-state'],

  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],

  features: {
    denseChunking: true,
    denseExternals: true,
    strictImports: false,
  },
});
