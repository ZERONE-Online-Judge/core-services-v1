const maximumBytes = 10 * 1024 * 1024;
const maximumPixels = 50_000_000;

function text(bytes, start, length) {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function boundedDimensions(width, height) {
  if (!width || !height) throw new Error('사진 크기를 확인할 수 없습니다. 다른 사진을 선택해 주세요.');
  if (width * height > maximumPixels || Math.max(width, height) > 16_384) {
    throw new Error('사진의 해상도가 너무 큽니다. 가로·세로 16,384px, 5천만 화소 이하 사진을 선택해 주세요.');
  }
}

async function validatePhoto(file) {
  if (!file || file.size === 0) throw new Error('사진 파일을 선택해 주세요.');
  if (file.size > maximumBytes) throw new Error('사진은 10MB 이하로 선택해 주세요.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const invalid = () => { throw new Error('사진을 읽지 못했습니다. 다른 사진을 선택해 주세요.'); };
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    for (let offset = 2; offset < bytes.length;) {
      if (bytes[offset++] !== 0xff) return invalid();
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if (marker === 0xd9 || marker === 0xda || marker === undefined) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) continue;
      if (offset + 2 > bytes.length) break;
      const length = view.getUint16(offset);
      if (length < 2 || length > bytes.length - offset) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        if (length < 8) break;
        boundedDimensions(view.getUint16(offset + 5), view.getUint16(offset + 3));
        return;
      }
      offset += length;
    }
    return invalid();
  }
  if (text(bytes, 0, 8) === '\x89PNG\r\n\x1a\n') {
    if (bytes.length < 33 || text(bytes, 12, 4) !== 'IHDR' || view.getUint32(8) !== 13) return invalid();
    boundedDimensions(view.getUint32(16), view.getUint32(20));
    for (let offset = 8; offset + 12 <= bytes.length;) {
      const length = view.getUint32(offset);
      const kind = text(bytes, offset + 4, 4);
      if (kind === 'acTL') throw new Error('움직이는 사진은 사용할 수 없습니다. 정지된 사진을 선택해 주세요.');
      if (length > bytes.length - offset - 12) return invalid();
      offset += length + 12;
    }
    return;
  }
  if (text(bytes, 0, 4) === 'RIFF' && text(bytes, 8, 4) === 'WEBP') {
    let dimensions;
    for (let offset = 12; offset + 8 <= bytes.length;) {
      const length = view.getUint32(offset + 4, true);
      const kind = text(bytes, offset, 4);
      const payload = offset + 8;
      if (length > bytes.length - offset - 8) return invalid();
      if (kind === 'ANIM' || kind === 'ANMF' || (kind === 'VP8X' && length && (bytes[payload] & 2))) {
        throw new Error('움직이는 사진은 사용할 수 없습니다. 정지된 사진을 선택해 주세요.');
      }
      if (kind === 'VP8X' && length >= 10) {
        const uint24 = (start) => bytes[start] | (bytes[start + 1] << 8) | (bytes[start + 2] << 16);
        dimensions = [uint24(payload + 4) + 1, uint24(payload + 7) + 1];
      } else if (kind === 'VP8 ' && length >= 10 && text(bytes, payload + 3, 3) === '\x9d\x01\x2a') {
        const frame = [view.getUint16(payload + 6, true) & 0x3fff, view.getUint16(payload + 8, true) & 0x3fff];
        boundedDimensions(...frame);
        dimensions ??= frame;
      } else if (kind === 'VP8L' && length >= 5 && bytes[payload] === 0x2f) {
        const bits = view.getUint32(payload + 1, true);
        const frame = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
        boundedDimensions(...frame);
        dimensions ??= frame;
      }
      if (dimensions) boundedDimensions(...dimensions);
      offset += length + 8 + (length % 2);
    }
    if (!dimensions) return invalid();
    return;
  }
  throw new Error('JPG, PNG, WebP 사진을 선택해 주세요.');
}

async function decodePhoto(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { image: bitmap, close: () => bitmap.close() };
    } catch { /* Safari versions without bitmap decoding use the oriented image decoder. */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { image, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('사진을 읽지 못했습니다. 다른 사진을 선택해 주세요.');
  }
}

export async function prepareAvatarPhoto(file) {
  await validatePhoto(file);
  const { image, close } = await decodePhoto(file);
  try {
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    boundedDimensions(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('이 브라우저에서 사진을 처리할 수 없습니다.');
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    const edge = Math.min(width, height);
    context.drawImage(image, (width - edge) / 2, (height - edge) / 2, edge, edge, 0, 0, 256, 256);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (!blob) throw new Error('사진을 처리하지 못했습니다. 다시 선택해 주세요.');
    return blob;
  } finally {
    close();
  }
}
