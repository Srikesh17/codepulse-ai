# CodePulse AI — Spaced Revision & Retention Architecture

## 1. Spaced Revision Interval Schedule
The revision engine schedules recall assessments at progressive intervals following a student's first verified `Accepted` problem solve:
- **Stage 0:** Day 1 (+1 day from initial solve)
- **Stage 1:** Day 3 (+3 days from Stage 0 review)
- **Stage 2:** Day 7 (+7 days from Stage 1 review)
- **Stage 3:** Day 14 (+14 days from Stage 2 review)
- **Stage 4:** Day 30 (+30 days from Stage 3 review)

## 2. Revision Session Dynamics
When a revision is started:
1. A fresh practice session is created.
2. Starter template code is loaded (previous solution is deliberately withheld to test recall).
3. Hint tracking is isolated to the revision session.

## 3. Outcome Transition Rules
- **Independent Success:** Student receives `Accepted` verdict with 0 hints.
  - Advance to next stage ($k \to k + 1$).
  - If Stage 4 (Day 30) is completed independently, schedule is marked `completed`.
- **Assisted Success:** Student receives `Accepted` verdict after requesting AI hints.
  - Schedule is reset to repeat the current stage (+1 day reschedule).
- **Unsuccessful:** Student completes review session without `Accepted` verdict.
  - Rescheduled for review +1 day later at current stage.
- **Abandoned:** Student starts but does not complete.
  - Recorded as abandoned; not counted as demonstrated forgetting in retention rate.

## 4. Retention Rate Formula
$$\text{Independent Revision Success Rate} = \frac{\text{Independent Successes}}{\text{Independent Successes} + \text{Assisted Successes} + \text{Unsuccessful Attempts}} \times 100\%$$
- Abandoned and in-progress sessions are strictly excluded from the denominator.
