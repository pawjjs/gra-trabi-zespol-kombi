import { defineStore } from "pinia";

export const useWS = defineStore('websocket', () => {
    //const ws = new WebSocket('ws://localhost:3000');
    const ws = new WebSocket('http://localhost:3000')
    const socketEmit = (...params) =>
    {
        ws.send(JSON.stringify(params));
    }

    return {
        ws,
        socketEmit
    }
});