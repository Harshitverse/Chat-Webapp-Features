const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Store active rooms
const rooms = new Map();

// API endpoint to create a new room
app.post('/api/room', (req, res) => {
    const roomId = generateRoomId();
    rooms.set(roomId, { users: new Set() });
    res.json({ roomId });
});

// Serve index.html for all routes (SPA style)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// Socket.io connection
io.on('connection', (socket) => {
    console.log('New user connected');
    
    // Host waits for guest
    socket.on('hostWait', ({ roomId }) => {
        socket.join(`host-${roomId}`);
        socket.isHost = true;
        socket.hostRoomId = roomId;
    });
    
    // Join a room (guest)
    socket.on('joinRoom', ({ roomId }) => {
        if (!rooms.has(roomId)) {
            rooms.set(roomId, { users: new Set() });
        }
        const room = rooms.get(roomId);
        if (room.users.size >= 2) {
            // Room full, reject connection
            socket.emit('room-full');
            return;
        }
        room.users.add(socket.id);
        socket.roomId = roomId;
        socket.join(roomId);
        socket.to(roomId).emit('userJoined');
        // Notify host if waiting
        socket.to(`host-${roomId}`).emit('guest-joined');
    });
    
    // Handle chat messages
    socket.on('chatMessage', (message) => {
        const roomId = socket.roomId;
        if (roomId) {
            socket.to(roomId).emit('message', {
                text: message,
                time: new Date()
            });
        }
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
        // Only notify if socket was joined to a chat room
        if (socket.roomId && rooms.has(socket.roomId)) {
            const room = rooms.get(socket.roomId);
            room.users.delete(socket.id);
            socket.to(socket.roomId).emit('userLeft');
            if (room.users.size === 0) {
                rooms.delete(socket.roomId);
            }
        }
        socket.roomId = null;
        socket.hostRoomId = null;
    });
});

// Generate a random room ID
function generateRoomId() {
    return Math.random().toString(36).substring(2, 8);
}

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
