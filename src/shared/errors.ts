export class ArchkitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ArchkitError';
  }
}

export class ProjectFormatError extends ArchkitError {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'ProjectFormatError';
  }
}

export class ProjectModelError extends ArchkitError {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectModelError';
  }
}

