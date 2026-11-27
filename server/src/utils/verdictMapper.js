export function mapJudge0StatusToVerdict(statusId, description) {
  switch (statusId) {
    case 3:
      return 'Accepted';
    case 4:
      return 'Wrong Answer';
    case 5:
      return 'Time Limit Exceeded';
    case 6:
      return 'Syntax Error';
    case 7:
    case 8:
    case 9:
    case 10:
    case 11:
    case 12:
      return 'Runtime Error';
    case 13:
      return 'Execution Error';
    default:
      if (description?.toLowerCase().includes('syntax')) return 'Syntax Error';
      if (description?.toLowerCase().includes('time')) return 'Time Limit Exceeded';
      if (description?.toLowerCase().includes('memory')) return 'Memory Limit Exceeded';
      return 'Runtime Error';
  }
}

export function extractStructuredResult(stdout, stderr) {
  if (stdout && stdout.includes('__RESULT_START__') && stdout.includes('__RESULT_END__')) {
    const raw = stdout.split('__RESULT_START__')[1].split('__RESULT_END__')[0].trim();
    try {
      const parsed = JSON.parse(raw);
      return {
        hasStructuredResult: true,
        success: parsed.success,
        result: parsed.result,
        error: parsed.error,
        errorType: parsed.error_type,
        consoleOutput: stdout.split('__RESULT_START__')[0].trim(),
      };
    } catch {
      return {
        hasStructuredResult: false,
        consoleOutput: stdout,
      };
    }
  }

  return {
    hasStructuredResult: false,
    consoleOutput: stdout || '',
    error: stderr || null,
  };
}
