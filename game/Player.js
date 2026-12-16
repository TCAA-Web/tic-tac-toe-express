export class Player {

    constructor(name, side, socketID){
        this.name = name
        this.points = 0
        this.side = side
        this.moves = 0;
        this.socketID = socketID
    }
}