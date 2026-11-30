// Extra facts Telemetry attaches to an Error before throwing it, so the caller can decide what to do.
interface Error {
  /** Paddock's error code, such as 'SNAPSHOT_CHANGED' or 'INVALID_PAYLOAD'. */
  apiCode?: string;
  /** The HTTP status that goes with apiCode. */
  httpStatus?: number;
  /** Paddock moved or restarted: look for it again instead of failing. */
  rediscover?: boolean;
  /** Paddock changed during the import: try the import again. */
  retry?: boolean;
  /** The connection was cut or the answer was damaged; nothing was changed. */
  transport?: boolean;
  /** Several Paddock collections are open: the ones the user can choose from. */
  choices?: { databaseId: string; name: string }[];
  /** A restore stopped part-way; Telemetry restarts to finish it. */
  partial?: boolean;
  /** The safety backup made before a restore. */
  safety?: string;
}
