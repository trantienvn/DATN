import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';

if (!process.argv.includes('--confirm-demo')) {
  console.error('Demo accounts have public passwords. Pass --confirm-demo only on a demo database.');
  process.exit(1);
}

const prisma = new PrismaClient();
const classroomId = 'd3e00000-0000-4000-8000-000000000001';
const fileName = 'on-tap-so-hoc.txt';
const folder = new URL('../storage/documents/', import.meta.url);
const storagePath = fileURLToPath(new URL(`demo-${classroomId}.txt`, folder));
const extractedText = [
  'Ôn tập số học: Phép cộng, phép nhân và tính chia hết.',
  'Tổng của hai số tự nhiên không đổi khi đổi chỗ hai số hạng. Ví dụ: 7 + 5 = 5 + 7 = 12.',
  'Nhân một số với 3 là cộng ba số hạng bằng số đó. Ví dụ: 4 × 3 = 4 + 4 + 4 = 12.',
  'Một số chia hết cho 2 nếu chữ số tận cùng là 0, 2, 4, 6 hoặc 8. Chẳng hạn 12 là số chẵn, 13 là số lẻ.',
].join('\n');

function makeQuestion(number) {
  const kind = number % 3;
  const type = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE'][kind];
  const sum = number + 7;
  const even = number % 2 === 0;
  const content = [
    `Kết quả của ${number} + 7 là bao nhiêu?`,
    `Chọn các biểu thức có giá trị bằng ${number * 3}.`,
    `Số ${number} chia hết cho 2.`,
  ][kind];
  const choices = [
    [sum - 1, sum, sum + 2, sum + 1].map(value => [String(value), value === sum]),
    [[`${number} × 3`, true], [`${number} + ${number}`, false], [`${number} + ${number} + ${number}`, true], [`${number} × 4`, false]],
    [['Đúng', even], ['Sai', !even]],
  ][kind];
  const offset = Math.floor(number / 3) % choices.length;
  const options = [...choices.slice(offset), ...choices.slice(0, offset)]
    .map(([content, isCorrect], orderIndex) => ({ content, isCorrect, orderIndex }));
  return { content, type, options: { create: options } };
}

async function seed(db) {
  if (await db.classroom.findUnique({ where: { id: classroomId } })) {
    await db.document.updateMany({ where: { classroomId, fileName }, data: { storagePath } });
    return;
  }
  const teacher = await db.user.create({ data: {
    email: 'teacher@demo.example', fullName: 'Nguyễn Minh An', role: 'TEACHER',
    passwordHash: await argon2.hash('DemoTeacher!2026'),
  } });
  const students = [];
  for (let index = 1; index <= 10; index++) {
    students.push(await db.user.create({ data: {
      email: `student${index}@demo.example`, fullName: `Sinh viên ${index}`, role: 'STUDENT',
      passwordHash: await argon2.hash('DemoStudent!2026'),
    } }));
  }
  const classroom = await db.classroom.create({
    data: {
      id: classroomId, teacherId: teacher.id, name: 'Số học cơ bản', joinCode: 'DEMA2345',
      enrollments: { create: students.map(student => ({ studentId: student.id })) },
      chapters: { create: ['Phép cộng', 'Phép nhân', 'Tính chia hết'].map((name, orderIndex) => ({ name, orderIndex })) },
      documents: { create: { fileName, mimeType: 'text/plain', uploaderId: teacher.id, storagePath, extractedText } },
    },
    include: { chapters: { orderBy: { orderIndex: 'asc' } } },
  });
  const questions = [];
  for (let number = 1; number <= 50; number++) {
    questions.push(await db.question.create({
      data: {
        ...makeQuestion(number), classroomId, chapterId: classroom.chapters[number % 3].id,
        ownerId: teacher.id, status: 'APPROVED', difficulty: ['EASY', 'MEDIUM', 'HARD'][Math.floor(number / 3) % 3],
      },
      include: { options: true },
    }));
  }
  const examQuestions = questions.slice(0, 10);
  const yesterday = Date.now() - 86_400_000;
  const at = minutes => new Date(yesterday + minutes * 60_000);
  const exam = await db.exam.create({ data: {
    classroomId, createdById: teacher.id, title: 'Kiểm tra số học', durationMinutes: 30,
    status: 'CONFIRMED', createdAt: at(-10),
    questions: { create: examQuestions.map(({ id }, orderIndex) => ({ questionId: id, orderIndex })) },
  } });
  const assignment = await db.assignment.create({ data: {
    classroomId, examId: exam.id, status: 'CLOSED', createdAt: at(-5), openAt: at(0), closeAt: at(60),
  } });
  for (const [index, student] of students.entries()) {
    const answers = examQuestions.map((question, position) => {
      const isCorrect = (position + index) % 10 < 4 + (index % 7);
      const selected = isCorrect ? question.options.filter(option => option.isCorrect) : [question.options.find(option => !option.isCorrect)];
      return { questionId: question.id, selectedOptionIds: selected.map(option => option.id), isCorrect, pointsAwarded: Number(isCorrect) };
    });
    await db.submission.create({ data: {
      assignmentId: assignment.id, studentId: student.id, status: 'GRADED',
      startedAt: at(index), deadlineAt: at(index + 30), submittedAt: at(index + 20),
      score: answers.filter(answer => answer.isCorrect).length, answers: { create: answers },
    } });
  }
}

try {
  await mkdir(folder, { recursive: true });
  await writeFile(storagePath, extractedText);
  await prisma.$transaction(seed, { timeout: 60_000 });
  console.log('Demo ready: Số học cơ bản (DEMA2345). Existing passwords were not reset.');
} finally {
  await prisma.$disconnect();
}
