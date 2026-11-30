// Types for update-check.cjs. That file is the same in Circuit and Timing and is kept identical, so it is not
// type-checked here (tsconfig.json leaves it out); this describes what Telemetry uses.

/** What Settings → Updates and the update window show. */
export interface UpdateStatus {
  enabled: boolean;
  automatic: boolean;
  current: string;
  kind: string;
  kindLabel: string | null;
  /** The newer version, or null when this copy is up to date (or nothing is known yet). */
  latest: { version: string; publishedAt: string; notes: string; file: { name: string; size: number; url?: string } | null } | null;
  upToDate: boolean;
  notify: boolean;
  lastCheck: string | null;
  lastError: string | null;
  checking: boolean;
  download: { state?: string; version?: string; name?: string; file?: string; total?: number; received?: number; error?: string };
}

export class UpdateCheck {
  constructor(o: {
    profile: string; current: string; homepage: string;
    fetch: (url: string, init: object) => Promise<Response>;
    appName?: string; artifactPrefix?: string; userAgent?: string; automatic?: boolean;
    edition?: { platform?: string; arch?: string; portable?: boolean; appImage?: boolean };
    downloads?: string; onChange?: () => void; now?: () => number;
  });
  status(): UpdateStatus;
  startupCheck(): Promise<void>;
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
