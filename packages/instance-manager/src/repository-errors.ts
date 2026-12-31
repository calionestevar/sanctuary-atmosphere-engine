export class RepositoryInstanceNotFoundError extends Error {
  constructor(instanceId: string) {
    super(`Environmental instance not found: ${instanceId}`);
    this.name = "RepositoryInstanceNotFoundError";
  }
}

export class InvalidHistoricalRecordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidHistoricalRecordError";
  }
}

export class HistoricalRecordConflictError extends Error {
  constructor(instanceId: string, recordId: string) {
    super(
      `Historical record ID "${recordId}" already exists with different content in instance "${instanceId}".`,
    );
    this.name = "HistoricalRecordConflictError";
  }
}

export class InvalidSnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidSnapshotError";
  }
}

export class SnapshotConflictError extends Error {
  constructor(instanceId: string, snapshotId: string) {
    super(
      `Snapshot ID "${snapshotId}" already exists with different content in instance "${instanceId}".`,
    );
    this.name = "SnapshotConflictError";
  }
}

export class InvalidHistoryCommitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidHistoryCommitError";
  }
}
