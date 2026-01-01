import fs from 'fs';
import path from 'path';

export interface UploadLog {
  timestamp: string;
  videoId?: string;
  videoUrl?: string;
  title: string;
  status: 'success' | 'failed' | 'pending';
  error?: string;
  metadata?: any;
}

export class Logger {
  private logsDir: string;
  private logsFile: string;

  constructor() {
    this.logsDir = path.join(process.cwd(), 'logs');
    this.logsFile = path.join(this.logsDir, 'uploads.json');
    this.ensureLogsDir();
  }

  private ensureLogsDir() {
    if (!fs.existsSync(this.logsDir)) {
      fs.mkdirSync(this.logsDir, { recursive: true });
    }
    if (!fs.existsSync(this.logsFile)) {
      fs.writeFileSync(this.logsFile, JSON.stringify([], null, 2));
    }
  }

  log(entry: UploadLog) {
    try {
      const logs = this.getLogs();
      logs.push({
        ...entry,
        timestamp: new Date().toISOString(),
      });
      fs.writeFileSync(this.logsFile, JSON.stringify(logs, null, 2));
      console.log(`[${entry.status.toUpperCase()}] ${entry.title}`, entry.videoUrl || entry.error || '');
    } catch (error) {
      console.error('Failed to write log:', error);
    }
  }

  getLogs(): UploadLog[] {
    try {
      const data = fs.readFileSync(this.logsFile, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      return [];
    }
  }

  getRecentLogs(limit: number = 50): UploadLog[] {
    const logs = this.getLogs();
    return logs.slice(-limit).reverse();
  }

  clearLogs() {
    fs.writeFileSync(this.logsFile, JSON.stringify([], null, 2));
  }
}

export const logger = new Logger();
