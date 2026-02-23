import { dashboardRepository } from './dashboard.repository';
import logger from '../config/logger';

export interface User {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  role: string | null;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
}

export interface DashboardStats {
  enrolledCourses: number;
  completedTests: number;
  averageScore: number;
  videoProgress: number;
}

export interface DashboardData {
  user: User;
  activeOrganization: Organization | null;
  organizationRole?: string | null;
  stats: DashboardStats;
  orgCourses: Array<{ course: any }>;
  enrollments: any[];
  testSubmissions: any[];
  videoProgress: any[];
}

export const getDashboardData = async (
  user: User,
  activeOrganization: Organization | null
): Promise<DashboardData> => {
  if (!user) {
    logger.error('getDashboardData called without user object');
    throw new Error('User object is required');
  }

  logger.info('Fetching dashboard data', { userId: user.id, organizationId: activeOrganization?.id || null });

  if (!activeOrganization) {
    return {
      user,
      activeOrganization: null,
      stats: { enrolledCourses: 0, completedTests: 0, averageScore: 0, videoProgress: 0 },
      orgCourses: [],
      enrollments: [],
      testSubmissions: [],
      videoProgress: [],
    };
  }

  // Get user's role
  let membership: { role?: string } | null = null;
  try {
    membership = await dashboardRepository.findUserOrgMembership(user.id, activeOrganization.id);
  } catch (err) {
    logger.error('Error fetching user membership', { error: err instanceof Error ? err.message : err });
  }

  // Fetch data in parallel
  const results = await Promise.allSettled([
    dashboardRepository.findOrgCourses(activeOrganization.id, 10),
    dashboardRepository.findUserEnrollments(user.id, activeOrganization.id, 5),
    dashboardRepository.findUserTestSubmissions(user.id, activeOrganization.id, 5),
    dashboardRepository.findUserVideoProgress(user.id, activeOrganization.id, 5),
  ]);

  const [orgCoursesRaw, enrollmentsRaw, testSubmissionsRaw, videoProgressRaw] = results.map(r =>
    r.status === 'fulfilled' ? r.value : []
  );

  // Log rejected results
  results.forEach((r, i) => {
    if (r.status === 'rejected') {
      const names = ['OrgCourses', 'Enrollments', 'TestSubmissions', 'VideoProgress'];
      logger.error(`Error fetching ${names[i]}`, { error: r.reason });
    }
  });

  // Transform courses
  const orgCourses = orgCoursesRaw.map((oc: any) => ({ course: oc.course }));

  // Filter test submissions based on resultsReleased flag
  // Privacy Rule: Hide scores and mask GRADED status if results are not released
  const filteredTestSubmissions = testSubmissionsRaw.map((submission: any) => {
    const resultsReleased = submission.test?.resultsReleased ?? false;
    
    // If results are not released, hide score and mask GRADED status as SUBMITTED
    if (!resultsReleased) {
      return {
        id: submission.id,
        status: submission.status === 'GRADED' ? 'SUBMITTED' : submission.status,
        score: null, // Hide score
        startedAt: submission.startedAt,
        submittedAt: submission.submittedAt,
        test: {
          id: submission.test.id,
          title: submission.test.title,
          totalMarks: submission.test.totalMarks,
          resultsReleased: false,
        },
      };
    }
    
    // Results are released, return full data
    return submission;
  });

  // Compute stats (only count released results)
  const releasedSubmissions = testSubmissionsRaw.filter(
    (s: any) => s.test?.resultsReleased && s.status === 'GRADED'
  );
  const completedTests = releasedSubmissions.length;
  
  const submissionsWithScores = releasedSubmissions.filter((s: any) => s.score != null);
  const averageScore = submissionsWithScores.length
    ? Math.round(submissionsWithScores.reduce((sum: number, s: any) => sum + (s.score ?? 0), 0) / submissionsWithScores.length)
    : 0;
  
  const completedVideos = videoProgressRaw.filter((v: any) => v.completed).length;

  return {
    user,
    activeOrganization,
    organizationRole: membership?.role || null,
    stats: {
      enrolledCourses: enrollmentsRaw.length,
      completedTests,
      averageScore,
      videoProgress: completedVideos,
    },
    orgCourses,
    enrollments: enrollmentsRaw,
    testSubmissions: filteredTestSubmissions,
    videoProgress: videoProgressRaw,
  };
};

export const dashboardService = {
  getDashboardData,
};
