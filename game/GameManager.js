// Spillet er kryds og bolle

// Regler:
    // - Spillere skiftes til at sætte enten X eller O
    // - Når en spiller har tre på stribe vinder han/hun
    // - Hvis der allerede er tre x eller tre o, så kan man fjerne en brik for at sætte den et andet sted
    // - Man må ikke fjerne modstanderens brikker
    // - Man må ikke sætte en brik hvor der allerede er én
    // - Man får et point når man vinder og spillet starter forfra

// Hvad skal bruges i game manager classen: 
    // Tager imod en player class som holder styr på (point, hvor mange brikker de har sat og deres navn)
    // en players variabel der holder styr på alle players (et array)
    // currentTurn variabel (et number)
    // currentPlayer variabel der gemmer den aktive spiller
    // En board variabel (array af 9 felter)
    // En variabel der holder styr på om spillet er i gang
    // funktion der starter et nyt spil / resetter spillet
    // Funktion der tjekker efter win conditions
    // Funktion der fjerner et tegn fra "boardet"
    // Funktion der sætter et tegn på "boardet"
    // Funktion der tilføjer et point til spilleren
    // Funktion der skifter mellem den aktive spiller

export class GameManager {
  
  constructor(players) {
    this.players = players;
    this.currentTurn = 0;
    this.isGameRunning = false;
    this.board = ["", "", "", "", "", "", "", "", ""];
    this.currentPlayer = players[0];
  }

  setCurrentPlayer() {
    this.currentPlayer = players[this.currentTurn % 1 !== 0 ? 0 : 1];
  }

  newBoard() {
    return ["", "", "", "", "", "", "", "", ""];
  }

  gameStart() {
    this.currentTurn = 1;
    this.isGameRunning = true;
    this.board = this.newBoard();
    this.players.forEach((player) => {
      player.moves = 0;
    });
    this.currentPlayer = this.players[0];
  }

  checkWin(side = this.currentPlayer.side) {

    const winningLines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6], 
    ];

    return winningLines.some((line) =>
      line.every((index) => this.board[index] === side),
    );
  }

  switchPlayers() {
    this.currentPlayer =
      this.currentPlayer.name === "player_1"
        ? this.players[1]
        : this.players[0];
    console.log("Current player: ", this.currentPlayer);
  }

  // We need to check if currentplayer has the right ID here
  remove(pos, socket) {
    if (this.board[pos] === this.currentPlayer.side) {
      if (this.currentPlayer.socketID === socket.id ){

        this.board[pos] = "";
        this.currentPlayer.moves -= 1;
      }
    }
  }

  // We need to check if currentplayer has the right ID here
  add(pos, socket) {
    if (this.currentPlayer.moves <= 2 && this.board[pos] === "") {
      console.log("CurrentPlayer ID ", this.currentPlayer.socketID)
      console.log("Socket ID", socket.id)
      if (this.currentPlayer.socketID === socket.id){

        const placedSide = this.currentPlayer.side;
        
        this.board[pos] = placedSide;
        this.currentPlayer.moves += 1;
        
        if (this.checkWin(placedSide)) {
          console.log(`${this.currentPlayer.name} wins!`);
          this.addPoint();
          this.isGameRunning = false
        } else {
          this.switchPlayers();
        }
        
      }
    }
  }

  addPoint() {
    this.currentPlayer.points += 1;
  }
}
