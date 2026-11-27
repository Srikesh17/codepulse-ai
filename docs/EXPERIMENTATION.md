# CodePulse AI — Controlled A/B Experimentation Framework

## 1. Research Question & Hypothesis
- **Hypothesis:** Socratic diagnostic questioning leads to higher delayed independent recall (measured at Day 7 revision) compared to direct conceptual explanations.
- **Variant A:** Socratic teaching mode (question-based invariant probing).
- **Variant B:** Direct-Concept teaching mode (direct explanation of algorithmic principles).

## 2. Randomization & Assignment
- **Allocation:** 50% Variant A, 50% Variant B via server-side random assignment.
- **Persistence:** Stored in PostgreSQL `experiment_assignments`. Stable across logins, devices, and sessions.
- **Consent:** Explicit voluntary consent required (`consentAccepted: true`). Non-consenting users retain manual teaching mode selector.
- **Withdrawal:** Participants can withdraw at any time, returning to normal free-selection mode.

## 3. Primary Metric
- **Day 7 Independent Revision Success Rate:**
  Proportion of eligible participants who complete their designated Stage 2 (Day 7) review independently with zero hints.

## 4. Statistical Methods & Wilson Confidence Intervals
- Difference between proportions: $p_A - p_B \pm 1.96 \times \text{SE}_{\text{diff}}$
- Standard error: $\text{SE}_{\text{diff}} = \sqrt{\frac{p_A(1 - p_A)}{n_A} + \frac{p_B(1 - p_B)}{n_B}}$
- **Data Sufficiency Guardrail:** Minimum $N \ge 30$ observations per variant required before drawing inferential comparisons. Small sample sizes explicitly display: *"Insufficient evidence to determine a better-performing teaching strategy."*
