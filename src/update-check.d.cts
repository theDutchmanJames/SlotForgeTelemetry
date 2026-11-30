// Types for update-check.cjs. That file is the same in Circuit and Timing and is kept identical, so it is not
// type-checked here (tsconfig.json leaves it out); this describes everything it exports.

/** One line of a release's "What's new", as plain text. */
export interface ReleaseNote { title?: string; text: string }
/** A file attached to a release. */
export interface ReleaseFile { name: string; size: number; sha256?: string }
/** The latest published release, as read from GitHub. */
export interface Release {
  version: string;
  tag: string;
  /** Milliseconds since 1970, or null when GitHub gave no date. */
  publishedAt: number | null;
  notes: ReleaseNote[];
  assets: ReleaseFile[];
}
/** Which copy is running: the Windows installer or portable app, macOS, a Linux AppImage or .deb. */
export interface Edition { platform?: string; arch?: string; portable?: boolean; appImage?: boolean }
export type Kind = 'setup' | 'portable' | 'mac' | 'appimage' | 'deb';
/** The parts of a fetch() answer the check reads. */
export interface UpdateResponse {
  ok: boolean;
  status: number;
  headers?: { get(name: string): string | null };
  text(): Promise<string>;
  body?: ReadableStream<Uint8Array> | null;
}

/** What Settings → Updates and the update window show. */
export interface UpdateStatus {
  enabled: boolean;
  automatic: boolean;
  current: string;
  kind: Kind | null;
  kindLabel: string | null;
  /** The newer version, or null when this copy is up to date (or nothing is known yet). */
  latest: { version: string; publishedAt: number | null; notes: ReleaseNote[]; file: ReleaseFile | null } | null;
  upToDate: boolean;
  notify: boolean;
  /** Milliseconds since 1970 of the last check, or null. */
  lastCheck: number | null;
  lastError: string | null;
  checking: boolean;
  download: { state?: string; version?: string; name?: string; file?: string; total?: number; received?: number; error?: string };
}

export class UpdateCheck {
  constructor(o: {
    profile: string; current: string; homepage: string;
    fetch: (url: string, init: RequestInit) => Promise<UpdateResponse>;
    appName?: string; artifactPrefix?: string; userAgent?: string; automatic?: boolean;
    edition?: Edition;
    downloads?: string; onChange?: () => void; now?: () => number;
  });
  status(): UpdateStatus;
  /** Null when the check is off, not automatic, already running or failed. */
  startupCheck(): Promise<UpdateStatus | null>;
  check(): Promise<UpdateStatus>;
  setEnabled(enabled: boolean): UpdateStatus;
  skip(version: string): UpdateStatus;
  /** Throws when there is no newer version. */
  releaseUrl(): string;
  startDownload(): Promise<UpdateStatus>;
  cancelDownload(): UpdateStatus;
  /** Throws when the downloaded file is gone. */
  downloadedFile(): string;
  stop(): void;
}

/** "1.6.0" or "v1.6.0" → [1, 6, 0]; anything else → null. */
export function parse(version: unknown): number[] | null;
/** 1 when a is newer, -1 when older, 0 when the same or either is not a version. */
export function compare(a: unknown, b: unknown): number;
/** "https://github.com/owner/repo" → "owner/repo"; throws when it is not a GitHub repository. */
export function repository(homepage: unknown): string;
/** GitHub's release JSON → the release; throws for a draft, a pre-release or no usable version. */
export function release(json: any, prefix?: string): Release;
export function pageUrl(repo: string, tag: string): string;
export function fileUrl(repo: string, tag: string, name: string): string;
/** The "What's new" section of release notes (Markdown) as plain lines. */
export function whatsNew(body: unknown): ReleaseNote[];
/** The file in a release that replaces this copy, or null. */
export function fileFor(latest: Release | null, edition?: Edition, prefix?: string): ReleaseFile | null;
export function kindOf(edition?: Edition): Kind | null;
