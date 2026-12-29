import { logger } from '../../config/logger';
import { sendDueReminders } from './reminder.service';

const INTERVAL_MS = 60_000;

export function startReminderJob() {
  let isRunning = false;
  const run = async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      const count = await sendDueReminders();
      if (count) logger.info(`Đã gửi ${count} lời nhắc`);
    } catch (error) {
      logger.error({ err: error }, 'Gửi lời nhắc bị lỗi');
    } finally {
      isRunning = false;
    }
  };
  const timer = setInterval(run, INTERVAL_MS);
  void run();
  return () => clearInterval(timer);
}
