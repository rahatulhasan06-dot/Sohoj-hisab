import test from 'node:test';
import assert from 'node:assert/strict';
import { paginateItems, shouldUseLiteGraphics } from './devicePerf';

test('shouldUseLiteGraphics enables lite mode on 4GB RAM and lower Android phones', () => {
  assert.equal(shouldUseLiteGraphics({ deviceMemoryGb: 4, hardwareConcurrency: 8 }), true);
  assert.equal(shouldUseLiteGraphics({ deviceMemoryGb: 2, hardwareConcurrency: 4 }), true);
  assert.equal(shouldUseLiteGraphics({ isAndroidWebView: true, deviceMemoryGb: 8 }), true);
  assert.equal(shouldUseLiteGraphics({ isCompactTouch: true, deviceMemoryGb: 8 }), true);
  assert.equal(shouldUseLiteGraphics({ prefersReducedMotion: true, deviceMemoryGb: 16 }), true);
});

test('shouldUseLiteGraphics keeps full mode on high-RAM desktop devices', () => {
  assert.equal(
    shouldUseLiteGraphics({
      deviceMemoryGb: 8,
      hardwareConcurrency: 8,
      prefersReducedMotion: false,
      isAndroidWebView: false,
      isCompactTouch: false,
    }),
    false
  );
});

test('paginateItems caps rendered list size and reports remaining count', () => {
  const list = Array.from({ length: 75 }, (_, i) => i + 1);
  const page1 = paginateItems(list, 30);
  assert.equal(page1.visible.length, 30);
  assert.equal(page1.hasMore, true);
  assert.equal(page1.remaining, 45);

  const pageAll = paginateItems(list, 100);
  assert.equal(pageAll.visible.length, 75);
  assert.equal(pageAll.hasMore, false);
  assert.equal(pageAll.remaining, 0);
});
