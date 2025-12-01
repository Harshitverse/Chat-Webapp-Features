let chatSocket = null;

function initChat() {
    const chatMessages = document.getElementById('chatMessages');
    const messageInput = document.getElementById('messageInput');
    const sendMessageBtn = document.getElementById('sendMessageBtn');
    const leaveRoomBtn = document.getElementById('leaveRoomBtn');
    const roomIdDisplay = document.getElementById('roomIdDisplay');

    // Clear previous messages
    chatMessages.innerHTML = '';
    messageInput.value = '';

    const { roomId } = window.chatUser || {};
    if (!roomId) return;

    // Connect to Socket.IO
    if (chatSocket) chatSocket.disconnect();
    const socket = io();
    chatSocket = socket;

    // Display room ID
    roomIdDisplay.textContent = `Room: ${roomId}`;

    // Join the chat room
    socket.emit('joinRoom', { roomId });

    // Handle room full
    socket.on('room-full', () => {
        alert('Room is full. Only two users can join this chat.');
        window.location.href = '/';
    });

    // Handle incoming messages
    socket.on('message', (data) => {
        appendMessage('User', data.text, data.time, 'received');
    });

    // Handle user joined notification
    socket.on('userJoined', () => {
        appendSystemMessage(`A user joined the chat`);
    });

    // Handle user left notification
    socket.on('userLeft', () => {
        appendSystemMessage(`A user left the chat`);
    });

    // Send message
    function sendMessage() {
        const message = messageInput.value.trim();
        if (message) {
            socket.emit('chatMessage', message);
            // Only append as 'You' locally, not on receiving
            appendMessage('You', message, new Date(), 'sent');
            messageInput.value = '';
            messageInput.focus();
        }
    }

    sendMessageBtn.onclick = sendMessage;
    messageInput.onkeypress = (e) => {
        if (e.key === 'Enter') sendMessage();
    };

    leaveRoomBtn.onclick = () => {
        if (confirm('Are you sure you want to leave the chat?')) {
            socket.disconnect();
            document.getElementById('chatSection').style.display = 'none';
            document.getElementById('homeSection').style.display = 'block';
            window.chatUser = null;
        }
    };

    function appendMessage(sender, text, timestamp, type) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${type}`;
        const time = new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        messageElement.innerHTML = `
            <div class="username">${sender}</div>
            <div class="text">${text}</div>
            <div class="time">${time}</div>
        `;
        chatMessages.appendChild(messageElement);
        scrollToBottom();
    }

    function appendSystemMessage(text) {
        const messageElement = document.createElement('div');
        messageElement.className = 'notification';
        messageElement.textContent = text;
        chatMessages.appendChild(messageElement);
        scrollToBottom();
    }

    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    setTimeout(() => messageInput.focus(), 200);
}

window.addEventListener('chatStart', initChat);

