export interface Student {
  id: string;
  name: string;
  studentNumber: string;
  classId: string;
  grade: number;
  leaveStartDate?: string;
  leaveEndDate?: string;
  transferHistory?: { fromClassId: string; toClassId: string; date: string }[];
}

export interface ClassInfo {
  id: string;
  name: string;
  grade: number;
  subject: string;
}

export interface KnowledgePoint {
  id: string;
  name: string;
  subject: 'math' | 'english' | 'physics';
  grade: number;
  chapter: string;
  chapterOrder: number;
  orderInChapter: number;
}

export interface LearningActivity {
  studentId: string;
  knowledgePointId: string;
  date: string;
  answerCount?: number;
  durationMinutes?: number;
  accuracy?: number;
  wrongCount?: number;
  isGrinding?: boolean;
}

export interface NormalizedActivity {
  studentId: string;
  knowledgePointId: string;
  date: string;
  answerCount: number | null;
  durationMinutes: number | null;
  accuracy: number | null;
  wrongCount: number | null;
  isGrinding: boolean;
}

export interface HeatmapCell {
  date: string;
  knowledgePointId: string;
  durationMinutes: number;
  answerCount: number;
  accuracy: number | null;
  wrongCount: number;
  isGrinding: boolean;
  hasData: boolean;
}

export interface ClassAverageCell {
  date: string;
  knowledgePointId: string;
  avgDurationMinutes: number;
  avgAnswerCount: number;
  avgAccuracy: number | null;
  studentCount: number;
}

export interface ComparisonCell {
  date: string;
  knowledgePointId: string;
  studentDuration: number;
  classAvgDuration: number;
  difference: number;
  significant: boolean;
  hasStudentData: boolean;
  hasClassData: boolean;
}

export interface KnowledgePointStats {
  knowledgePointId: string;
  knowledgePointName: string;
  subject: string;
  totalDuration: number;
  totalAnswers: number;
  avgAccuracy: number | null;
}

export interface LearningSuggestion {
  type: 'strengthen' | 'maintain' | 'challenge';
  knowledgePointId: string;
  knowledgePointName: string;
  reason: string;
  metrics: {
    answerCount: number;
    accuracy: number | null;
    durationMinutes: number;
  };
}

export interface DateRange {
  start: string;
  end: string;
}
