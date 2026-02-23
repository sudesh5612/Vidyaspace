/**
 * Database Seed Script
 * 
 * Populates the database with dummy data for development and testing
 */

import db  from '../config/database';
import { 
  users, 
  organizations, 
  userOrganizations,
  courses,
  organizationCourses,
  tests,
  organizationTests,
  questions,
  testSubmissions 
} from './schema';
import logger from '../config/logger';

// Dummy user IDs (simulating Clerk IDs)
const CLERK_USER_IDS = {
  admin: 'user_2admin123456789',
  teacher1: 'user_2teacher123456',
  teacher2: 'user_2teacher789012',
  student1: 'user_2student123456',
  student2: 'user_2student789012',
  student3: 'user_2student345678',
};

async function seedDatabase() {
  try {
    logger.info('🌱 Starting database seeding...');

    // Clean existing data (in reverse order of dependencies)
    logger.info('🧹 Cleaning existing data...');
    await db.delete(testSubmissions);
    await db.delete(questions);
    await db.delete(tests);
    await db.delete(courses);
    await db.delete(userOrganizations);
    await db.delete(organizations);
    await db.delete(users);
    logger.info('✅ Existing data cleaned');

    // 1. Create Users
    logger.info('👥 Creating users...');
    const createdUsers = await db.insert(users).values([
      {
        clerkId: CLERK_USER_IDS.admin,
        email: 'admin@lmsplatform.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'ORG_ADMIN',
        isActive: true,
      },
      {
        clerkId: CLERK_USER_IDS.teacher1,
        email: 'john.teacher@lmsplatform.com',
        firstName: 'John',
        lastName: 'Teacher',
        role: 'TEACHER',
        isActive: true,
      },
      {
        clerkId: CLERK_USER_IDS.teacher2,
        email: 'sarah.teacher@lmsplatform.com',
        firstName: 'Sarah',
        lastName: 'Martinez',
        role: 'TEACHER',
        isActive: true,
      },
      {
        clerkId: CLERK_USER_IDS.student1,
        email: 'alice.student@lmsplatform.com',
        firstName: 'Alice',
        lastName: 'Johnson',
        role: 'STUDENT',
        isActive: true,
      },
      {
        clerkId: CLERK_USER_IDS.student2,
        email: 'bob.student@lmsplatform.com',
        firstName: 'Bob',
        lastName: 'Williams',
        role: 'STUDENT',
        isActive: true,
      },
      {
        clerkId: CLERK_USER_IDS.student3,
        email: 'charlie.student@lmsplatform.com',
        firstName: 'Charlie',
        lastName: 'Brown',
        role: 'STUDENT',
        isActive: true,
      },
    ]).returning();
    
    logger.info(`✅ Created ${createdUsers.length} users`);

    // 2. Create Organizations
    logger.info('🏢 Creating organizations...');
    const createdOrganizations = await db.insert(organizations).values([
      {
        name: 'Tech Academy',
        slug: 'tech-academy',
        domain: 'techacademy.lmsplatform.com',
        description: 'Premier technology education institution',
        settings: {
          theme: 'blue',
          allowPublicCourses: true,
          requireEmailVerification: true,
        },
        maxMembers: 500,
        createdById: createdUsers[0].id, // Admin user
        isActive: true,
      },
      {
        name: 'Business School',
        slug: 'business-school',
        domain: 'businessschool.lmsplatform.com',
        description: 'Advanced business management courses',
        settings: {
          theme: 'green',
          allowPublicCourses: false,
          requireEmailVerification: true,
        },
        maxMembers: 300,
        createdById: createdUsers[0].id, // Admin user
        isActive: true,
      },
    ]).returning();
    
    logger.info(`✅ Created ${createdOrganizations.length} organizations`);

    // 3. Create User-Organization relationships
    logger.info('🔗 Creating user-organization relationships...');
    await db.insert(userOrganizations).values([
      // Tech Academy members
      {
        userId: createdUsers[0].id, // Admin
        organizationId: createdOrganizations[0].id,
        role: 'ADMIN',
        isActive: true,
      },
      {
        userId: createdUsers[1].id, // Teacher 1
        organizationId: createdOrganizations[0].id,
        role: 'TEACHER',
        isActive: true,
      },
      {
        userId: createdUsers[2].id, // Teacher 2
        organizationId: createdOrganizations[0].id,
        role: 'TEACHER',
        isActive: true,
      },
      {
        userId: createdUsers[3].id, // Student 1
        organizationId: createdOrganizations[0].id,
        role: 'STUDENT',
        isActive: true,
      },
      {
        userId: createdUsers[4].id, // Student 2
        organizationId: createdOrganizations[0].id,
        role: 'STUDENT',
        isActive: true,
      },
      // Business School members
      {
        userId: createdUsers[0].id, // Admin
        organizationId: createdOrganizations[1].id,
        role: 'ADMIN',
        isActive: true,
      },
      {
        userId: createdUsers[2].id, // Teacher 2
        organizationId: createdOrganizations[1].id,
        role: 'TEACHER',
        isActive: true,
      },
      {
        userId: createdUsers[5].id, // Student 3
        organizationId: createdOrganizations[1].id,
        role: 'STUDENT',
        isActive: true,
      },
    ]);
    
    logger.info('✅ Created user-organization relationships');

    // 4. Create Courses
    logger.info('📚 Creating courses...');
    const createdCourses = await db.insert(courses).values([
      {
        title: 'Introduction to Programming',
        description: 'Learn the fundamentals of programming using JavaScript',
        createdById: createdUsers[1].id, // Teacher 1
        isGlobal: false,
        isPublished: true,
        thumbnail: 'https://images.unsplash.com/photo-1516116216624-53e697fedbea',
        metadata: {
          tags: ['javascript', 'programming', 'beginner'],
        },
      },
      {
        title: 'Advanced Web Development',
        description: 'Master modern web development with React and Node.js',
        createdById: createdUsers[1].id, // Teacher 1
        isGlobal: false,
        isPublished: true,
        thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085',
        metadata: {
          tags: ['react', 'nodejs', 'web'],
        },
      },
      {
        title: 'Data Structures and Algorithms',
        description: 'Essential computer science concepts for technical interviews',
        createdById: createdUsers[2].id, // Teacher 2
        isGlobal: false,
        isPublished: true,
        thumbnail: 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb',
        metadata: {
          tags: ['algorithms', 'data-structures'],
        },
      },
    ]).returning();
    
    logger.info(`✅ Created ${createdCourses.length} courses`);

    // 5. Create Tests
    logger.info('📝 Creating tests...');
    const createdTests = await db.insert(tests).values([
      {
        title: 'JavaScript Basics Quiz',
        description: 'Test your understanding of JavaScript fundamentals',
        instructions: 'Read each question carefully.',
        createdById: createdUsers[1].id,
        duration: 30, // 30 minutes
        totalMarks: 100,
        passingMarks: 60,
        isLive: true,
        scheduledAt: new Date('2025-01-01T10:00:00Z'),
        endTime: new Date('2025-12-31T23:59:59Z'),
        isGlobal: false,
        resultsReleased: true,
        settings: {
          shuffleQuestions: true,
        },
      },
      {
        title: 'React Fundamentals Exam',
        description: 'Comprehensive test on React basics',
        instructions: 'This is a proctored exam.',
        createdById: createdUsers[1].id,
        duration: 60, // 60 minutes
        totalMarks: 200,
        passingMarks: 120,
        isLive: true,
        scheduledAt: new Date('2025-01-01T10:00:00Z'),
        endTime: new Date('2025-12-31T23:59:59Z'),
        isGlobal: false,
        resultsReleased: false,
        settings: {
          proctoring: true,
        },
      },
    ]).returning();
    
    logger.info(`✅ Created ${createdTests.length} tests`);

    // 6. Create Questions
    logger.info('❓ Creating questions...');
    await db.insert(questions).values([
      {
        testId: createdTests[0].id,
        question: 'What is the output of: console.log(typeof null)?',
        type: 'MULTIPLE_CHOICE',
        options: ['null', 'object', 'undefined', 'number'],
        correctAnswer: 'object',
        marks: 10,
        position: 1,
      },
      {
        testId: createdTests[0].id,
        question: 'Which method is used to add an element to the end of an array?',
        type: 'MULTIPLE_CHOICE',
        options: ['push()', 'pop()', 'shift()', 'unshift()'],
        correctAnswer: 'push()',
        marks: 10,
        position: 2,
      },
      {
        testId: createdTests[1].id,
        question: 'What is the purpose of the useEffect hook in React?',
        type: 'MULTIPLE_CHOICE',
        options: [
          'To manage component state',
          'To perform side effects',
          'To create context',
          'To define routes'
        ],
        correctAnswer: 'To perform side effects',
        marks: 20,
        position: 1,
      },
      {
        testId: createdTests[1].id,
        question: 'Explain the Virtual DOM and how React uses it to optimize rendering.',
        type: 'ESSAY',
        correctAnswer: '',
        marks: 40,
        position: 2,
      },
    ]);
    
    logger.info('✅ Created questions');

    // 7. Create Test Submissions
    logger.info('📋 Creating test submissions...');
    await db.insert(testSubmissions).values([
      {
        testId: createdTests[0].id,
        userId: createdUsers[3].id, // Student 1
        organizationId: createdOrganizations[0].id,
        status: 'GRADED',
        totalMarks: 100,
        score: 80,
        startedAt: new Date('2025-11-20T10:00:00Z'),
        submittedAt: new Date('2025-11-20T10:25:00Z'),
        gradedAt: new Date('2025-11-20T11:00:00Z'),
        gradedById: createdUsers[1].id,
      },
      {
        testId: createdTests[0].id,
        userId: createdUsers[4].id, // Student 2
        organizationId: createdOrganizations[0].id,
        status: 'IN_PROGRESS',
        totalMarks: 100,
        startedAt: new Date('2025-11-29T14:00:00Z'),
      },
    ]);
    
    logger.info('✅ Created test submissions');

    logger.info('\n🎉 Database seeding completed successfully!');
    logger.info('\n📊 Summary:');
    logger.info(`   Users: ${createdUsers.length}`);
    logger.info(`   Organizations: ${createdOrganizations.length}`);
    logger.info(`   Courses: ${createdCourses.length}`);
    logger.info(`   Tests: ${createdTests.length}`);
    logger.info('\n✅ You can now use these accounts to test:');
    logger.info('   Admin: admin@lmsplatform.com');
    logger.info('   Teacher: john.teacher@lmsplatform.com');
    logger.info('   Student: alice.student@lmsplatform.com');
    
    process.exit(0);
  } catch (error) {
    logger.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
}

// Run seed
seedDatabase();
