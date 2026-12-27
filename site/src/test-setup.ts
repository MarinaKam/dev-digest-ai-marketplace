import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
// jsdom has no pointer capture, scrolling or ResizeObserver; the dropdown library calls all three.
if (typeof Element !== 'undefined') { Element.prototype.hasPointerCapture ??= () => false; Element.prototype.scrollIntoView ??= () => {}; globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }; }
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); if (typeof location !== 'undefined') location.hash = '#/'; });
