/**
 * Future-ready repository analysis interface for GitHub integration (read-only).
 * Intentionally contains no automatic file modification or code execution hooks.
 */
export interface GitHubRepositoryRef {
  owner: string;
  repo: string;
  branch?: string;
}

export interface StackTraceFileLocation {
  filePath: string;
  lineNumber?: number;
  columnNumber?: number;
}

export interface RepositoryCodeContext {
  repository: GitHubRepositoryRef;
  matchedFiles: Array<{
    path: string;
    excerpt: string;
    startLine: number;
    endLine: number;
  }>;
}

export interface GitHubContextProvider {
  isConfigured(): boolean;
  extractLocationsFromTrace(stackTrace: string): StackTraceFileLocation[];
  fetchReadOnlyContext(
    ref: GitHubRepositoryRef,
    locations: StackTraceFileLocation[]
  ): Promise<RepositoryCodeContext | null>;
}

export function extractFileLocationsFromStackTrace(
  stackTrace: string
): StackTraceFileLocation[] {
  const locations: StackTraceFileLocation[] = [];
  const regex = /(?:at\s+.*?\(?|File\s+"?)([A-Za-z0-9_./\\-]+\.(?:ts|tsx|js|jsx|py|go|rs|java|php|cpp|c))(?:"?,\s*line\s+|:)(\d+)(?::(\d+))?/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(stackTrace)) !== null && locations.length < 8) {
    const filePath = match[1];
    if (filePath.includes("node_modules")) continue;
    locations.push({
      filePath,
      lineNumber: Number(match[2]),
      columnNumber: match[3] ? Number(match[3]) : undefined,
    });
  }

  return locations;
}
