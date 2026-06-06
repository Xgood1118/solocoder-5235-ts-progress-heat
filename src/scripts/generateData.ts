import * as fs from 'fs';
import * as path from 'path';
import { Student, ClassInfo, KnowledgePoint, LearningActivity } from '../types';

const OUTPUT_DIR = path.join(__dirname, '../../data');

const MATH_CHAPTERS = [
  '集合与常用逻辑用语', '函数概念与基本初等函数', '三角函数', '三角恒等变换',
  '解三角形', '数列', '不等式', '立体几何初步', '空间向量与立体几何',
  '平面解析几何', '圆锥曲线与方程', '统计与概率', '导数及其应用',
  '推理与证明', '数系的扩充与复数', '计数原理', '随机变量及其分布',
  '数学建模与数学探究'
];

const ENGLISH_CHAPTERS = [
  '语音知识', '词汇基础', '语法基础', '时态与语态', '从句与复合句',
  '阅读理解', '完形填空', '书面表达', '听力技巧', '口语表达',
  '翻译技巧', '文化背景', '词汇拓展', '句型转换', '短文改错',
  '七选五阅读', '语法填空', '应用文写作'
];

const PHYSICS_CHAPTERS = [
  '运动的描述', '匀变速直线运动', '相互作用与牛顿运动定律', '曲线运动',
  '万有引力与航天', '机械能及其守恒定律', '静电场', '恒定电流',
  '磁场', '电磁感应', '交变电流', '热学', '机械振动与机械波',
  '光学', '电磁波', '动量守恒定律', '波粒二象性', '原子结构与原子核'
];

