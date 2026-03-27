import type { Project } from './domain';

export interface ScannerCandidate {
  id: string;
  kind: 'system' | 'relation' | 'note' | 'tag' | 'file' | 'config';
  label: string;
  source: string;
  confidence: number;
  metadata?: Record<string, unknown>;
}

export interface ProjectScannerResult {
  sourceRoot: string;
  candidates: ScannerCandidate[];
}

export interface ProjectScanner {
  scan(sourceRoot: string): Promise<ProjectScannerResult>;
}

export interface AnalysisSuggestion {
  id: string;
  title: string;
  description: string;
  confidence: number;
  source: string;
  payload: Record<string, unknown>;
}

export interface AnalysisResult {
  projectId: Project['id'];
  suggestions: AnalysisSuggestion[];
}

export interface AnalysisProvider {
  analyze(project: Project): Promise<AnalysisResult>;
}

