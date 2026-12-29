import type { Server as HttpServer } from 'node:http';
import { type MenuChangedPayload, type OrderChangedPayload, PERMISSIONS, REALTIME_EVENTS } from '@restaurant/shared';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { type AuthContext, can } from '../lib/auth-context';
import { SESSION_COOKIE, resolveSession } from '../modules/auth/session.service';
import { readCookie } from './read-cookie';

const ALL_BRANCHES_ROOM = 'branches';
const branchRoom = (branchId: number) => `branch:${branchId}`;
const userRoom = (userId: number) => `user:${userId}`;

let io: Server | null = null;

function getRooms(auth: AuthContext): string[] {
  const rooms = [userRoom(auth.userId)];
  const seesOrders = can(auth, PERMISSIONS.ORDER_VIEW) || can(auth, PERMISSIONS.KITCHEN_VIEW);
  if (!seesOrders) return rooms;
  return auth.hasAllBranches ? [...rooms, ALL_BRANCHES_ROOM] : [...rooms, ...auth.branchIds.map(branchRoom)];
}

export function startRealtime(server: HttpServer) {
  io = new Server(server, { cors: { origin: env.WEB_ORIGIN, credentials: true } });
  io.use(async (socket, next) => {
    try {
      const token = readCookie(socket.handshake.headers.cookie, SESSION_COOKIE);
      const auth = token ? await resolveSession(token, socket.handshake.address) : null;
      if (auth) await socket.join(getRooms(auth));
      next();
    } catch (error) {
      logger.error({ err: error });
      next(new Error('Không thể kết nối'));
    }
  });
  return io;
}

export function emitOrderChanged(payload: OrderChangedPayload, customerId: number | null) {
  const target = io?.to([ALL_BRANCHES_ROOM, branchRoom(payload.branchId)]);
  (customerId ? target?.to(userRoom(customerId)) : target)?.emit(REALTIME_EVENTS.ORDER_CHANGED, payload);
}

export function emitMenuChanged(payload: MenuChangedPayload) {
  io?.emit(REALTIME_EVENTS.MENU_CHANGED, payload);
}

export function emitNotification(userIds: number[]) {
  if (userIds.length) io?.to(userIds.map(userRoom)).emit(REALTIME_EVENTS.NOTIFICATION_CREATED);
}

export function disconnectUsers(userIds: number[]) {
  if (userIds.length) io?.in(userIds.map(userRoom)).disconnectSockets(true);
}
