import {
  NormalizedActivity,
  HeatmapCell,
  ClassAverageCell,
  KnowledgePointStats
} from '../types';
import {
  getKnowledgePoints,
  getKnowledgePointById,
  getStudentsByClass,
  isStudentOnLeave,
  isStudentOnLongLeave,
  getKnowledgePointsBySubject
} from './dataLoader';

function generateDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  const current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

export function aggregateStudentHeatmap(
  studentId: string,
  startDate: string,
  endDate: string,
  activities: NormalizedActivity[]
): Map<string, HeatmapCell> {
  const dateRange = generateDateRange(startDate, endDate);
  const knowledgePoints = getKnowledgePoints();
  const result = new Map<string, HeatmapCell>();

  for (const date of dateRange) {
    for (const kp of knowledgePoints) {
      const key = `${date}_${kp.id}`;
      result.set(key, {
        date,
        knowledgePointId: kp.id,
        durationMinutes: 0,
        answerCount: 0,
        accuracy: null,
        wrongCount: 0,
        isGrinding: false,
        hasData: false
      });
    }
  }

  const studentActivities = activities.filter(a => a.studentId === studentId);
  
  const dayKpActivities = new Map<string, NormalizedActivity[]>();
  for (const activity of studentActivities) {
    if (activity.date < startDate || activity.date > endDate) continue;
    
    const key = `${activity.date}_${activity.knowledgePointId}`;
    if (!dayKpActivities.has(key)) {
      dayKpActivities.set(key, []);
    }
    dayKpActivities.get(key)!.push(activity);
  }

  for (const [key, acts] of dayKpActivities) {
    const cell = result.get(key);
    if (!cell) continue;

    let totalDuration = 0;
    let totalAnswers = 0;
    let totalWrong = 0;
    let hasAccuracyData = false;
    let totalAccuracyWeight = 0;
    let weightedAccuracy = 0;
    let hasGrinding = false;
    let hasValidData = false;

    for (const act of acts) {
      if (act.durationMinutes !== null) {
        totalDuration += act.durationMinutes;
        hasValidData = true;
      }
      if (act.answerCount !== null) {
        totalAnswers += act.answerCount;
        hasValidData = true;
      }
      if (act.wrongCount !== null) {
        totalWrong += act.wrongCount;
      }
      if (act.accuracy !== null && act.answerCount !== null && !act.isGrinding) {
        weightedAccuracy += act.accuracy * act.answerCount;
        totalAccuracyWeight += act.answerCount;
        hasAccuracyData = true;
      }
      if (act.isGrinding) {
        hasGrinding = true;
      }
    }

    cell.durationMinutes = totalDuration;
    cell.answerCount = totalAnswers;
    cell.wrongCount = totalWrong;
    cell.accuracy = hasAccuracyData && totalAccuracyWeight > 0 
      ? Math.round((weightedAccuracy / totalAccuracyWeight) * 100) / 100 
      : null;
    cell.isGrinding = hasGrinding;
    cell.hasData = hasValidData;
  }

  return result;
}

