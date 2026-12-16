import { setTimeout as delay } from "node:timers/promises";

import { beforeEach, describe, expect, it, vi } from "vitest";

import logger from "@workspace/shared/utils/logger";
import { SOCKET_ACK_ERRORS, SOCKET_CLIENT_EVENTS } from "@workspace/shared/utils/socket-events";

import { boardService } from "src/services/board.service";
import { registerBoardSocketHandlers } from "src/sockets/board/board.handlers";
import type { AppServer, AppSocket } from "src/types/socket.type";

vi.mock("src/services/board.service", () => ({
  boardService: { canUserAccessBoard: vi.fn() },
}));

vi.mock("src/sockets/board/board.viewers", () => ({
  addBoardViewer: vi.fn(async () => {}),
  removeBoardViewer: vi.fn(async () => {}),
  reconcileBoardViewers: vi.fn(async () => {}),
}));

const BOARD_ID = "507f1f77bcf86cd799439011";

const joinBoard = async (): Promise<ReturnType<typeof vi.fn>> => {
  const handlers = new Map<string, (...arguments_: unknown[]) => void>();
  const socket = {
    id: "socket-1",
    data: { user: { _id: "user-1" } },
    rooms: new Set<string>(),
    on: (event: string, handler: (...arguments_: unknown[]) => void) => handlers.set(event, handler),
    join: vi.fn(async () => {}),
    emit: vi.fn(),
  } as unknown as AppSocket;
  const io = {
    in: () => ({
      fetchSockets: async () => {
        throw new Error("timeout reached while waiting for fetchSockets response");
      },
    }),
  } as unknown as AppServer;

  registerBoardSocketHandlers(io, socket);
  const ack = vi.fn();
  handlers.get(SOCKET_CLIENT_EVENTS.JOIN_BOARD)?.({ boardId: BOARD_ID }, ack);
  await delay(10);
  return ack;
};

describe("registerBoardSocketHandlers", () => {
  const unhandled = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(logger, "error").mockImplementation(() => logger);
    process.on("unhandledRejection", unhandled);
    return (): void => {
      process.off("unhandledRejection", unhandled);
    };
  });

  it("logs a presence fan-out timeout instead of leaving an unhandled rejection that kills the process", async () => {
    vi.mocked(boardService.canUserAccessBoard).mockResolvedValue(true);

    const ack = await joinBoard();

    expect(ack).toHaveBeenCalledWith({ ok: true });
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("fetchSockets"));
    expect(unhandled).not.toHaveBeenCalled();
  });

  it("acks a failed join when the access check throws, so the client is not left waiting", async () => {
    vi.mocked(boardService.canUserAccessBoard).mockRejectedValue(new Error("redis down"));

    const ack = await joinBoard();

    expect(ack).toHaveBeenCalledExactlyOnceWith({ ok: false, error: SOCKET_ACK_ERRORS.PRESENCE_UNAVAILABLE });
    expect(unhandled).not.toHaveBeenCalled();
  });
});
