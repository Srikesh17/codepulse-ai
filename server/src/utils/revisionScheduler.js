export const REVISION_INTERVAL_DAYS = [1, 3, 7, 14, 30];

export function calculateNextReviewDate(currentStage = 0, baseDate = new Date()) {
  const stage = Math.max(0, Math.min(currentStage, REVISION_INTERVAL_DAYS.length - 1));
  const daysToAdd = REVISION_INTERVAL_DAYS[stage];
  const target = new Date(baseDate.getTime());
  target.setDate(target.getDate() + daysToAdd);
  return target;
}

export function calculateRescheduleDate(baseDate = new Date()) {
  const target = new Date(baseDate.getTime());
  target.setDate(target.getDate() + 1);
  return target;
}

export function isReviewDue(nextReviewAt) {
  if (!nextReviewAt) return false;
  return new Date(nextReviewAt).getTime() <= Date.now();
}