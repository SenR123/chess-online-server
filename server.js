const WebSocket = require("ws");

// Render выбирает порт через переменную среды:
const PORT = process.env.PORT || 10000;

const wss = new WebSocket.Server({ port: PORT });

const rooms = new Map();

function send(ws, obj) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(obj));
  }
}

wss.on("connection", (ws) => {
  ws.room = null;

  ws.on("message", (data) => {
    let msg;
    try { msg = JSON.parse(data); } catch { return; }

    // Подключение к комнате
    if (msg.type === "join") {
      ws.room = msg.room;

      if (!rooms.has(ws.room)) rooms.set(ws.room, new Set());
      rooms.get(ws.room).add(ws);

      send(ws, {
        type: "joined",
        room: ws.room,
        players: rooms.get(ws.room).size
      });

      return;
    }

    // Если нет комнаты — игнор
    if (!ws.room) return;

    // Пересылаем всем в комнате, кроме отправителя
    for (const client of rooms.get(ws.room)) {
      if (client !== ws) send(client, msg);
    }
  });

  ws.on("close", () => {
    if (!ws.room || !rooms.has(ws.room)) return;
    rooms.get(ws.room).delete(ws);
    if (rooms.get(ws.room).size === 0) rooms.delete(ws.room);
  });
});

console.log("WebSocket server running on port", PORT);
