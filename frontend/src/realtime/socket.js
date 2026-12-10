// Socket.io client singleton. Connects to the same origin (Vite proxies
// /socket.io to the backend in dev); JWT is sent in the handshake auth.
import { io } from 'socket.io-client'

let socket = null

export function connectSocket(token) {
  if (socket) socket.disconnect()
  socket = io('/', {
    auth: { token },
    reconnection: true,
    reconnectionDelay: 2000,
    transports: ['websocket', 'polling'],
  })
  return socket
}

export function getSocket() { return socket }

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null }
}
