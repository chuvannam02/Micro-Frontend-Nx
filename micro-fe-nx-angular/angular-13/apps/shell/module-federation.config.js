module.exports = {
  name: 'shell',
  // Để trống có chủ đích (dynamic federation). Địa chỉ remote nằm trong
  // src/assets/module-federation.manifest.json. Nếu liệt kê remote ở đây,
  // webpack nhúng import tĩnh vào main.js và chỉ một remote sập là cả shell không lên.
  remotes: [],
};
