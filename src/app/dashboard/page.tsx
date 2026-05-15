
"use client"

import { useState, useEffect } from 'react'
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
  ArrowLeft
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useFirebase, useUser } from '@/firebase'
import { signOut } from 'firebase/auth'
import { ref, onValue, off } from 'firebase/database'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useIsMobile } from '@/hooks/use-mobile'
import { usePresence } from '@/hooks/use-presence'

const CHATS = [
  { id: 1, name: 'Cipher Ghost', status: 'online', lastMsg: 'The uplink is stable.', time: '2m', unread: 3, type: 'direct' },
  { id: 2, name: 'Techno-Guild', status: 'online', lastMsg: 'New protocol update available.', time: '12m', unread: 0, type: 'group' },
  { id: 3, name: 'Nova Prime', status: 'offline', lastMsg: 'Catch you in the void.', time: '1h', unread: 0, type: 'direct' },
  { id: 4, name: 'Dev-Central', status: 'online', lastMsg: 'Merger request #4092 approved.', time: '4h', unread: 0, type: 'group' },
  { id: 5, name: 'Glitch Runner', status: 'away', lastMsg: 'Need more neon juice.', time: '8h', unread: 1, type: 'direct' },
]

export default function Dashboard() {
  const isMobile = useIsMobile()
  const [activeChat, setActiveChat] = useState(CHATS[0])
  const [showChatList, setShowChatList] = useState(true)
  const [message, setMessage] = useState('')
  const [userData, setUserData] = useState<any>(null)
  
  const { auth, db } = useFirebase()
  const { user, loading } = useUser()
  const router = useRouter()

  // Initialize Realtime Presence Tracking
  usePresence()

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth')
    }
  }, [user, loading, router])

  useEffect(() => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`)
      const unsubscribe = onValue(userRef, (snapshot) => {
        setUserData(snapshot.val())
      })
      return () => off(userRef)
    }
  }, [user, db])

  const handleLogout = async () => {
    try {
      await signOut(auth)
      router.push('/auth')
    } catch (error) {
      console.error("Logout failed", error)
    }
  }

  const selectChat = (chat: any) => {
    setActiveChat(chat)
    if (isMobile) {
      setShowChatList(false)
    }
  }

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    )
  }

  if (!user) return null

  const isUserOnline = userData?.onlineStatus === 'online'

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
          <button 
            onClick={handleLogout}
            className="p-3 rounded-2xl bg-transparent text-destructive/40 cursor-pointer hover:bg-destructive/10 hover:text-destructive transition-all"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>
      </aside>

      {/* Chat List Sidebar */}
      <aside className={`w-full md:w-[380px] flex flex-col gap-4 relative z-10 transition-all duration-300 ${isMobile && !showChatList ? 'hidden' : 'flex'}`}>
        <GlassCard className="h-full flex flex-col p-0 border-white/5">
          <div className="p-4 md:p-6 border-b border-white/5">
            <div className="flex items-center justify-between mb-4 md:mb-6">
              <div className="flex items-center gap-3">
                <div className="sm:hidden w-8 h-8 rounded-lg bg-primary flex items-center justify-center border border-primary/50">
                  <MessageSquare className="w-4 h-4 text-white" />
                </div>
                <h2 className="text-lg md:text-xl font-headline font-bold text-white">Encrypted Feeds</h2>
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
                placeholder="Search nodes..." 
                className="bg-white/5 border-transparent pl-10 h-10 md:h-11 text-sm rounded-xl text-white"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 md:px-4 py-4 space-y-1 md:space-y-2">
            {CHATS.map((chat) => (
              <div 
                key={chat.id}
                onClick={() => selectChat(chat)}
                className={`group flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden ${
                  activeChat.id === chat.id 
                  ? 'bg-primary/20 border border-primary/20' 
                  : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                {activeChat.id === chat.id && !isMobile && (
                   <div className="absolute left-0 top-0 w-1 h-full bg-primary" />
                )}
                <div className="relative flex-shrink-0">
                  <Avatar className="w-10 h-10 md:w-12 md:h-12 border-2 border-white/5 group-hover:border-primary/50 transition-colors">
                    <AvatarImage src={`https://picsum.photos/seed/${chat.id}/200`} />
                    <AvatarFallback>{chat.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 md:w-3 md:h-3 rounded-full border-2 border-card ${
                    chat.status === 'online' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : chat.status === 'away' ? 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)]' : 'bg-white/20'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5 md:mb-1">
                    <span className="font-headline font-bold text-white text-sm truncate">{chat.name}</span>
                    <span className="text-[10px] text-white/30 uppercase tracking-tighter">{chat.time}</span>
                  </div>
                  <p className="text-[11px] md:text-xs text-white/40 truncate leading-relaxed">
                    {chat.lastMsg}
                  </p>
                </div>
                {chat.unread > 0 && (
                  <Badge className="bg-primary text-white text-[10px] font-bold h-4 md:h-5 min-w-[16px] md:min-w-[20px] flex items-center justify-center rounded-full p-0 border-none shadow-lg neon-glow-purple">
                    {chat.unread}
                  </Badge>
                )}
              </div>
            ))}
          </div>

          <div className="p-3 md:p-4 border-t border-white/5">
             <div className="glass bg-white/[0.02] p-3 md:p-4 rounded-2xl flex items-center gap-3 md:gap-4 group relative overflow-hidden">
                <div className="relative flex-shrink-0">
                  <Avatar className="w-8 h-8 md:w-10 md:h-10 border border-white/10 group-hover:border-primary/50 transition-all">
                    <AvatarImage src={userData?.profilePhoto || "https://picsum.photos/seed/user1/200"} />
                    <AvatarFallback>{userData?.name?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  {isUserOnline && (
                    <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#050608] animate-status-pulse shadow-[0_0_10px_rgba(34,197,94,1)]" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] md:text-xs font-bold text-white truncate">{userData?.username || 'Cipher_User'}</p>
                  <p className={`text-[9px] md:text-[10px] uppercase tracking-widest font-bold flex items-center gap-1.5 ${isUserOnline ? 'text-green-500' : 'text-white/20'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${isUserOnline ? 'bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-white/20'}`} /> 
                    {isUserOnline ? 'Active Uplink' : 'Dormant Node'}
                  </p>
                </div>
                <button onClick={handleLogout} className="sm:hidden p-1.5 text-destructive/60 hover:text-destructive">
                  <LogOut className="w-4 h-4" />
                </button>
                <Settings className="hidden sm:block w-4 h-4 text-white/30 hover:text-white cursor-pointer transition-colors" />
             </div>
          </div>
        </GlassCard>
      </aside>

      {/* Main Chat Area */}
      <main className={`flex-1 flex flex-col gap-4 relative z-10 transition-all duration-300 ${isMobile && showChatList ? 'hidden' : 'flex'}`}>
        <GlassCard className="flex-1 flex flex-col p-0 border-white/5 overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 md:p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
            <div className="flex items-center gap-3 md:gap-4">
              {isMobile && (
                <button 
                  onClick={() => setShowChatList(true)}
                  className="p-2 -ml-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <div className="relative">
                <Avatar className="w-10 h-10 md:w-12 md:h-12 border-2 border-primary/20">
                  <AvatarImage src={`https://picsum.photos/seed/${activeChat.id}/200`} />
                  <AvatarFallback>{activeChat.name[0]}</AvatarFallback>
                </Avatar>
                {activeChat.status === 'online' && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#050608] shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                   <h3 className="text-base md:text-lg font-headline font-bold text-white leading-none truncate">{activeChat.name}</h3>
                   <Badge variant="outline" className="hidden sm:flex text-[9px] uppercase tracking-[0.2em] h-5 border-white/10 text-white/40">
                     {activeChat.type === 'group' ? 'Public' : 'Direct'}
                   </Badge>
                </div>
                <p className="text-[10px] md:text-xs text-white/40 mt-1 flex items-center gap-1.5">
                   <span className={`w-1.5 h-1.5 rounded-full ${activeChat.status === 'online' ? 'bg-green-500' : 'bg-white/20'}`} />
                   {activeChat.status === 'online' ? 'Uplink Established' : `Last seen ${activeChat.time} ago`}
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
          <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8 bg-gradient-to-b from-transparent to-white/[0.02]">
            <div className="flex justify-center">
               <span className="text-[9px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold text-white/20 bg-white/5 px-3 md:px-4 py-1.5 rounded-full border border-white/5">Protocol Synchronized: Nov 24, 2026</span>
            </div>

            <div className="flex gap-3 md:gap-4 max-w-[85%] sm:max-w-[70%]">
              <Avatar className="hidden sm:block w-8 h-8 border border-white/5 mt-auto">
                <AvatarImage src={`https://picsum.photos/seed/${activeChat.id}/200`} />
              </Avatar>
              <div className="space-y-1 md:space-y-2">
                 <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-none p-3 md:p-4 text-xs md:text-sm text-white/80 leading-relaxed shadow-xl backdrop-blur-md">
                   Greetings, operative. The encrypted packet has been successfully relayed through the orbital network.
                 </div>
                 <span className="text-[9px] md:text-[10px] text-white/20 font-bold pl-1 uppercase tracking-tighter">09:42 AM · SENT FROM ORBIT-NODE-4</span>
              </div>
            </div>

            <div className="flex flex-row-reverse gap-3 md:gap-4 max-w-[85%] sm:max-w-[70%] ml-auto">
              <Avatar className="hidden sm:block w-8 h-8 border border-primary/20 mt-auto">
                <AvatarImage src={userData?.profilePhoto || "https://picsum.photos/seed/user1/200"} />
              </Avatar>
              <div className="space-y-1 md:space-y-2 flex flex-col items-end">
                 <div className="bg-primary/20 border border-primary/20 rounded-2xl rounded-br-none p-3 md:p-4 text-xs md:text-sm text-white/90 leading-relaxed shadow-xl backdrop-blur-md neon-glow-purple/20">
                   Understood. Proceeding with phase 2 initialization. Any interference detected in the aether?
                 </div>
                 <span className="text-[9px] md:text-[10px] text-primary/40 font-bold pr-1 uppercase tracking-tighter">09:44 AM · DELIVERED</span>
              </div>
            </div>
          </div>

          {/* Message Input */}
          <div className="p-4 md:p-6 border-t border-white/5 bg-white/[0.01]">
             <div className="glass bg-white/[0.03] p-1 md:p-1.5 rounded-[1.5rem] md:rounded-[2rem] border-white/5 flex items-center gap-1 md:gap-2 focus-within:border-primary/30 focus-within:bg-white/[0.05] transition-all group">
                <div className="flex items-center gap-0.5 md:gap-1 pl-1 md:pl-3">
                   <button className="hidden xs:flex p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
                   </button>
                   <button className="p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <ImageIcon className="w-4 h-4 md:w-5 md:h-5" />
                   </button>
                </div>
                
                <Input 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Transmission..."
                  className="bg-transparent border-none text-white placeholder:text-white/20 h-10 md:h-12 text-sm focus-visible:ring-0 px-1 md:px-2"
                />

                <div className="flex items-center gap-0.5 md:gap-1 pr-1">
                   <button className="hidden xs:flex p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Smile className="w-4 h-4 md:w-5 md:h-5" />
                   </button>
                   <button className="hidden sm:flex p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Mic className="w-5 h-5" />
                   </button>
                   <NeonButton className="h-9 w-9 md:h-11 md:w-11 rounded-full p-0 flex items-center justify-center neon-glow-purple ml-0.5 md:ml-1">
                      <Send className="w-4 h-4 md:w-5 md:h-5 rotate-45 -translate-y-0.5" />
                   </NeonButton>
                </div>
             </div>
          </div>
        </GlassCard>
      </main>

      {/* Profile Detail Sidebar (Hidden on tablets/mobile) */}
      <aside className="w-80 hidden lg:flex flex-col gap-4 relative z-10">
        <GlassCard className="h-full border-white/5 overflow-y-auto p-0">
           <div className="relative h-48">
              <Image 
                src="https://picsum.photos/seed/cyberprofile/600/400" 
                alt="Profile cover" 
                fill 
                className="object-cover opacity-40 grayscale"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
              <div className="absolute bottom-4 left-6 flex items-end gap-4">
                 <Avatar className="w-20 h-20 border-4 border-card ring-2 ring-white/5">
                    <AvatarImage src={`https://picsum.photos/seed/${activeChat.id}/200`} />
                 </Avatar>
              </div>
           </div>

           <div className="px-6 py-6 border-b border-white/5">
              <h3 className="text-2xl font-headline font-bold text-white mb-1">{activeChat.name}</h3>
              <p className="text-xs text-white/40 mb-4 italic">"Walking through digital shadows."</p>
              
              <div className="grid grid-cols-2 gap-4">
                 <div className="glass bg-white/[0.02] p-3 rounded-xl border-white/5">
                    <p className="text-[10px] text-white/20 font-bold uppercase mb-1">Reputation</p>
                    <p className="text-sm font-headline font-bold text-primary">Elite Class</p>
                 </div>
                 <div className="glass bg-white/[0.02] p-3 rounded-xl border-white/5">
                    <p className="text-[10px] text-white/20 font-bold uppercase mb-1">Connected</p>
                    <p className="text-sm font-headline font-bold text-accent">1,242 Nodes</p>
                 </div>
              </div>
           </div>

           <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                 <h4 className="text-xs font-bold text-white/60 uppercase tracking-widest">Shared Uplinks</h4>
                 <ChevronDown className="w-4 h-4 text-white/20" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                 {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="aspect-square relative rounded-xl overflow-hidden glass border-white/5 hover:scale-105 transition-transform cursor-pointer group">
                       <Image 
                        src={`https://picsum.photos/seed/img${i}/200`} 
                        alt="Shared image" 
                        fill 
                        className="object-cover opacity-60 group-hover:opacity-100 transition-opacity"
                       />
                    </div>
                 ))}
              </div>

              <div className="mt-10">
                 <NeonButton 
                  variant="ghost" 
                  onClick={handleLogout}
                  className="w-full text-xs border-white/5 text-white/40 hover:text-white hover:bg-destructive/10 hover:border-destructive/20 transition-all"
                 >
                   Terminate Connection Link
                 </NeonButton>
              </div>
           </div>
        </GlassCard>
      </aside>
    </div>
  )
}
