import { createServer } from 'node:http';
import { createApp } from './app';
import { prisma } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { startReminderJob } from './modules/reminders/reminder.job';
import { startRealtime } from './realtime/gateway';

const server = createServer(createApp());
const io = startRealtime(server);
const stopReminderJob = startReminderJob();

server.listen(env.API_PORT, () => logger.info(`API đang chạy tại http://localhost:${env.API_PORT}`));

async function shutdown() {
  stopReminderJob();
  await io.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
