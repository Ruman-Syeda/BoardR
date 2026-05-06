const http = require('http')
const { spawn } = require('child_process')
const path = require('path')
const WebSocket = require('ws')

const PORT = 3000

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

    console.log('[Signaling] New WebSocket connection from', req.socket.remoteAddress)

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
                `[Signaling] Client ${clientId} subscribed to room "${clientRoom}" (${rooms.get(clientRoom).size} total)`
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
            if (clientRoom) {
              console.log(`[Signaling] Client ${clientId} unsubscribed from room "${clientRoom}"`)
            }
            removeClientFromRoom(clientRoom, clientId)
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

              let sent = 0
              roomClients.forEach((client, id) => {
                if (id !== clientId && client.readyState === WebSocket.OPEN) {
                  client.send(broadcastMessage)
                  sent++
                }
              })
              console.log(`[Signaling] Broadcast from ${clientId} in room ${topic} (${sent} recipients)`)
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

// Start Next.js dev server in a child process
console.log('[Dev] Starting Next.js dev server on http://localhost:3000...')
const nextCommand = process.platform === 'win32' ? 'next.cmd' : 'next'
const nextBin = path.join(process.cwd(), 'node_modules', '.bin', nextCommand)
const nextDev = spawn(nextBin, ['dev', '--port', '3001'], {
  cwd: process.cwd(),
  shell: process.platform === 'win32',
  stdio: 'inherit',
})

nextDev.on('exit', (code) => {
  console.log('[Dev] Next.js dev server exited with code', code)
  process.exit(code)
})

// Create our HTTP server that proxies to Next.js and handles WebSocket
const server = http.createServer((req, res) => {
  // Proxy to Next.js dev server on port 3001
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: req.url,
    method: req.method,
    headers: req.headers,
  }

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers)
    proxyRes.pipe(res)
  })

  proxyReq.on('error', (error) => {
    console.error('[Proxy] Error:', error.message)
    res.writeHead(502)
    res.end('Bad Gateway')
  })

  req.pipe(proxyReq)
})

const wss = new WebSocket.Server({ noServer: true })
attachSignalingHandlers(wss)

server.on('upgrade', (req, socket, head) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`)

  if (requestUrl.pathname === '/signaling') {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req)
    })
    return
  }

  socket.destroy()
})

server.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════════════════════════════╗`)
  console.log(`║  BoardR Dev Server                                            ║`)
  console.log(`║                                                               ║`)
  console.log(`║  Frontend: http://localhost:${PORT}                               ║`)
  console.log(`║  Signaling: ws://localhost:${PORT}/signaling                   ║`)
  console.log(`║                                                               ║`)
  console.log(`║  Open same room in multiple browsers to test sync             ║`)
  console.log(`╚══════════════════════════════════════════════════════════════╝\n`)
})
