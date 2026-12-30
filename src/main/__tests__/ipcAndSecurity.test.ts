import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const {
  IPC_INVOKE_CHANNELS,
  IPC_EVENT_CHANNELS,
  assertValidIpcResponse,
} = require('../ipcContract.js');
const { sanitizeShapeName } = require('../shapePipeline.js');

describe('Main Process IPC Contract & Security', () => {
  it('exposes every contract channel in preload.js', () => {
    const preloadPath = path.resolve(__dirname, '../preload.js');
    const preloadSource = fs.readFileSync(preloadPath, 'utf8');

    for (const channel of Object.values(IPC_INVOKE_CHANNELS) as string[]) {
      expect(preloadSource).toContain(`'${channel}'`);
    }
    for (const channel of Object.values(IPC_EVENT_CHANNELS) as string[]) {
      expect(preloadSource).toContain(`'${channel}'`);
    }
  });

  it('validates IpcResponse objects strictly', () => {
    expect(assertValidIpcResponse('test', { success: true, data: 123 })).toEqual({
      success: true,
      data: 123,
    });
    expect(assertValidIpcResponse('test', { success: false, error: 'bad' })).toEqual({
      success: false,
      error: 'bad',
    });
    expect(() => assertValidIpcResponse('test', null)).toThrow();
    expect(() => assertValidIpcResponse('test', { data: 'missing success' })).toThrow();
  });

  it('sanitizes shape names and blocks path traversal inputs', () => {
    expect(sanitizeShapeName('Custom_Dragon-01')).toBe('custom_dragon-01');
    expect(sanitizeShapeName('')).toBeNull();
    expect(sanitizeShapeName('   ')).toBeNull();
    expect(sanitizeShapeName('..')).toBeNull();
    expect(sanitizeShapeName('../../')).toBeNull();
    expect(sanitizeShapeName('../../etc/passwd')).toBe('______etc_passwd');
    expect(sanitizeShapeName(null as unknown as string)).toBeNull();
  });
});