export function calculateClassAverage(
  classId: string,
  startDate: string,
  endDate: string,
  activities: NormalizedActivity[]
): Map<string, ClassAverageCell> {
  const dateRange = generateDateRange(startDate, endDate);
  const knowledgePoints = getKnowledgePoints();
  const students = getStudentsByClass(classId);
  
  const activeStudents = students.filter(s => 
    !isStudentOnLongLeave(s.id, startDate, endDate)
  );

  const result = new Map<string, ClassAverageCell>();

  for (const date of dateRange) {
    for (const kp of knowledgePoints) {
      const key = `${date}_${kp.id}`;
      result.set(key, {
        date,
        knowledgePointId: kp.id,
        avgDurationMinutes: 0,
        avgAnswerCount: 0,
        avgAccuracy: null,
        studentCount: 0
      });
    }
  }

  const studentIds = new Set(activeStudents.map(s => s.id));
  const classActivities = activities.filter(a => studentIds.has(a.studentId));

  const dayKpStudentData = new Map<string, Map<string, {
    duration: number;
    answers: number;
    accuracy: number | null;
    hasData: boolean;
  }>>();

  for (const activity of classActivities) {
    if (activity.date < startDate || activity.date > endDate) continue;
    if (activity.isGrinding) continue;

    const dayKpKey = `${activity.date}_${activity.knowledgePointId}`;
    if (!dayKpStudentData.has(dayKpKey)) {
      dayKpStudentData.set(dayKpKey, new Map());
    }
    
    const studentMap = dayKpStudentData.get(dayKpKey)!;
    if (!studentMap.has(activity.studentId)) {
      studentMap.set(activity.studentId, {
        duration: 0,
        answers: 0,
        accuracy: null,
        hasData: false
      });
    }

    const studentData = studentMap.get(activity.studentId)!;
    if (activity.durationMinutes !== null) {
      studentData.duration += activity.durationMinutes;
      studentData.hasData = true;
    }
    if (activity.answerCount !== null) {
      studentData.answers += activity.answerCount;
      studentData.hasData = true;
    }
    if (activity.accuracy !== null && activity.answerCount !== null) {
      if (studentData.accuracy === null) {
        studentData.accuracy = activity.accuracy;
      }
    }
  }

  for (const [dayKpKey, studentMap] of dayKpStudentData) {
    const cell = result.get(dayKpKey);
    if (!cell) continue;

    let totalDuration = 0;
    let totalAnswers = 0;
    let totalAccuracy = 0;
    let accuracyCount = 0;
    let count = 0;

    for (const [, data] of studentMap) {
      if (data.hasData) {
        totalDuration += data.duration;
        totalAnswers += data.answers;
        count++;
        if (data.accuracy !== null) {
          totalAccuracy += data.accuracy;
          accuracyCount++;
        }
      }
    }

    if (count > 0) {
      cell.avgDurationMinutes = Math.round((totalDuration / count) * 10) / 10;
      cell.avgAnswerCount = Math.round((totalAnswers / count) * 10) / 10;
      cell.avgAccuracy = accuracyCount > 0 
        ? Math.round((totalAccuracy / accuracyCount) * 100) / 100 
        : null;
      cell.studentCount = count;
    }
  }

  return result;
}

export function aggregateByKnowledgePoint(
  studentId: string,
  startDate: string,
  endDate: string,
  activities: NormalizedActivity[]
): KnowledgePointStats[] {
  const kpMap = new Map<string, {
    totalDuration: number;
    totalAnswers: number;
    totalWrong: number;
    weightedAccuracy: number;
    accuracyWeight: number;
    hasAccuracy: boolean;
  }>();

  const studentActivities = activities.filter(
    a => a.studentId === studentId && 
         a.date >= startDate && 
         a.date <= endDate &&
         !a.isGrinding
  );

  for (const activity of studentActivities) {
    if (!kpMap.has(activity.knowledgePointId)) {
      kpMap.set(activity.knowledgePointId, {
        totalDuration: 0,
        totalAnswers: 0,
        totalWrong: 0,
        weightedAccuracy: 0,
        accuracyWeight: 0,
        hasAccuracy: false
      });
    }
    
    const stats = kpMap.get(activity.knowledgePointId)!;
    if (activity.durationMinutes !== null) {
      stats.totalDuration += activity.durationMinutes;
    }
    if (activity.answerCount !== null) {
      stats.totalAnswers += activity.answerCount;
    }
    if (activity.wrongCount !== null) {
      stats.totalWrong += activity.wrongCount;
    }
    if (activity.accuracy !== null && activity.answerCount !== null) {
      stats.weightedAccuracy += activity.accuracy * activity.answerCount;
      stats.accuracyWeight += activity.answerCount;
      stats.hasAccuracy = true;
    }
  }

  const result: KnowledgePointStats[] = [];
  for (const [kpId, stats] of kpMap) {
    const kp = getKnowledgePointById(kpId);
    if (!kp) continue;

    result.push({
      knowledgePointId: kpId,
      knowledgePointName: kp.name,
      subject: kp.subject,
      totalDuration: stats.totalDuration,
      totalAnswers: stats.totalAnswers,
      avgAccuracy: stats.hasAccuracy && stats.accuracyWeight > 0
        ? Math.round((stats.weightedAccuracy / stats.accuracyWeight) * 100) / 100
        : null
    });
  }

  return result.sort((a, b) => b.totalDuration - a.totalDuration);
}

