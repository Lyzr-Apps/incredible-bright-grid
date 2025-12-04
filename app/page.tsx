'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, Plus, Menu, Search, Trash2, Copy } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
}

export default function HomePage() {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: '1',
      title: 'Getting Started',
      messages: [
        {
          id: 'm1',
          role: 'assistant',
          content: 'Hello! I\'m your Knowledge Assistant. Ask me anything - from explaining complex topics to brainstorming ideas. How can I help you today?',
          timestamp: new Date(Date.now() - 3600000)
        }
      ],
      createdAt: new Date(Date.now() - 3600000)
    },
    {
      id: '2',
      title: 'Web Development Tips',
      messages: [
        {
          id: 'm2',
          role: 'user',
          content: 'What are best practices for responsive design?',
          timestamp: new Date(Date.now() - 7200000)
        },
        {
          id: 'm3',
          role: 'assistant',
          content: 'Responsive design is achieved through: 1) Mobile-first approach - design for mobile then enhance, 2) Flexible grids - use percentages instead of fixed widths, 3) Media queries - adapt layout at breakpoints, 4) Flexible images - use max-width: 100%, 5) Testing - verify across devices.',
          timestamp: new Date(Date.now() - 7180000)
        }
      ],
      createdAt: new Date(Date.now() - 7200000)
    }
  ])

  const [currentConversationId, setCurrentConversationId] = useState<string>('1')
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSummary, setShowSummary] = useState(false)
  const [conversationSummary, setConversationSummary] = useState('')
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const currentConversation = conversations.find(c => c.id === currentConversationId)

  const scrollToBottom = () => {
    setTimeout(() => {
      const scrollViewport = scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollViewport) {
        scrollViewport.scrollTop = scrollViewport.scrollHeight
      }
    }, 0)
  }

  useEffect(() => {
    scrollToBottom()
  }, [currentConversation?.messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    }

    setConversations(conversations.map(conv => {
      if (conv.id === currentConversationId) {
        return { ...conv, messages: [...conv.messages, userMessage] }
      }
      return conv
    }))

    setInputValue('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: '693209231f3e985c1e35a956',
          session_id: currentConversationId
        })
      })

      const data = await response.json()

      const assistantContent = data.response?.result
        ?? data.response?.response
        ?? (typeof data.response === 'string' ? data.response : null)
        ?? (data.response?.success === false ? data.raw_response : null)
        ?? data.raw_response
        ?? 'I apologize, but I encountered an issue processing your request. Please try again.'

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: assistantContent,
        timestamp: new Date()
      }

      setConversations(conversations.map(conv => {
        if (conv.id === currentConversationId) {
          return { ...conv, messages: [...conv.messages, assistantMessage] }
        }
        return conv
      }))
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      }
      setConversations(conversations.map(conv => {
        if (conv.id === currentConversationId) {
          return { ...conv, messages: [...conv.messages, errorMessage] }
        }
        return conv
      }))
    } finally {
      setIsLoading(false)
      scrollToBottom()
    }
  }

  const handleNewChat = () => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: 'New Conversation',
      messages: [
        {
          id: 'welcome-' + Date.now(),
          role: 'assistant',
          content: 'Hello! I\'m your Knowledge Assistant. What would you like to know?',
          timestamp: new Date()
        }
      ],
      createdAt: new Date()
    }
    setConversations([newConversation, ...conversations])
    setCurrentConversationId(newConversation.id)
    setShowSummary(false)
  }

  const handleDeleteConversation = (conversationId: string) => {
    const updatedConversations = conversations.filter(c => c.id !== conversationId)
    setConversations(updatedConversations)
    if (conversationId === currentConversationId && updatedConversations.length > 0) {
      setCurrentConversationId(updatedConversations[0].id)
    } else if (updatedConversations.length === 0) {
      handleNewChat()
    }
  }

  const handleSummarizeConversation = async () => {
    if (!currentConversation || currentConversation.messages.length === 0) return

    setIsLoading(true)
    try {
      const messagesText = currentConversation.messages
        .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
        .join('\n')

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Please provide a concise summary of this conversation:\n\n${messagesText}`,
          agent_id: '693209828691a38cc48c02b7',
          session_id: currentConversationId
        })
      })

      const data = await response.json()

      const summary = data.response?.result
        ?? data.response?.summary
        ?? (typeof data.response === 'string' ? data.response : null)
        ?? data.raw_response
        ?? 'Unable to generate summary'

      setConversationSummary(summary)
      setShowSummary(true)
    } catch (error) {
      console.error('Error summarizing conversation:', error)
      setConversationSummary('Error generating summary. Please try again.')
      setShowSummary(true)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conv.messages.some(m => m.content.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 bg-white border-r border-gray-200 flex flex-col overflow-hidden`}>
        <div className="p-4 border-b border-gray-200 space-y-3">
          <Button
            onClick={handleNewChat}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Chat
          </Button>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="pl-10 bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500 h-9"
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-3 space-y-2">
            {filteredConversations.length > 0 ? (
              filteredConversations.map(conv => (
                <div
                  key={conv.id}
                  className={`p-3 rounded-lg transition-colors group ${
                    currentConversationId === conv.id
                      ? 'bg-blue-50 border border-blue-200'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  <button
                    onClick={() => setCurrentConversationId(conv.id)}
                    className="w-full text-left"
                  >
                    <div className="font-medium text-sm text-gray-900 truncate">
                      {conv.title}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {formatDate(conv.createdAt)}
                    </div>
                  </button>
                  <button
                    onClick={() => handleDeleteConversation(conv.id)}
                    className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p className="text-sm">No conversations found</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
            >
              <Menu className="w-5 h-5 text-gray-700" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Knowledge Assistant</h1>
          </div>
          <Button
            onClick={handleSummarizeConversation}
            disabled={isLoading || !currentConversation || currentConversation.messages.length <= 1}
            variant="outline"
            size="sm"
            className="text-gray-700 border-gray-300"
          >
            Summarize
          </Button>
        </div>

        {/* Summary Panel */}
        {showSummary && (
          <div className="bg-blue-50 border-b border-blue-200 px-6 py-4">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 mb-2">Conversation Summary</h3>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{conversationSummary}</p>
                </div>
                <button
                  onClick={() => setShowSummary(false)}
                  className="text-gray-500 hover:text-gray-700 flex-shrink-0"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Messages Area */}
        <ScrollArea className="flex-1" ref={scrollAreaRef}>
          <div className="p-6 space-y-4 max-w-4xl mx-auto w-full">
            {currentConversation?.messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-2xl px-4 py-3 rounded-lg ${
                    message.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none'
                      : 'bg-gray-100 text-gray-900 rounded-bl-none'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.content}</p>
                  <span className={`text-xs mt-2 block ${
                    message.role === 'user' ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {formatTime(message.timestamp)}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-900 px-4 py-3 rounded-lg rounded-bl-none">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="bg-white border-t border-gray-200 p-6">
          <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your message..."
                disabled={isLoading}
                className="flex-1 bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500"
              />
              <Button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="bg-blue-600 hover:bg-blue-700 text-white disabled:bg-gray-400"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
