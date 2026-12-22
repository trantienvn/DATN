import { PrismaClient, Role } from '@prisma/client';
import argon2 from 'argon2';

/**
 * Dev seed (idempotent).
 *
 * Passwords (all roles):
 * - admin@icourses.local / Admin123!
 * - teacher@icourses.local / Teacher123!
 * - student1@icourses.local / Student123!
 * - student2@icourses.local / Student123!
 * - student3@icourses.local / Student123!
 */

const prisma = new PrismaClient();

async function upsertUser(input: {
  email: string;
  fullName: string;
  role: Role;
  password: string;
  isActive?: boolean;
}) {
  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });
  return prisma.user.upsert({
    where: { email: input.email },
    update: {
      fullName: input.fullName,
      role: input.role,
      passwordHash,
      isActive: input.isActive ?? true,
    },
    create: {
      email: input.email,
      fullName: input.fullName,
      role: input.role,
      passwordHash,
      isActive: input.isActive ?? true,
    },
  });
}

async function main() {
  const admin = await upsertUser({
    email: 'admin@icourses.local',
    fullName: 'System Admin',
    role: 'ADMIN',
    password: 'Admin123!',
  });

  const teacher = await upsertUser({
    email: 'teacher@icourses.local',
    fullName: 'Demo Teacher',
    role: 'TEACHER',
    password: 'Teacher123!',
  });

  const student1 = await upsertUser({
    email: 'student1@icourses.local',
    fullName: 'Student One',
    role: 'STUDENT',
    password: 'Student123!',
  });
  const student2 = await upsertUser({
    email: 'student2@icourses.local',
    fullName: 'Student Two',
    role: 'STUDENT',
    password: 'Student123!',
  });
  const student3 = await upsertUser({
    email: 'student3@icourses.local',
    fullName: 'Student Three',
    role: 'STUDENT',
    password: 'Student123!',
  });

  const existingClassroom = await prisma.classroom.findFirst({
    where: { name: 'Lop Demo CNTT', teacherId: teacher.id },
  });
  const classroom = existingClassroom
    ? await prisma.classroom.update({
        where: { id: existingClassroom.id },
        data: { joinCode: 'DEMK2ABC' },
      })
    : await prisma.classroom.upsert({
        where: { joinCode: 'DEMK2ABC' },
        update: { name: 'Lop Demo CNTT', teacherId: teacher.id },
        create: {
          name: 'Lop Demo CNTT',
          joinCode: 'DEMK2ABC',
          teacherId: teacher.id,
        },
      });

  for (const student of [student1, student2, student3]) {
    await prisma.enrollment.upsert({
      where: {
        classroomId_studentId: {
          classroomId: classroom.id,
          studentId: student.id,
        },
      },
      update: {},
      create: {
        classroomId: classroom.id,
        studentId: student.id,
      },
    });
  }

  const existingChapters = await prisma.chapter.findMany({
    where: { classroomId: classroom.id },
    orderBy: { orderIndex: 'asc' },
  });

  if (existingChapters.length === 0) {
    await prisma.chapter.createMany({
      data: [
        { classroomId: classroom.id, name: 'Chuong 1 - Co so',
          orderIndex: 1 },
        { classroomId: classroom.id, name: 'Chuong 2 - Nang cao',
          orderIndex: 2 },
      ],
    });
  } else {
    const chapterDefs = [
      { name: 'Chuong 1 - Co so', orderIndex: 1 },
      { name: 'Chuong 2 - Nang cao', orderIndex: 2 },
    ];
    for (const [index, def] of chapterDefs.entries()) {
      const current = existingChapters[index];
      if (current) {
        await prisma.chapter.update({
          where: { id: current.id },
          data: def,
        });
      } else {
        await prisma.chapter.create({
          data: { classroomId: classroom.id, ...def },
        });
      }
    }
  }

  console.log('Seed completed.');
  console.log({
    admin: admin.email,
    teacher: teacher.email,
    students: [student1.email, student2.email, student3.email],
    classroom: { name: classroom.name, joinCode: classroom.joinCode },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
