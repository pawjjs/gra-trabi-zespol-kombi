import express from 'express';
import http             from 'node:http';
import { readFileSync } from "node:fs";
import EventEmitter     from 'node:events';
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";
import { Server } from 'socket.io';
import { WebSocketServer } from 'ws';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { initializeApp } from "firebase-admin/app";
import { getAuth } from 'firebase-admin/auth';

import { firebaseConfig, updateUserAvatar }  from './firebase.js';
import { useRegisterFirebaseUser } from './hooks/useRegisterFirebaseUser.js';
import upload from './upload.js'
import { Object3D } from './data/Object.js';
import { Player } from './data/Player.js';
//---------------------------------------------------------------------------------------------------------------------------
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({server:server});
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const io = new Server(3001,{
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// <Middleware>:
app.use(express.json());//Ability thats gives POST data as JSON's. Parsing request body in JSON format:
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

//<API Documentation>:
const spec = YAML.parse(
  readFileSync(new URL("./openapi.yaml", import.meta.url), "utf8")
);
app.use("/machines-api-docs", swaggerUi.serve, swaggerUi.setup(spec));

// <WebSockets>:
/*
  Event	Description
  connection (server)	-Fired when a client connects to the server
  open (client)	-Fired when the connection is established
  message	-Fired when a message is received
  error	-Fired when an error occurs
  close -Fired when the connection is closed
*/
let players = {};

io.on('connection', (socket) => {
  //Player enters to the world
  socket.on('enter world', (user_uid, playerNick) => {
    if(!players[user_uid]){
      const joinedPlayer = new Player(user_uid);
      joinedPlayer.randomPos();
      joinedPlayer.setName(playerNick);

      const key = user_uid;
      players[key] = joinedPlayer;
      io.emit('entered world', players[key]);
    }
  });
  //Getting all players on the world
  socket.on('fetch players', () => {
    io.emit('get players', players );
  });
  //Disconnecting player from a world
  socket.on('disconnect', () => {
    const key = socket.handshake.auth.userID;
    delete players[key];
    io.emit('player left',key);
  });
});

// <Emmiter>:
EventEmitter.defaultMaxListeners = 25;
const ee = new EventEmitter(); 

const broadcast = (data) => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

ee.on("Player key action", (keys, playerObject, pos,yaw,webSocket) => {
  const auth = playerObject.playerID;

  //change pos
  playerObject.position.x = pos[0][1];
  playerObject.position.y = pos[1][1];
  playerObject.position.z = pos[2][1];
  players[auth].position.x = pos[0][1];
  players[auth].position.y = pos[1][1];
  players[auth].position.z = pos[2][1];

  //rotate
  playerObject.rotation.y = yaw;
  players[auth].rotation.y = yaw;


  //const inputZ = (keys.keys.KeyW ? 1 : 0) - (keys.keys.KeyS ? 1 : 0); // +1 forward; -1 backward
  //const inputX = (keys.keys.KeyA ? 1 : 0) - (keys.keys.KeyD ? 1 : 0); // +1 left;    -1 right
  //console.log(parsedRotation[1][1][1]);
  
  //console.log(parsedRotation[3][1][1]);



  const result = {
    type: "Player key action",
    auth : auth,
    newPos : playerObject.position,
    keys : keys,
    newYaw: yaw
  };
  //webSocket.send();
  broadcast(JSON.stringify(result));
});

wss.on("connection", (webSocket) => 
{
  webSocket.on("message",(json) => {
    const data = JSON.parse(json);
    ee.emit(data[0], ... data.slice(1),webSocket);
  });

  webSocket.on('close', () => {
    console.log('Client disconnected');
  });
})

// <EndPoints>:
app.get('/api/firebase-config', (request, response) => 
{
  if(!firebaseConfig){
    response.status(404).json({ error: "Cannot reach firebase configuration" })
  }
  else{
    response.status(200).json(firebaseConfig);
  }
});

app.post('/api/firebase-claim-token', async (request, response) => 
{
  if (!request.headers.authorization?.startsWith('Bearer ')) 
  {
    response.status(401).json({ error: "Missing Auth Token" });
    console.log("Missing Auth Token");
    return ;
  }
  const token = request.headers.authorization.slice(7);
  //console.log(request.body);  x:8

  const firebaseApp = initializeApp(firebaseConfig);
  const user = await getAuth().verifyIdToken(token).catch(() => null);
  if (!user) 
  {
    response.status(401).json({ error: "Invalid Token in header" })
    return
  }
  response.json({ email: user.email })
})

app.post('/api/firebase/register', async (request, response) => 
{
  const name = request.body.form_nick;
  const email = request.body.form_email;
  const password = request.body.form_password;
  try
  {
    const uid = await useRegisterFirebaseUser(name,email,password); 
    response.status(201).json({ ok: true, uid });
  }
  catch(err)
  {
    return response.status(500).json({
      message: typeof err === 'string' ? err : err?.message || 'Something went wrong',
    });
  }
});





app.post('/api/upload', upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Nie przesłano żadnego pliku.' });
    }

    if(req.body.userId){
      await updateUserAvatar(req.body.userId, req.file.filename);
    }

    res.status(200).json({
      message: 'Plik zapisany pomyślnie',
      filename: req.file.filename,
      url: `/uploads/${req.file.filename}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

////////////////////////////////////////////////////////////////////////////////////////////////////
server.listen(process.env.NODE_PORT, () => console.log('API: http://localhost:'+process.env.NODE_PORT));


// <Notes/OtherStuff>:

/**
import { initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
initializeApp( ... )

app.post('/siema', async (req, res) => {
  if (!req.headers.authorization?.startsWith('Bearer ')) {
    res.status(401).json({ error: "Brak tokenu" })
    return
  }

  const token = req.headers.authorization.slice(7)

  // Bierzemy użytkownika z firebase po tokenie 
  // (https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_the_firebase_admin_sdk, 
  // https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.baseauth.md#baseauthverifyidtoken, 
  // https://firebase.google.com/docs/reference/admin/node/firebase-admin.auth.decodedidtoken.md)
  const user = await getAuth().verifyIdToken(token)
    .catch(() => null)

  if (!user) {
    res.status(401).json({ error: "Niepoprawny token" })
    return
  }

  res.json({ email: user.email })
})
 * 
 */



//Serwowanie statycznych plików:
//app.use(express.static('public'));

/*app.use((err, req, res, next) => 
{
  res.status(500).json({
    message: err.message
  });
});*/
