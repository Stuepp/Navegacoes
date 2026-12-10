import { describe, expect, it } from 'vitest';
import { createZipBytes } from '../zipUtils';

describe('createZipBytes', () => {
  it('builds a valid PKZIP archive containing all file names and EOCD signature', () => {
    const bytes = createZipBytes([
      { name: 'expeditions.json', content: '{"hello":"world"}' },
      { name: 'routes/test.geojson', content: '{"type":"FeatureCollection"}' },
    ]);

    // Starts with PK local file header signature (0x50 0x4B 0x03 0x04)
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    // Ends with EOCD signature (0x50 0x4B 0x05 0x06) at offset -22
    const eocdOffset = bytes.length - 22;
    expect(bytes[eocdOffset]).toBe(0x50);
    expect(bytes[eocdOffset + 1]).toBe(0x4b);
    expect(bytes[eocdOffset + 2]).toBe(0x05);
    expect(bytes[eocdOffset + 3]).toBe(0x06);

    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('expeditions.json');
    expect(decoded).toContain('routes/test.geojson');
    expect(decoded).toContain('{"hello":"world"}');
  });
});
