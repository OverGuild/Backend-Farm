# 🤝 Friend & Chat System Implementation

## Overview

Complete friend system with friend requests + real-time chat with WebSocket support.

## Database Schema

### Friend System

- **FriendRequest**: Pending/Accepted/Rejected requests
- **Friendship**: Confirmed friendships (bidirectional)

### Chat System

- **Conversation**: Direct (1-1) or Group chats
- **ConversationMember**: Users in conversations
- **Message**: Chat messages with timestamps

## API Endpoints

### Friend System

#### 1. Send Friend Request

```http
POST /friend/request
Authorization: Bearer {token}
Content-Type: application/json

{
  "receiverId": "user-uuid"
}
```

#### 2. Get Friend Requests (Received)

```http
GET /friend/requests?status=PENDING
Authorization: Bearer {token}
```

#### 3. Accept/Reject Friend Request

```http
POST /friend/request/:requestId/accept
POST /friend/request/:requestId/reject
Authorization: Bearer {token}
```

#### 4. Get Friends List

```http
GET /friend/list
Authorization: Bearer {token}
```

#### 5. Remove Friend

```http
DELETE /friend/:friendId
Authorization: Bearer {token}
```

#### 6. Search Users

```http
GET /friend/search?query=username
Authorization: Bearer {token}
```

### Chat System

#### 1. Get or Create Conversation

```http
POST /chat/conversation
Authorization: Bearer {token}
Content-Type: application/json

{
  "participantId": "user-uuid"
}
```

#### 2. Get Conversations List

```http
GET /chat/conversations
Authorization: Bearer {token}
```

#### 3. Get Messages

```http
GET /chat/conversation/:conversationId/messages?limit=50&before=message-id
Authorization: Bearer {token}
```

#### 4. Send Message (REST)

```http
POST /chat/message
Authorization: Bearer {token}
Content-Type: application/json

{
  "conversationId": "conv-uuid",
  "content": "Hello!"
}
```

#### 5. Mark as Read

```http
POST /chat/conversation/:conversationId/read
Authorization: Bearer {token}
```

## WebSocket Events

### Client → Server

#### Join Conversation

```javascript
socket.emit("joinConversation", {
  conversationId: "conv-uuid",
});
```

#### Send Message

```javascript
socket.emit("sendMessage", {
  conversationId: "conv-uuid",
  content: "Hello!",
});
```

#### Typing Indicator

```javascript
socket.emit("typing", {
  conversationId: "conv-uuid",
  isTyping: true,
});
```

### Server → Client

#### New Message

```javascript
socket.on("newMessage", (message) => {
  // Handle new message
});
```

#### User Typing

```javascript
socket.on("userTyping", ({ userId, isTyping }) => {
  // Show typing indicator
});
```

#### Message Read

```javascript
socket.on("messageRead", ({ conversationId, userId }) => {
  // Update read status
});
```

## Implementation Status

✅ Database schema created
✅ Modules generated (friend, chat)
⏳ DTOs creation
⏳ Service implementation
⏳ Controller implementation
⏳ WebSocket gateway implementation
⏳ Testing

## Next Steps

1. Create DTOs for all endpoints
2. Implement FriendService
3. Implement ChatService
4. Implement WebSocket Gateway
5. Add authentication guards
6. Test all endpoints
7. Document usage examples
