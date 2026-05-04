const http = require('http')
const next = require('next')
const WebSocket = require('ws')

const port = Number(process.env.PORT || 3000)
const dev = process.env.NODE_ENV !== 'production'
const app = next({ dev })
const handle = app.getRequestHandler()

// Track connected clients by room topic.
const rooms = new Map()

function removeClientFromRoom(clientRoom, clientId) {
  if (!clientRoom || !rooms.has(clientRoom)) {
    return
  }

  rooms.get(clientRoom).delete(clientId)
  if (rooms.get(clientRoom).size === 0) {
    rooms.delete(clientRoom)
  }
}

function attachSignalingHandlers(wss) {
  wss.on('connection', (ws, req) => {
    let clientRoom = null
    let clientId = null

    console.log('[Signaling] New connection from', req.socket.remoteAddress)

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString())

        switch (message.type) {
          case 'subscribe': {
            const { topics } = message
            if (topics && topics.length > 0) {
              clientRoom = topics[0]
              clientId = Math.random().toString(36).substring(2, 10)

              if (!rooms.has(clientRoom)) {
                rooms.set(clientRoom, new Map())
              }

              rooms.get(clientRoom).set(clientId, ws)

              console.log(
                `[Signaling] Client ${clientId} joined room "${clientRoom}" (${rooms.get(clientRoom).size} clients)`
              )

              ws.send(JSON.stringify({
                type: 'subscribe',
                topics: [clientRoom],
                clientId,
              }))
            }
            break
          }

          case 'unsubscribe': {
            removeClientFromRoom(clientRoom, clientId)
            if (clientRoom) {
              console.log(`[Signaling] Client ${clientId} left room "${clientRoom}"`)
            }
            break
          }

          case 'publish': {
            const { topic, message: payload } = message

            if (topic && rooms.has(topic)) {
              const roomClients = rooms.get(topic)
              const broadcastMessage = JSON.stringify({
                type: 'message',
                topic,
                from: clientId,
                message: payload,
              })

              roomClients.forEach((client, id) => {
                if (id !== clientId && client.readyState === WebSocket.OPEN) {
                  client.send(broadcastMessage)
                }
              })
            }
            break
          }

          case 'ping': {
            ws.send(JSON.stringify({ type: 'pong' }))
            break
          }

          default: {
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
      } catch (error) {
        console.error('[Signaling] Error processing message:', error.message)
      }
    })

    ws.on('close', () => {
      removeClientFromRoom(clientRoom, clientId)
      if (clientRoom) {
        console.log(`[Signaling] Client ${clientId} disconnected from room "${clientRoom}"`)
      }
    })

    ws.on('error', (error) => {
      console.error('[Signaling] WebSocket error:', error.message)
    })
  })
}

app.prepare().then(() => {
  const server = http.createServer((req, res) => {
    handle(req, res)
  })

  const signalingServer = new WebSocket.Server({ noServer: true })
  attachSignalingHandlers(signalingServer)

  server.on('upgrade', (req, socket, head) => {
    const requestUrl = new URL(req.url, `http://${req.headers.host}`)

    if (requestUrl.pathname === '/signaling') {
      signalingServer.handleUpgrade(req, socket, head, (ws) => {
        signalingServer.emit('connection', ws, req)
      })
      return
    }

    socket.destroy()
  })

  server.listen(port, () => {
    console.log(`BoardR running on http://localhost:${port}`)
    console.log(`Signaling available at ws://localhost:${port}/signaling`)
  })
})