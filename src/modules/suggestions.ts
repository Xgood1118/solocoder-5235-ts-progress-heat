import { LearningSuggestion, NormalizedActivity, KnowledgePointStats } from '../types';
import { getKnowledgePointById, getKnowledgePoints } from './dataLoader';
import { aggregateByKnowledgePoint } from './aggregation';

const LOW_ACTIVITY_THRESHOLD = 5;
const LOW_ACCURACY_THRESHOLD = 0.6;
const HIGH_ACCURACY_THRESHOLD = 0.8;
const GOOD_ACTIVITY_THRESHOLD = 15;

export function generateLearningSuggestions(
  studentId: string,
  startDate: string,
  endDate: string,
  activities: NormalizedActivity[]
): LearningSuggestion[] {
  const kpStats = aggregateByKnowledgePoint(studentId, startDate, endDate, activities);
  const allKps = getKnowledgePoints();
  
  const activeKpMap = new Map<string, KnowledgePointStats>();
  for (const stat of kpStats) {
    activeKpMap.set(stat.knowledgePointId, stat);
  }

  const suggestions: LearningSuggestion[] = [];

  const strengthenList: LearningSuggestion[] = [];
  const maintainList: LearningSuggestion[] = [];
  const challengeList: LearningSuggestion[] = [];

  for (const kp of allKps) {
    const stats = activeKpMap.get(kp.id);
    
    if (!stats || stats.totalAnswers < LOW_ACTIVITY_THRESHOLD) {
      strengthenList.push({
        type: 'strengthen',
        knowledgePointId: kp.id,
        knowledgePointName: kp.name,
        reason: stats 
          ? `近30天只做了${stats.totalAnswers}道题，练习量较少`
          : '近30天几乎没有接触过这个知识点',
        metrics: {
          answerCount: stats?.totalAnswers || 0,
          accuracy: stats?.avgAccuracy || null,
          durationMinutes: stats?.totalDuration || 0
        }
      });
    } else if (stats.avgAccuracy !== null && stats.avgAccuracy < LOW_ACCURACY_THRESHOLD) {
      strengthenList.push({
        type: 'strengthen',
        knowledgePointId: kp.id,
        knowledgePointName: kp.name,
        reason: `正确率仅为${Math.round(stats.avgAccuracy * 100)}%，需要加强练习`,
        metrics: {
          answerCount: stats.totalAnswers,
          accuracy: stats.avgAccuracy,
          durationMinutes: stats.totalDuration
        }
      });
    } else if (stats.avgAccuracy !== null && stats.avgAccuracy >= HIGH_ACCURACY_THRESHOLD && stats.totalAnswers >= GOOD_ACTIVITY_THRESHOLD) {
      maintainList.push({
        type: 'maintain',
        knowledgePointId: kp.id,
        knowledgePointName: kp.name,
        reason: `正确率${Math.round(stats.avgAccuracy * 100)}%，掌握良好，继续保持`,
        metrics: {
          answerCount: stats.totalAnswers,
          accuracy: stats.avgAccuracy,
          durationMinutes: stats.totalDuration
        }
      });
    }

    if (stats && stats.totalAnswers >= GOOD_ACTIVITY_THRESHOLD * 2 && 
        stats.avgAccuracy !== null && stats.avgAccuracy >= HIGH_ACCURACY_THRESHOLD) {
      challengeList.push({
        type: 'challenge',
        knowledgePointId: kp.id,
        knowledgePointName: kp.name,
        reason: '该知识点掌握扎实，可以尝试更有挑战性的题目',
        metrics: {
          answerCount: stats.totalAnswers,
          accuracy: stats.avgAccuracy,
          durationMinutes: stats.totalDuration
        }
      });
    }
  }

  strengthenList.sort((a, b) => {
    const aScore = (a.metrics.accuracy || 1) * 0.5 + (1 - a.metrics.answerCount / 50) * 0.5;
    const bScore = (b.metrics.accuracy || 1) * 0.5 + (1 - b.metrics.answerCount / 50) * 0.5;
    return aScore - bScore;
  });

  maintainList.sort((a, b) => {
    const aScore = (a.metrics.accuracy || 0) * 0.6 + (a.metrics.answerCount / 50) * 0.4;
    const bScore = (b.metrics.accuracy || 0) * 0.6 + (b.metrics.answerCount / 50) * 0.4;
    return bScore - aScore;
  });

  challengeList.sort((a, b) => {
    const aScore = (a.metrics.accuracy || 0) * 0.5 + (a.metrics.answerCount / 100) * 0.5;
    const bScore = (b.metrics.accuracy || 0) * 0.5 + (b.metrics.answerCount / 100) * 0.5;
    return bScore - aScore;
  });

  suggestions.push(...strengthenList.slice(0, 5));
  suggestions.push(...maintainList.slice(0, 5));
  suggestions.push(...challengeList.slice(0, 3));

  return suggestions;
}

export function getSuggestionTypeLabel(type: string): string {
  switch (type) {
    case 'strengthen': return '需要加强';
    case 'maintain': return '继续保持';
    case 'challenge': return '挑战提升';
    default: return type;
  }
}

export function getSuggestionTypeColor(type: string): string {
  switch (type) {
    case 'strengthen': return '#ee6666';
    case 'maintain': return '#91cc75';
    case 'challenge': return '#5470c6';
    default: return '#999';
  }
}
