#!/usr/bin/env node

/**
 * y-webrtc Signaling Server
 * 
 * This is a simple WebSocket signaling server for y-webrtc.
 * It helps WebRTC peers discover each other and exchange connection information.
 * 
 * Usage:
 *   node server/signaling-server.js
 *   PORT=4444 node server/signaling-server.js
 * 
 * The server listens on ws://localhost:4444 by default.
 * 
 * Note: This is optional! The whiteboard app uses public signaling servers by default.
 * Only run this if you want a private/self-hosted signaling server.
 */

const http = require('http')
const WebSocket = require('ws')

const PORT = process.env.PORT || 4444

// Track connected clients by room
const rooms = new Map()

// Create HTTP server
const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ 
      status: 'ok', 
      rooms: rooms.size,
      connections: Array.from(rooms.values()).reduce((acc, clients) => acc + clients.size, 0)
    }))
  } else {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('y-webrtc signaling server')
  }
})

// Create WebSocket server
const wss = new WebSocket.Server({ server })

wss.on('connection', (ws, req) => {
  let clientRoom = null
  let clientId = null

  console.log('[Signaling] New connection from', req.socket.remoteAddress)

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data.toString())
      
      // Handle different message types
      switch (message.type) {
        case 'subscribe': {
          // Client wants to join a room
          const { topics } = message
          if (topics && topics.length > 0) {
            clientRoom = topics[0] // Use first topic as room
            clientId = Math.random().toString(36).substring(2, 10)
            
            // Create room if it doesn't exist
            if (!rooms.has(clientRoom)) {
              rooms.set(clientRoom, new Map())
            }
            
            // Add client to room
            rooms.get(clientRoom).set(clientId, ws)
            
            console.log(`[Signaling] Client ${clientId} joined room "${clientRoom}" (${rooms.get(clientRoom).size} clients)`)
            
            // Notify client of successful subscription
            ws.send(JSON.stringify({ 
              type: 'subscribe', 
              topics: [clientRoom],
              clientId 
            }))
          }
          break
        }
        
        case 'unsubscribe': {
          // Client wants to leave room
          if (clientRoom && rooms.has(clientRoom)) {
            rooms.get(clientRoom).delete(clientId)
            if (rooms.get(clientRoom).size === 0) {
              rooms.delete(clientRoom)
            }
            console.log(`[Signaling] Client ${clientId} left room "${clientRoom}"`)
          }
          break
        }
        
        case 'publish': {
          // Client wants to broadcast to room
          const { topic, message: payload } = message
          
          if (topic && rooms.has(topic)) {
            const roomClients = rooms.get(topic)
            const broadcastMessage = JSON.stringify({
              type: 'message',
              topic,
              from: clientId,
              message: payload
            })
            
            // Broadcast to all other clients in the room
            roomClients.forEach((client, id) => {
              if (id !== clientId && client.readyState === WebSocket.OPEN) {
                client.send(broadcastMessage)
              }
            })
          }
          break
        }
        
        case 'ping': {
          // Respond to ping
          ws.send(JSON.stringify({ type: 'pong' }))
          break
        }
        
        default: {
          // Forward message as-is for WebRTC signaling (SDP offers/answers, ICE candidates)
          if (clientRoom && rooms.has(clientRoom)) {
            const roomClients = rooms.get(clientRoom)
            const forwardMessage = JSON.stringify(message)
            
            roomClients.forEach((client, id) => {
              if (id !== clientId && client.readyState === WebSocket.OPEN) {
                client.send(forwardMessage)
              }
            })
          }
        }
      }
    } catch (err) {
      console.error('[Signaling] Error processing message:', err.message)
    }
  })

  ws.on('close', () => {
    // Remove client from room
    if (clientRoom && rooms.has(clientRoom)) {
      rooms.get(clientRoom).delete(clientId)
      if (rooms.get(clientRoom).size === 0) {
        rooms.delete(clientRoom)
      }
      console.log(`[Signaling] Client ${clientId} disconnected from room "${clientRoom}"`)
    }
  })

  ws.on('error', (err) => {
    console.error('[Signaling] WebSocket error:', err.message)
  })
})

server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║   y-webrtc Signaling Server                                  ║
║                                                              ║
║   WebSocket: ws://localhost:${PORT}                            ║
║   Health:    http://localhost:${PORT}/health                   ║
║                                                              ║
║   Note: The whiteboard app uses public servers by default.   ║
║   To use this server, update SIGNALING_SERVERS in the hook.  ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
  `)
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n[Signaling] Shutting down...')
  wss.clients.forEach(client => client.close())
  server.close(() => {
    console.log('[Signaling] Server closed')
    process.exit(0)
  })
})
