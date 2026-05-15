
"use client"

import { useState, useEffect, useRef, useMemo } from 'react'
import { GlassCard } from '@/components/chat/GlassCard'
import { NeonButton } from '@/components/ui/neon-button'
import { Input } from '@/components/ui/input'
import { 
  MessageSquare, 
  Search, 
  Settings, 
  MoreVertical, 
  Send, 
  ImageIcon, 
  Paperclip, 
  Smile, 
  Mic,
  Video,
  Phone,
  LayoutGrid,
  Hash,
  Users,
  Bell,
  LogOut,
  ChevronDown,
  Loader2,
  ArrowLeft,
  Check,
  CheckCheck
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useFirebase, useUser } from '@/firebase'
import { signOut } from 'firebase/auth'
import { ref, onValue, off, push, set, serverTimestamp, update, query, limitToLast, onDisconnect } from 'firebase/database'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useIsMobile } from '@/hooks/use-mobile'
import { usePresence } from '@/hooks/use-presence'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

export default function Dashboard() {
  const isMobile = useIsMobile()
  const { auth, db } = useFirebase()
  const { user, loading } = useUser()
  const router = useRouter()
  
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [showChatList, setShowChatList] = useState(true)
  const [message, setMessage] = useState('')
  const [currentUserData, setCurrentUserData] = useState<any>(null)
  const [allUsers, setAllUsers] = useState<any[]>([])
  const [chatMetadata, setChatMetadata] = useState<Record<string, any>>({})
  const [messages, setMessages] = useState<any[]>([])
  const [typingStatus, setTypingStatus] = useState<Record<string, boolean>>({})
  const [searchQuery, setSearchQuery] = useState('')
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Presence logic
  usePresence()

  // Authentication guard
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth')
    }
  }, [user, loading, router])

  // Fetch current user details
  useEffect(() => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`)
      const unsubscribe = onValue(userRef, (snapshot) => {
        setCurrentUserData(snapshot.val())
      })
      return () => off(userRef)
    }
  }, [user, db])

  // Fetch all users and their metadata
  useEffect(() => {
    if (!user) return
    const usersRef = ref(db, 'users')
    const unsubscribe = onValue(usersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const userList = Object.values(data).filter((u: any) => u.uid !== user.uid)
        setAllUsers(userList)
      }
    })

    const metaRef = ref(db, `user_chats/${user.uid}`)
    const metaUnsubscribe = onValue(metaRef, (snapshot) => {
      setChatMetadata(snapshot.val() || {})
    })

    return () => {
      off(usersRef)
      off(metaRef)
    }
  }, [user, db])

  // Get Chat ID utility
  const getChatId = (uid1: string, uid2: string) => [uid1, uid2].sort().join('_')

  const activeUser = useMemo(() => {
    return allUsers.find(u => u.uid === activeChatId)
  }, [allUsers, activeChatId])

  // Listen to messages when active chat changes
  useEffect(() => {
    if (!user || !activeChatId) {
      setMessages([])
      return
    }

    const chatId = getChatId(user.uid, activeChatId)
    const messagesRef = query(ref(db, `messages/${chatId}`), limitToLast(50))
    
    // Clear unread count for this chat
    update(ref(db, `user_chats/${user.uid}/${activeChatId}`), { unreadCount: 0 })

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setMessages(Object.values(data))
      } else {
        setMessages([])
      }
    })

    // Listen to typing status of the other user
    const otherTypingRef = ref(db, `typing/${chatId}/${activeChatId}`)
    const typingUnsubscribe = onValue(otherTypingRef, (snapshot) => {
      setTypingStatus(prev => ({ ...prev, [activeChatId]: !!snapshot.val() }))
    })

    return () => {
      off(messagesRef)
      off(otherTypingRef)
    }
  }, [user, activeChatId, db])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleLogout = async () => {
    try {
      await signOut(auth)
      router.push('/auth')
    } catch (error) {
      console.error("Logout failed", error)
    }
  }

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!message.trim() || !user || !activeChatId) return

    const chatId = getChatId(user.uid, activeChatId)
    const newMessageRef = push(ref(db, `messages/${chatId}`))
    const timestamp = serverTimestamp()

    const msgData = {
      messageId: newMessageRef.key,
      senderId: user.uid,
      receiverId: activeChatId,
      text: message,
      timestamp: timestamp,
      seen: false,
      delivered: true
    }

    // Push message
    set(newMessageRef, msgData)

    // Update metadata for both users
    const updates: Record<string, any> = {}
    updates[`user_chats/${user.uid}/${activeChatId}/lastMessage`] = message
    updates[`user_chats/${user.uid}/${activeChatId}/timestamp`] = timestamp
    
    // For receiver, increment unread count if they are not active in this chat
    // Note: A robust system would check the receiver's current activeChatId, but for MVP we just increment
    updates[`user_chats/${activeChatId}/${user.uid}/lastMessage`] = message
    updates[`user_chats/${activeChatId}/${user.uid}/timestamp`] = timestamp
    
    // Logic to increment unread count: we'll use a transaction or simple increment if possible
    // For now, let's just get the current count and increment
    const receiverChatRef = ref(db, `user_chats/${activeChatId}/${user.uid}/unreadCount`)
    onValue(receiverChatRef, (snap) => {
      const currentCount = snap.val() || 0
      updates[`user_chats/${activeChatId}/${user.uid}/unreadCount`] = currentCount + 1
    }, { onlyOnce: true })

    update(ref(db), updates)
    
    setMessage('')
    // Stop typing indicator
    handleTyping(false)
  }

  const handleTyping = (isTyping: boolean) => {
    if (!user || !activeChatId) return
    const chatId = getChatId(user.uid, activeChatId)
    set(ref(db, `typing/${chatId}/${user.uid}`), isTyping)
    
    if (isTyping) {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = setTimeout(() => {
        set(ref(db, `typing/${chatId}/${user.uid}`), false)
      }, 3000)
    }
  }

  const sortedUsers = useMemo(() => {
    return [...allUsers].sort((a, b) => {
      const timeA = chatMetadata[a.uid]?.timestamp || 0
      const timeB = chatMetadata[b.uid]?.timestamp || 0
      return (timeB as number) - (timeA as number)
    }).filter(u => 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      u.username.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [allUsers, chatMetadata, searchQuery])

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    )
  }

  if (!user) return null

  const isUserOnline = currentUserData?.onlineStatus === 'online'

  return (
    <div className="h-screen bg-background flex p-2 md:p-4 gap-2 md:gap-4 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[200px] md:w-[400px] h-[200px] md:h-[400px] bg-primary/5 rounded-full blur-[60px] md:blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[200px] md:w-[400px] h-[200px] md:h-[400px] bg-accent/5 rounded-full blur-[60px] md:blur-[100px] pointer-events-none" />

      {/* Main Sidebar - Icon Nav */}
      <aside className="hidden sm:flex w-20 glass rounded-3xl flex-col items-center py-8 gap-10 relative z-20 border-white/5">
        <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center neon-glow-purple border border-primary/50 group cursor-pointer transition-transform hover:scale-110">
          <MessageSquare className="w-6 h-6 text-white" />
        </div>
        <nav className="flex flex-col items-center gap-6 flex-1">
          <div className="p-3 rounded-2xl bg-white/10 text-white cursor-pointer hover:bg-white/20 transition-all group">
            <LayoutGrid className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </div>
          <div className="p-3 rounded-2xl bg-transparent text-white/40 cursor-pointer hover:bg-white/5 transition-all group">
            <Users className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </div>
          <div className="p-3 rounded-2xl bg-transparent text-white/40 cursor-pointer hover:bg-white/5 transition-all group">
            <Hash className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </div>
          <div className="p-3 rounded-2xl bg-transparent text-white/40 cursor-pointer hover:bg-white/5 transition-all group">
            <Bell className="w-6 h-6 group-hover:scale-110 transition-transform" />
          </div>
        </nav>
        <div className="flex flex-col items-center gap-6">
          <div className="p-3 rounded-2xl bg-transparent text-white/40 cursor-pointer hover:bg-white/5 transition-all">
            <Settings className="w-6 h-6" />
          </div>
          <button onClick={handleLogout} className="p-3 rounded-2xl bg-transparent text-destructive/40 cursor-pointer hover:bg-destructive/10 hover:text-destructive transition-all">
            <LogOut className="w-6 h-6" />
          </button>
        </div>
      </aside>

      {/* Chat List Sidebar */}
      <aside className={cn("w-full md:w-[380px] flex flex-col gap-4 relative z-10 transition-all duration-300", isMobile && !showChatList && "hidden")}>
        <GlassCard className="h-full flex flex-col p-0 border-white/5">
          <div className="p-4 md:p-6 border-b border-white/5">
            <div className="flex items-center justify-between mb-4 md:mb-6">
              <div className="flex items-center gap-3">
                <div className="sm:hidden w-8 h-8 rounded-lg bg-primary flex items-center justify-center border border-primary/50">
                  <MessageSquare className="w-4 h-4 text-white" />
                </div>
                <h2 className="text-lg md:text-xl font-headline font-bold text-white uppercase tracking-wider">Aether Feeds</h2>
              </div>
              <div className="flex items-center gap-1">
                <div className="p-2 rounded-lg hover:bg-white/5 cursor-pointer text-white/40">
                  <MoreVertical className="w-5 h-5" />
                </div>
              </div>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <Input 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Scan Node IDs..." 
                className="bg-white/5 border-transparent pl-10 h-10 md:h-11 text-sm rounded-xl text-white focus:bg-white/10 transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 md:px-4 py-4 space-y-1 md:space-y-2">
            {sortedUsers.map((u) => {
              const meta = chatMetadata[u.uid] || {}
              const isTyping = typingStatus[u.uid]
              const isSelected = activeChatId === u.uid
              
              return (
                <div 
                  key={u.uid}
                  onClick={() => {
                    setActiveChatId(u.uid)
                    if (isMobile) setShowChatList(false)
                  }}
                  className={cn(
                    "group flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden",
                    isSelected ? "bg-primary/20 border border-primary/20" : "hover:bg-white/5 border border-transparent"
                  )}
                >
                  {isSelected && !isMobile && <div className="absolute left-0 top-0 w-1 h-full bg-primary" />}
                  <div className="relative flex-shrink-0">
                    <Avatar className="w-10 h-10 md:w-12 md:h-12 border-2 border-white/5 group-hover:border-primary/50 transition-colors">
                      <AvatarImage src={u.profilePhoto || `https://picsum.photos/seed/${u.uid}/200`} />
                      <AvatarFallback>{u.name[0]}</AvatarFallback>
                    </Avatar>
                    <div className={cn(
                      "absolute bottom-0 right-0 w-2.5 h-2.5 md:w-3 md:h-3 rounded-full border-2 border-card",
                      u.onlineStatus === 'online' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-white/20"
                    )} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5 md:mb-1">
                      <span className="font-headline font-bold text-white text-sm truncate">{u.username}</span>
                      <span className="text-[9px] text-white/30 uppercase tracking-tighter">
                        {meta.timestamp ? format(new Date(meta.timestamp), 'HH:mm') : ''}
                      </span>
                    </div>
                    <p className={cn(
                      "text-[11px] md:text-xs truncate leading-relaxed",
                      isTyping ? "text-primary italic animate-pulse" : "text-white/40"
                    )}>
                      {isTyping ? "Uploading data..." : (meta.lastMessage || u.bio || "No transmission")}
                    </p>
                  </div>
                  {meta.unreadCount > 0 && (
                    <Badge className="bg-primary text-white text-[10px] font-bold h-4 md:h-5 min-w-[16px] md:min-w-[20px] flex items-center justify-center rounded-full p-0 border-none shadow-lg neon-glow-purple animate-bounce">
                      {meta.unreadCount}
                    </Badge>
                  )}
                </div>
              )
            })}
          </div>

          <div className="p-3 md:p-4 border-t border-white/5">
             <div className="glass bg-white/[0.02] p-3 md:p-4 rounded-2xl flex items-center gap-3 md:gap-4 group relative overflow-hidden">
                <div className="relative flex-shrink-0">
                  <Avatar className="w-8 h-8 md:w-10 md:h-10 border border-white/10 group-hover:border-primary/50 transition-all">
                    <AvatarImage src={currentUserData?.profilePhoto || `https://picsum.photos/seed/${user.uid}/200`} />
                    <AvatarFallback>{currentUserData?.name?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  {isUserOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#050608] animate-status-pulse shadow-[0_0_10px_rgba(34,197,94,1)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] md:text-xs font-bold text-white truncate">{currentUserData?.username || 'Cipher_Node'}</p>
                  <p className={cn(
                    "text-[9px] md:text-[10px] uppercase tracking-widest font-bold flex items-center gap-1.5",
                    isUserOnline ? "text-green-500" : "text-white/20"
                  )}>
                    <span className={cn("w-1.5 h-1.5 rounded-full", isUserOnline ? "bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-white/20")} /> 
                    {isUserOnline ? 'Active Uplink' : 'Dormant'}
                  </p>
                </div>
                <Settings className="w-4 h-4 text-white/30 hover:text-white cursor-pointer transition-colors" />
             </div>
          </div>
        </GlassCard>
      </aside>

      {/* Main Chat Area */}
      <main className={cn("flex-1 flex flex-col gap-4 relative z-10 transition-all duration-300", isMobile && showChatList && "hidden")}>
        <GlassCard className="flex-1 flex flex-col p-0 border-white/5 overflow-hidden">
          {activeUser ? (
            <>
              {/* Chat Header */}
              <div className="p-4 md:p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
                <div className="flex items-center gap-3 md:gap-4">
                  {isMobile && (
                    <button onClick={() => setShowChatList(true)} className="p-2 -ml-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5">
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  )}
                  <div className="relative">
                    <Avatar className="w-10 h-10 md:w-12 md:h-12 border-2 border-primary/20">
                      <AvatarImage src={activeUser.profilePhoto || `https://picsum.photos/seed/${activeUser.uid}/200`} />
                      <AvatarFallback>{activeUser.name[0]}</AvatarFallback>
                    </Avatar>
                    {activeUser.onlineStatus === 'online' && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#050608] shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base md:text-lg font-headline font-bold text-white leading-none truncate">{activeUser.username}</h3>
                      <Badge variant="outline" className="hidden sm:flex text-[9px] uppercase tracking-[0.2em] h-5 border-white/10 text-white/40">
                        {activeUser.onlineStatus === 'online' ? 'Live' : 'Secure'}
                      </Badge>
                    </div>
                    <p className="text-[10px] md:text-xs text-white/40 mt-1 flex items-center gap-1.5">
                      {typingStatus[activeUser.uid] ? (
                        <span className="text-primary animate-pulse font-bold">Uploading transmission...</span>
                      ) : (
                        <>
                          <span className={cn("w-1.5 h-1.5 rounded-full", activeUser.onlineStatus === 'online' ? 'bg-green-500' : 'bg-white/20')} />
                          {activeUser.onlineStatus === 'online' ? 'Uplink Established' : `Last seen ${activeUser.lastSeen ? format(new Date(activeUser.lastSeen), 'HH:mm') : 'recently'}`}
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 md:gap-2">
                  <button className="p-2 md:p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 transition-all border border-white/5">
                    <Phone className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                  <button className="p-2 md:p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 transition-all border border-white/5">
                    <Video className="w-4 h-4 md:w-5 md:h-5" />
                  </button>
                  <button className="hidden sm:flex p-2.5 rounded-xl bg-primary/20 hover:bg-primary/30 text-primary transition-all border border-primary/20">
                    <Users className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-4 md:space-y-6 bg-gradient-to-b from-transparent to-white/[0.02]">
                <div className="flex justify-center mb-8">
                  <span className="text-[9px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold text-white/20 bg-white/5 px-3 md:px-4 py-1.5 rounded-full border border-white/5">Protocol Synchronized</span>
                </div>

                {messages.map((msg, i) => {
                  const isMe = msg.senderId === user.uid
                  return (
                    <div key={msg.messageId || i} className={cn("flex gap-3 md:gap-4 max-w-[85%] sm:max-w-[70%]", isMe ? "flex-row-reverse ml-auto" : "")}>
                      {!isMe && (
                        <Avatar className="hidden sm:block w-8 h-8 border border-white/5 mt-auto">
                          <AvatarImage src={activeUser.profilePhoto || `https://picsum.photos/seed/${activeUser.uid}/200`} />
                        </Avatar>
                      )}
                      <div className={cn("space-y-1 md:space-y-2 flex flex-col", isMe ? "items-end" : "items-start")}>
                        <div className={cn(
                          "p-3 md:p-4 text-xs md:text-sm leading-relaxed shadow-xl backdrop-blur-md rounded-2xl",
                          isMe 
                          ? "bg-primary/20 border border-primary/20 text-white/90 rounded-br-none neon-glow-purple/10" 
                          : "bg-white/5 border border-white/5 text-white/80 rounded-bl-none"
                        )}>
                          {msg.text}
                        </div>
                        <div className="flex items-center gap-1.5 px-1">
                          <span className="text-[8px] md:text-[9px] text-white/20 font-bold uppercase tracking-tighter">
                            {msg.timestamp ? format(new Date(msg.timestamp), 'HH:mm') : 'Sending...'}
                          </span>
                          {isMe && (
                            <div className="text-primary/40">
                              {msg.seen ? <CheckCheck className="w-3 h-3" /> : <Check className="w-3 h-3" />}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="p-4 md:p-6 border-t border-white/5 bg-white/[0.01]">
                <div className="glass bg-white/[0.03] p-1 md:p-1.5 rounded-[1.5rem] md:rounded-[2rem] border-white/5 flex items-center gap-1 md:gap-2 focus-within:border-primary/30 focus-within:bg-white/[0.05] transition-all group">
                  <div className="flex items-center gap-0.5 md:gap-1 pl-1 md:pl-3">
                    <button type="button" className="hidden xs:flex p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                    <button type="button" className="p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <ImageIcon className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                  </div>
                  <Input 
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value)
                      handleTyping(true)
                    }}
                    onBlur={() => handleTyping(false)}
                    placeholder="Transmission..."
                    className="bg-transparent border-none text-white placeholder:text-white/20 h-10 md:h-12 text-sm focus-visible:ring-0 px-1 md:px-2"
                  />
                  <div className="flex items-center gap-0.5 md:gap-1 pr-1">
                    <button type="button" className="hidden xs:flex p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Smile className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                    <button type="button" className="hidden sm:flex p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Mic className="w-5 h-5" />
                    </button>
                    <NeonButton type="submit" disabled={!message.trim()} className="h-9 w-9 md:h-11 md:w-11 rounded-full p-0 flex items-center justify-center neon-glow-purple ml-0.5 md:ml-1">
                      <Send className="w-4 h-4 md:w-5 md:h-5 rotate-45 -translate-y-0.5" />
                    </NeonButton>
                  </div>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center border border-primary/20 mb-6 animate-float">
                <MessageSquare className="w-12 h-12 text-primary" />
              </div>
              <h3 className="text-2xl font-headline font-bold text-white mb-2">Initialize Connection</h3>
              <p className="text-white/40 max-w-xs text-sm">Select a secure node from the network to start an encrypted transmission session.</p>
            </div>
          )}
        </GlassCard>
      </main>

      {/* Profile Detail Sidebar (Hidden on tablets/mobile) */}
      <aside className="w-80 hidden lg:flex flex-col gap-4 relative z-10">
        <GlassCard className="h-full border-white/5 overflow-y-auto p-0">
           {activeUser ? (
             <>
              <div className="relative h-48">
                <Image src={activeUser.profilePhoto || `https://picsum.photos/seed/${activeUser.uid}/600/400`} alt="Profile cover" fill className="object-cover opacity-40 grayscale" />
                <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
                <div className="absolute bottom-4 left-6 flex items-end gap-4">
                  <Avatar className="w-20 h-20 border-4 border-card ring-2 ring-white/5">
                    <AvatarImage src={activeUser.profilePhoto || `https://picsum.photos/seed/${activeUser.uid}/200`} />
                  </Avatar>
                </div>
              </div>
              <div className="px-6 py-6 border-b border-white/5">
                <h3 className="text-2xl font-headline font-bold text-white mb-1">{activeUser.name}</h3>
                <p className="text-xs text-white/40 mb-4 italic">"Walking through digital shadows."</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass bg-white/[0.02] p-3 rounded-xl border-white/5">
                    <p className="text-[10px] text-white/20 font-bold uppercase mb-1">Node Rank</p>
                    <p className="text-sm font-headline font-bold text-primary">Operative</p>
                  </div>
                  <div className="glass bg-white/[0.02] p-3 rounded-xl border-white/5">
                    <p className="text-[10px] text-white/20 font-bold uppercase mb-1">Status</p>
                    <p className={cn("text-sm font-headline font-bold uppercase", activeUser.onlineStatus === 'online' ? "text-green-500" : "text-white/20")}>
                      {activeUser.onlineStatus || 'Offline'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h4 className="text-xs font-bold text-white/60 uppercase tracking-widest">Aether Modules</h4>
                  <ChevronDown className="w-4 h-4 text-white/20" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="aspect-square relative rounded-xl overflow-hidden glass border-white/5 hover:scale-105 transition-transform cursor-pointer group">
                      <Image src={`https://picsum.photos/seed/img${i}/200`} alt="Shared image" fill className="object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                    </div>
                  ))}
                </div>
              </div>
             </>
           ) : (
             <div className="p-6 text-center mt-10">
                <p className="text-white/20 text-xs uppercase tracking-widest font-bold">Node Intelligence</p>
                <p className="text-white/10 text-[10px] mt-4">Waiting for data link...</p>
             </div>
           )}
        </GlassCard>
      </aside>
    </div>
  )
}
