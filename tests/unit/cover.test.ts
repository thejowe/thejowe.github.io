import { expect, test } from 'vitest';
import { coverUrl } from '../../src/lib/cover';

test('cada portada lleva la huella de su contenido', () => {
  expect(coverUrl('cofounder')).toMatch(/^\/img\/spiral\/cofounder\.webp\?v=[0-9a-f]{8}$/);
  expect(coverUrl('cofounder').split('?')[1]).not.toBe(coverUrl('secondthought').split('?')[1]);
});
