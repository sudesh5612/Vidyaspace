import { Request, Response } from 'express';
import { dashboardService, DashboardData } from './dashboard.service';
import logger from '../config/logger';

/**
 * Get dashboard data
 */
export const getDashboard = async (req: Request, res: Response) => {
  try {
    const user = req.user;
    const activeOrganization = req.activeOrganization;

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const data: DashboardData = await dashboardService.getDashboardData(user, activeOrganization);

    res.json({ success: true, data });
  } catch (error) {
    logger.error('Error fetching dashboard data', {
      error: error instanceof Error ? error.message : error,
      userId: req.user?.id,
      activeOrganizationId: req.activeOrganization?.id,
      stack: error instanceof Error ? error.stack : undefined,
    });

    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

export const dashboardController = {
  getDashboard,
};
