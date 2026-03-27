import { readFile, writeFile } from 'fs/promises';
import type { ProjectTextFileSystem } from '../shared';

export class NodeTextFileSystem implements ProjectTextFileSystem {
  async readTextFile(filePath: string): Promise<string> {
    return readFile(filePath, 'utf8');
  }

  async writeTextFile(filePath: string, contents: string): Promise<void> {
    await writeFile(filePath, contents, 'utf8');
  }
}
