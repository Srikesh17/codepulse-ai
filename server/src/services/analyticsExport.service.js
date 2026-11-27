import { analyticsService } from './analytics.service.js';

export class AnalyticsExportService {
  constructor(service = analyticsService) {
    this.analyticsService = service;
  }

  sanitizeCsvField(val) {
    if (val === null || val === undefined) return '';
    let str = String(val);
    if (str.startsWith('=') || str.startsWith('+') || str.startsWith('-') || str.startsWith('@')) {
      str = `'${str}`;
    }
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  async exportUserData(userId, format = 'json', range = '30d') {
    const overview = await this.analyticsService.getOverview(userId, range);
    const topics = await this.analyticsService.getTopics(userId, range);
    const trends = await this.analyticsService.getTrends(userId, 30);

    const exportPayload = {
      exportTimestamp: new Date().toISOString(),
      dateRange: range,
      overview,
      topicPerformance: topics,
      dailyTrends: trends,
    };

    if (format === 'json') {
      return {
        contentType: 'application/json',
        filename: `codepulse_analytics_${userId.slice(0, 8)}_${range}.json`,
        data: JSON.stringify(exportPayload, null, 2),
      };
    }

    const rows = [
      ['Metric', 'Value', 'Definition'],
      ['Problems Solved', overview.problemsSolved, 'Distinct problems with verified accepted submission'],
      ['Evaluated Submissions', overview.evaluatedSubmissions, 'Total completed evaluated submissions'],
      ['Accepted Submissions', overview.acceptedSubmissions, 'Total accepted submissions'],
      ['Acceptance Rate (%)', overview.acceptanceRate ?? 'N/A', 'Accepted submissions divided by evaluated submissions'],
      ['Independent Solve Rate (%)', overview.independentSolveRate ?? 'N/A', 'First-solve sessions completed with zero AI hints'],
      ['Active Practice Minutes', overview.activePracticeMinutes, 'Estimated active editor practice time'],
      ['Average Hints Per Solved Problem', overview.averageHintsPerSolvedProblem ?? 'N/A', 'Delivered hints divided by solved problems'],
      ['Revision Success Rate (%)', overview.revisionSuccessRate ?? 'N/A', 'Independent successes in completed revisions'],
      ['Current Streak (Days)', overview.currentStreak, 'Continuous qualifying practice days'],
      [],
      ['Topic Performance'],
      ['Topic', 'Attempted', 'Solved', 'Acceptance Rate (%)', 'Mastery Score (0-100)'],
      ...topics.map((t) => [
        t.topic,
        t.attempted,
        t.solved,
        t.acceptanceRate ?? 'N/A',
        t.masteryScore ?? 'Insufficient Data',
      ]),
    ];

    const csvContent = rows
      .map((r) => r.map((c) => this.sanitizeCsvField(c)).join(','))
      .join('\r\n');

    return {
      contentType: 'text/csv',
      filename: `codepulse_analytics_${userId.slice(0, 8)}_${range}.csv`,
      data: csvContent,
    };
  }
}

export const analyticsExportService = new AnalyticsExportService();