function generateId(prefix: string, num: number): string {
  return `${prefix}_${String(num).padStart(4, '0')}`;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const SURNAMES = ['张', '王', '李', '赵', '刘', '陈', '杨', '黄', '周', '吴', '徐', '孙', '胡', '朱', '高', '林', '何', '郭', '马', '罗'];
const GIVEN_NAMES = ['伟', '芳', '娜', '敏', '静', '丽', '强', '磊', '军', '洋', '勇', '艳', '杰', '娟', '涛', '明', '超', '秀英', '霞', '平', '刚', '桂英', '文', '华', '玲', '辉', '鑫', '斌', '波', '宇'];

function generateName(): string {
  const surname = randomChoice(SURNAMES);
  const givenName = Math.random() > 0.5 ? randomChoice(GIVEN_NAMES) : randomChoice(GIVEN_NAMES) + randomChoice(GIVEN_NAMES);
  return surname + givenName;
}

function generateKnowledgePoints(): KnowledgePoint[] {
  const points: KnowledgePoint[] = [];
  let idCounter = 1;

  MATH_CHAPTERS.forEach((chapter, chapIdx) => {
    const pointsInChapter = Math.floor(80 / MATH_CHAPTERS.length) + randomInt(0, 2);
    for (let i = 0; i < pointsInChapter && points.filter(p => p.subject === 'math').length < 80; i++) {
      points.push({
        id: generateId('kp', idCounter++),
        name: `${chapter} - 知识点${i + 1}`,
        subject: 'math',
        grade: 2,
        chapter,
        chapterOrder: chapIdx,
        orderInChapter: i
      });
    }
  });

  ENGLISH_CHAPTERS.forEach((chapter, chapIdx) => {
    const pointsInChapter = Math.floor(60 / ENGLISH_CHAPTERS.length) + randomInt(0, 2);
    for (let i = 0; i < pointsInChapter && points.filter(p => p.subject === 'english').length < 60; i++) {
      points.push({
        id: generateId('kp', idCounter++),
        name: `${chapter} - 知识点${i + 1}`,
        subject: 'english',
        grade: 2,
        chapter,
        chapterOrder: chapIdx,
        orderInChapter: i
      });
    }
  });

  PHYSICS_CHAPTERS.forEach((chapter, chapIdx) => {
    const pointsInChapter = Math.floor(70 / PHYSICS_CHAPTERS.length) + randomInt(0, 2);
    for (let i = 0; i < pointsInChapter && points.filter(p => p.subject === 'physics').length < 70; i++) {
      points.push({
        id: generateId('kp', idCounter++),
        name: `${chapter} - 知识点${i + 1}`,
        subject: 'physics',
        grade: 2,
        chapter,
        chapterOrder: chapIdx,
        orderInChapter: i
      });
    }
  });

  return points;
}

function generateClasses(): ClassInfo[] {
  return [
    { id: 'class_001', name: '高二(1)班', grade: 2, subject: '综合' },
    { id: 'class_002', name: '高二(2)班', grade: 2, subject: '综合' },
    { id: 'class_003', name: '高二(3)班', grade: 2, subject: '综合' }
  ];
}

function generateStudents(classes: ClassInfo[], semesterStart: Date): Student[] {
  const students: Student[] = [];
  let idCounter = 1;

  classes.forEach((cls, clsIdx) => {
    const studentCount = randomInt(22, 28);
    for (let i = 0; i < studentCount; i++) {
      const studentNumber = `2024${String(clsIdx + 1).padStart(2, '0')}${String(i + 1).padStart(3, '0')}`;
      students.push({
        id: generateId('stu', idCounter++),
        name: generateName(),
        studentNumber,
        classId: cls.id,
        grade: 2
      });
    }
  });

  const transferStudent = students.find(s => s.classId === 'class_001');
  if (transferStudent) {
    const transferDate = addDays(semesterStart, 14);
    transferStudent.transferHistory = [
      { fromClassId: 'class_002', toClassId: 'class_001', date: formatDate(transferDate) }
    ];
  }

  const leaveStudent = students.find(s => s.classId === 'class_002' && s.id !== transferStudent?.id);
  if (leaveStudent) {
    const leaveStart = addDays(semesterStart, 40);
    const leaveEnd = addDays(leaveStart, 10);
    leaveStudent.leaveStartDate = formatDate(leaveStart);
    leaveStudent.leaveEndDate = formatDate(leaveEnd);
  }

  const longLeaveStudent = students.find(s => s.classId === 'class_003');
  if (longLeaveStudent) {
    const leaveStart = addDays(semesterStart, 5);
    const leaveEnd = addDays(leaveStart, 25);
    longLeaveStudent.leaveStartDate = formatDate(leaveStart);
    longLeaveStudent.leaveEndDate = formatDate(leaveEnd);
  }

  return students;
}

function generateLearningActivities(students: Student[], knowledgePoints: KnowledgePoint[], startDate: Date): LearningActivity[] {
  const activities: LearningActivity[] = [];
  
  const totalDays = 16 * 7;

  const mathPoints = knowledgePoints.filter(p => p.subject === 'math');
  const englishPoints = knowledgePoints.filter(p => p.subject === 'english');
  const physicsPoints = knowledgePoints.filter(p => p.subject === 'physics');

  students.forEach(student => {
    let currentDate = new Date(startDate);

    for (let day = 0; day < totalDays; day++) {
      const dateStr = formatDate(currentDate);
      const dayOfWeek = currentDate.getDay();

      if (dayOfWeek === 0 || dayOfWeek === 6) {
        currentDate = addDays(currentDate, 1);
        continue;
      }

      if (student.leaveStartDate && student.leaveEndDate) {
        const leaveStart = new Date(student.leaveStartDate);
        const leaveEnd = new Date(student.leaveEndDate);
        if (currentDate >= leaveStart && currentDate <= leaveEnd) {
          currentDate = addDays(currentDate, 1);
          continue;
        }
      }

      const sessionsCount = randomInt(2, 4);
      const subjectsUsed = new Set<string>();

      for (let s = 0; s < sessionsCount; s++) {
        const subjectRoll = Math.random();
        let subject: 'math' | 'english' | 'physics';
        let pointsPool: KnowledgePoint[];

        if (subjectRoll < 0.4) {
          subject = 'math';
          pointsPool = mathPoints;
        } else if (subjectRoll < 0.75) {
          subject = 'english';
          pointsPool = englishPoints;
        } else {
          subject = 'physics';
          pointsPool = physicsPoints;
        }

        if (subjectsUsed.has(subject) && Math.random() > 0.3) continue;
        subjectsUsed.add(subject);

        const kp = randomChoice(pointsPool);
        const isGrinding = Math.random() < 0.02;
        const answerCount = isGrinding ? randomInt(200, 350) : randomInt(5, 40);
        const durationMinutes = isGrinding 
          ? randomInt(90, 180) 
          : randomInt(5, 50) + Math.floor(answerCount / 2);
        const accuracy = 0.4 + Math.random() * 0.55;
        const wrongCount = Math.floor(answerCount * (1 - accuracy));

        const hasMissingFields = Math.random() < 0.1;
        const activity: LearningActivity = {
          studentId: student.id,
          knowledgePointId: kp.id,
          date: dateStr,
          answerCount,
          durationMinutes,
          accuracy: Math.round(accuracy * 100) / 100,
          wrongCount,
          isGrinding
        };

        if (hasMissingFields) {
          const missingField = randomChoice(['accuracy', 'wrongCount', 'durationMinutes']);
          if (missingField === 'accuracy') delete activity.accuracy;
          if (missingField === 'wrongCount') delete activity.wrongCount;
          if (missingField === 'durationMinutes') delete activity.durationMinutes;
        }

        activities.push(activity);
      }

      currentDate = addDays(currentDate, 1);
    }
  });

  return activities;
}

function main() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const endDate = new Date();
  endDate.setHours(0, 0, 0, 0);
  const semesterStart = addDays(endDate, -(16 * 7));

  console.log('生成知识点数据...');
  const knowledgePoints = generateKnowledgePoints();
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'knowledge-points.json'),
    JSON.stringify(knowledgePoints, null, 2),
    'utf8'
  );
  console.log(`共生成 ${knowledgePoints.length} 个知识点`);

  console.log('生成班级数据...');
  const classes = generateClasses();
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'classes.json'),
    JSON.stringify(classes, null, 2),
    'utf8'
  );
  console.log(`共生成 ${classes.length} 个班级`);

  console.log('生成学员数据...');
  const students = generateStudents(classes, semesterStart);
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'students.json'),
    JSON.stringify(students, null, 2),
    'utf8'
  );
  console.log(`共生成 ${students.length} 名学员`);

  console.log('生成学习活动数据...');
  const activities = generateLearningActivities(students, knowledgePoints, semesterStart);
  fs.writeFileSync(
    path.join(OUTPUT_DIR, 'learning-activities.json'),
    JSON.stringify(activities, null, 2),
    'utf8'
  );
  console.log(`共生成 ${activities.length} 条学习活动记录`);

  console.log('数据生成完成！');
}

main();
