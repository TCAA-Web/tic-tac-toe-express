import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { GameManager } from "./game/GameManager.js";
import { Player } from "./game/Player.js";


// Create Express server
const app = express();
const httpServer = createServer(app);

// Set up new socket IO server
const io = new Server(httpServer, {
  cors: {
    origin: process.env.PROD_URL || "http://127.0.0.1:5500"
  },
});

io.on("connection", (socket) => {
  socket.on("create_room", ({ displayName } = {}) => {
    const code = createRoomCode();
    const roomKey = `room:${code}`;
    const room = { code, players: [], game: null };
    rooms.set(roomKey, room);
    joinRoom(socket, room, displayName);
  });

  socket.on("join_room", ({ roomName, displayName } = {}) => {
    const code = String(roomName || "").trim().toUpperCase();
    if (!code) {
      socket.emit("room_error", { message: "Enter a room code." });
      return;
    }

    const roomKey = `room:${code}`;
    const room = rooms.get(roomKey);
    if (!room) {
      socket.emit("room_error", { message: "No room found with that code." });
      return;
    }

    joinRoom(socket, room, displayName);
  });

  socket.on("leave_room", () => leaveRoom(socket));

  socket.on("start_game", () => {
    const room = rooms.get(socket.data.roomKey);
    if (!room?.game || room.players.length !== 2) return;
    room.game.gameStart();
    io.to(socket.data.roomKey).emit("start_game", gameState(room.game));
  });

  socket.on("add", (position) => {
    const room = rooms.get(socket.data.roomKey);
    if (!room?.game?.isGameRunning) return;
    room.game.add(position, socket);
    io.to(socket.data.roomKey).emit("add", gameState(room.game));
  });

  socket.on("remove", (position) => {
    const room = rooms.get(socket.data.roomKey);
    if (!room?.game?.isGameRunning) return;
    room.game.remove(position, socket);
    io.to(socket.data.roomKey).emit("remove", gameState(room.game));
  });

  socket.on("chat", (arg) => {
    const roomKey = socket.data.roomKey;
    const message = typeof arg === "string" ? arg : arg?.message;
    if (!roomKey || !message?.trim()) return;
    io.to(roomKey).emit("chat", {
      sender: socket.data.displayName || "Player",
      message: message.trim(),
    });
  });

  socket.on("disconnect", () => leaveRoom(socket));

  function joinRoom(socket, room, displayName) {
    if (room.players.length >= 2) {
      socket.emit("room_error", { message: "That room is full." });
      return;
    }

    const roomKey = `room:${room.code}`;
    const playerNumber = room.players.length + 1;
    const side = playerNumber === 1 ? "X" : "O";
    const player = new Player(`player_${playerNumber}`, side, socket.id);
    player.displayName = String(displayName || `Player ${playerNumber}`).trim() || `Player ${playerNumber}`;
    room.players.push(player);
    socket.data.roomKey = roomKey;
    socket.data.displayName = player.displayName;
    socket.join(roomKey);

    if (room.players.length === 2) room.game = new GameManager(room.players);

    socket.emit("room_joined", { code: room.code, players: room.players });
    emitRoomState(roomKey);
  }
});

const rooms = new Map();

function createRoomCode() {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code;
  do {
    code = Array.from({ length: 5 }, () =>
      characters[Math.floor(Math.random() * characters.length)]
    ).join("");
  } while (rooms.has(`room:${code}`));
  return code;
}

function gameState(game) {
  return {
    board: game.board,
    player: game.currentPlayer,
    isRunning: game.isGameRunning,
  };
}

function emitRoomState(roomKey) {
  const room = rooms.get(roomKey);
  if (!room) return;
  io.to(roomKey).emit("lobby_state", {
    code: room.code,
    players: room.players,
    ready: room.players.length === 2,
  });
}

function leaveRoom(socket) {
  const roomKey = socket.data.roomKey;
  if (!roomKey) return;

  socket.leave(roomKey);
  const room = rooms.get(roomKey);
  if (room) {
    room.players = room.players.filter((player) => player.socketID !== socket.id);
    room.game = room.players.length === 2 ? new GameManager(room.players) : null;
    if (room.players.length === 0) rooms.delete(roomKey);
  }
  socket.data.roomKey = null;
  emitRoomState(roomKey);
  socket.emit("room_left");
}

httpServer.listen(4000);
