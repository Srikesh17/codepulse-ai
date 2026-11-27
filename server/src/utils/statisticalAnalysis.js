export function calculateProportionStats({ successes, total }) {
  if (!total || total <= 0) {
    return { count: 0, total: 0, rate: null, ciLower: null, ciUpper: null };
  }

  const p = successes / total;
  const z = 1.96;
  const denominator = 1 + (z * z) / total;
  const centerAdjusted = p + (z * z) / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p)) / total + (z * z) / (4 * total * total));

  const lower = Math.max(0, (centerAdjusted - margin) / denominator);
  const upper = Math.min(1, (centerAdjusted + margin) / denominator);

  return {
    count: successes,
    total,
    rate: Number((p * 100).toFixed(1)),
    ciLower: Number((lower * 100).toFixed(1)),
    ciUpper: Number((upper * 100).toFixed(1)),
  };
}

export function compareTwoProportions({ successesA, totalA, successesB, totalB }) {
  const statsA = calculateProportionStats({ successes: successesA, total: totalA });
  const statsB = calculateProportionStats({ successes: successesB, total: totalB });

  if (!totalA || !totalB || totalA === 0 || totalB === 0) {
    return {
      variantA: statsA,
      variantB: statsB,
      absoluteDifference: null,
      relativeDifference: null,
      ciDifferenceLower: null,
      ciDifferenceUpper: null,
      hasSufficientData: false,
    };
  }

  const pA = successesA / totalA;
  const pB = successesB / totalB;
  const diff = pA - pB;
  const z = 1.96;
  const seDiff = Math.sqrt((pA * (1 - pA)) / totalA + (pB * (1 - pB)) / totalB);
  const margin = z * seDiff;

  const absDiff = Number((diff * 100).toFixed(1));
  const relDiff = pB > 0 ? Number((((pA - pB) / pB) * 100).toFixed(1)) : null;
  const diffLower = Number(((diff - margin) * 100).toFixed(1));
  const diffUpper = Number(((diff + margin) * 100).toFixed(1));
  const hasSufficientData = totalA >= 30 && totalB >= 30;

  return {
    variantA: statsA,
    variantB: statsB,
    absoluteDifference: absDiff,
    relativeDifference: relDiff,
    ciDifferenceLower: diffLower,
    ciDifferenceUpper: diffUpper,
    hasSufficientData,
  };
}