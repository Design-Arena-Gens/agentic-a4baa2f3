import fs from 'fs';
import path from 'path';

export interface ScheduledUpload {
  id: string;
  videoPath: string;
  thumbnailPath: string | null;
  title: string;
  subject: string;
  language: 'english' | 'hindi' | 'hinglish';
  isCrimeFocused: boolean;
  scheduledTime: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
}

export class Scheduler {
  private queueFile: string;

  constructor() {
    const queueDir = path.join(process.cwd(), 'logs');
    if (!fs.existsSync(queueDir)) {
      fs.mkdirSync(queueDir, { recursive: true });
    }
    this.queueFile = path.join(queueDir, 'upload-queue.json');
    this.ensureQueueFile();
  }

  private ensureQueueFile() {
    if (!fs.existsSync(this.queueFile)) {
      fs.writeFileSync(this.queueFile, JSON.stringify([], null, 2));
    }
  }

  addToQueue(upload: Omit<ScheduledUpload, 'id' | 'createdAt' | 'status'>): ScheduledUpload {
    const queue = this.getQueue();
    const newUpload: ScheduledUpload = {
      ...upload,
      id: `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    queue.push(newUpload);
    this.saveQueue(queue);
    return newUpload;
  }

  getQueue(): ScheduledUpload[] {
    try {
      const data = fs.readFileSync(this.queueFile, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      return [];
    }
  }

  getPendingUploads(): ScheduledUpload[] {
    const queue = this.getQueue();
    const now = new Date();
    return queue.filter(
      (upload) =>
        upload.status === 'pending' &&
        new Date(upload.scheduledTime) <= now
    );
  }

  updateUploadStatus(
    id: string,
    status: ScheduledUpload['status'],
    error?: string
  ) {
    const queue = this.getQueue();
    const upload = queue.find((u) => u.id === id);
    if (upload) {
      upload.status = status;
      if (error) {
        (upload as any).error = error;
      }
      this.saveQueue(queue);
    }
  }

  removeFromQueue(id: string) {
    const queue = this.getQueue();
    const filtered = queue.filter((u) => u.id !== id);
    this.saveQueue(filtered);
  }

  private saveQueue(queue: ScheduledUpload[]) {
    fs.writeFileSync(this.queueFile, JSON.stringify(queue, null, 2));
  }

  getOptimalUploadTime(schedule: string = '0 18 * * 1,3,5'): Date {
    // Parse cron-like schedule: "minute hour * * days"
    // Example: "0 18 * * 1,3,5" = 6 PM on Monday, Wednesday, Friday

    const parts = schedule.split(' ');
    if (parts.length < 5) {
      // Default to next available time if schedule is invalid
      const next = new Date();
      next.setHours(next.getHours() + 1);
      return next;
    }

    const [minute, hour, , , daysStr] = parts;
    const targetMinute = parseInt(minute);
    const targetHour = parseInt(hour);
    const targetDays = daysStr.split(',').map(d => parseInt(d));

    const now = new Date();
    const result = new Date(now);

    // Find next matching day
    for (let i = 0; i < 7; i++) {
      const checkDate = new Date(now);
      checkDate.setDate(now.getDate() + i);
      const dayOfWeek = checkDate.getDay();

      if (targetDays.includes(dayOfWeek)) {
        checkDate.setHours(targetHour);
        checkDate.setMinutes(targetMinute);
        checkDate.setSeconds(0);
        checkDate.setMilliseconds(0);

        if (checkDate > now) {
          return checkDate;
        }
      }
    }

    // Fallback to next week's first scheduled day
    result.setDate(now.getDate() + 7);
    result.setHours(targetHour);
    result.setMinutes(targetMinute);
    result.setSeconds(0);
    result.setMilliseconds(0);

    return result;
  }

  clearCompleted() {
    const queue = this.getQueue();
    const filtered = queue.filter(
      (u) => u.status !== 'completed' && u.status !== 'failed'
    );
    this.saveQueue(filtered);
  }
}

export const scheduler = new Scheduler();
