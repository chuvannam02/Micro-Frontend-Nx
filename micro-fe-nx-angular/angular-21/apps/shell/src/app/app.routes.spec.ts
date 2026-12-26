import type { NativeFederationResult } from '@angular-architects/native-federation-v4';
import { appRoutes } from './app.routes';
import { RemoteUnavailable } from './remote-unavailable';

const load = (nf: Partial<NativeFederationResult>, path: string) => {
  const route = appRoutes(nf as NativeFederationResult).find(
    (r) => r.path === path,
  );
  return (route?.loadChildren as () => Promise<unknown>)();
};

describe('appRoutes', () => {
  it('trả về route của remote', async () => {
    const remoteRoutes = [{ path: '' }];
    const loadRemoteModule = vi
      .fn()
      .mockResolvedValue({ appRoutes: remoteRoutes });

    expect(await load({ loadRemoteModule }, 'cart')).toBe(remoteRoutes);
    expect(loadRemoteModule).toHaveBeenCalledWith('cart', './Routes');
  });

  it('hiện trang thay thế khi remote lỗi', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const loadRemoteModule = vi.fn().mockRejectedValue(new Error('offline'));

    expect(await load({ loadRemoteModule }, 'cart')).toEqual([
      { path: '**', component: RemoteUnavailable },
    ]);
  });
});
