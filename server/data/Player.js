import { Object3D } from "./Object.js";

export const Classes = Object.freeze({
  Sparkbender: "Sparkbender",       //int
  BattleMachine: "Battle Machine",  //str
   Scanner: "Scanner"                  //agi
});

export class Player extends Object3D{
    constructor(user_uid) {
        super();
        this.playerID = user_uid;
    }

    attributes = {
        hp: 100,
        hpMAX:100,
        mp:50,
        mpMAX:50,

        mvSpeed:2.1,
        LVL:1,
        EXP:0,
        class:null,

        AttackMIN:10,
        AttackMAX:15,
        critBonus: 1.2,  // 120%!
        critChance: 0.1, // 10% 
        sparkPower:5,

        str:0, // 1str = +3hp + 1AD
        int:0, // 1int = +2mp + 2spark
        dex:0, // 1dex = 0.02 crit C  + 0.01 critBonus

        armor:0.0,
        sparkResistance: 0.0
    };
    name = null;
    setName(nameParam){
        this.name = nameParam;
    }
}