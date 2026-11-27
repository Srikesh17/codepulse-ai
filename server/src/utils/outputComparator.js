export function compareOutputs({ actual, expected, comparator = 'exact', inputData = null }) {
  if (actual === undefined) return false;

  switch (comparator) {
    case 'pair_sum': {
      if (!Array.isArray(actual) || actual.length !== 2) return false;
      if (actual[0] === actual[1]) return false;
      if (!inputData || !Array.isArray(inputData.args) || !Array.isArray(inputData.args[0])) {
        return JSON.stringify(actual.slice().sort()) === JSON.stringify(expected.slice().sort());
      }
      const nums = inputData.args[0];
      const target = inputData.args[1];
      const [i, j] = actual;
      if (i < 0 || i >= nums.length || j < 0 || j >= nums.length) return false;
      return nums[i] + nums[j] === target;
    }

    case 'three_sum': {
      if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
      const normalizeTriplet = t => [...t].sort((a, b) => a - b).join(',');
      const actualTriplets = actual.map(normalizeTriplet).sort();
      const expectedTriplets = expected.map(normalizeTriplet).sort();
      return JSON.stringify(actualTriplets) === JSON.stringify(expectedTriplets);
    }

    case 'unordered_array': {
      if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
      if (actual.length !== expected.length) return false;
      const actSorted = [...actual].sort();
      const expSorted = [...expected].sort();
      return JSON.stringify(actSorted) === JSON.stringify(expSorted);
    }

    case 'float_tolerance': {
      if (typeof actual !== 'number' || typeof expected !== 'number') return false;
      return Math.abs(actual - expected) < 1e-6;
    }

    case 'tree':
    case 'exact':
    default: {
      return JSON.stringify(actual) === JSON.stringify(expected);
    }
  }
}
