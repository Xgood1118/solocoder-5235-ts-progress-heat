import express from 'express';
import cors from 'cors';
import * as path from 'path';

import { loadAllData, getStudents, getClasses, getKnowledgePoints, getStudentById, getStudentsByClass, getStudentDisplayName, getKnowledgePointsBySubject, getActivities, isStudentOnLeave } from '../modules/dataLoader';
import { aggregateStudentHeatmap, calculateClassAverage, aggregateByKnowledgePoint, getClassKnowledgePointRanking } from '../modules/aggregation';
import { calculateComparison } from '../modules/comparison';
import { generateLearningSuggestions } from '../modules/suggestions';
import { NormalizedActivity } from '../types';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../../public')));

loadAllData();

app.get('/api/classes', (req, res) => {
  const classes = getClasses();
  res.json(classes);
});

app.get('/api/students', (req, res) => {
  const classId = req.query.classId as string;
  let students;
  
  if (classId) {
    students = getStudentsByClass(classId);
  } else {
    students = getStudents();
  }
  
  const result = students.map(s => ({
    id: s.id,
    name: s.name,
    studentNumber: s.studentNumber,
    classId: s.classId,
    displayName: getStudentDisplayName(s)
  }));
  
  res.json(result);
});

app.get('/api/students/:id', (req, res) => {
  const student = getStudentById(req.params.id);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  res.json({
    id: student.id,
    name: student.name,
    studentNumber: student.studentNumber,
    classId: student.classId,
    displayName: getStudentDisplayName(student),
    grade: student.grade,
    leaveStartDate: student.leaveStartDate,
    leaveEndDate: student.leaveEndDate,
    transferHistory: student.transferHistory
  });
});

app.get('/api/knowledge-points', (req, res) => {
  const subject = req.query.subject as string;
  let points = getKnowledgePoints();
  
  if (subject) {
    points = points.filter(p => p.subject === subject);
  }
  
  const sorted = [...points].sort((a, b) => {
    const subjectOrder = { math: 0, physics: 1, english: 2 };
    const subjDiff = subjectOrder[a.subject as keyof typeof subjectOrder] - subjectOrder[b.subject as keyof typeof subjectOrder];
    if (subjDiff !== 0) return subjDiff;
    if (a.chapterOrder !== b.chapterOrder) return a.chapterOrder - b.chapterOrder;
    return a.orderInChapter - b.orderInChapter;
  });
  
  res.json(sorted);
});

app.get('/api/knowledge-points/by-subject', (req, res) => {
  const bySubject = getKnowledgePointsBySubject();
  res.json(bySubject);
});

app.get('/api/heatmap/student/:studentId', (req, res) => {
  const { studentId } = req.params;
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }
  
  const student = getStudentById(studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  const activities = getActivities();
  const heatmap = aggregateStudentHeatmap(
    studentId,
    startDate as string,
    endDate as string,
    activities
  );
  
  const result = Array.from(heatmap.values());
  res.json(result);
});

app.get('/api/heatmap/class/:classId/average', (req, res) => {
  const { classId } = req.params;
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }
  
  const activities = getActivities();
  const classAvg = calculateClassAverage(
    classId,
    startDate as string,
    endDate as string,
    activities
  );
  
  const result = Array.from(classAvg.values());
  res.json(result);
});

app.get('/api/comparison/:studentId', (req, res) => {
  const { studentId } = req.params;
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }
  
  const student = getStudentById(studentId);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }
  
  const classId = student.classId;
  const activities = getActivities();
  
  const studentHeatmap = aggregateStudentHeatmap(
    studentId,
    startDate as string,
    endDate as string,
    activities
  );
  
  const classAvg = calculateClassAverage(
    classId,
    startDate as string,
    endDate as string,
    activities
  );
  
  const comparison = calculateComparison(studentHeatmap, classAvg);
  
  res.json({
    studentId,
    classId,
    startDate,
    endDate,
    comparison
  });
});

app.get('/api/stats/student/:studentId/by-knowledge-point', (req, res) => {
  const { studentId } = req.params;
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }
  
  const activities = getActivities();
  const stats = aggregateByKnowledgePoint(
    studentId,
    startDate as string,
    endDate as string,
    activities
  );
  
  res.json(stats);
});

app.get('/api/stats/class/:classId/ranking', (req, res) => {
  const { classId } = req.params;
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }
  
  const activities = getActivities();
  const ranking = getClassKnowledgePointRanking(
    classId,
    startDate as string,
    endDate as string,
    activities
  );
  
  res.json(ranking);
});

app.get('/api/suggestions/:studentId', (req, res) => {
  const { studentId } = req.params;
  const { startDate, endDate } = req.query;
  
  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }
  
  const activities = getActivities();
  const suggestions = generateLearningSuggestions(
    studentId,
    startDate as string,
    endDate as string,
    activities
  );
  
  res.json({
    studentId,
    startDate,
    endDate,
    suggestions
  });
});

app.get('/api/activity-detail/:studentId/:kpId/:date', (req, res) => {
  const { studentId, kpId, date } = req.params;
  
  const activities = getActivities();
  const detailActivities = activities.filter(
    a => a.studentId === studentId && 
         a.knowledgePointId === kpId && 
         a.date === date
  );
  
  const kp = getKnowledgePoints().find(k => k.id === kpId);
  const student = getStudentById(studentId);
  
  res.json({
    student: student ? {
      id: student.id,
      name: student.name,
      displayName: getStudentDisplayName(student)
    } : null,
    knowledgePoint: kp,
    date,
    activities: detailActivities,
    summary: {
      totalDuration: detailActivities.reduce((sum, a) => sum + (a.durationMinutes || 0), 0),
      totalAnswers: detailActivities.reduce((sum, a) => sum + (a.answerCount || 0), 0),
      totalWrong: detailActivities.reduce((sum, a) => sum + (a.wrongCount || 0), 0),
      hasGrinding: detailActivities.some(a => a.isGrinding)
    }
  });
});

app.listen(PORT, () => {
  console.log(`热力图服务已启动: http://localhost:${PORT}`);
  console.log(`前端页面: http://localhost:${PORT}/index.html`);
});
