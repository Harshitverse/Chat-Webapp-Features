document.addEventListener('DOMContentLoaded', () => {
    const generateLinkBtn = document.getElementById('generateLinkBtn');
    const linkCreated = document.getElementById('linkCreated');
    const chatLink = document.getElementById('chatLink');
    const copyLinkBtn = document.getElementById('copyLinkBtn');
    const linkSection = document.getElementById('linkSection');
    const chatSection = document.getElementById('chatSection');

    // If on /chat/:roomId, show chat, else show link generator
    const match = window.location.pathname.match(/^\/chat\/(\w+)/);
    if (match) {
        // Guest: open chat immediately
        linkSection.style.display = 'none';
        chatSection.style.display = 'flex';
        window.chatUser = { roomId: match[1], isHost: false };
        window.dispatchEvent(new Event('chatStart'));
    } else {
        // Host: after generating link, wait for guest
        linkSection.style.display = 'block';
        chatSection.style.display = 'none';
    }

    if (generateLinkBtn) {
        generateLinkBtn.onclick = async () => {
            // Ask server for a new room id
            const response = await fetch('/api/room', { method: 'POST' });
            const data = await response.json();
            const roomUrl = `${window.location.origin}/chat/${data.roomId}`;
            chatLink.value = roomUrl;
            linkCreated.style.display = 'block';
            // Host: set host mode and wait for guest
            window.chatUser = { roomId: data.roomId, isHost: true };
            // Show waiting message
            if (!document.getElementById('waitingMsg')) {
                const waiting = document.createElement('div');
                waiting.id = 'waitingMsg';
                waiting.style.margin = '2rem 0';
                waiting.style.color = '#888';
                waiting.style.fontWeight = 'bold';
                waiting.textContent = 'Waiting for guest to join...';
                linkCreated.parentNode.appendChild(waiting);
            }
            // Listen for guest-joined event
            if (!window.hostSocket) {
                const socket = io();
                window.hostSocket = socket;
                socket.emit('hostWait', { roomId: data.roomId });
                socket.on('guest-joined', () => {
                    // Hide link section, show chat section
                    document.getElementById('linkSection').style.display = 'none';
                    document.getElementById('chatSection').style.display = 'flex';
                    if (window.hostSocket) {
                        window.hostSocket.disconnect();
                        window.hostSocket = null;
                    }
                    window.dispatchEvent(new Event('chatStart'));
                });
            }
        };
    }

    if (copyLinkBtn) {
        copyLinkBtn.onclick = () => {
            chatLink.select();
            document.execCommand('copy');
            copyLinkBtn.textContent = 'Copied!';
            setTimeout(() => {
                copyLinkBtn.textContent = 'Copy';
            }, 2000);
        };
    }
});
