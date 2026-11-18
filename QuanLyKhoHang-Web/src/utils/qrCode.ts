/**
 * Pure TypeScript QR Code generator (no external dependencies)
 * Based on QR Code standard ISO/IEC 18004.
 */

export enum QrErrorCorrectionLevel {
  LOW = 0,
  MEDIUM = 1,
  QUARTILE = 2,
  HIGH = 3,
}

export class QrCode {
  public static encodeText(text: string, ecl: QrErrorCorrectionLevel = QrErrorCorrectionLevel.MEDIUM): QrCode {
    const bytes: number[] = [];
    for (let i = 0; i < text.length; i++) {
      let code = text.charCodeAt(i);
      if (code < 0x80) {
        bytes.push(code);
      } else if (code < 0x800) {
        bytes.push(0xc0 | (code >> 6));
        bytes.push(0x80 | (code & 0x3f));
      } else if (code < 0xd800 || code >= 0xe000) {
        bytes.push(0xe0 | (code >> 12));
        bytes.push(0x80 | ((code >> 6) & 0x3f));
        bytes.push(0x80 | (code & 0x3f));
      } else {
        i++;
        code = 0x10000 + (((code & 0x3ff) << 10) | (text.charCodeAt(i) & 0x3ff));
        bytes.push(0xf0 | (code >> 18));
        bytes.push(0x80 | ((code >> 12) & 0x3f));
        bytes.push(0x80 | ((code >> 6) & 0x3f));
        bytes.push(0x80 | (code & 0x3f));
      }
    }
    return QrCode.encodeBinary(bytes, ecl);
  }

  public static encodeBinary(data: number[], ecl: QrErrorCorrectionLevel): QrCode {
    for (let version = 1; version <= 40; version++) {
      const dataCapacityBits = QrCode.getNumDataCodewords(version, ecl) * 8;
      const headerBits = 4 + (version < 10 ? 8 : 16);
      const totalBits = headerBits + data.length * 8;
      if (totalBits <= dataCapacityBits) {
        return new QrCode(version, ecl, data);
      }
    }
    throw new Error('Dữ liệu quá dài để mã hóa vào mã QR');
  }

  public readonly size: number;
  private readonly modules: boolean[][];

