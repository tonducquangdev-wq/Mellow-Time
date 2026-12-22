import assert from 'node:assert/strict';
import test from 'node:test';
import { getPanelLayoutProps } from '../src/types/layout.ts';

test('phones keep their existing portrait and compact landscape layouts', () => {
  assert.equal(getPanelLayoutProps(390, 844).layoutMode, 'mobilePortrait');
  assert.equal(getPanelLayoutProps(932, 430).layoutMode, 'mobileLandscape');
});

test('tablet orientation and laptop windows select the appropriate workspace', () => {
  assert.equal(getPanelLayoutProps(768, 1024).layoutMode, 'tabletPortrait');
  assert.equal(getPanelLayoutProps(1024, 1366).layoutMode, 'tabletPortrait');
  assert.equal(getPanelLayoutProps(1024, 768).layoutMode, 'desktop');
  assert.equal(getPanelLayoutProps(1366, 768).layoutMode, 'desktop');
  assert.equal(getPanelLayoutProps(1280, 460).layoutMode, 'desktop');
});
