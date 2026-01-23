'use client'

import { useEffect, useRef, useState } from 'react'
import io from 'socket.io-client'

/* ================= TYPES ================= */

type MqttMessage = {
  topic: string
  payload: any
  timestamp: string
}

type TabType = 'publish' | 'subscribe' | 'listen'

/* ================= COMPONENT ================= */

export default function MQTTPage() {
  const socketRef = useRef<ReturnType<typeof io> | null>(null)
  const pausedRef = useRef(false) // Track pause state in ref for socket listener

  const [activeTab, setActiveTab] = useState<TabType>('listen')
  const [messages, setMessages] = useState<MqttMessage[]>([])
  const [paused, setPaused] = useState(false)
  const [search, setSearch] = useState('')

  // publish
  const [publishTopic, setPublishTopic] = useState('')
  const [publishData, setPublishData] = useState('{}')

  // subscribe
  const [subscribeTopic, setSubscribeTopic] = useState('')
  const [subscriptions, setSubscriptions] = useState<string[]>([])

  /* ================= SOCKET INIT (ONCE) ================= */

  useEffect(() => {
    console.log('🟡 MQTT page mounted')

    socketRef.current = io('http://localhost:3000', {
      path: '/api/socket',
      transports: ['websocket'],
    })

    socketRef.current.on('connect', () => {
      console.log('🟢 Connected to backend socket', socketRef.current?.id)
    })

    socketRef.current.on('mqtt_message', (data: MqttMessage) => {
      console.log('📥 MQTT RECEIVED IN FRONTEND:', data)
      
      // Only add message if not paused (check ref, not state)
      if (!pausedRef.current) {
        setMessages((prev) => {
          // Limit to last 100 messages to prevent memory issues
          const newMessages = [data, ...prev].slice(0, 100)
          return newMessages
        })
      } else {
        console.log('⏸️ Message received but paused, not adding to display')
      }
    })

    socketRef.current.on('connect_error', (err: Error) => {
      console.error('❌ Socket error:', err.message)
    })

    return () => {
      socketRef.current?.disconnect()
      console.log('🔴 Socket disconnected')
    }
  }, [])

  /* ================= ACTIONS ================= */

  const handlePublish = () => {
    if (!publishTopic.trim()) {
      alert('Topic required')
      return
    }

    try {
      const payload = JSON.parse(publishData)
      socketRef.current?.emit('mqtt_publish', {
        topic: publishTopic,
        payload,
      })
      alert('Message published successfully!')
    } catch {
      alert('Invalid JSON')
    }
  }

  const handleSubscribe = () => {
    if (!subscribeTopic.trim()) {
      alert('Please enter a topic to subscribe')
      return
    }

    if (!subscriptions.includes(subscribeTopic)) {
      socketRef.current?.emit('mqtt_subscribe', { topic: subscribeTopic })
      setSubscriptions((p) => [...p, subscribeTopic])
      alert(`Subscribed to: ${subscribeTopic}`)
      setSubscribeTopic('')
    } else {
      alert('Already subscribed to this topic')
    }
  }

  const handleUnsubscribe = (topic: string) => {
    socketRef.current?.emit('mqtt_unsubscribe', { topic })
    setSubscriptions((p) => p.filter((t) => t !== topic))
  }

  /* ================= HELPERS ================= */

  const filteredMessages = messages.filter((m) =>
    JSON.stringify(m).toLowerCase().includes(search.toLowerCase())
  )

  const formatTimestamp = (ts: string) => {
    const date = new Date(ts)
    return date.toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    })
  }

  /* ================= UI ================= */

  return (
    
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        background: 'white',
        borderRadius: '20px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        overflow: 'hidden',
        animation: 'slideUp 0.5s ease-out'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '30px',
          color: 'white'
        }}>
          <h1 style={{
            margin: 0,
            fontSize: '32px',
            fontWeight: 'bold',
            textShadow: '0 2px 4px rgba(0,0,0,0.2)'
          }}>
            🔌 MQTT Live Console
          </h1>
          <p style={{ margin: '10px 0 0 0', opacity: 0.9 }}>
            Real-time MQTT message monitoring and management
          </p>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          borderBottom: '2px solid #e5e7eb',
          background: '#f9fafb'
        }}>
          {(['publish', 'subscribe', 'listen'] as TabType[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                flex: 1,
                padding: '18px 24px',
                border: 'none',
                background: activeTab === tab ? 'white' : 'transparent',
                color: activeTab === tab ? '#667eea' : '#6b7280',
                fontSize: '16px',
                fontWeight: activeTab === tab ? '600' : '500',
                cursor: 'pointer',
                borderBottom: activeTab === tab ? '3px solid #667eea' : '3px solid transparent',
                transition: 'all 0.3s ease',
                textTransform: 'capitalize'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== tab) {
                  e.currentTarget.style.background = '#f3f4f6'
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== tab) {
                  e.currentTarget.style.background = 'transparent'
                }
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Content */}
        <div style={{ padding: '30px' }}>
          {/* ================= PUBLISH TAB ================= */}
          {activeTab === 'publish' && (
            <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
              <label style={{
                display: 'block',
                marginBottom: '10px',
                color: '#374151',
                fontWeight: '600',
                fontSize: '14px'
              }}>
                Topic to Publish:
              </label>
              <input
                type="text"
                placeholder="Enter MQTT topic (e.g., sensor/temperature)"
                value={publishTopic}
                onChange={(e) => setPublishTopic(e.target.value)}
                style={{
                  width: '100%',
                  padding: '14px 18px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '15px',
                  marginBottom: '20px',
                  transition: 'all 0.3s ease',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
              />

              <label style={{
                display: 'block',
                marginBottom: '10px',
                color: '#374151',
                fontWeight: '600',
                fontSize: '14px'
              }}>
                JSON Data Body:
              </label>
              <textarea
                placeholder='{"key": "value"}'
                value={publishData}
                onChange={(e) => setPublishData(e.target.value)}
                style={{
                  width: '100%',
                  height: '300px',
                  padding: '14px 18px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontFamily: 'monospace',
                  resize: 'vertical',
                  marginBottom: '20px',
                  transition: 'all 0.3s ease',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
              />

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => {
                    setPublishTopic('')
                    setPublishData('{}')
                  }}
                  style={{
                    padding: '12px 28px',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    background: '#9ca3af',
                    color: 'white',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#6b7280'}
                  onMouseLeave={(e) => e.currentTarget.style.background = '#9ca3af'}
                >
                  Clear
                </button>
                <button
                  onClick={handlePublish}
                  style={{
                    padding: '12px 28px',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                    color: 'white',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 12px rgba(8,145,178,0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(8,145,178,0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(8,145,178,0.3)'
                  }}
                >
                  Publish
                </button>
              </div>
            </div>
          )}

          {/* ================= SUBSCRIBE TAB ================= */}
          {activeTab === 'subscribe' && (
            <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
              <label style={{
                display: 'block',
                marginBottom: '10px',
                color: '#374151',
                fontWeight: '600',
                fontSize: '14px'
              }}>
                Topic to Subscribe:
              </label>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
                <input
                  type="text"
                  placeholder="Enter MQTT topic (e.g., sensor/#)"
                  value={subscribeTopic}
                  onChange={(e) => setSubscribeTopic(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSubscribe()}
                  style={{
                    flex: 1,
                    padding: '14px 18px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '15px',
                    transition: 'all 0.3s ease',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                />
                <button
                  onClick={handleSubscribe}
                  style={{
                    padding: '12px 28px',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                    color: 'white',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 12px rgba(8,145,178,0.3)',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(8,145,178,0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(8,145,178,0.3)'
                  }}
                >
                  Subscribe
                </button>
              </div>

              <div style={{
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                minHeight: '400px',
                padding: '20px',
                background: '#f9fafb'
              }}>
                <h3 style={{
                  margin: '0 0 16px 0',
                  color: '#374151',
                  fontSize: '16px',
                  fontWeight: '600'
                }}>
                  Active Subscriptions ({subscriptions.length})
                </h3>
                {subscriptions.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    color: '#9ca3af',
                    padding: '60px 20px',
                    fontSize: '15px'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>📡</div>
                    No active subscriptions
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {subscriptions.map((topic, index) => (
                      <div
                        key={index}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '14px 18px',
                          background: 'white',
                          borderRadius: '8px',
                          border: '1px solid #e5e7eb',
                          animation: 'slideIn 0.3s ease-out'
                        }}
                      >
                        <span style={{
                          fontFamily: 'monospace',
                          fontSize: '14px',
                          color: '#374151',
                          fontWeight: '500'
                        }}>
                          {topic}
                        </span>
                        <button
                          onClick={() => handleUnsubscribe(topic)}
                          style={{
                            padding: '6px 16px',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            background: '#ef4444',
                            color: 'white',
                            transition: 'all 0.2s ease'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#dc2626'}
                          onMouseLeave={(e) => e.currentTarget.style.background = '#ef4444'}
                        >
                          Unsubscribe
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= LISTEN TAB ================= */}
          {activeTab === 'listen' && (
            <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
              <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  placeholder="Search messages..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    padding: '14px 18px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '15px',
                    transition: 'all 0.3s ease',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#667eea'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                />
                <button
                  onClick={() => setMessages([])}
                  style={{
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    background: '#9ca3af',
                    color: 'white',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#6b7280'
                    e.currentTarget.style.transform = 'translateY(-2px)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#9ca3af'
                    e.currentTarget.style.transform = 'translateY(0)'
                  }}
                >
                  Clear Messages
                </button>
                <button
                  onClick={() => {
                    const newPausedState = !paused
                    setPaused(newPausedState)
                    pausedRef.current = newPausedState // Sync ref with state
                    console.log(newPausedState ? '⏸️ Paused' : '▶️ Resumed')
                  }}
                  style={{
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    background: paused 
                      ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                      : 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                    color: 'white',
                    transition: 'all 0.3s ease',
                    boxShadow: '0 4px 12px rgba(8,145,178,0.3)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 6px 16px rgba(8,145,178,0.4)'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(8,145,178,0.3)'
                  }}
                >
                  {paused ? '▶ Resume' : '⏸ Pause'}
                </button>
              </div>

              <div style={{
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                height: '450px',
                overflow: 'auto',
                background: '#1f2937',
                padding: '0',
                position: 'relative'
              }}>
                {filteredMessages.length === 0 ? (
                  <div style={{
                    textAlign: 'center',
                    color: '#9ca3af',
                    padding: '100px 20px',
                    fontSize: '15px'
                  }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
                    {paused ? 'Messages paused' : 'No messages received yet'}
                  </div>
                ) : (
                  filteredMessages.map((msg, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '16px 20px',
                        borderBottom: '1px solid #374151',
                        background: i % 2 === 0 ? '#1f2937' : '#111827',
                        animation: 'messageSlide 0.3s ease-out',
                        transition: 'background 0.2s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#374151'}
                      onMouseLeave={(e) => e.currentTarget.style.background = i % 2 === 0 ? '#1f2937' : '#111827'}
                    >
                      <div style={{
                        fontFamily: 'monospace',
                        fontSize: '13px',
                        color: '#10b981',
                        marginBottom: '4px',
                        fontWeight: '600'
                      }}>
                        Topic: {msg.topic}
                      </div>
                      <div style={{
                        fontFamily: 'monospace',
                        fontSize: '14px',
                        color: '#0fffaf',
                        lineHeight: '1.6',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word'
                      }}>
                        {JSON.stringify(msg.payload, null, 2)}
                      </div>
                      <div style={{
                        marginTop: '8px',
                        fontSize: '11px',
                        color: '#9ca3af',
                        textAlign: 'right'
                      }}>
                        {formatTimestamp(msg.timestamp)}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div style={{
                marginTop: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '13px',
                color: '#6b7280'
              }}>
                <span>Total Messages: {filteredMessages.length}</span>
                {paused && (
                  <span style={{
                    background: '#fef3c7',
                    color: '#92400e',
                    padding: '4px 12px',
                    borderRadius: '6px',
                    fontWeight: '600'
                  }}>
                    ⚠ Paused
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      

      <style jsx>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes messageSlide {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}