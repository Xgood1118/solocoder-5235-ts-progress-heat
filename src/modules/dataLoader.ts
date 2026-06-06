import * as fs from 'fs';
import * as path from 'path';
import {
  Student,
  ClassInfo,
  KnowledgePoint,
  LearningActivity,
  NormalizedActivity
} from '../types';

const DATA_DIR = path.join(__dirname, '../../data');

let students: Student[] | null = null;
let classes: ClassInfo[] | null = null;
let knowledgePoints: KnowledgePoint[] | null = null;
let activities: NormalizedActivity[] | null = null;
let knowledgePointMap: Map<string, KnowledgePoint> | null = null;
let studentMap: Map<string, Student> | null = null;

function loadJSON<T>(filename: string): T {
  const filePath = path.join(DATA_DIR, filename);
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
}

function normalizeActivity(activity: LearningActivity): NormalizedActivity {
  const answerCount = activity.answerCount ?? null;
  const durationMinutes = activity.durationMinutes ?? null;
  const accuracy = activity.accuracy ?? null;
  const wrongCount = activity.wrongCount ?? null;
  const isGrinding = activity.isGrinding ?? (answerCount !== null && answerCount > 200);

  return {
    studentId: activity.studentId,
    knowledgePointId: activity.knowledgePointId,
    date: activity.date,
    answerCount,
    durationMinutes,
    accuracy,
    wrongCount,
    isGrinding
  };
}

export function loadAllData(): void {
  if (students && classes && knowledgePoints && activities) {
    return;
  }

  students = loadJSON<Student[]>('students.json');
  classes = loadJSON<ClassInfo[]>('classes.json');
  knowledgePoints = loadJSON<KnowledgePoint[]>('knowledge-points.json');
  const rawActivities = loadJSON<LearningActivity[]>('learning-activities.json');
  activities = rawActivities.map(normalizeActivity);

  knowledgePointMap = new Map();
  for (const kp of knowledgePoints) {
    knowledgePointMap.set(kp.id, kp);
  }

  studentMap = new Map();
  for (const s of students) {
    studentMap.set(s.id, s);
  }

  console.log(`数据加载完成: ${students.length} 学员, ${classes.length} 班级, ${knowledgePoints.length} 知识点, ${activities.length} 活动记录`);
}

export function getStudents(): Student[] {
  if (!students) loadAllData();
  return students!;
}

export function getClasses(): ClassInfo[] {
  if (!classes) loadAllData();
  return classes!;
}

export function getKnowledgePoints(): KnowledgePoint[] {
  if (!knowledgePoints) loadAllData();
  return knowledgePoints!;
}

export function getActivities(): NormalizedActivity[] {
  if (!activities) loadAllData();
  return activities!;
}

export function getKnowledgePointById(id: string): KnowledgePoint | undefined {
  if (!knowledgePointMap) loadAllData();
  return knowledgePointMap!.get(id);
}

export function getStudentById(id: string): Student | undefined {
  if (!studentMap) loadAllData();
  return studentMap!.get(id);
}

export function getStudentsByClass(classId: string): Student[] {
  const allStudents = getStudents();
  return allStudents.filter(s => {
    if (s.classId === classId) return true;
    if (s.transferHistory) {
      return s.transferHistory.some(t => t.toClassId === classId || t.fromClassId === classId);
    }
    return false;
  });
}

export function getStudentCurrentClass(studentId: string): string | undefined {
  const student = getStudentById(studentId);
  return student?.classId;
}

export function isStudentOnLeave(studentId: string, date: string): boolean {
  const student = getStudentById(studentId);
  if (!student || !student.leaveStartDate || !student.leaveEndDate) {
    return false;
  }
  return date >= student.leaveStartDate && date <= student.leaveEndDate;
}

export function isStudentOnLongLeave(studentId: string, startDate: string, endDate: string): boolean {
  const student = getStudentById(studentId);
  if (!student || !student.leaveStartDate || !student.leaveEndDate) {
    return false;
  }

  const leaveStart = new Date(student.leaveStartDate);
  const leaveEnd = new Date(student.leaveEndDate);
  const rangeStart = new Date(startDate);
  const rangeEnd = new Date(endDate);

  const overlapStart = leaveStart > rangeStart ? leaveStart : rangeStart;
  const overlapEnd = leaveEnd < rangeEnd ? leaveEnd : rangeEnd;

  if (overlapStart > overlapEnd) return false;

  const diffDays = Math.ceil((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24));
  return diffDays >= 14;
}

export function getKnowledgePointsBySubject(): { math: KnowledgePoint[]; english: KnowledgePoint[]; physics: KnowledgePoint[] } {
  const allPoints = getKnowledgePoints();
  return {
    math: allPoints.filter(p => p.subject === 'math').sort((a, b) => 
      a.chapterOrder - b.chapterOrder || a.orderInChapter - b.orderInChapter
    ),
    physics: allPoints.filter(p => p.subject === 'physics').sort((a, b) => 
      a.chapterOrder - b.chapterOrder || a.orderInChapter - b.orderInChapter
    ),
    english: allPoints.filter(p => p.subject === 'english').sort((a, b) => 
      a.chapterOrder - b.chapterOrder || a.orderInChapter - b.orderInChapter
    )
  };
}

export function getStudentDisplayName(student: Student): string {
  const lastFour = student.studentNumber.slice(-4);
  return `${student.name} #${lastFour}`;
}
