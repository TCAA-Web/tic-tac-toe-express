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
    origin: "https://tic-tac-toe-frontend-production.up.railway.app",
  },
});

let players = []
let game = null;

io.on("connection", (socket) => {

    if (players.length >= 2) {
    socket.emit("room_full");
    socket.disconnect(true);
    return;
  }

  const number = players.length + 1;
  const side = number === 1 ? "X" : "O";
  players.push(new Player(`player_${number}`, side, socket.id));

  if (players.length === 2) {
    game = new GameManager(players);
  }
  
  socket.on("start_game", () => {
    if (!game) return;
      game.gameStart();
      io.emit("start_game", {
        board: game.board,
        player: game.currentPlayer,
        isRunning: game.isGameRunning,
      });
    
  });

  socket.on("add", (arg) => {
    if (!game?.isGameRunning) return;

      game.add(arg, socket);
      io.emit("add", {
        board: game.board,
        player: game.currentPlayer,
        isRunning: game.isGameRunning,
      });
    
  });

  socket.on("remove", (arg) => {
    if (game.isGameRunning){

      game.remove(arg, socket);
      io.emit("remove", {
        board: game.board,
        player: game.currentPlayer,
        isRunning: game.isGameRunning,
      });
    }
  });

  // On receiving chat request
  socket.on("chat", (arg) => {
    console.log("New message received", arg);
    io.emit("chat", arg);
  });
});

httpServer.listen(4000);
