import { SYSTEM_TAGS, TEST_ID, seededUsers, teamBoards } from "../config/env.js";
import * as api from "../lib/api.js";
import { attachSession } from "../lib/auth.js";
import { expectStatus, jsonData } from "../lib/checks.js";
import { broadcastLatency, sessionFailed, socketJoinDuration } from "../lib/metrics.js";
import { openBoardViewer } from "../lib/socketio.js";
import { buildSummary } from "../lib/summary.js";

const numberEnv = (name, fallback) => {
  const parsed = Number(__ENV[name]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const CCU = numberEnv("CCU", 1000);
const RAMP = numberEnv("CCU_RAMP", 300);
const HOLD = numberEnv("CCU_HOLD", 900);
const SESSION_MIN = numberEnv("SESSION_MIN", 120);
const SESSION_MAX = numberEnv("SESSION_MAX", 300);
const THINK_MIN = numberEnv("THINK_MIN", 3);
const THINK_MAX = numberEnv("THINK_MAX", 10);
const CREATE_SHARE = 0.2;
const COMMENT_SHARE = 0.1;
const OWN_CARDS_KEPT = 2;
const RECONNECT_MIN = 1;
const RECONNECT_MAX = 5;

const MARKER = "k6-rt-";

export const options = {
  tags: { testid: TEST_ID },
  systemTags: SYSTEM_TAGS,
  scenarios: {
    users: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: `${RAMP}s`, target: CCU },
        { duration: `${HOLD}s`, target: CCU },
        { duration: "60s", target: 0 },
      ],
      gracefulRampDown: `${SESSION_MAX + 30}s`,
      gracefulStop: `${SESSION_MAX + 30}s`,
      exec: "session",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
    "http_req_duration{group:read}": ["p(95)<500"],
    "http_req_duration{group:write}": ["p(95)<800"],
    trellify_socket_join_duration: ["p(95)<1000"],
    trellify_broadcast_latency: ["p(95)<1000"],
    trellify_realtime_session_failed: ["rate<0.001"],
  },
};

const between = (min, max) => min + Math.random() * (max - min);

const pick = (items) => items[Math.floor(Math.random() * items.length)];

const markersIn = (data) => {
  const found = [];
  let at = data.indexOf(MARKER);
  while (at !== -1) {
    const end = data.indexOf('"', at);
    found.push(data.slice(at, end));
    at = data.indexOf(MARKER, end);
  }
  return found;
};

export function setup() {
  if (teamBoards.length === 0) throw new Error("users.json has no teamBoards. Re-run pnpm loadtest:seed.");
  if (seededUsers.length < CCU) {
    console.warn(
      `Only ${seededUsers.length} seeded users for ${CCU} CCU: users will share tokens. Seed SEED_USERS=${CCU}.`
    );
  }
}

export function session() {
  const userIndex = (__VU - 1) % seededUsers.length;
  const user = seededUsers[userIndex];
  const board = teamBoards[userIndex % teamBoards.length];
  const sessionSeconds = between(SESSION_MIN, SESSION_MAX);
  const startedAt = Date.now();
  const ownCards = [];
  const seen = new Set();
  let joinedAt = Infinity;
  let closed = false;

  attachSession(user);

  const createCard = () => {
    const title = `${MARKER}${Date.now()}-${__VU}`;
    const response = api.createCard(board.boardId, pick(board.columnIds), title);
    if (!expectStatus(response, 201, "card_create")) return;
    const created = jsonData(response);
    if (created?._id) ownCards.push(created._id);
    if (ownCards.length > OWN_CARDS_KEPT) expectStatus(api.deleteCard(ownCards.shift()), 200, "card_delete");
  };

  const comment = () => {
    if (ownCards.length === 0) return createCard();
    expectStatus(
      api.updateCard(ownCards[ownCards.length - 1], {
        commentToAdd: { userAvatar: null, userDisplayName: user.email, content: `k6 comment ${__VU}-${__ITER}` },
      }),
      200,
      "card_comment"
    );
  };

  const act = () => {
    if (closed) return;
    const roll = Math.random();
    if (roll < CREATE_SHARE) createCard();
    else if (roll < CREATE_SHARE + COMMENT_SHARE) comment();
    else expectStatus(api.getBoardDetails(board.boardId), 200, "board_details");
    setTimeout(act, between(THINK_MIN, THINK_MAX) * 1000);
  };

  openBoardViewer(user, board.boardId, sessionSeconds, {
    onJoined: () => {
      joinedAt = Date.now();
      socketJoinDuration.add(joinedAt - startedAt);
      expectStatus(api.getBoardDetails(board.boardId), 200, "board_details");
      setTimeout(act, between(THINK_MIN, THINK_MAX) * 1000);
    },
    onBroadcast: (data) => {
      const receivedAt = Date.now();
      for (const marker of markersIn(data)) {
        if (seen.has(marker)) continue;
        seen.add(marker);
        const createdAt = Number(marker.slice(MARKER.length, marker.indexOf("-", MARKER.length)));
        if (createdAt >= joinedAt) broadcastLatency.add(receivedAt - createdAt);
      }
    },
    onClosed: (joined) => {
      closed = true;
      const failed = !joined || Date.now() - startedAt < sessionSeconds * 1000;
      sessionFailed.add(failed);
      for (const cardId of ownCards) api.deleteCard(cardId);
      if (failed) setTimeout(() => {}, between(RECONNECT_MIN, RECONNECT_MAX) * 1000);
    },
  });
}

export function handleSummary(data) {
  return buildSummary(data);
}
