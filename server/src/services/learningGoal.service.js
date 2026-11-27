import { goalRepository } from '../repositories/goal.repository.js';

export class LearningGoalService {
  constructor(repo = goalRepository) {
    this.goalRepository = repo;
  }

  async getGoalsWithProgress(userId) {
    let goals = await this.goalRepository.getGoalsByUserId(userId);
    if (!goals) {
      goals = await this.goalRepository.upsertGoals(userId, {
        targetProblems: 2,
        targetMinutes: 30,
        targetRevisions: 1,
      });
    }

    const progress = await this.goalRepository.getTodayProgress(userId);

    const probSolved = progress.problems_solved_today || 0;
    const minPracticed = progress.practice_minutes_today || 0;
    const revDone = progress.revisions_completed_today || 0;

    return {
      targets: {
        problems: goals.target_problems,
        minutes: goals.target_minutes,
        revisions: goals.target_revisions,
      },
      current: {
        problems: probSolved,
        minutes: minPracticed,
        revisions: revDone,
      },
      percentage: {
        problems: Math.min(100, Math.round((probSolved / Math.max(goals.target_problems, 1)) * 100)),
        minutes: Math.min(100, Math.round((minPracticed / Math.max(goals.target_minutes, 1)) * 100)),
        revisions: Math.min(100, Math.round((revDone / Math.max(goals.target_revisions, 1)) * 100)),
      },
      allCompleted: probSolved >= goals.target_problems && minPracticed >= goals.target_minutes && revDone >= goals.target_revisions,
    };
  }

  async updateGoals(userId, targets) {
    const updated = await this.goalRepository.upsertGoals(userId, targets);
    return this.getGoalsWithProgress(userId);
  }
}

export const learningGoalService = new LearningGoalService();