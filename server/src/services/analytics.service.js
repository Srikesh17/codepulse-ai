import { analyticsRepository } from '../repositories/analytics.repository.js';
import { statisticsRepository } from '../repositories/statistics.repository.js';

export class AnalyticsService {
  constructor(repo = analyticsRepository, statsRepo = statisticsRepository) {
    this.analyticsRepository = repo;
    this.statisticsRepository = statsRepo;
  }

  parseDateRange(range = '30d') {
    if (range === 'all') return null;
    const days = parseInt(range, 10) || 30;
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
  }

  async getOverview(userId, range = '30d') {
    const startDate = this.parseDateRange(range);
    const raw = await this.analyticsRepository.getOverviewMetrics(userId, startDate);

    const evalSubs = raw.submissions?.evaluated_submissions || 0;
    const accSubs = raw.submissions?.accepted_submissions || 0;
    const acceptanceRate = evalSubs > 0 ? Number(((accSubs / evalSubs) * 100).toFixed(1)) : null;

    const totalFirstSolves = raw.independentSolves?.total_first_solves || 0;
    const indSolves = raw.independentSolves?.independent_solves || 0;
    const independentSolveRate = totalFirstSolves > 0 ? Number(((indSolves / totalFirstSolves) * 100).toFixed(1)) : null;

    const problemsSolved = raw.submissions?.problems_solved || 0;
    const totalHints = raw.hints?.total_hints || 0;
    const averageHintsPerSolvedProblem = problemsSolved > 0 ? Number((totalHints / problemsSolved).toFixed(2)) : null;

    const totalRevs = raw.revisions?.total_revisions || 0;
    const indRevs = raw.revisions?.independent_revisions || 0;
    const revisionSuccessRate = totalRevs > 0 ? Number(((indRevs / totalRevs) * 100).toFixed(1)) : null;

    const userStats = await this.statisticsRepository.getStatsByUserId(userId);

    return {
      problemsSolved,
      evaluatedSubmissions: evalSubs,
      acceptedSubmissions: accSubs,
      acceptanceRate,
      independentSolveRate,
      independentSolveSampleSize: totalFirstSolves,
      averageHintsPerSolvedProblem,
      activePracticeMinutes: raw.practiceTime || 0,
      revisionSuccessRate,
      revisionSampleSize: totalRevs,
      currentStreak: userStats?.currentStreak || userStats?.current_streak || 0,
      hintDistribution: {
        level1: raw.hints?.level_1_hints || 0,
        level2: raw.hints?.level_2_hints || 0,
        level3: raw.hints?.level_3_hints || 0,
        total: totalHints,
      },
    };
  }

  async getTopics(userId, range = '30d') {
    const startDate = this.parseDateRange(range);
    const rows = await this.analyticsRepository.getTopicMetrics(userId, startDate);

    const standardTopics = [
      'Arrays', 'Strings', 'Hash Maps', 'Two Pointers', 'Sliding Window',
      'Binary Search', 'Stack', 'Recursion', 'Trees', 'Dynamic Programming',
    ];

    const existingMap = new Map(rows.map((r) => [r.topic.toLowerCase(), r]));

    return standardTopics.map((topicName) => {
      const match = existingMap.get(topicName.toLowerCase());
      const attempted = match ? match.problems_attempted : 0;
      const solved = match ? match.problems_solved : 0;
      const totalSubs = match ? match.total_submissions : 0;
      const accSubs = match ? match.accepted_submissions : 0;
      const accRate = totalSubs > 0 ? Number(((accSubs / totalSubs) * 100).toFixed(1)) : null;

      let masteryScore = null;
      if (attempted > 0) {
        const solveWeight = (solved / Math.max(attempted, 1)) * 50;
        const accWeight = (accRate || 0) * 0.5;
        masteryScore = Math.min(100, Math.round(solveWeight + accWeight));
      }

      return {
        topic: topicName,
        attempted,
        solved,
        acceptanceRate: accRate,
        masteryScore,
        hasSufficientData: attempted >= 2,
      };
    });
  }

  async getTrends(userId, days = 30) {
    const rows = await this.analyticsRepository.getDailyTrends(userId, Math.min(days, 90));
    return rows.map((r) => ({
      date: typeof r.day === 'string' ? r.day.slice(0, 10) : new Date(r.day).toISOString().slice(0, 10),
      problemsSolved: r.solved_count,
      submissions: r.total_submissions,
      accepted: r.accepted_submissions,
      practiceMinutes: r.practice_minutes,
    }));
  }
}

export const analyticsService = new AnalyticsService();