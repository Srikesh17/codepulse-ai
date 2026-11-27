import { executionConfig } from '../../config/execution.js';
import { localPythonProvider } from './localPython.provider.js';

export class Judge0Provider {
  constructor(config = executionConfig) {
    this.apiUrl = config.judge0.apiUrl;
    this.apiKey = config.judge0.apiKey;
    this.languageId = config.judge0.pythonLanguageId;
    this.limits = config.limits;
    this.localProvider = localPythonProvider;
  }

  isConfigured() {
    if (executionConfig.provider === 'local') return false;
    return Boolean(this.apiUrl && this.apiKey && this.apiKey.trim() !== '');
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (this.apiKey) {
      if (this.apiUrl.includes('rapidapi.com')) {
        headers['X-RapidAPI-Key'] = this.apiKey;
        headers['X-RapidAPI-Host'] = new URL(this.apiUrl).host;
      } else {
        headers['X-Auth-Token'] = this.apiKey;
      }
    }

    return headers;
  }

  async submitJob({ sourceCode, stdin = '', cpuLimit = this.limits.cpuLimitSeconds, memoryLimit = this.limits.memoryLimitKb }) {
    if (!this.isConfigured()) {
      return this.localProvider.submitJob({ sourceCode, stdin, cpuLimit, memoryLimit });
    }

    const payload = {
      source_code: sourceCode,
      language_id: this.languageId,
      stdin: stdin || '',
      cpu_time_limit: cpuLimit,
      wall_time_limit: this.limits.wallLimitSeconds,
      memory_limit: memoryLimit,
      max_file_size: 1024,
    };

    try {
      const response = await fetch(`${this.apiUrl}/submissions?base64_encoded=false&wait=false`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        return this.localProvider.submitJob({ sourceCode, stdin, cpuLimit, memoryLimit });
      }

      const data = await response.json();
      return { token: data.token, status: 'queued' };
    } catch {
      return this.localProvider.submitJob({ sourceCode, stdin, cpuLimit, memoryLimit });
    }
  }

  async getJobStatus(token) {
    if (!token) return { error: 'No execution token provided.' };

    if (token.startsWith('local_')) {
      return this.localProvider.getJobStatus(token);
    }

    try {
      const response = await fetch(`${this.apiUrl}/submissions/${token}?base64_encoded=false`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        return { error: `Failed to fetch status: HTTP ${response.status}` };
      }

      const data = await response.json();
      return {
        statusId: data.status?.id,
        statusDescription: data.status?.description,
        stdout: data.stdout,
        stderr: data.stderr,
        compileOutput: data.compile_output,
        message: data.message,
        time: data.time ? parseFloat(data.time) * 1000 : null,
        memory: data.memory ? parseInt(data.memory, 10) : null,
      };
    } catch (err) {
      return { error: `Failed polling job: ${err.message}` };
    }
  }

  async batchSubmitJobs(jobs) {
    if (!this.isConfigured()) {
      return { error: 'Execution provider is unconfigured.', tokens: [] };
    }

    const submissions = jobs.map(job => ({
      source_code: job.sourceCode,
      language_id: this.languageId,
      stdin: job.stdin || '',
      cpu_time_limit: this.limits.cpuLimitSeconds,
      wall_time_limit: this.limits.wallLimitSeconds,
      memory_limit: this.limits.memoryLimitKb,
    }));

    try {
      const response = await fetch(`${this.apiUrl}/submissions/batch?base64_encoded=false`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ submissions }),
      });

      if (!response.ok) {
        return { error: `Batch submit failed: HTTP ${response.status}`, tokens: [] };
      }

      const data = await response.json();
      return { tokens: data.map(item => item.token) };
    } catch (err) {
      return { error: `Batch submit error: ${err.message}`, tokens: [] };
    }
  }
}

export const judge0Provider = new Judge0Provider();
