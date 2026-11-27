import { spawn } from 'child_process';

export class LocalPythonProvider {
  constructor() {
    this.jobs = new Map();
  }

  async submitJob({ sourceCode, stdin = '', cpuLimit = 5, memoryLimit = 131072 }) {
    const token = 'local_' + Math.random().toString(36).substring(2, 10);
    const jobPromise = this.executePython(sourceCode, stdin, cpuLimit);
    this.jobs.set(token, { promise: jobPromise, status: 'processing', result: null });

    jobPromise
      .then((res) => {
        const current = this.jobs.get(token);
        if (current) {
          current.status = 'completed';
          current.result = res;
        }
      })
      .catch((err) => {
        const current = this.jobs.get(token);
        if (current) {
          current.status = 'completed';
          current.result = {
            statusId: 11,
            statusDescription: 'Runtime Error',
            stdout: '',
            stderr: err.message,
            time: 0,
            memory: 0,
          };
        }
      });

    return { token, status: 'queued' };
  }

  async getJobStatus(token) {
    const job = this.jobs.get(token);
    if (!job) {
      return { error: 'Execution job not found.' };
    }

    if (job.status === 'completed' && job.result) {
      return job.result;
    }

    try {
      const result = await Promise.race([
        job.promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 500)),
      ]);
      return result;
    } catch {
      return {
        statusId: 1,
        statusDescription: 'In Queue',
        stdout: '',
        stderr: '',
        time: null,
        memory: null,
      };
    }
  }

  executePython(sourceCode, stdin, timeoutSeconds) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      let stdout = '';
      let stderr = '';
      let killed = false;

      const pyProcess = spawn('python', ['-'], {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });

      const timer = setTimeout(() => {
        killed = true;
        pyProcess.kill('SIGKILL');
      }, timeoutSeconds * 1000);

      pyProcess.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
      });

      pyProcess.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      pyProcess.on('error', (err) => {
        clearTimeout(timer);
        resolve({
          statusId: 13,
          statusDescription: 'Internal Error',
          stdout: '',
          stderr: `Execution failed: ${err.message}`,
          time: Date.now() - startTime,
          memory: 1024,
        });
      });

      pyProcess.on('close', (code) => {
        clearTimeout(timer);
        const elapsed = Date.now() - startTime;

        if (killed) {
          return resolve({
            statusId: 5,
            statusDescription: 'Time Limit Exceeded',
            stdout,
            stderr: 'Execution timed out',
            time: elapsed,
            memory: 8192,
          });
        }

        let statusId = 3;
        let statusDescription = 'Accepted';

        if (code !== 0 && !stdout.includes('__RESULT_START__')) {
          if (stderr.includes('SyntaxError')) {
            statusId = 6;
            statusDescription = 'Syntax Error';
          } else {
            statusId = 11;
            statusDescription = 'Runtime Error';
          }
        }

        resolve({
          statusId,
          statusDescription,
          stdout,
          stderr,
          time: elapsed,
          memory: 10240,
        });
      });

      pyProcess.stdin.write(sourceCode);
      pyProcess.stdin.end();
    });
  }
}

export const localPythonProvider = new LocalPythonProvider();