export function getClassKnowledgePointRanking(
  classId: string,
  startDate: string,
  endDate: string,
  activities: NormalizedActivity[]
): { hottest: KnowledgePointStats[]; coldest: KnowledgePointStats[] } {
  const students = getStudentsByClass(classId);
  const activeStudents = students.filter(s => 
    !isStudentOnLongLeave(s.id, startDate, endDate)
  );
  const studentIds = new Set(activeStudents.map(s => s.id));

  const kpMap = new Map<string, {
    totalDuration: number;
    totalAnswers: number;
    studentCount: number;
    weightedAccuracy: number;
    accuracyWeight: number;
    hasAccuracy: boolean;
  }>();

  const studentKpSet = new Map<string, Set<string>>();

  const classActivities = activities.filter(
    a => studentIds.has(a.studentId) && 
         a.date >= startDate && 
         a.date <= endDate &&
         !a.isGrinding
  );

  for (const activity of classActivities) {
    if (!kpMap.has(activity.knowledgePointId)) {
      kpMap.set(activity.knowledgePointId, {
        totalDuration: 0,
        totalAnswers: 0,
        studentCount: 0,
        weightedAccuracy: 0,
        accuracyWeight: 0,
        hasAccuracy: false
      });
      studentKpSet.set(activity.knowledgePointId, new Set());
    }
    
    const stats = kpMap.get(activity.knowledgePointId)!;
    const studentsSet = studentKpSet.get(activity.knowledgePointId)!;

    if (activity.durationMinutes !== null) {
      stats.totalDuration += activity.durationMinutes;
    }
    if (activity.answerCount !== null) {
      stats.totalAnswers += activity.answerCount;
    }
    if (activity.accuracy !== null && activity.answerCount !== null) {
      stats.weightedAccuracy += activity.accuracy * activity.answerCount;
      stats.accuracyWeight += activity.answerCount;
      stats.hasAccuracy = true;
    }

    if (!studentsSet.has(activity.studentId) && 
        (activity.durationMinutes !== null || activity.answerCount !== null)) {
      studentsSet.add(activity.studentId);
    }
  }

  const statsList: KnowledgePointStats[] = [];
  for (const [kpId, stats] of kpMap) {
    const kp = getKnowledgePointById(kpId);
    if (!kp) continue;

    const studentCount = studentKpSet.get(kpId)?.size || 0;
    stats.studentCount = studentCount;

    statsList.push({
      knowledgePointId: kpId,
      knowledgePointName: kp.name,
      subject: kp.subject,
      totalDuration: stats.totalDuration,
      totalAnswers: stats.totalAnswers,
      avgAccuracy: stats.hasAccuracy && stats.accuracyWeight > 0
        ? Math.round((stats.weightedAccuracy / stats.accuracyWeight) * 100) / 100
        : null
    });
  }

  const sorted = statsList.sort((a, b) => b.totalDuration - a.totalDuration);
  
  return {
    hottest: sorted.slice(0, 10),
    coldest: sorted.slice(-10).reverse()
  };
}

export function getSubjectColors(): { math: string; english: string; physics: string } {
  return {
    math: '#ee6666',
    physics: '#91cc75',
    english: '#73c0de'
  };
}
