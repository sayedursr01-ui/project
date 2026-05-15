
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
  CheckCheck,
  Reply,
  Edit2,
  Trash2,
  Copy,
  Pin,
  Star,
  X,
  FileText,
  Play,
  Pause,
  Download,
  Eye,
  Maximize2,
  Square,
  Trash
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useFirebase, useUser } from '@/firebase'
import { signOut } from 'firebase/auth'
import { ref, onValue, off, push, set, serverTimestamp, update, query, limitToLast } from 'firebase/database'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useIsMobile } from '@/hooks/use-mobile'
import { usePresence } from '@/hooks/use-presence'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { useToast } from '@/hooks/use-toast'
import EmojiPicker, { Theme } from 'emoji-picker-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import { Dialog, DialogContent } from "@/components/ui/dialog"

// Custom Audio Player Component for Voice Messages
function FuturisticAudioPlayer({ src, name }: { src: string, name?: string }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        audioRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const onLoadedMetadata = () => {
    if (audioRef.current) setDuration(audioRef.current.duration)
  }

  const onTimeUpdate = () => {
    if (audioRef.current) setCurrentTime(audioRef.current.currentTime)
  }

  const onEnded = () => {
    setIsPlaying(false)
    setCurrentTime(0)
  }

  const formatTime = (time: number) => {
    const mins = Math.floor(time / 60)
    const secs = Math.floor(time % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="flex flex-col gap-2 p-3 bg-white/5 rounded-2xl border border-white/10 min-w-[240px] md:min-w-[280px] group/audio relative overflow-hidden">
      <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover/audio:opacity-100 transition-opacity pointer-events-none" />
      <audio 
        ref={audioRef} 
        src={src} 
        onLoadedMetadata={onLoadedMetadata} 
        onTimeUpdate={onTimeUpdate} 
        onEnded={onEnded}
        className="hidden"
      />
      <div className="flex items-center gap-3">
        <button 
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-all neon-glow-purple border border-primary/30"
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
        </button>
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold text-white/40">
            <span>Voice Protocol</span>
            <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
          </div>
          <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden">
            <div 
              className="absolute inset-y-0 left-0 bg-primary neon-glow-purple transition-all duration-100"
              style={{ width: `${(currentTime / duration) * 100}%` }}
            />
          </div>
        </div>
      </div>
      <div className="flex gap-1 items-end h-4 px-1 opacity-40">
        {[...Array(24)].map((_, i) => (
          <div 
            key={i} 
            className={cn(
              "flex-1 bg-primary rounded-full transition-all duration-300",
              isPlaying ? "animate-pulse" : ""
            )} 
            style={{ 
              height: `${Math.random() * 80 + 20}%`,
              animationDelay: `${i * 0.05}s`
            }} 
          />
        ))}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const isMobile = useIsMobile()
  const { auth, db } = useFirebase()
  const { user, loading } = useUser()
  const { toast } = useToast()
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
  const [msgSearchQuery, setMsgSearchQuery] = useState('')
  
  // Advanced Features State
  const [replyingTo, setReplyingTo] = useState<any>(null)
  const [editingMessage, setEditingMessage] = useState<any>(null)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  
  // Media State
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [previewMedia, setPreviewMedia] = useState<any>(null)

  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false)
  const [isRecordingPaused, setIsRecordingPaused] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [visualizerData, setVisualizerData] = useState<number[]>(new Array(30).fill(5))
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
        const userList = Object.values(data)
          .filter((u: any) => u && u.uid && u.uid !== user.uid)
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
    const messagesRef = query(ref(db, `messages/${chatId}`), limitToLast(100))
    
    update(ref(db, `user_chats/${user.uid}/${activeChatId}`), { unreadCount: 0 })

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setMessages(Object.values(data))
      } else {
        setMessages([])
      }
    })

    const otherTypingRef = ref(db, `typing/${chatId}/${activeChatId}`)
    const typingUnsubscribe = onValue(otherTypingRef, (snapshot) => {
      setTypingStatus(prev => ({ ...prev, [activeChatId]: !!snapshot.val() }))
    })

    return () => {
      off(messagesRef)
      off(otherTypingRef)
    }
  }, [user, activeChatId, db])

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

  // Voice Recording Logic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      // Visualizer Setup
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
      audioContextRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyserRef.current = analyser

      const bufferLength = analyser.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)

      const updateVisualizer = () => {
        if (!analyserRef.current) return
        analyserRef.current.getByteFrequencyData(dataArray)
        const levels = Array.from(dataArray).slice(0, 30).map(v => Math.max(5, (v / 255) * 40))
        setVisualizerData(levels)
        animationFrameRef.current = requestAnimationFrame(updateVisualizer)
      }
      updateVisualizer()

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data)
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        if (audioBlob.size > 100) { // Ensure it's not empty or too small
          await sendMediaNode(audioBlob, 'audio')
        }
        stream.getTracks().forEach(track => track.stop())
        if (audioContextRef.current) audioContextRef.current.close()
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
      }

      mediaRecorder.start()
      setIsRecording(true)
      setIsRecordingPaused(false)
      setRecordingDuration(0)
      recordingIntervalRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1)
      }, 1000)
    } catch (error) {
      console.error("Recording failed", error)
      toast({ variant: "destructive", title: "Access Denied", description: "Protocol cannot access microphone hardware." })
    }
  }

  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause()
      setIsRecordingPaused(true)
      if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current)
    } else if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume()
      setIsRecordingPaused(false)
      recordingIntervalRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1)
      }, 1000)
    }
  }

  const stopRecording = (shouldCancel = false) => {
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current)
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    
    if (mediaRecorderRef.current) {
      if (shouldCancel) {
        audioChunksRef.current = [] // Clear chunks so onstop doesn't send
      }
      mediaRecorderRef.current.stop()
    }
    
    setIsRecording(false)
    setIsRecordingPaused(false)
    setRecordingDuration(0)
    setVisualizerData(new Array(30).fill(5))
  }

  const sendMediaNode = async (file: Blob | File, type: 'image' | 'video' | 'audio' | 'file') => {
    if (!user || !activeChatId) return
    setIsUploading(true)
    setUploadProgress(20)

    try {
      const reader = new FileReader()
      const mediaData = await new Promise<string>((resolve) => {
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(file)
      })

      setUploadProgress(60)
      const chatId = getChatId(user.uid, activeChatId)
      const newMessageRef = push(ref(db, `messages/${chatId}`))
      const timestamp = serverTimestamp()

      const msgData: any = {
        messageId: newMessageRef.key,
        senderId: user.uid,
        receiverId: activeChatId,
        text: type === 'audio' ? 'Voice Transmission' : (file as File).name || `${type} module`,
        timestamp: timestamp,
        seen: false,
        delivered: true,
        edited: false,
        deleted: false,
        media: {
          type: type,
          data: mediaData,
          name: (file as File).name || `transmission_${Date.now()}`,
          size: file.size,
          mimeType: file.type
        }
      }

      await set(newMessageRef, msgData)
      setUploadProgress(100)
      
      const updates: Record<string, any> = {}
      const lastMsg = `[${type.toUpperCase()}]`
      updates[`user_chats/${user.uid}/${activeChatId}/lastMessage`] = lastMsg
      updates[`user_chats/${user.uid}/${activeChatId}/timestamp`] = timestamp
      updates[`user_chats/${activeChatId}/${user.uid}/lastMessage`] = lastMsg
      updates[`user_chats/${activeChatId}/${user.uid}/timestamp`] = timestamp
      update(ref(db), updates)
    } catch (error) {
      console.error(error)
      toast({ variant: "destructive", title: "Transmission Failed", description: "Aether link unstable. Could not send media." })
    } finally {
      setTimeout(() => {
        setIsUploading(false)
        setUploadProgress(0)
      }, 500)
    }
  }

  // Media Compression & Upload Logic
  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = (event) => {
        const img = new window.Image()
        img.src = event.target?.result as string
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const MAX_WIDTH = 1200
          const MAX_HEIGHT = 1200
          let width = img.width
          let height = img.height

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width
              width = MAX_WIDTH
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height
              height = MAX_HEIGHT
            }
          }

          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          ctx?.drawImage(img, 0, 0, width, height)
          resolve(canvas.toDataURL('image/jpeg', 0.7))
        }
      }
    })
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user || !activeChatId) return

    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: "destructive", title: "File too large", description: "Maximum protocol limit is 5MB for optimized transmission." })
      return
    }

    let type: 'image' | 'video' | 'audio' | 'file' = 'file'
    if (file.type.startsWith('image/')) type = 'image'
    else if (file.type.startsWith('video/')) type = 'video'
    else if (file.type.startsWith('audio/')) type = 'audio'

    await sendMediaNode(file, type)
  }

  const handleSendMessage = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!message.trim() || !user || !activeChatId) return

    const chatId = getChatId(user.uid, activeChatId)
    
    if (editingMessage) {
      const updates: Record<string, any> = {}
      updates[`messages/${chatId}/${editingMessage.messageId}/text`] = message
      updates[`messages/${chatId}/${editingMessage.messageId}/edited`] = true
      update(ref(db), updates)
      setEditingMessage(null)
      setMessage('')
      return
    }

    const newMessageRef = push(ref(db, `messages/${chatId}`))
    const timestamp = serverTimestamp()

    const msgData: any = {
      messageId: newMessageRef.key,
      senderId: user.uid,
      receiverId: activeChatId,
      text: message,
      timestamp: timestamp,
      seen: false,
      delivered: true,
      edited: false,
      deleted: false
    }

    if (replyingTo) {
      msgData.replyToId = replyingTo.messageId
      msgData.replyToText = replyingTo.text
      msgData.replyToSender = replyingTo.senderId === user.uid ? 'You' : (activeUser?.username || 'Node')
    }

    set(newMessageRef, msgData)

    const updates: Record<string, any> = {}
    updates[`user_chats/${user.uid}/${activeChatId}/lastMessage`] = message
    updates[`user_chats/${user.uid}/${activeChatId}/timestamp`] = timestamp
    updates[`user_chats/${activeChatId}/${user.uid}/lastMessage`] = message
    updates[`user_chats/${activeChatId}/${user.uid}/timestamp`] = timestamp
    update(ref(db), updates)
    
    setMessage('')
    setReplyingTo(null)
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

  const handleAction = (type: string, msg: any) => {
    const chatId = getChatId(user.uid, activeChatId!)
    switch(type) {
      case 'reply':
        setReplyingTo(msg)
        setEditingMessage(null)
        break
      case 'edit':
        if (msg.senderId === user.uid && !msg.media) {
          setEditingMessage(msg)
          setMessage(msg.text)
          setReplyingTo(null)
        } else if (msg.media) {
          toast({ variant: "destructive", title: "Edit Restricted", description: "Media nodes cannot be edited post-transmission." })
        }
        break
      case 'copy':
        navigator.clipboard.writeText(msg.text)
        toast({ title: "Transmission Copied", description: "Message link copied to clipboard." })
        break
      case 'delete_everyone':
        update(ref(db, `messages/${chatId}/${msg.messageId}`), { 
          text: "Transmission Redacted", 
          deleted: true,
          media: null 
        })
        break
      case 'pin':
        update(ref(db, `messages/${chatId}/${msg.messageId}`), { isPinned: !msg.isPinned })
        break
      case 'star':
        update(ref(db, `messages/${chatId}/${msg.messageId}`), { isStarred: !msg.isStarred })
        break
    }
  }

  const sortedUsers = useMemo(() => {
    const queryLower = searchQuery.toLowerCase();
    return [...allUsers]
      .filter(u => u && u.uid)
      .sort((a, b) => {
        const timeA = chatMetadata[a.uid]?.timestamp || 0
        const timeB = chatMetadata[b.uid]?.timestamp || 0
        return (timeB as number) - (timeA as number)
      })
      .filter(u => {
        const name = (u.name || "").toLowerCase();
        const username = (u.username || "").toLowerCase();
        return name.includes(queryLower) || username.includes(queryLower);
      })
  }, [allUsers, chatMetadata, searchQuery])

  const filteredMessages = useMemo(() => {
    if (!msgSearchQuery.trim()) return messages
    return messages.filter(m => m.text.toLowerCase().includes(msgSearchQuery.toLowerCase()))
  }, [messages, msgSearchQuery])

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    )
  }

  if (!user) return null

  const isUserOnline = currentUserData?.onlineStatus === 'online'

  // Render Media Helpers
  const renderMedia = (media: any) => {
    if (!media) return null
    
    switch (media.type) {
      case 'image':
        return (
          <div className="relative group/media rounded-xl overflow-hidden cursor-pointer" onClick={() => setPreviewMedia(media)}>
            <img src={media.data} alt={media.name} className="max-w-full h-auto rounded-xl border border-white/10 hover:border-primary/40 transition-all duration-500" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/media:opacity-100 flex items-center justify-center transition-all">
              <Maximize2 className="w-6 h-6 text-white" />
            </div>
          </div>
        )
      case 'video':
        return (
          <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/20">
            <video src={media.data} controls className="max-w-full max-h-[300px] rounded-xl" />
          </div>
        )
      case 'audio':
        return <FuturisticAudioPlayer src={media.data} name={media.name} />
      case 'file':
      default:
        return (
          <a 
            href={media.data} 
            download={media.name} 
            className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all group/file"
          >
            <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center group-hover/file:bg-primary/20 transition-all">
              <FileText className="w-6 h-6 text-white/40 group-hover/file:text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{media.name}</p>
              <p className="text-[10px] text-white/20 uppercase tracking-widest">{(media.size / 1024).toFixed(1)} KB</p>
            </div>
            <Download className="w-5 h-5 text-white/20 group-hover/file:text-white" />
          </a>
        )
    }
  }

  return (
    <div className="h-screen bg-background flex p-2 md:p-4 gap-2 md:gap-4 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[200px] md:w-[400px] h-[200px] md:h-[400px] bg-primary/5 rounded-full blur-[60px] md:blur-[100px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[200px] md:w-[400px] h-[200px] md:h-[400px] bg-accent/5 rounded-full blur-[60px] md:blur-[100px] pointer-events-none" />

      {/* Main Sidebar */}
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
            {sortedUsers.map((u, i) => {
              const meta = chatMetadata[u.uid] || {}
              const isTyping = typingStatus[u.uid]
              const isSelected = activeChatId === u.uid
              
              return (
                <div 
                  key={u.uid || `user-${i}`}
                  onClick={() => {
                    setActiveChatId(u.uid)
                    if (isMobile) setShowChatList(false)
                  }}
                  className={cn(
                    "group flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-2xl cursor-pointer transition-all duration-300 relative overflow-hidden",
                    isSelected ? "bg-primary/20 border border-primary/20" : "hover:bg-white/5 border border-transparent"
                  )}
                >
                  <div className="relative flex-shrink-0">
                    <Avatar className="w-10 h-10 md:w-12 md:h-12 border-2 border-white/5 group-hover:border-primary/50 transition-colors">
                      <AvatarImage src={u.profilePhoto || `https://picsum.photos/seed/${u.uid}/200`} />
                      <AvatarFallback>{(u.name || "U")[0]}</AvatarFallback>
                    </Avatar>
                    <div className={cn(
                      "absolute bottom-0 right-0 w-2.5 h-2.5 md:w-3 md:h-3 rounded-full border-2 border-card",
                      u.onlineStatus === 'online' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-white/20"
                    )} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5 md:mb-1">
                      <span className="font-headline font-bold text-white text-sm truncate">{u.username || 'Unknown'}</span>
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
                    <AvatarFallback>{(currentUserData?.name || "U")[0]}</AvatarFallback>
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
                      <AvatarFallback>{(activeUser.name || "U")[0]}</AvatarFallback>
                    </Avatar>
                    {activeUser.onlineStatus === 'online' && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#050608] shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base md:text-lg font-headline font-bold text-white leading-none truncate">{activeUser.username || 'Unknown'}</h3>
                      <Badge variant="outline" className="hidden sm:flex text-[9px] uppercase tracking-[0.2em] h-5 border-white/10 text-white/40">
                        {activeUser.onlineStatus === 'online' ? 'Live' : 'Secure'}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 md:gap-4">
                  <div className="hidden lg:flex relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/20" />
                    <input 
                      value={msgSearchQuery}
                      onChange={(e) => setMsgSearchQuery(e.target.value)}
                      placeholder="Search Chat..."
                      className="h-9 bg-white/5 border border-white/5 pl-9 w-40 rounded-xl text-xs text-white focus:w-60 transition-all outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1 md:gap-2">
                    <button className="p-2 md:p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 transition-all border border-white/5">
                      <Phone className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                    <button className="p-2 md:p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 transition-all border border-white/5">
                      <Video className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-4 md:space-y-6 bg-gradient-to-b from-transparent to-white/[0.02]">
                {filteredMessages.map((msg, i) => {
                  const isMe = msg.senderId === user.uid
                  return (
                    <div key={msg.messageId || `msg-${i}`} className={cn("flex gap-3 md:gap-4 max-w-[85%] sm:max-w-[70%]", isMe ? "flex-row-reverse ml-auto" : "")}>
                      <div className={cn("space-y-1 md:space-y-2 flex flex-col relative group/msg", isMe ? "items-end" : "items-start")}>
                        
                        {msg.replyToId && (
                           <div className={cn("px-3 py-1.5 bg-white/5 border-l-2 border-primary/40 rounded-t-xl text-[10px] text-white/40 mb-[-8px] max-w-full truncate", isMe ? "mr-4" : "ml-4")}>
                              <span className="font-bold text-primary/60 block mb-0.5">{msg.replyToSender}</span>
                              {msg.replyToText}
                           </div>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <div className={cn(
                              "p-3 md:p-4 text-xs md:text-sm leading-relaxed shadow-xl backdrop-blur-md rounded-2xl cursor-pointer transition-all hover:scale-[1.02] flex flex-col gap-2",
                              isMe 
                              ? "bg-primary/20 border border-primary/20 text-white/90 rounded-br-none neon-glow-purple/10" 
                              : "bg-white/5 border border-white/5 text-white/80 rounded-bl-none",
                              msg.isStarred && "ring-1 ring-yellow-500/30"
                            )}>
                              {msg.media ? renderMedia(msg.media) : (
                                <span>{msg.text}</span>
                              )}
                              {msg.edited && <span className="text-[8px] opacity-30 italic ml-2">(edited)</span>}
                            </div>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="bg-[#0a0c10] border-white/10 text-white min-w-[140px]">
                            <DropdownMenuItem onClick={() => handleAction('reply', msg)} className="gap-2 cursor-pointer focus:bg-primary/20">
                              <Reply className="w-3.5 h-3.5" /> Reply
                            </DropdownMenuItem>
                            {isMe && !msg.media && (
                              <DropdownMenuItem onClick={() => handleAction('edit', msg)} className="gap-2 cursor-pointer focus:bg-primary/20">
                                <Edit2 className="w-3.5 h-3.5" /> Edit
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => handleAction('copy', msg)} className="gap-2 cursor-pointer focus:bg-primary/20">
                              <Copy className="w-3.5 h-3.5" /> Copy
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleAction('star', msg)} className="gap-2 cursor-pointer focus:bg-primary/20">
                              <Star className={cn("w-3.5 h-3.5", msg.isStarred && "fill-yellow-500 text-yellow-500")} /> Star
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleAction('pin', msg)} className="gap-2 cursor-pointer focus:bg-primary/20">
                              <Pin className={cn("w-3.5 h-3.5", msg.isPinned && "fill-primary text-primary")} /> Pin
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleAction('delete_everyone', msg)} className="gap-2 cursor-pointer text-destructive focus:bg-destructive/20">
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>

                        <div className="flex items-center gap-1.5 px-1">
                          {msg.isPinned && <Pin className="w-2.5 h-2.5 text-primary/40 fill-primary/40" />}
                          {msg.isStarred && <Star className="w-2.5 h-2.5 text-yellow-500/40 fill-yellow-500/40" />}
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

              {/* Advanced UI Layers */}
              {isUploading && (
                <div className="px-6 py-3 bg-primary/10 border-t border-primary/20 animate-in slide-in-from-bottom-2">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] font-bold text-primary uppercase tracking-[0.2em] flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" /> Transmission in progress...
                    </p>
                    <span className="text-[10px] font-bold text-primary">{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className="h-1 bg-white/5" />
                </div>
              )}

              {replyingTo && (
                <div className="px-6 py-2 bg-primary/10 border-t border-primary/20 flex items-center justify-between animate-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-8 bg-primary rounded-full" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-primary uppercase tracking-widest">Replying to Node</p>
                      <p className="text-xs text-white/40 truncate max-w-md">{replyingTo.text}</p>
                    </div>
                  </div>
                  <button onClick={() => setReplyingTo(null)} className="p-1.5 rounded-full hover:bg-white/5 text-white/20 hover:text-white transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {editingMessage && (
                <div className="px-6 py-2 bg-accent/10 border-t border-accent/20 flex items-center justify-between animate-in slide-in-from-bottom-2">
                  <div className="flex items-center gap-3">
                    <div className="w-1 h-8 bg-accent rounded-full" />
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-accent uppercase tracking-widest">Editing Transmission</p>
                      <p className="text-xs text-white/40 truncate max-w-md">{editingMessage.text}</p>
                    </div>
                  </div>
                  <button onClick={() => { setEditingMessage(null); setMessage(''); }} className="p-1.5 rounded-full hover:bg-white/5 text-white/20 hover:text-white transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Message Input & Voice Recording Overlay */}
              <div className="p-4 md:p-6 border-t border-white/5 bg-white/[0.01]">
                {isRecording ? (
                  <div className="glass bg-primary/10 p-3 md:p-4 rounded-[1.5rem] md:rounded-[2rem] border-primary/20 flex items-center gap-4 animate-in slide-in-from-bottom-4">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="flex items-center gap-2 px-3 py-1.5 bg-destructive/10 rounded-full border border-destructive/20">
                        <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                        <span className="text-xs font-bold text-destructive font-mono">{Math.floor(recordingDuration / 60)}:{String(recordingDuration % 60).padStart(2, '0')}</span>
                      </div>
                      <div className="flex-1 flex items-end gap-1 h-8">
                        {visualizerData.map((level, i) => (
                          <div 
                            key={i} 
                            className="flex-1 bg-primary rounded-full transition-all duration-75"
                            style={{ height: `${level}%` }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        type="button" 
                        onClick={() => stopRecording(true)}
                        className="p-2.5 rounded-full bg-white/5 text-white/40 hover:text-destructive hover:bg-destructive/10 transition-all"
                      >
                        <Trash className="w-5 h-5" />
                      </button>
                      <button 
                        type="button" 
                        onClick={pauseRecording}
                        className="p-2.5 rounded-full bg-white/5 text-primary hover:bg-primary/10 transition-all"
                      >
                        {isRecordingPaused ? <Play className="w-5 h-5 fill-current" /> : <Pause className="w-5 h-5 fill-current" />}
                      </button>
                      <NeonButton 
                        onClick={() => stopRecording(false)}
                        className="h-11 w-11 rounded-full p-0 flex items-center justify-center neon-glow-purple"
                      >
                        <Send className="w-5 h-5 rotate-45 -translate-y-0.5" />
                      </NeonButton>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="glass bg-white/[0.03] p-1 md:p-1.5 rounded-[1.5rem] md:rounded-[2rem] border-white/5 flex items-center gap-1 md:gap-2 focus-within:border-primary/30 focus-within:bg-white/[0.05] transition-all group">
                    <div className="flex items-center gap-0.5 md:gap-1 pl-1 md:pl-3">
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        onChange={handleFileUpload}
                        accept="image/*,video/*,audio/*,.pdf,.txt,.zip,.doc,.docx"
                      />
                      <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all"
                      >
                        <Paperclip className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                      <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all"
                      >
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
                      placeholder={editingMessage ? "Correcting data..." : "Initialize transmission..."}
                      className="bg-transparent border-none text-white placeholder:text-white/20 h-10 md:h-12 text-sm focus-visible:ring-0 px-1 md:px-2"
                    />
                    <div className="flex items-center gap-0.5 md:gap-1 pr-1">
                      <Popover open={showEmojiPicker} onOpenChange={setShowEmojiPicker}>
                        <PopoverTrigger asChild>
                          <button type="button" className="p-2 md:p-2.5 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all">
                            <Smile className="w-4 h-4 md:w-5 md:h-5" />
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="p-0 border-none bg-transparent shadow-none w-auto" side="top">
                          <EmojiPicker 
                            onEmojiClick={(emojiData) => setMessage(prev => prev + emojiData.emoji)}
                            theme={Theme.DARK}
                            skinTonesDisabled
                            searchDisabled
                            width={300}
                            height={400}
                          />
                        </PopoverContent>
                      </Popover>
                      
                      <button 
                        type="button" 
                        onClick={startRecording}
                        className="flex p-2 md:p-2.5 rounded-full text-white/40 hover:text-primary hover:bg-primary/5 transition-all"
                      >
                        <Mic className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                      <NeonButton type="submit" disabled={!message.trim()} className="h-9 w-9 md:h-11 md:w-11 rounded-full p-0 flex items-center justify-center neon-glow-purple ml-0.5 md:ml-1">
                        {editingMessage ? <Check className="w-5 h-5" /> : <Send className="w-4 h-4 md:w-5 md:h-5 rotate-45 -translate-y-0.5" />}
                      </NeonButton>
                    </div>
                  </form>
                )}
              </div>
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

      {/* Profile Detail Sidebar */}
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
                <h3 className="text-2xl font-headline font-bold text-white mb-1">{activeUser.name || 'Anonymous Node'}</h3>
                <p className="text-xs text-white/40 mb-4 italic">"{activeUser.bio || "Walking through digital shadows."}"</p>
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

              <div className="p-6 space-y-6">
                <div>
                   <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-4">Pinned Transmissions</h4>
                   <div className="space-y-3">
                      {messages.filter(m => m.isPinned).length > 0 ? (
                        messages.filter(m => m.isPinned).map(m => (
                          <div key={m.messageId} className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs text-white/60">
                            {m.text}
                          </div>
                        ))
                      ) : (
                        <p className="text-[10px] text-white/10 italic">No nodes pinned.</p>
                      )}
                   </div>
                </div>

                <div>
                   <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-4">Starred Modules</h4>
                   <div className="space-y-3">
                      {messages.filter(m => m.isStarred).length > 0 ? (
                        messages.filter(m => m.isStarred).map(m => (
                          <div key={m.messageId} className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20 text-xs text-white/60">
                            {m.text}
                          </div>
                        ))
                      ) : (
                        <p className="text-[10px] text-white/10 italic">No marked protocols.</p>
                      )}
                   </div>
                </div>
              </div>
             </>
           ) : (
             <div className="p-6 text-center mt-10">
                <p className="text-white/20 text-xs uppercase tracking-widest font-bold">Node Intelligence</p>
                <div className="w-12 h-12 rounded-full border-2 border-white/5 border-t-primary animate-spin mx-auto mt-8 opacity-20" />
                <p className="text-white/10 text-[10px] mt-4 uppercase tracking-tighter">Scanning Aether...</p>
             </div>
           )}
        </GlassCard>
      </aside>

      {/* Media Preview Modal */}
      <Dialog open={!!previewMedia} onOpenChange={() => setPreviewMedia(null)}>
        <DialogContent className="max-w-[90vw] md:max-w-4xl p-0 border-none bg-black/80 backdrop-blur-xl overflow-hidden rounded-3xl">
          <div className="relative aspect-video flex items-center justify-center p-4">
            <button onClick={() => setPreviewMedia(null)} className="absolute top-4 right-4 z-50 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-all">
              <X className="w-6 h-6" />
            </button>
            {previewMedia?.type === 'image' && (
              <img src={previewMedia.data} alt={previewMedia.name} className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl" />
            )}
            {previewMedia?.type === 'video' && (
              <video src={previewMedia.data} controls autoPlay className="max-w-full max-h-[80vh] rounded-2xl shadow-2xl" />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
