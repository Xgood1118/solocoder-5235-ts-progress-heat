import { HeatmapCell, ClassAverageCell, ComparisonCell } from '../types';

const SIGNIFICANT_DIFFERENCE_THRESHOLD = 30;

export function calculateComparison(
  studentHeatmap: Map<string, HeatmapCell>,
  classAverage: Map<string, ClassAverageCell>
): ComparisonCell[] {
  const results: ComparisonCell[] = [];

  for (const [key, studentCell] of studentHeatmap) {
    const classCell = classAverage.get(key);

    const studentDuration = studentCell.hasData ? studentCell.durationMinutes : 0;
    const classDuration = classCell ? classCell.avgDurationMinutes : 0;
    const difference = studentDuration - classDuration;
    const significant = Math.abs(difference) >= SIGNIFICANT_DIFFERENCE_THRESHOLD;

    results.push({
      date: studentCell.date,
      knowledgePointId: studentCell.knowledgePointId,
      studentDuration,
      classAvgDuration: classDuration,
      difference: Math.round(difference * 10) / 10,
      significant,
      hasStudentData: studentCell.hasData,
      hasClassData: !!classCell && classCell.studentCount > 0
    });
  }

  return results;
}

export function formatDifference(diff: number): string {
  if (diff > 0) return `+${Math.round(diff)}`;
  return `${Math.round(diff)}`;
}

export function getDifferenceColor(diff: number): string {
  if (diff > 30) return '#c23531';
  if (diff > 15) return '#ee6666';
  if (diff > 0) return '#fac858';
  if (diff > -15) return '#91cc75';
  if (diff > -30) return '#5470c6';
  return '#2f4554';
}