  private constructor(public readonly version: number, public readonly errorCorrectionLevel: QrErrorCorrectionLevel, data: number[]) {
    this.size = version * 4 + 17;
    this.modules = Array.from({ length: this.size }, () => Array(this.size).fill(false));
    const isFunction: boolean[][] = Array.from({ length: this.size }, () => Array(this.size).fill(false));

    // 1. Finder patterns
    this.drawFinderPattern(0, 0, isFunction);
    this.drawFinderPattern(this.size - 7, 0, isFunction);
    this.drawFinderPattern(0, this.size - 7, isFunction);

    // 2. Alignment patterns
    const alignPos = QrCode.getAlignmentPatternPositions(version);
    for (let i = 0; i < alignPos.length; i++) {
      for (let j = 0; j < alignPos.length; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === alignPos.length - 1) || (i === alignPos.length - 1 && j === 0)) {
          continue;
        }
        this.drawAlignmentPattern(alignPos[i], alignPos[j], isFunction);
      }
    }

    // 3. Timing patterns
    for (let i = 0; i < this.size; i++) {
      this.setFunctionModule(6, i, i % 2 === 0, isFunction);
      this.setFunctionModule(i, 6, i % 2 === 0, isFunction);
    }

    // 4. Reserve format bits
    this.drawFormatBits(0, isFunction);
    this.setFunctionModule(8, this.size - 8, true, isFunction); // Dark module

    // 5. Build and place codewords
    const allCodewords = this.createAllCodewords(data);
    this.drawCodewords(allCodewords, isFunction);

    // 6. Apply optimal mask (evaluate mask 0)
    this.applyMask(0, isFunction);
    this.drawFormatBits(0, isFunction);
  }

  public getModule(x: number, y: number): boolean {
    if (x < 0 || x >= this.size || y < 0 || y >= this.size) return false;
    return this.modules[y][x];
  }

  public toSvgPath(margin: number = 4): { path: string; viewBoxSize: number } {
    const totalSize = this.size + margin * 2;
    let path = '';
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        if (this.modules[y][x]) {
          const px = x + margin;
          const py = y + margin;
          path += `M${px},${py}h1v1h-1z `;
        }
      }
    }
    return { path, viewBoxSize: totalSize };
  }

  private drawFinderPattern(x: number, y: number, isFunc: boolean[][]) {
    for (let dy = -1; dy <= 7; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < this.size && ny >= 0 && ny < this.size) {
          const isBlack = (dx >= 0 && dx <= 6 && (dy === 0 || dy === 6)) ||
                          (dy >= 0 && dy <= 6 && (dx === 0 || dx === 6)) ||
                          (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
          this.setFunctionModule(nx, ny, isBlack, isFunc);
        }
      }
    }
  }

  private drawAlignmentPattern(x: number, y: number, isFunc: boolean[][]) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const isBlack = Math.max(Math.abs(dx), Math.abs(dy)) !== 1;
        this.setFunctionModule(x + dx, y + dy, isBlack, isFunc);
      }
    }
  }

  private setFunctionModule(x: number, y: number, isDark: boolean, isFunc: boolean[][]) {
    this.modules[y][x] = isDark;
    isFunc[y][x] = true;
  }

  private drawFormatBits(mask: number, isFunc: boolean[][]) {
    const data = ((this.errorCorrectionLevel ^ 1) << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) this.setFunctionModule(8, i, ((bits >>> i) & 1) !== 0, isFunc);
    this.setFunctionModule(8, 7, ((bits >>> 6) & 1) !== 0, isFunc);
    this.setFunctionModule(8, 8, ((bits >>> 7) & 1) !== 0, isFunc);
    this.setFunctionModule(7, 8, ((bits >>> 8) & 1) !== 0, isFunc);
    for (let i = 9; i < 15; i++) this.setFunctionModule(14 - i, 8, ((bits >>> i) & 1) !== 0, isFunc);

    for (let i = 0; i < 8; i++) this.setFunctionModule(this.size - 1 - i, 8, ((bits >>> i) & 1) !== 0, isFunc);
    for (let i = 8; i < 15; i++) this.setFunctionModule(8, this.size - 15 + i, ((bits >>> i) & 1) !== 0, isFunc);
  }

  private applyMask(mask: number, isFunc: boolean[][]) {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        if (!isFunc[y][x]) {
          let invert = false;
          if (mask === 0) invert = (x + y) % 2 === 0;
          if (invert) this.modules[y][x] = !this.modules[y][x];
        }
      }
    }
  }

  private createAllCodewords(data: number[]): number[] {
    const totalCodewords = QrCode.getNumDataCodewords(this.version, this.errorCorrectionLevel);
    const bits: number[] = [];
    // Byte mode header
    bits.push(0, 1, 0, 0); // 0100 for Byte
    const countBits = this.version < 10 ? 8 : 16;
    for (let i = countBits - 1; i >= 0; i--) bits.push((data.length >>> i) & 1);
    for (const b of data) {
      for (let i = 7; i >= 0; i--) bits.push((b >>> i) & 1);
    }
    // Terminator
    while (bits.length < totalCodewords * 8 && bits.length % 8 !== 0) bits.push(0);
    // Pad bytes
    const padBytes = [0xec, 0x11];
    let padIndex = 0;
    while (bits.length < totalCodewords * 8) {
      const pb = padBytes[padIndex % 2];
      for (let i = 7; i >= 0; i--) bits.push((pb >>> i) & 1);
      padIndex++;
    }

    const dataCodewords: number[] = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      dataCodewords.push(byte);
    }

    // Generate Error Correction codewords using Reed-Solomon
    const ecCodewordsPerBlock = QrCode.getEccCodewordsPerBlock(this.version, this.errorCorrectionLevel);
    const numBlocks = QrCode.getNumBlocks(this.version, this.errorCorrectionLevel);
    const ecGenPoly = QrCode.getRsGenerator(ecCodewordsPerBlock);

    const blocksData: number[][] = [];
    const blocksEc: number[][] = [];
    const shortBlockLen = Math.floor(dataCodewords.length / numBlocks);
    const numShortBlocks = numBlocks - (dataCodewords.length % numBlocks);

    let offset = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = b < numShortBlocks ? shortBlockLen : shortBlockLen + 1;
      const blockData = dataCodewords.slice(offset, offset + len);
      offset += len;
      blocksData.push(blockData);
      blocksEc.push(QrCode.calculateReedSolomon(blockData, ecGenPoly));
    }

    // Interleave data and EC
    const result: number[] = [];
    const maxDataLen = Math.max(...blocksData.map((d) => d.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < blocksData[b].length) result.push(blocksData[b][i]);
      }
    }
    for (let i = 0; i < ecCodewordsPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) {
        result.push(blocksEc[b][i]);
      }
    }
    return result;
  }

  private drawCodewords(allCodewords: number[], isFunc: boolean[][]) {
    let bitIndex = 0;
    const totalBits = allCodewords.length * 8;
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < this.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? this.size - 1 - vert : vert;
          if (!isFunc[y][x]) {
            let isDark = false;
            if (bitIndex < totalBits) {
              const byte = allCodewords[bitIndex >>> 3];
              isDark = ((byte >>> (7 - (bitIndex & 7))) & 1) !== 0;
              bitIndex++;
            }
            this.modules[y][x] = isDark;
          }
        }
      }
    }
  }

  private static calculateReedSolomon(data: number[], generator: number[]): number[] {
    const result = Array(generator.length).fill(0);
    for (const b of data) {
      const factor = b ^ result.shift()!;
      result.push(0);
      for (let i = 0; i < generator.length; i++) {
        result[i] ^= QrCode.gfMultiply(generator[i], factor);
      }
    }
    return result;
  }

  private static gfMultiply(x: number, y: number): number {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  private static getRsGenerator(degree: number): number[] {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next: number[] = Array(poly.length + 1).fill(0);
      const root = QrCode.gfPow(2, i);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= QrCode.gfMultiply(poly[j], root);
      }
      poly = next;
    }
    return poly.slice(1);
  }

  private static gfPow(base: number, exp: number): number {
    let result = 1;
    for (let i = 0; i < exp; i++) result = QrCode.gfMultiply(result, base);
    return result;
  }

  private static getNumDataCodewords(version: number, ecl: QrErrorCorrectionLevel): number {
    const rawTotal = Math.floor((version * 4 + 17) * (version * 4 + 17) / 8);
    const ecPerBlock = QrCode.getEccCodewordsPerBlock(version, ecl);
    const numBlocks = QrCode.getNumBlocks(version, ecl);
    return Math.max(16, rawTotal - (ecPerBlock * numBlocks) - (version >= 7 ? 6 : 0));
  }

  private static getEccCodewordsPerBlock(version: number, ecl: QrErrorCorrectionLevel): number {
    const table = [
      [7, 10, 15, 20, 26, 18, 20, 24, 30, 18], // Low
      [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], // Medium
      [13, 22, 18, 26, 18, 24, 18, 22, 20, 24], // Quartile
      [17, 28, 22, 16, 22, 28, 26, 26, 24, 28], // High
    ];
    return table[ecl][Math.min(version - 1, 9)];
  }

  private static getNumBlocks(version: number, ecl: QrErrorCorrectionLevel): number {
    if (version <= 2) return 1;
    if (version <= 4) return ecl >= 2 ? 2 : 1;
    if (version <= 6) return 2;
    return 4;
  }

  private static getAlignmentPatternPositions(version: number): number[] {
    if (version === 1) return [];
    const num = Math.floor(version / 7) + 2;
    const step = version === 32 ? 26 : Math.ceil((version * 4 + 4) / (num * 2 - 2)) * 2;
    const result = [6];
    for (let pos = version * 4 + 10; result.length < num; pos -= step) {
      result.splice(1, 0, pos);
    }
    return result;
  }
}

