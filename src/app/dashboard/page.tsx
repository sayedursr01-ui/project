
"use client"

import { useState } from 'react'
import { GlassCard } from '@/components/chat/GlassCard'
import { NeonButton } from '@/components/ui/neon-button'
import { Input } from '@/components/ui/input'
import { 
  MessageSquare, 
  Search, 
  Settings, 
  MoreVertical, 
  Send, 
  Image as ImageIcon, 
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
  ChevronDown
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

const CHATS = [
  { id: 1, name: 'Cipher Ghost', status: 'online', lastMsg: 'The uplink is stable.', time: '2m', unread: 3, type: 'direct' },
  { id: 2, name: 'Techno-Guild', status: 'online', lastMsg: 'New protocol update available.', time: '12m', unread: 0, type: 'group' },
  { id: 3, name: 'Nova Prime', status: 'offline', lastMsg: 'Catch you in the void.', time: '1h', unread: 0, type: 'direct' },
  { id: 4, name: 'Dev-Central', status: 'online', lastMsg: 'Merger request #4092 approved.', time: '4h', unread: 0, type: 'group' },
  { id: 5, name: 'Glitch Runner', status: 'away', lastMsg: 'Need more neon juice.', time: '8h', unread: 1, type: 'direct' },
]

export default function Dashboard() {
  const [activeChat, setActiveChat] = useState(CHATS[0])
  const [message, setMessage] = useState('')

  return (
    <div className="h-screen bg-background flex p-4 gap-4 overflow-hidden relative">
      {/* Dynamic Background Blurs */}
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Sidebar (Mini) */}
      <aside className="w-20 glass rounded-3xl flex flex-col items-center py-8 gap-10 relative z-10 border-white/5">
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
          <div className="p-3 rounded-2xl bg-transparent text-destructive/40 cursor-pointer hover:bg-destructive/10 hover:text-destructive transition-all">
            <LogOut className="w-6 h-6" />
          </div>
        </div>
      </aside>

      {/* Chat List Sidebar */}
      <aside className="w-[380px] flex flex-col gap-4 relative z-10">
        <GlassCard className="h-full flex flex-col p-0 border-white/5">
          <div className="p-6 border-b border-white/5">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-headline font-bold text-white">Encrypted Feeds</h2>
              <div className="p-2 rounded-lg hover:bg-white/5 cursor-pointer text-white/40">
                <MoreVertical className="w-5 h-5" />
              </div>
            </div>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <Input 
                placeholder="Search encrypted nodes..." 
                className="bg-white/5 border-transparent pl-10 h-11 text-sm focus:ring-primary/20 transition-all rounded-xl"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
            {CHATS.map((chat) => (
              <div 
                key={chat.id}
                onClick={() => setActiveChat(chat)}
                className={`group flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden ${
                  activeChat.id === chat.id 
                  ? 'bg-primary/20 border border-primary/20' 
                  : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                {activeChat.id === chat.id && (
                   <div className="absolute left-0 top-0 w-1 h-full bg-primary" />
                )}
                <div className="relative">
                  <Avatar className="w-12 h-12 border-2 border-white/5 group-hover:border-primary/50 transition-colors">
                    <AvatarImage src={`https://picsum.photos/seed/${chat.id}/200`} />
                    <AvatarFallback>{chat.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card ${
                    chat.status === 'online' ? 'bg-green-500' : chat.status === 'away' ? 'bg-yellow-500' : 'bg-white/20'
                  }`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-headline font-bold text-white text-sm truncate">{chat.name}</span>
                    <span className="text-[10px] text-white/30 uppercase tracking-tighter">{chat.time}</span>
                  </div>
                  <p className="text-xs text-white/40 truncate leading-relaxed">
                    {chat.lastMsg}
                  </p>
                </div>
                {chat.unread > 0 && (
                  <Badge className="bg-primary text-white text-[10px] font-bold h-5 min-w-5 flex items-center justify-center rounded-full p-0 border-none shadow-lg neon-glow-purple">
                    {chat.unread}
                  </Badge>
                )}
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-white/5">
             <div className="glass bg-white/[0.02] p-4 rounded-2xl flex items-center gap-4">
                <Avatar className="w-10 h-10 border border-white/10">
                   <AvatarImage src="https://picsum.photos/seed/user1/200" />
                   <AvatarFallback>U</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">Cipher_User</p>
                  <p className="text-[10px] text-green-500 uppercase tracking-widest font-bold flex items-center gap-1">
                    <div className="w-1 h-1 rounded-full bg-green-500 animate-pulse" /> Active Uplink
                  </p>
                </div>
                <Settings className="w-4 h-4 text-white/30 hover:text-white cursor-pointer transition-colors" />
             </div>
          </div>
        </GlassCard>
      </aside>

      {/* Chat Area */}
      <main className="flex-1 flex flex-col gap-4 relative z-10">
        <GlassCard className="flex-1 flex flex-col p-0 border-white/5 overflow-hidden">
          {/* Top Bar */}
          <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
            <div className="flex items-center gap-4">
              <Avatar className="w-12 h-12 border-2 border-primary/20">
                <AvatarImage src={`https://picsum.photos/seed/${activeChat.id}/200`} />
                <AvatarFallback>{activeChat.name[0]}</AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-2">
                   <h3 className="text-lg font-headline font-bold text-white leading-none">{activeChat.name}</h3>
                   <Badge variant="outline" className="text-[9px] uppercase tracking-[0.2em] h-5 border-white/10 text-white/40">
                     {activeChat.type === 'group' ? 'Public Node' : 'Direct Link'}
                   </Badge>
                </div>
                <p className="text-xs text-white/40 mt-1.5 flex items-center gap-1.5">
                   <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                   {activeChat.status === 'online' ? 'Uplink Established' : 'Node Latency Detected'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex -space-x-3 mr-4">
                 {[1,2,3].map(i => (
                    <Avatar key={i} className="w-8 h-8 border-2 border-card ring-2 ring-white/5">
                      <AvatarImage src={`https://picsum.photos/seed/face${i}/200`} />
                    </Avatar>
                 ))}
                 <div className="w-8 h-8 rounded-full bg-white/5 border-2 border-card flex items-center justify-center text-[10px] text-white/40 font-bold">+12</div>
              </div>
              <button className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 transition-all border border-white/5">
                <Phone className="w-5 h-5" />
              </button>
              <button className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 transition-all border border-white/5">
                <Video className="w-5 h-5" />
              </button>
              <button className="p-2.5 rounded-xl bg-primary/20 hover:bg-primary/30 text-primary transition-all border border-primary/20">
                <Users className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-gradient-to-b from-transparent to-white/[0.02]">
            <div className="flex justify-center">
               <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/20 bg-white/5 px-4 py-1.5 rounded-full border border-white/5">Protocol Synchronized: Nov 24, 2026</span>
            </div>

            {/* Mock Messages */}
            <div className="flex gap-4 max-w-[70%]">
              <Avatar className="w-8 h-8 border border-white/5 mt-auto">
                <AvatarImage src={`https://picsum.photos/seed/${activeChat.id}/200`} />
              </Avatar>
              <div className="space-y-2">
                 <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-none p-4 text-sm text-white/80 leading-relaxed shadow-xl backdrop-blur-md">
                   Greetings, operative. The encrypted packet has been successfully relayed through the orbital network.
                 </div>
                 <span className="text-[10px] text-white/20 font-bold pl-1">09:42:01 AM · SENT FROM ORBIT-NODE-4</span>
              </div>
            </div>

            <div className="flex flex-row-reverse gap-4 max-w-[70%] ml-auto">
              <Avatar className="w-8 h-8 border border-primary/20 mt-auto">
                <AvatarImage src="https://picsum.photos/seed/user1/200" />
              </Avatar>
              <div className="space-y-2 flex flex-col items-end">
                 <div className="bg-primary/20 border border-primary/20 rounded-2xl rounded-br-none p-4 text-sm text-white/90 leading-relaxed shadow-xl backdrop-blur-md neon-glow-purple/20">
                   Understood. Proceeding with phase 2 initialization. Any interference detected in the aether?
                 </div>
                 <div className="glass p-3 rounded-2xl border-white/5 mt-2 flex items-center gap-3">
                    <ImageIcon className="w-4 h-4 text-primary" />
                    <span className="text-xs text-white/60">Phase2_Schematic.qmap</span>
                    <Badge variant="outline" className="text-[8px] border-white/10 text-white/40">14.2 MB</Badge>
                 </div>
                 <span className="text-[10px] text-primary/40 font-bold pr-1">09:44:12 AM · DELIVERED</span>
              </div>
            </div>

            <div className="flex gap-4 max-w-[70%]">
              <Avatar className="w-8 h-8 border border-white/5 mt-auto">
                <AvatarImage src={`https://picsum.photos/seed/${activeChat.id}/200`} />
              </Avatar>
              <div className="space-y-2">
                 <div className="bg-white/5 border border-white/5 rounded-2xl rounded-bl-none p-4 text-sm text-white/80 leading-relaxed shadow-xl backdrop-blur-md">
                   Negative. The signal is pure. Continue with the sequence.
                 </div>
                 <div className="flex items-center gap-2 mt-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                   <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                   <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />
                   <span className="text-[10px] text-white/20 font-bold uppercase tracking-widest ml-2 italic">Node is transmitting...</span>
                 </div>
              </div>
            </div>
          </div>

          {/* Input Area */}
          <div className="p-6 border-t border-white/5 bg-white/[0.01]">
             <div className="glass bg-white/[0.03] p-1.5 rounded-[2rem] border-white/5 flex items-center gap-2 focus-within:border-primary/30 focus-within:bg-white/[0.05] transition-all group">
                <div className="flex items-center gap-1 pl-3">
                   <button className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Paperclip className="w-5 h-5" />
                   </button>
                   <button className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <ImageIcon className="w-5 h-5" />
                   </button>
                </div>
                
                <Input 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Send secure transmission to ${activeChat.name.split(' ')[0]}...`}
                  className="bg-transparent border-none text-white placeholder:text-white/20 h-12 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 px-2"
                />

                <div className="flex items-center gap-1 pr-1">
                   <button className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Smile className="w-5 h-5" />
                   </button>
                   <button className="p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                      <Mic className="w-5 h-5" />
                   </button>
                   <NeonButton className="h-11 w-11 rounded-full p-0 flex items-center justify-center neon-glow-purple ml-1">
                      <Send className="w-5 h-5 rotate-45 -translate-y-0.5" />
                   </NeonButton>
                </div>
             </div>
             <div className="flex items-center justify-between mt-4 px-2">
                <div className="flex items-center gap-4 text-[10px] text-white/20 font-bold uppercase tracking-widest">
                   <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" /> AES-4096-CTR
                   </div>
                   <div className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-accent" /> Node: Orbit-7
                   </div>
                </div>
                <div className="text-[10px] text-white/20 font-bold uppercase tracking-widest flex items-center gap-1">
                  Uplink Latency: <span className="text-green-500">2.4 ms</span>
                </div>
             </div>
          </div>
        </GlassCard>
      </main>

      {/* Right Utility Bar */}
      <aside className="w-80 hidden xl:flex flex-col gap-4 relative z-10">
        <GlassCard className="h-full border-white/5 overflow-y-auto p-0">
           <div className="relative h-48">
              <Image 
                src="https://picsum.photos/seed/cyberprofile/600/400" 
                alt="Profile cover" 
                fill 
                className="object-cover opacity-40 grayscale"
                data-ai-hint="futuristic tech background"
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
                        data-ai-hint="futuristic city"
                       />
                    </div>
                 ))}
              </div>

              <div className="mt-8 space-y-4">
                 <h4 className="text-xs font-bold text-white/60 uppercase tracking-widest mb-6">Security Settings</h4>
                 <div className="flex items-center justify-between">
                    <span className="text-xs text-white/40">Auto-Purge History</span>
                    <Badge variant="outline" className="text-[8px] h-4 text-primary border-primary/20">Enabled</Badge>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-xs text-white/40">Zero-Trace Routing</span>
                    <Badge variant="outline" className="text-[8px] h-4 text-accent border-accent/20">Active</Badge>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-xs text-white/40">Quantum Shielding</span>
                    <Badge variant="outline" className="text-[8px] h-4 text-white/20 border-white/10">Disabled</Badge>
                 </div>
              </div>

              <div className="mt-10">
                 <NeonButton variant="ghost" className="w-full text-xs border-white/5 text-white/40 hover:text-white hover:bg-destructive/10 hover:border-destructive/20 transition-all">
                   Terminate Connection Link
                 </NeonButton>
              </div>
           </div>
        </GlassCard>
      </aside>
    </div>
  )
}
