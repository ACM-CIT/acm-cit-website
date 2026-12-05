export interface ReleasePackageOptions {
  outDirectory?: string;
  releaseDirectory?: string;
}

export interface ExportFile {
  path: string;
  data: Buffer;
  size: number;
  sha256: string;
}

export interface ReleasePackageResult {
  packagePath: string;
  checksumPath: string;
  packageSha256: string;
  fileCount: number;
}

export function collectExportFiles(outDirectory: string): ExportFile[];
export function createReleasePackage(options?: ReleasePackageOptions): ReleasePackageResult;
export function verifyReleasePackage(options?: ReleasePackageOptions): ReleasePackageResult;
