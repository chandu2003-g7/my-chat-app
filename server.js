// Import the tools we need (like getting ingredients from the pantry)
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

// Create our restaurant (web server)
const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Tell the server where to find our website files
app.use(express.static(path.join(__dirname, 'public')));

// Create a guest book to remember who's online
const users = new Map();

// Listen for when someone connects to chat
io.on('connection', (socket) => {
    console.log('🎉 Someone joined the chat!', socket.id);

    // When someone tells us their name and joins
    socket.on('user-joined', (username) => {
        console.log(`👋 ${username} joined the chat`);
        
        // Write their name in our guest book
        users.set(socket.id, username);
        
        // Tell everyone else about the new person
        socket.broadcast.emit('user-connected', username);
        
        // Give the new person a list of everyone who's already here
        const usersList = Array.from(users.values());
        socket.emit('users-list', usersList);
        
        // Update everyone's list of online users
        io.emit('update-users', usersList);
    });

    // When someone sends a message
    socket.on('chat-message', (data) => {
        console.log(`💬 ${users.get(socket.id)} says: ${data.message}`);
        
        // Send the message to everyone except the person who sent it
        socket.broadcast.emit('chat-message', {
            username: users.get(socket.id),
            message: data.message,
            timestamp: new Date().toLocaleTimeString()
        });
    });

    // When someone is typing
    socket.on('typing', (data) => {
        // Tell everyone else that this person is typing
        socket.broadcast.emit('user-typing', {
            username: users.get(socket.id),
            isTyping: data.isTyping
        });
    });

    // When someone leaves
    socket.on('disconnect', () => {
        const username = users.get(socket.id);
        if (username) {
            console.log(`👋 ${username} left the chat`);
            
            // Remove them from our guest book
            users.delete(socket.id);
            
            // Tell everyone they left
            socket.broadcast.emit('user-disconnected', username);
            
            // Update everyone's user list
            const usersList = Array.from(users.values());
            io.emit('update-users', usersList);
        }
    });
});

// Open our restaurant on port 3000
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`🚀 Chat app is running!`);
    console.log(`📱 Open your browser and go to: http://localhost:3000`);
    console.log(`🛑 To stop the server, press Ctrl+C`);
});
