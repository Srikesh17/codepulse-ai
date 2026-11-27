import { analyticsRepository } from '../repositories/analytics.repository.js';
import { query } from '../config/db.js';

export class WeeklyReportService {
  constructor(analyticsRepo = analyticsRepository) {
    this.analyticsRepository = analyticsRepo;
  }

  async getWeeklyReport(userId) {
    const currentWeekStart = new Date(Date.now() - 7 * 86400000).toISOString();
    const priorWeekStart = new Date(Date.now() - 14 * 86400000).toISOString();

    const curr = await this.analyticsRepository.getOverviewMetrics(userId, currentWeekStart);
    const priorRaw = await this.analyticsRepository.getOverviewMetrics(userId, priorWeekStart);

    const currSolved = curr.submissions?.problems_solved || 0;
    const currSubs = curr.submissions?.evaluated_submissions || 0;
    const currAcc = curr.submissions?.accepted_submissions || 0;
    const currMinutes = curr.practiceTime || 0;
    const currHints = curr.hints?.total_hints || 0;

    const priorSolved = Math.max(0, (priorRaw.submissions?.problems_solved || 0) - currSolved);
    const priorMinutes = Math.max(0, (priorRaw.practiceTime || 0) - currMinutes);

    const topTopicsRes = await query(
      `SELECT
         unnest(p.topics) as topic,
         COUNT(s.id)::int as sub_count
       FROM submissions s
       JOIN problems p ON p.id = s.problem_id
       WHERE s.user_id = $1 AND s.created_at >= NOW() - INTERVAL '7 days'
       GROUP BY topic
       ORDER BY sub_count DESC
       LIMIT 3`,
      [userId]
    );

    const focusTopics = topTopicsRes.rows.map((r) => r.topic);

    return {
      period: {
        startDate: currentWeekStart.slice(0, 10),
        endDate: new Date().toISOString().slice(0, 10),
      },
      currentWeek: {
        problemsSolved: currSolved,
        totalSubmissions: currSubs,
        acceptedSubmissions: currAcc,
        activePracticeMinutes: currMinutes,
        hintsUsed: currHints,
        independentSolves: curr.independentSolves?.independent_solves || 0,
        revisionsCompleted: curr.revisions?.total_revisions || 0,
      },
      previousWeekComparison: {
        problemsSolvedDelta: currSolved - priorSolved,
        practiceMinutesDelta: currMinutes - priorMinutes,
        hasPriorActivity: priorSolved > 0 || priorMinutes > 0,
      },
      focusTopics,
      summaryAction: currSolved >= 3
        ? 'Excellent progress this week! Maintain your momentum by reviewing due spaced revisions.'
        : 'Dedicate 20-30 minutes today to solve 1-2 problems to build your problem-solving streak.',
    };
  }
}

export const weeklyReportService = new WeeklyReportService();