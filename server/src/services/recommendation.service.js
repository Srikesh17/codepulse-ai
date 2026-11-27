import { revisionRepository } from '../repositories/revision.repository.js';
import { problemRepository } from '../repositories/problem.repository.js';
import { progressRepository } from '../repositories/progress.repository.js';
import { query } from '../config/db.js';

export class RecommendationService {
  constructor(revRepo = revisionRepository, probRepo = problemRepository, progRepo = progressRepository) {
    this.revisionRepository = revRepo;
    this.problemRepository = probRepo;
    this.progressRepository = progRepo;
  }

  async getRecommendations(userId, limit = 5) {
    const recommendations = [];

    const dueRevisions = await this.revisionRepository.getDueSchedules(userId);
    for (const rev of dueRevisions.slice(0, 2)) {
      recommendations.push({
        id: `rec_rev_${rev.id}`,
        type: 'revision_due',
        problemId: rev.problem_id,
        problemTitle: rev.problem_title,
        problemSlug: rev.problem_slug,
        difficulty: rev.problem_difficulty,
        topic: rev.problem_topics?.[0] || 'Algorithm',
        reason: `Spaced revision stage ${rev.current_stage + 1} is due for retention consolidation.`,
        actionUrl: `/practice/${rev.problem_slug}`,
      });
    }

    if (recommendations.length < limit) {
      const topicIssuesRes = await query(
        `SELECT
           unnest(p.topics) as topic,
           COUNT(s.id)::int as total_subs,
           COUNT(CASE WHEN s.verdict != 'Accepted' THEN 1 END)::int as fail_count
         FROM submissions s
         JOIN problems p ON p.id = s.problem_id
         WHERE s.user_id = $1 AND s.created_at >= NOW() - INTERVAL '14 days'
         GROUP BY topic
         HAVING COUNT(CASE WHEN s.verdict != 'Accepted' THEN 1 END) >= 2
         ORDER BY fail_count DESC
         LIMIT 2`,
        [userId]
      );

      for (const row of topicIssuesRes.rows) {
        if (recommendations.length >= limit) break;
        const candidate = await query(
          `SELECT p.*
           FROM problems p
           WHERE p.is_published = true
             AND $1 = ANY(p.topics)
             AND NOT EXISTS (
               SELECT 1 FROM student_problem_progress spp
               WHERE spp.user_id = $2 AND spp.problem_id = p.id AND spp.status = 'solved'
             )
           LIMIT 1`,
          [row.topic, userId]
        );

        if (candidate.rows[0]) {
          const p = candidate.rows[0];
          recommendations.push({
            id: `rec_topic_${p.id}`,
            type: 'topic_weakness',
            problemId: p.id,
            problemTitle: p.title,
            problemSlug: p.slug,
            difficulty: p.difficulty,
            topic: row.topic,
            reason: `Recommended because you experienced challenges with ${row.topic} problems recently.`,
            actionUrl: `/practice/${p.slug}`,
          });
        }
      }
    }

    if (recommendations.length < limit) {
      const remainingNeeded = limit - recommendations.length;
      const generalCandidate = await query(
        `SELECT p.*
         FROM problems p
         WHERE p.is_published = true
           AND NOT EXISTS (
             SELECT 1 FROM student_problem_progress spp
             WHERE spp.user_id = $1 AND spp.problem_id = p.id AND spp.status = 'solved'
           )
         ORDER BY
           CASE p.difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END ASC,
           p.created_at ASC
         LIMIT $2`,
        [userId, remainingNeeded]
      );

      for (const p of generalCandidate.rows) {
        if (!recommendations.some((r) => r.problemId === p.id)) {
          recommendations.push({
            id: `rec_gen_${p.id}`,
            type: 'next_progression',
            problemId: p.id,
            problemTitle: p.title,
            problemSlug: p.slug,
            difficulty: p.difficulty,
            topic: p.topics?.[0] || 'Algorithm',
            reason: `Curated ${p.difficulty} problem to build continuous algorithmic problem-solving stamina.`,
            actionUrl: `/practice/${p.slug}`,
          });
        }
      }
    }

    return recommendations.slice(0, limit);
  }
}

export const recommendationService = new RecommendationService();