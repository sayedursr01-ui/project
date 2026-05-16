
"use client"

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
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
  MicOff, 
  Video, 
  VideoOff, 
  Phone, 
  PhoneOff, 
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
  Trash, 
  Plus, 
  UserPlus, 
  ShieldCheck, 
  Info, 
  CircleHelp, 
  Volume2, 
  VolumeX,
  WifiOff,
  ExternalLink
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useFirebase, useUser } from '@/firebase'
import { signOut } from 'firebase/auth'
import { ref, onValue, off, push, set, serverTimestamp, update, query, limitToLast, remove, get } from 'firebase/database'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useIsMobile } from '@/hooks/use-mobile'
import { usePresence } from '@/hooks/use-presence'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { useToast } from '@/hooks/use-toast'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { getLinkMetadata } from '@/ai/flows/get-link-preview-flow'

// WebRTC Configuration
const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
}

// Sound Assets
const SOUNDS = {
  message: 'https://assets.mixkit.co/active_storage/sfx/2354/2354-preview.mp3',
  call: 'https://assets.mixkit.co/active_storage/sfx/1359/1359-preview.mp3',
  notification: 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3'
}

// Custom Audio Player Component
function FuturisticAudioPlayer({ src, name }: { src: string, name?: string }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const togglePlay = () => {
    if (audioRef.current) {
      if (!isPlaying) {
        audioRef.current.play()
      } else {
        audioRef.current.pause()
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
              style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

// Link Preview Component
function FuturisticLinkPreview({ metadata }: { metadata: any }) {
  if (!metadata || !metadata.url) return null;

  return (
    <div className="mt-2 group/link border border-white/10 rounded-xl overflow-hidden bg-white/[0.03] transition-all hover:bg-white/[0.05] hover:border-primary/30 max-w-sm">
      <Link href={metadata.url} target="_blank" rel="noopener noreferrer" className="block">
        {metadata.image && (
          <div className="relative aspect-video w-full overflow-hidden border-b border-white/5">
            <img 
              src={metadata.image} 
              alt={metadata.title || "Link Preview"} 
              className="w-full h-full object-cover transition-transform duration-500 group-hover/link:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
            <div className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/40 backdrop-blur-md opacity-0 group-hover/link:opacity-100 transition-opacity">
              <ExternalLink className="w-3 h-3 text-white" />
            </div>
          </div>
        )}
        <div className="p-3 space-y-1">
          {metadata.title && (
            <h4 className="text-sm font-bold text-white line-clamp-1 group-hover/link:text-primary transition-colors">
              {metadata.title}
            </h4>
          )}
          {metadata.description && (
            <p className="text-[11px] text-white/40 line-clamp-2 leading-relaxed">
              {metadata.description}
            </p>
          )}
          <div className="flex items-center gap-1.5 pt-1">
            <div className="w-3 h-3 rounded bg-white/5 flex items-center justify-center">
               <Hash className="w-2 h-2 text-white/20" />
            </div>
            <span className="text-[9px] uppercase tracking-widest font-bold text-white/20 truncate">
              {new URL(metadata.url).hostname}
            </span>
          </div>
        </div>
      </Link>
    </div>
  )
}

export default function Dashboard() {
  const isMobile = useIsMobile()
  const { auth, db } = useFirebase()
  const { user, loading } = useUser()
  const { toast } = useToast()
  const router = useRouter()
  
  // Selection State
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [activeChatType, setActiveChatType] = useState<'direct' | 'group'>('direct')
  const [showChatList, setShowChatList] = useState(true)
  
  // Core Data
  const [message, setMessage] = useState('')
  const [currentUserData, setCurrentUserData] = useState<any>(null)
  const [userSettings, setUserSettings] = useState<any>(null)
  const [allUsers, setAllUsers] = useState<any[]>([])
  const [chatMetadata, setChatMetadata] = useState<Record<string, any>>({})
  const [messages, setMessages] = useState<any[]>([])
  const [typingStatus, setTypingStatus] = useState<Record<string, any>>({})
  const [searchQuery, setSearchQuery] = useState('')
  const [msgSearchQuery, setMsgSearchQuery] = useState('')
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isOnline, setIsOnline] = useState(true)
  
  // Pagination State
  const [messagesLimit, setMessagesLimit] = useState(30)
  const [hasMoreMessages, setHasMoreMessages] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  
  // Group Specific State
  const [myGroups, setMyGroups] = useState<any[]>([])
  const [groupMetadata, setGroupMetadata] = useState<Record<string, any>>({})
  const [isCreatingGroup, setIsCreatingGroup] = useState(false)
  const [newGroupData, setNewGroupData] = useState({ name: '', description: '', members: [] as string[] })
  const [showGroupInfo, setShowGroupInfo] = useState(false)
  
  // Advanced Messaging
  const [replyingTo, setReplyingTo] = useState<any>(null)
  const [editingMessage, setEditingMessage] = useState<any>(null)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  
  // Media State
  const [isUploading, setIsUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [previewMedia, setPreviewMedia] = useState<any>(null)

  // Notification State
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  const messageAudioRef = useRef<HTMLAudioElement | null>(null)
  const callAudioRef = useRef<HTMLAudioElement | null>(null)
  const notificationAudioRef = useRef<HTMLAudioElement | null>(null)

  // Voice Recording
  const [isRecording, setIsRecording] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [visualizerData, setVisualizerData] = useState<number[]>(new Array(30).fill(5))
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  
  // Call State
  const [callState, setCallState] = useState<{
    status: 'idle' | 'ringing' | 'calling' | 'connected' | 'ended',
    type: 'audio' | 'video',
    targetId: string | null,
    targetData: any | null,
    isMuted: boolean,
    isCameraOff: boolean,
    duration: number
  }>({
    status: 'idle',
    type: 'audio',
    targetId: null,
    targetData: null,
    isMuted: false,
    isCameraOff: false,
    duration: 0
  })

  const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const localVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)
  const callIntervalRef = useRef<NodeJS.Timeout | null>(null)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const chatScrollContainerRef = useRef<HTMLDivElement>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  usePresence()

  // Offline detection
  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    if (typeof window !== 'undefined') {
      window.addEventListener('online', handleOnline)
      window.addEventListener('offline', handleOffline)
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', handleOnline)
        window.removeEventListener('offline', handleOffline)
      }
    }
  }, [])

  // Initialize Notification Permissions and Audio
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setNotificationPermission(Notification.permission)
      if (Notification.permission === 'default') {
        Notification.requestPermission().then(setNotificationPermission)
      }

      messageAudioRef.current = new Audio(SOUNDS.message)
      callAudioRef.current = new Audio(SOUNDS.call)
      callAudioRef.current.loop = true
      notificationAudioRef.current = new Audio(SOUNDS.notification)
    }
  }, [])

  // Sync Streams to Video Elements - Crucial Fix for Audio/Video Sound
  useEffect(() => {
    const remoteVideo = remoteVideoRef.current;
    if (remoteVideo && remoteStream) {
      remoteVideo.srcObject = remoteStream;
      // Force play if browser policy blocks autoplay
      const playPromise = remoteVideo.play();
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.error("Audio playback error:", error);
        });
      }
    }
  }, [remoteStream, callState.status]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, callState.status]);

  useEffect(() => {
    if (!loading && !user) router.push('/auth')
  }, [user, loading, router])

  // Current User Fetch
  useEffect(() => {
    if (user) {
      const userRef = ref(db, `users/${user.uid}`)
      const settingsRef = ref(db, `settings/${user.uid}`)
      const unsubscribeUser = onValue(userRef, (snapshot) => setCurrentUserData(snapshot.val()))
      const unsubscribeSettings = onValue(settingsRef, (snapshot) => setUserSettings(snapshot.val()))
      return () => {
        off(userRef)
        off(settingsRef)
      }
    }
  }, [user, db])

  // All Users & DM Meta Fetch
  useEffect(() => {
    if (!user) return
    const usersRef = ref(db, 'users')
    const metaRef = ref(db, `user_chats/${user.uid}`)
    
    const unsubscribeUsers = onValue(usersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const validUsers = Object.values(data)
          .filter((u: any) => u && u.uid && u.uid !== user.uid)
        setAllUsers(validUsers)
      }
      setIsInitialLoading(false)
    })

    const unsubscribeMeta = onValue(metaRef, (snapshot) => setChatMetadata(snapshot.val() || {}))
    
    return () => { 
      off(usersRef)
      off(metaRef)
    }
  }, [user, db])

  // Groups Fetch
  useEffect(() => {
    if (!user) return
    const userGroupsRef = ref(db, `user_groups/${user.uid}`)
    const unsubscribe = onValue(userGroupsRef, (snapshot) => {
      const data = snapshot.val() || {}
      setGroupMetadata(data)
      const groupIds = Object.keys(data)
      
      const groupPromises = groupIds.map(gid => get(ref(db, `groups/${gid}`)).then(s => s.val()))
      Promise.all(groupPromises).then(results => {
        setMyGroups(results.filter(g => !!g))
      })
    })
    return () => off(userGroupsRef)
  }, [user, db])

  // Call Listener and Signaling Logic - Improved for stability
  useEffect(() => {
    if (!user || !db) return
    const callRef = ref(db, `calls/${user.uid}`)
    const candidatesRef = ref(db, `call_candidates/${user.uid}`)

    const unsubscribeCall = onValue(callRef, async (snapshot) => {
      const data = snapshot.val()
      
      if (!data) {
        // Only cleanup if we are not in an active or initiating state
        if (callState.status !== 'idle' && callState.status !== 'calling') {
          cleanupCall()
        }
        return
      }

      if (data.status === 'accepted' && data.answer && peerConnectionRef.current) {
        if (peerConnectionRef.current.signalingState === 'have-local-offer') {
          try {
            await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(data.answer))
            setCallState(prev => ({ ...prev, status: 'connected' }))
            startCallTimer()
          } catch (e) { 
            console.error("Signaling answer error:", e) 
          }
        }
      } 
      else if (data.status === 'calling' && data.callerId !== user.uid && callState.status === 'idle') {
        const caller = allUsers.find(u => u.uid === data.callerId)
        setCallState({
          status: 'ringing',
          type: data.type,
          targetId: data.callerId,
          targetData: caller || { username: data.callerName, profilePhoto: data.callerPhoto },
          isMuted: false,
          isCameraOff: false,
          duration: 0
        })
        if (userSettings?.notifications?.sounds !== false) {
          callAudioRef.current?.play().catch(() => {})
        }
      } 
      else if (data.status === 'ended') {
        cleanupCall()
      }
    })

    const unsubscribeCandidates = onValue(candidatesRef, (snapshot) => {
      const data = snapshot.val()
      if (data && peerConnectionRef.current) {
        Object.values(data).forEach(async (candidate: any) => {
          try {
            if (peerConnectionRef.current?.remoteDescription) {
              await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate))
            }
          } catch (e) { 
            console.error("ICE candidate error:", e) 
          }
        })
        remove(candidatesRef)
      }
    })

    return () => {
      off(callRef)
      off(candidatesRef)
    }
  }, [user, db, allUsers, callState.status, userSettings])

  const startCallTimer = () => {
    callAudioRef.current?.pause()
    if (callIntervalRef.current) clearInterval(callIntervalRef.current)
    callIntervalRef.current = setInterval(() => {
      setCallState(prev => ({ ...prev, duration: prev.duration + 1 }))
    }, 1000)
  }

  const getChatId = useCallback((uid1: string, uid2: string) => [uid1, uid2].sort().join('_'), [])

  const activeEntity = useMemo(() => {
    if (activeChatType === 'direct') return allUsers.find(u => u.uid === activeChatId)
    return myGroups.find(g => g.groupId === activeChatId)
  }, [allUsers, myGroups, activeChatId, activeChatType])

  // Message Listener with Pagination
  useEffect(() => {
    if (!user || !activeChatId) {
      setMessages([])
      setHasMoreMessages(true)
      setMessagesLimit(30)
      return
    }

    const chatId = activeChatType === 'direct' ? getChatId(user.uid, activeChatId) : activeChatId
    const messagesPath = activeChatType === 'direct' ? `messages/${chatId}` : `group_messages/${activeChatId}`
    const messagesRef = query(ref(db, messagesPath), limitToLast(messagesLimit))
    
    const userMetaPath = activeChatType === 'direct' ? `user_chats/${user.uid}/${activeChatId}` : `user_groups/${user.uid}/${activeChatId}`
    update(ref(db, userMetaPath), { unreadCount: 0 })

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val()
      const newMessages = data ? Object.values(data) : []
      setMessages(newMessages)
      setHasMoreMessages(newMessages.length >= messagesLimit)
      setIsLoadingMore(false)
    })

    const typingPath = activeChatType === 'direct' ? `typing/${chatId}` : `group_typing/${activeChatId}`
    const typingRef = ref(db, typingPath)
    const typingUnsubscribe = onValue(typingRef, (snapshot) => {
      const data = snapshot.val() || {}
      if (activeChatType === 'direct') {
        setTypingStatus(prev => ({ ...prev, [activeChatId]: !!data[activeChatId] }))
      } else {
        const othersTyping = Object.keys(data).filter(uid => uid !== user.uid && data[uid])
        setTypingStatus(prev => ({ ...prev, [activeChatId]: othersTyping.length > 0 ? othersTyping : false }))
      }
    })

    return () => {
      off(messagesRef)
      off(typingRef)
    }
  }, [user, activeChatId, activeChatType, db, messagesLimit, getChatId])

  useEffect(() => {
    if (!isLoadingMore) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isLoadingMore])

  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasMoreMessages) {
      setIsLoadingMore(true)
      setMessagesLimit(prev => prev + 30)
    }
  }, [isLoadingMore, hasMoreMessages])

  // Scroll detection for loading more
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget
    if (target.scrollTop === 0 && hasMoreMessages && !isLoadingMore) {
      handleLoadMore()
    }
  }

  const handleLogout = async () => {
    try {
      await signOut(auth)
      router.push('/auth')
    } catch (e) { console.error(e) }
  }

  // Audio/Video Calling Logic
  const initiateCall = async (type: 'audio' | 'video') => {
    if (!user || !activeChatId || activeChatType !== 'direct' || !activeEntity) return
    
    setCallState({
      status: 'calling',
      type,
      targetId: activeChatId,
      targetData: activeEntity,
      isMuted: false,
      isCameraOff: false,
      duration: 0
    })

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: type === 'video' 
      })
      setLocalStream(stream)

      const pc = new RTCPeerConnection(RTC_CONFIG)
      peerConnectionRef.current = pc

      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          push(ref(db, `call_candidates/${activeChatId}`), event.candidate.toJSON())
        }
      }

      pc.ontrack = (event) => {
        setRemoteStream(event.streams[0])
      }

      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      const callData = {
        callerId: user.uid,
        callerName: currentUserData?.username || 'Node',
        callerPhoto: currentUserData?.profilePhoto || '',
        type,
        status: 'calling',
        offer: { sdp: offer.sdp, type: offer.type },
        timestamp: serverTimestamp()
      }

      // Caller writes to receiver's path to ring them
      await set(ref(db, `calls/${activeChatId}`), callData)
      // Caller also records their own outgoing call state to prevent UI glitches
      await set(ref(db, `calls/${user.uid}`), { ...callData, status: 'calling_out', targetId: activeChatId })

    } catch (e) {
      console.error("Media error:", e)
      toast({ variant: "destructive", title: "Media Access Denied", description: "Protocol requires camera/mic permissions." })
      setCallState(prev => ({ ...prev, status: 'idle' }))
    }
  }

  const acceptCall = async () => {
    if (!user || !db || callState.status !== 'ringing') return
    callAudioRef.current?.pause()
    
    const callerId = callState.targetId
    if (!callerId) return

    try {
      const callSnap = await get(ref(db, `calls/${user.uid}`))
      const callData = callSnap.val()
      if (!callData) return

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: callData.type === 'video' 
      })
      setLocalStream(stream)

      const pc = new RTCPeerConnection(RTC_CONFIG)
      peerConnectionRef.current = pc

      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          push(ref(db, `call_candidates/${callerId}`), event.candidate.toJSON())
        }
      }

      pc.ontrack = (event) => {
        setRemoteStream(event.streams[0])
      }

      await pc.setRemoteDescription(new RTCSessionDescription(callData.offer))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)

      const answerData = {
        status: 'accepted',
        answer: { sdp: answer.sdp, type: answer.type }
      }

      await update(ref(db, `calls/${callerId}`), answerData)
      await update(ref(db, `calls/${user.uid}`), answerData)
      
      setCallState(prev => ({ ...prev, status: 'connected' }))
      startCallTimer()

    } catch (e) {
      console.error("Accept error:", e)
      rejectCall()
    }
  }

  const rejectCall = async () => {
    if (!user || !callState.targetId) return
    callAudioRef.current?.pause()
    try {
      const targetId = callState.targetId
      await remove(ref(db, `calls/${user.uid}`))
      await remove(ref(db, `calls/${targetId}`))
    } catch (e) { console.error(e) }
    cleanupCall()
  }

  const endCall = async () => {
    if (!user || !callState.targetId) return
    callAudioRef.current?.pause()
    try {
      const targetId = callState.targetId
      await update(ref(db, `calls/${user.uid}`), { status: 'ended' })
      await update(ref(db, `calls/${targetId}`), { status: 'ended' })
      setTimeout(() => {
        remove(ref(db, `calls/${user.uid}`))
        remove(ref(db, `calls/${targetId}`))
      }, 1000)
    } catch (e) { console.error(e) }
    cleanupCall()
  }

  const cleanupCall = () => {
    callAudioRef.current?.pause()
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close()
      peerConnectionRef.current = null
    }
    if (localStream) {
      localStream.getTracks().forEach(t => t.stop())
      setLocalStream(null)
    }
    if (callIntervalRef.current) clearInterval(callIntervalRef.current)
    setRemoteStream(null)
    setCallState({
      status: 'idle',
      type: 'audio',
      targetId: null,
      targetData: null,
      isMuted: false,
      isCameraOff: false,
      duration: 0
    })
  }

  const toggleMute = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setCallState(prev => ({ ...prev, isMuted: !audioTrack.enabled }))
      }
    }
  }

  const toggleCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled
        setCallState(prev => ({ ...prev, isCameraOff: !videoTrack.enabled }))
      }
    }
  }

  const handleCreateGroup = async () => {
    if (!newGroupData.name.trim() || !user) return
    const groupId = `group_${Date.now()}`
    const timestamp = serverTimestamp()
    
    const membersMap: Record<string, boolean> = { [user.uid]: true }
    newGroupData.members.forEach(uid => membersMap[uid] = true)
    
    const groupPayload = {
      groupId,
      name: newGroupData.name,
      description: newGroupData.description || 'A decentralized cluster for collaboration.',
      photo: `https://picsum.photos/seed/${groupId}/200`,
      createdBy: user.uid,
      createdAt: timestamp,
      members: membersMap,
      admins: { [user.uid]: true }
    }

    try {
      await set(ref(db, `groups/${groupId}`), groupPayload)
      const userUpdates: Record<string, any> = {}
      Object.keys(membersMap).forEach(uid => {
        userUpdates[`user_groups/${uid}/${groupId}`] = {
          groupId,
          unreadCount: 0,
          joinedAt: timestamp,
          lastMessage: 'Cluster Initialized'
        }
      })
      await update(ref(db), userUpdates)
      
      setIsCreatingGroup(false)
      setNewGroupData({ name: '', description: '', members: [] })
      toast({ title: "Cluster Synced", description: "Successfully established a new encrypted node group." })
      setActiveChatId(groupId)
      setActiveChatType('group')
    } catch (e) {
      toast({ variant: "destructive", title: "Protocol Error", description: "Failed to initialize cluster link." })
    }
  }

  const handleGroupAction = async (action: 'kick' | 'promote' | 'leave' | 'delete', targetUid?: string) => {
    if (!activeChatId || !user) return
    const group = activeEntity
    const isAdmin = group?.admins?.[user.uid]

    try {
      if (action === 'leave') {
        await remove(ref(db, `user_groups/${user.uid}/${activeChatId}`))
        await remove(ref(db, `groups/${activeChatId}/members/${user.uid}`))
        if (group?.admins?.[user.uid]) await remove(ref(db, `groups/${activeChatId}/admins/${user.uid}`))
        setActiveChatId(null)
        setShowGroupInfo(false)
      } else if (action === 'delete' && isAdmin) {
        const members = Object.keys(group?.members || {})
        const updates: Record<string, any> = {}
        members.forEach(uid => updates[`user_groups/${uid}/${activeChatId}`] = null)
        updates[`groups/${activeChatId}`] = null
        updates[`group_messages/${activeChatId}`] = null
        await update(ref(db), updates)
        setActiveChatId(null)
        setShowGroupInfo(false)
      } else if (action === 'kick' && isAdmin && targetUid) {
        await remove(ref(db, `user_groups/${targetUid}/${activeChatId}`))
        await remove(ref(db, `groups/${activeChatId}/members/${targetUid}`))
      }
    } catch (e) { console.error(e) }
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
      audioContextRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 64
      source.connect(analyser)
      analyserRef.current = analyser
      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      const updateVisualizer = () => {
        if (!analyserRef.current) return
        analyserRef.current.getByteFrequencyData(dataArray)
        setVisualizerData(Array.from(dataArray).slice(0, 30).map(v => Math.max(5, (v / 255) * 40)))
        animationFrameRef.current = requestAnimationFrame(updateVisualizer)
      }
      updateVisualizer()
      mediaRecorder.ondataavailable = e => audioChunksRef.current.push(e.data)
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        if (audioBlob.size > 100) await sendMediaNode(audioBlob, 'audio')
        stream.getTracks().forEach(t => t.stop())
        if (audioContextRef.current) audioContextRef.current.close()
      }
      mediaRecorder.start(); setIsRecording(true); setRecordingDuration(0)
      recordingIntervalRef.current = setInterval(() => setRecordingDuration(p => p + 1), 1000)
    } catch (e) { toast({ variant: "destructive", title: "Access Denied" }) }
  }

  const stopRecording = (shouldCancel = false) => {
    if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current)
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current)
    if (mediaRecorderRef.current) {
      if (shouldCancel) audioChunksRef.current = []
      mediaRecorderRef.current.stop()
    }
    setIsRecording(false)
  }

  const sendMediaNode = async (file: Blob | File, type: 'image' | 'video' | 'audio' | 'file') => {
    if (!user || !activeChatId) return
    setIsUploading(true); setUploadProgress(20)
    try {
      if (file.size > 10 * 1024 * 1024) {
        toast({ variant: "destructive", title: "Transmission Overload", description: "Media exceeds 10MB uplink capacity." })
        return
      }

      const reader = new FileReader()
      const mediaData = await new Promise<string>(r => { 
        reader.onload = () => r(reader.result as string)
        reader.readAsDataURL(file)
      })
      
      const messagesPath = activeChatType === 'direct' ? `messages/${getChatId(user.uid, activeChatId)}` : `group_messages/${activeChatId}`
      const newMessageRef = push(ref(db, messagesPath))
      const timestamp = serverTimestamp()
      const msgData = {
        messageId: newMessageRef.key, senderId: user.uid, receiverId: activeChatId, text: type === 'audio' ? 'Voice Transmission' : (file as File).name || `${type} module`,
        timestamp, seen: false, delivered: true, senderName: currentUserData?.username, senderPhoto: currentUserData?.profilePhoto,
        media: { type, data: mediaData, name: (file as File).name || `transmission_${Date.now()}`, size: file.size }
      }
      await set(newMessageRef, msgData)
      
      if (activeChatType === 'direct') {
        push(ref(db, `notifications/${activeChatId}`), {
          type: 'message',
          senderId: user.uid,
          senderName: currentUserData?.username,
          text: `[${type.toUpperCase()}] Received`,
          timestamp: Date.now(),
          readStatus: 'unread'
        })
      }

      const updates: Record<string, any> = {}
      const lastMsg = `[${type.toUpperCase()}]`
      if (activeChatType === 'direct') {
        updates[`user_chats/${user.uid}/${activeChatId}/lastMessage`] = lastMsg
        updates[`user_chats/${activeChatId}/${user.uid}/lastMessage`] = lastMsg
        updates[`user_chats/${user.uid}/${activeChatId}/timestamp`] = timestamp
        updates[`user_chats/${activeChatId}/${user.uid}/timestamp`] = timestamp
      } else if (activeEntity) {
        Object.keys(activeEntity?.members || {}).forEach(uid => {
          updates[`user_groups/${uid}/${activeChatId}/lastMessage`] = lastMsg
          updates[`user_groups/${uid}/${activeChatId}/timestamp`] = timestamp
          if (uid !== user.uid) {
            get(ref(db, `user_groups/${uid}/${activeChatId}/unreadCount`)).then(s => {
              const currentUnread = s.val() || 0
              update(ref(db, `user_groups/${uid}/${activeChatId}`), { unreadCount: currentUnread + 1 })
            })
            
            push(ref(db, `notifications/${uid}`), {
              type: 'message',
              senderId: user.uid,
              senderName: activeEntity.name,
              text: `${currentUserData?.username}: [${type.toUpperCase()}]`,
              timestamp: Date.now(),
              readStatus: 'unread'
            })
          }
        })
      }
      await update(ref(db), updates)
    } finally { setIsUploading(false); setUploadProgress(0) }
  }

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!message.trim() || !user || !activeChatId) return
    const chatId = activeChatType === 'direct' ? getChatId(user.uid, activeChatId) : activeChatId
    const messagesPath = activeChatType === 'direct' ? `messages/${chatId}` : `group_messages/${activeChatId}`
    
    if (editingMessage) {
      update(ref(db, `${messagesPath}/${editingMessage.messageId}`), { text: message, edited: true })
      setEditingMessage(null); setMessage(''); return
    }

    const newMessageRef = push(ref(db, messagesPath))
    const timestamp = serverTimestamp()
    const msgData: any = {
      messageId: newMessageRef.key, senderId: user.uid, receiverId: activeChatId, text: message,
      timestamp, seen: false, delivered: true, senderName: currentUserData?.username, senderPhoto: currentUserData?.profilePhoto
    }
    if (replyingTo) {
      msgData.replyToId = replyingTo.messageId
      msgData.replyToText = replyingTo.text
      msgData.replyToSender = replyingTo.senderName || 'Node'
    }

    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = message.match(urlRegex);
    const firstUrl = urls?.[0];

    set(newMessageRef, msgData)

    if (activeChatType === 'direct') {
      push(ref(db, `notifications/${activeChatId}`), {
        type: 'message',
        senderId: user.uid,
        senderName: currentUserData?.username,
        text: message,
        timestamp: Date.now(),
        readStatus: 'unread'
      })
    }

    const updates: Record<string, any> = {}
    if (activeChatType === 'direct') {
      updates[`user_chats/${user.uid}/${activeChatId}/lastMessage`] = message
      updates[`user_chats/${activeChatId}/${user.uid}/lastMessage`] = message
      updates[`user_chats/${user.uid}/${activeChatId}/timestamp`] = timestamp
    } else if (activeEntity) {
      Object.keys(activeEntity?.members || {}).forEach(uid => {
        updates[`user_groups/${uid}/${activeChatId}/lastMessage`] = message
        updates[`user_groups/${uid}/${activeChatId}/timestamp`] = timestamp
        if (uid !== user.uid) {
           get(ref(db, `user_groups/${uid}/${activeChatId}/unreadCount`)).then(s => {
             const count = s.val() || 0
             update(ref(db, `user_groups/${uid}/${activeChatId}`), { unreadCount: count + 1 })
           })

           push(ref(db, `notifications/${uid}`), {
              type: 'message',
              senderId: user.uid,
              senderName: activeEntity.name,
              text: `${currentUserData?.username}: ${message}`,
              timestamp: Date.now(),
              readStatus: 'unread'
            })
        }
      })
    }
    update(ref(db), updates)
    setMessage(''); setReplyingTo(null); handleTyping(false)

    if (firstUrl) {
      try {
        const metadata = await getLinkMetadata({ url: firstUrl });
        if (metadata && (metadata.title || metadata.description || metadata.image)) {
          update(ref(db, `${messagesPath}/${newMessageRef.key}`), { linkPreview: metadata });
        }
      } catch (e) {
        console.error('Link preview failed:', e);
      }
    }
  }

  const handleTyping = (isTyping: boolean) => {
    if (!user || !activeChatId) return
    const typingPath = activeChatType === 'direct' ? `typing/${getChatId(user.uid, activeChatId)}/${user.uid}` : `group_typing/${activeChatId}/${user.uid}`
    set(ref(db, typingPath), isTyping)
    if (isTyping) {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = setTimeout(() => set(ref(db, typingPath), false), 3000)
    }
  }

  const handleAction = (type: string, msg: any) => {
    const chatId = activeChatType === 'direct' ? getChatId(user.uid, activeChatId!) : activeChatId!
    const messagesPath = activeChatType === 'direct' ? `messages/${chatId}` : `group_messages/${chatId}`
    switch(type) {
      case 'reply': setReplyingTo(msg); break
      case 'edit': if (msg.senderId === user.uid && !msg.media) { setEditingMessage(msg); setMessage(msg.text); } break
      case 'delete_everyone': update(ref(db, `${messagesPath}/${msg.messageId}`), { text: "Transmission Redacted", deleted: true, media: null, linkPreview: null }); break
      case 'copy': if (typeof window !== 'undefined') { navigator.clipboard.writeText(msg.text); toast({ title: "Copied" }); } break
    }
    setActiveMenuId(null)
  }

  const sortedUsers = useMemo(() => {
    const queryLower = searchQuery.toLowerCase()
    return [...allUsers]
      .sort((a, b) => (chatMetadata[b.uid]?.timestamp || 0) - (chatMetadata[a.uid]?.timestamp || 0))
      .filter(u => {
        const nameMatch = (u.name || "").toLowerCase().includes(queryLower)
        const usernameMatch = (u.username || "").toLowerCase().includes(queryLower)
        return nameMatch || usernameMatch
      })
  }, [allUsers, chatMetadata, searchQuery])

  const sortedGroups = useMemo(() => {
    const queryLower = searchQuery.toLowerCase()
    return [...myGroups].sort((a, b) => (groupMetadata[b.groupId]?.timestamp || 0) - (groupMetadata[a.groupId]?.timestamp || 0))
      .filter(g => (g.name || "").toLowerCase().includes(queryLower))
  }, [myGroups, groupMetadata, searchQuery])

  const filteredMessages = useMemo(() => {
    if (!msgSearchQuery.trim()) return messages
    return messages.filter(m => (m.text || "").toLowerCase().includes(msgSearchQuery.toLowerCase()))
  }, [messages, msgSearchQuery])

  const renderMedia = (media: any) => {
    if (!media) return null
    switch (media.type) {
      case 'image': return <div className="relative rounded-xl overflow-hidden cursor-pointer" onClick={() => setPreviewMedia(media)}><img src={media.data} className="max-w-full rounded-xl border border-white/10" alt="Transmission" loading="lazy" /></div>
      case 'video': return <div className="rounded-xl overflow-hidden border border-white/10 bg-black/20"><video src={media.data} controls className="max-w-full max-h-[300px]" /></div>
      case 'audio': return <FuturisticAudioPlayer src={media.data} name={media.name} />
      default: return <div className="flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-xl"><FileText className="w-6 h-6 text-white/40" /><div><p className="text-sm font-bold text-white">{media.name}</p></div></div>
    }
  }

  if (loading) return <div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-12 h-12 text-primary animate-spin" /></div>
  if (!user) return null

  return (
    <div className="h-screen bg-background flex p-2 md:p-4 gap-2 md:gap-4 overflow-hidden relative">
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
      
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-destructive text-white py-1 text-center text-[10px] uppercase font-bold tracking-widest flex items-center justify-center gap-2">
          <WifiOff className="w-3 h-3" /> Node Connection Severed - Offline
        </div>
      )}

      {/* Sidebar Nav */}
      <aside className="hidden sm:flex w-20 glass rounded-3xl flex-col items-center py-8 gap-10 z-20 border-white/5">
        <Link href="/dashboard" className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center neon-glow-purple border border-primary/50 cursor-pointer">
          <MessageSquare className="w-6 h-6 text-white" />
        </Link>
        <nav className="flex flex-col items-center gap-6 flex-1">
          <button onClick={() => setIsCreatingGroup(true)} className="p-3 rounded-2xl bg-white/5 text-primary hover:bg-primary hover:text-white transition-all">
            <Plus className="w-6 h-6" />
          </button>
          <div className="p-3 rounded-2xl bg-transparent text-white/40 cursor-pointer hover:bg-white/5 transition-all">
            <Link href="/settings">
              <Settings className="w-6 h-6" />
            </Link>
          </div>
        </nav>
        <button onClick={handleLogout} className="p-3 rounded-2xl text-destructive/40 hover:text-destructive transition-all"><LogOut className="w-6 h-6" /></button>
      </aside>

      {/* List Sidebar */}
      <aside className={cn("w-full md:w-[380px] flex flex-col gap-4 z-10", isMobile && !showChatList && "hidden")}>
        <GlassCard className="h-full flex flex-col p-0 border-white/5">
          <Tabs defaultValue="direct" className="flex-1 flex flex-col overflow-hidden">
            <div className="p-4 md:p-6 border-b border-white/5">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-headline font-bold text-white uppercase tracking-wider">Aether Feeds</h2>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="p-2 rounded-lg hover:bg-white/5 cursor-pointer text-white/40 outline-none">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-[#0a0c10] border-white/10 text-white min-w-[180px] z-[100]">
                    <DropdownMenuItem onClick={() => setIsCreatingGroup(true)} className="gap-3 py-3">
                      <Plus className="w-4 h-4 text-primary" /> Initialize Cluster
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="gap-3 py-3">
                      <Link href="/settings" className="flex items-center w-full">
                        <Settings className="w-4 h-4 text-primary" /> Node Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-white/5" />
                    <DropdownMenuItem onClick={handleLogout} className="gap-3 py-3 text-destructive">
                      <LogOut className="w-4 h-4" /> Sever Link
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Scan ID..." className="bg-white/5 border-transparent pl-10 h-10 rounded-xl text-white" />
              </div>
              <TabsList className="w-full bg-white/5 p-1 rounded-xl h-11">
                <TabsTrigger value="direct" className="flex-1 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Nodes</TabsTrigger>
                <TabsTrigger value="group" className="flex-1 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">Clusters</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="direct" className="flex-1 overflow-y-auto px-4 py-4 space-y-2 mt-0">
              {isInitialLoading ? (
                [...Array(6)].map((_, i) => (
                  <div key={i} className="flex items-center gap-4 p-4 rounded-2xl">
                    <Skeleton className="w-12 h-12 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-3 w-40" />
                    </div>
                  </div>
                ))
              ) : sortedUsers.length > 0 ? (
                sortedUsers.map(u => {
                  const meta = chatMetadata[u.uid] || {}
                  const isTyping = typingStatus[u.uid] === true
                  return (
                    <div key={u.uid} onClick={() => { setActiveChatId(u.uid); setActiveChatType('direct'); if(isMobile) setShowChatList(false) }}
                      className={cn("flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all border border-transparent", activeChatId === u.uid ? "bg-primary/20 border-primary/20" : "hover:bg-white/5")}>
                      <div className="relative">
                        <Avatar className="w-12 h-12 border-2 border-white/5"><AvatarImage src={u.profilePhoto || `https://picsum.photos/seed/${u.uid}/200`} /></Avatar>
                        <div className={cn("absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-card", u.onlineStatus === 'online' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" : "bg-white/20")} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1"><span className="font-bold text-white text-sm truncate">{u.username}</span><span className="text-[9px] text-white/30 uppercase">{meta.timestamp ? format(new Date(meta.timestamp), 'HH:mm') : ''}</span></div>
                        <p className={cn("text-xs truncate", isTyping ? "text-primary italic" : "text-white/40")}>{isTyping ? "Transmitting..." : (meta.lastMessage || "No transmission")}</p>
                      </div>
                      {meta.unreadCount > 0 && <Badge className="bg-primary text-white text-[10px] h-5 min-w-[20px] flex items-center justify-center rounded-full animate-pulse-neon">{meta.unreadCount}</Badge>}
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-20 text-white/20 text-xs">No active nodes found</div>
              )}
            </TabsContent>

            <TabsContent value="group" className="flex-1 overflow-y-auto px-4 py-4 space-y-2 mt-0">
              {sortedGroups.map(g => {
                const meta = groupMetadata[g.groupId] || {}
                const typing = typingStatus[g.groupId]
                return (
                  <div key={g.groupId} onClick={() => { setActiveChatId(g.groupId); setActiveChatType('group'); if(isMobile) setShowChatList(false) }}
                    className={cn("flex items-center gap-4 p-4 rounded-2xl cursor-pointer transition-all border border-transparent", activeChatId === g.groupId ? "bg-primary/20 border-primary/20" : "hover:bg-white/5")}>
                    <Avatar className="w-12 h-12 border-2 border-white/5"><AvatarImage src={g.photo} /></Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1"><span className="font-bold text-white text-sm truncate">{g.name}</span><span className="text-[9px] text-white/30 uppercase">{meta.timestamp ? format(new Date(meta.timestamp), 'HH:mm') : ''}</span></div>
                      <p className={cn("text-xs truncate", typing ? "text-primary italic" : "text-white/40")}>{typing ? "Cluster transmitting..." : (meta.lastMessage || "Encrypted cluster")}</p>
                    </div>
                    {meta.unreadCount > 0 && <Badge className="bg-primary text-white text-[10px] h-5 min-w-[20px] flex items-center justify-center rounded-full animate-pulse-neon">{meta.unreadCount}</Badge>}
                  </div>
                )
              })}
            </TabsContent>
          </Tabs>
        </GlassCard>
      </aside>

      {/* Chat Area */}
      <main className={cn("flex-1 flex flex-col gap-4 z-10", isMobile && showChatList && "hidden")}>
        <GlassCard className="flex-1 flex flex-col p-0 border-white/5 overflow-hidden">
          {activeEntity ? (
            <>
              <div className="p-4 md:p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.01]">
                <div className="flex items-center gap-4">
                  {isMobile && <button onClick={() => setShowChatList(true)} className="p-2 -ml-2 text-white/40"><ArrowLeft className="w-5 h-5" /></button>}
                  <div className="relative">
                    <Avatar className="w-12 h-12 border-2 border-primary/20"><AvatarImage src={activeChatType === 'direct' ? (activeEntity.profilePhoto || `https://picsum.photos/seed/${activeEntity.uid}/200`) : activeEntity.photo} /></Avatar>
                    {activeChatType === 'direct' && activeEntity.onlineStatus === 'online' && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-[#050608]" />}
                  </div>
                  <div><h3 className="text-lg font-headline font-bold text-white leading-none">{activeChatType === 'direct' ? activeEntity.username : activeEntity.name}</h3></div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden lg:flex relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/20" />
                    <input value={msgSearchQuery} onChange={e => setMsgSearchQuery(e.target.value)} placeholder="Search..." className="h-9 bg-white/5 border border-white/5 pl-9 w-40 rounded-xl text-xs text-white focus:w-60 transition-all outline-none" />
                  </div>
                  {activeChatType === 'direct' && (
                    <>
                      <button onClick={() => initiateCall('audio')} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60"><Phone className="w-5 h-5" /></button>
                      <button onClick={() => initiateCall('video')} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60"><Video className="w-5 h-5" /></button>
                    </>
                  )}
                  {activeChatType === 'group' && <button onClick={() => setShowGroupInfo(true)} className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/60"><Info className="w-5 h-5" /></button>}
                </div>
              </div>

              <div 
                ref={chatScrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 bg-gradient-to-b from-transparent to-white/[0.02] scroll-smooth"
              >
                {isLoadingMore && (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-6 h-6 text-primary animate-spin" />
                  </div>
                )}
                
                {filteredMessages.map((msg, i) => {
                  const isMe = msg.senderId === user.uid
                  return (
                    <div key={msg.messageId || i} className={cn("flex gap-3 md:gap-4 max-w-[85%]", isMe ? "flex-row-reverse ml-auto" : "")}>
                      {!isMe && activeChatType === 'group' && <Avatar className="w-8 h-8 self-end"><AvatarImage src={msg.senderPhoto} /><AvatarFallback>{(msg.senderName || 'U')[0]}</AvatarFallback></Avatar>}
                      <div className={cn("space-y-2 flex flex-col relative group/msg", isMe ? "items-end" : "items-start")}>
                        {!isMe && activeChatType === 'group' && <span className="text-[10px] font-bold text-primary/60 ml-1">{msg.senderName}</span>}
                        {msg.replyToId && <div className="px-3 py-1.5 bg-white/5 border-l-2 border-primary/40 rounded-t-xl text-[10px] text-white/40 mb-[-8px] max-w-full truncate"><span className="font-bold text-primary/60 block mb-0.5">{msg.replyToSender}</span>{msg.replyToText}</div>}
                        
                        <div className="relative group/actions flex items-center gap-2">
                          <div 
                            className={cn(
                              "p-4 text-sm shadow-xl backdrop-blur-md rounded-2xl transition-all flex flex-col gap-2 relative",
                              isMe ? "bg-primary/20 border border-primary/20 text-white rounded-br-none" : "bg-white/5 border border-white/5 text-white/80 rounded-bl-none"
                            )}
                          >
                            {msg.media ? renderMedia(msg.media) : (
                              <div className="space-y-1">
                                <span>{msg.text}</span>
                                {msg.linkPreview && <FuturisticLinkPreview metadata={msg.linkPreview} />}
                              </div>
                            )}
                            {msg.edited && <span className="text-[8px] opacity-30 italic">(edited)</span>}
                          </div>

                          <div className={cn(
                            "flex items-center",
                            isMe ? "order-first" : "order-last"
                          )}>
                            <DropdownMenu open={activeMenuId === msg.messageId} onOpenChange={(open) => setActiveMenuId(open ? msg.messageId : null)}>
                              <DropdownMenuTrigger asChild>
                                <button 
                                  className={cn(
                                    "p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/40 transition-opacity",
                                    activeMenuId === msg.messageId ? "opacity-100" : "opacity-100 md:opacity-0 group-hover/msg:opacity-100"
                                  )}
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent className="bg-[#0a0c10] border-white/10 text-white min-w-[140px] z-[100]">
                                <DropdownMenuItem onClick={() => handleAction('reply', msg)} className="gap-2"><Reply className="w-3.5 h-3.5" /> Reply</DropdownMenuItem>
                                {isMe && !msg.media && <DropdownMenuItem onClick={() => handleAction('edit', msg)} className="gap-2"><Edit2 className="w-3.5 h-3.5" /> Edit</DropdownMenuItem>}
                                <DropdownMenuItem onClick={() => handleAction('copy', msg)} className="gap-2"><Copy className="w-3.5 h-3.5" /> Copy</DropdownMenuItem>
                                {isMe && <DropdownMenuItem onClick={() => handleAction('delete_everyone', msg)} className="gap-2 text-destructive"><Trash2 className="w-3.5 h-3.5" /> Delete</DropdownMenuItem>}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>

                        <span className="text-[8px] text-white/20 font-bold uppercase">{msg.timestamp ? format(new Date(msg.timestamp), 'HH:mm') : '...'}</span>
                      </div>
                    </div>
                  )
                })}
                <div ref={messagesEndRef} />
              </div>

              <div className="p-4 md:p-6 border-t border-white/5 bg-white/[0.01]">
                {isRecording ? (
                  <div className="glass bg-primary/10 p-4 rounded-[2rem] border-primary/20 flex items-center gap-4 animate-in slide-in-from-bottom-4">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-destructive/10 rounded-full border border-destructive/20"><div className="w-2 h-2 rounded-full bg-destructive animate-pulse" /><span className="text-xs font-bold text-destructive font-mono">{Math.floor(recordingDuration / 60)}:{String(recordingDuration % 60).padStart(2, '0')}</span></div>
                    <div className="flex-1 flex items-end gap-1 h-8">{visualizerData.map((l, i) => <div key={i} className="flex-1 bg-primary rounded-full transition-all duration-75" style={{ height: `${l}%` }} />)}</div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => stopRecording(true)} className="p-2.5 rounded-full hover:bg-destructive/10 text-white/40 hover:text-destructive"><Trash className="w-5 h-5" /></button>
                      <NeonButton onClick={() => stopRecording(false)} className="h-11 w-11 rounded-full p-0"><Send className="w-5 h-5 rotate-45" /></NeonButton>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSendMessage} className="glass bg-white/[0.03] p-1.5 rounded-[2rem] border-white/5 flex items-center gap-2 focus-within:border-primary/30 transition-all">
                    <div className="flex items-center gap-1 pl-3">
                      <input type="file" ref={fileInputRef} className="hidden" onChange={e => {const f=e.target.files?.[0]; if(f) sendMediaNode(f, f.type.startsWith('image') ? 'image' : 'file')}} />
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-full text-white/40 hover:text-white"><Paperclip className="w-5 h-5" /></button>
                    </div>
                    <Input value={message} onChange={e => { setMessage(e.target.value); handleTyping(true) }} onBlur={() => handleTyping(false)} placeholder="Transmitting..." className="bg-transparent border-none text-white focus-visible:ring-0 h-12" />
                    <div className="flex items-center gap-1 pr-1">
                      <button type="button" onClick={startRecording} className="p-2.5 rounded-full text-white/40 hover:text-primary"><Mic className="w-5 h-5" /></button>
                      <NeonButton type="submit" disabled={!message.trim()} className="h-11 w-11 rounded-full p-0 flex items-center justify-center ml-1">
                        {editingMessage ? <Check className="w-5 h-5" /> : <Send className="w-5 h-5 rotate-45 -translate-y-0.5" />}
                      </NeonButton>
                    </div>
                  </form>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-24 h-24 rounded-3xl bg-primary/10 flex items-center justify-center border border-primary/20 mb-6 animate-float"><MessageSquare className="w-12 h-12 text-primary" /></div>
              <h3 className="text-2xl font-headline font-bold text-white mb-2">Initialize Connection</h3>
              <p className="text-white/40 max-w-xs text-sm">Select a secure node or cluster to start an encrypted transmission session.</p>
            </div>
          )}
        </GlassCard>
      </main>

      {/* Call Overlay UI */}
      {callState.status !== 'idle' && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 md:p-12 animate-in fade-in zoom-in duration-300">
          <div className="absolute inset-0 bg-black/90 backdrop-blur-3xl" />
          
          <GlassCard className="relative w-full max-w-4xl h-full flex flex-col items-center justify-between p-8 md:p-12 border-primary/20 shadow-[0_0_100px_rgba(var(--primary),0.1)] overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-accent" />
            <DialogHeader className="sr-only">
               <DialogTitle>Futuristic Uplink</DialogTitle>
               <DialogDescription>Secure transmission session in progress.</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-center text-center gap-6 mt-12">
              <div className="relative">
                <div className={cn("absolute inset-0 bg-primary/30 rounded-full blur-3xl", (callState.status === 'ringing' || callState.status === 'calling') ? "animate-pulse" : "")} />
                <Avatar className="w-40 h-40 border-4 border-primary/20 shadow-2xl">
                  <AvatarImage src={callState.targetData?.profilePhoto} />
                  <AvatarFallback className="bg-primary/10 text-4xl text-white font-bold">{callState.targetData?.username?.[0]}</AvatarFallback>
                </Avatar>
                
                {/* Single persistent media element for audio/video playback */}
                <div className={cn("absolute inset-0 rounded-full overflow-hidden border-2 border-white/10", (callState.status === 'connected' && callState.type === 'video') ? "block" : "hidden")}>
                  <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                </div>
                {/* Always-present video element (handles audio too) for background playback when video is off */}
                {(callState.status !== 'idle' && (callState.status === 'connected' || callState.status === 'ringing' || callState.status === 'calling')) && (
                  <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />
                )}
              </div>
              <div>
                <h2 className="text-4xl font-headline font-bold text-white mb-2">{callState.targetData?.username}</h2>
                <p className="text-primary font-bold uppercase tracking-[0.3em] text-xs">
                  {callState.status === 'ringing' ? "Incoming Link" : 
                   callState.status === 'calling' ? "Initiating Uplink" : 
                   callState.status === 'connected' ? `Connection Active (${Math.floor(callState.duration / 60)}:${String(callState.duration % 60).padStart(2, '0')})` : "Syncing..."}
                </p>
              </div>
            </div>

            {callState.status === 'connected' && callState.type === 'video' && (
              <div className="absolute bottom-32 right-8 w-48 h-32 rounded-2xl border-2 border-white/10 overflow-hidden shadow-2xl z-10 group cursor-move">
                <video ref={localVideoRef} autoPlay playsInline muted className={cn("w-full h-full object-cover", callState.isCameraOff ? "opacity-0" : "opacity-100")} />
                {callState.isCameraOff && <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white/40"><VideoOff className="w-8 h-8" /></div>}
              </div>
            )}

            <div className="flex items-center gap-8 mb-12">
              {callState.status === 'ringing' ? (
                <>
                  <button onClick={rejectCall} className="w-20 h-20 rounded-full bg-destructive flex items-center justify-center shadow-[0_0_20px_rgba(var(--destructive),0.4)] hover:scale-110 transition-transform">
                    <PhoneOff className="w-8 h-8 text-white rotate-[135deg]" />
                  </button>
                  <button onClick={acceptCall} className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:scale-110 transition-transform">
                    <Phone className="w-8 h-8 text-white" />
                  </button>
                </>
              ) : (
                <div className="glass p-4 rounded-3xl flex items-center gap-6 border-white/10 shadow-2xl">
                  <button onClick={toggleMute} className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all", callState.isMuted ? "bg-destructive/20 text-destructive" : "bg-white/5 text-white/60 hover:text-white")}>
                    {callState.isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>
                  
                  {callState.type === 'video' && (
                    <button onClick={toggleCamera} className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all", callState.isCameraOff ? "bg-destructive/20 text-destructive" : "bg-white/5 text-white/60 hover:text-white")}>
                      {callState.isCameraOff ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
                    </button>
                  )}

                  <button onClick={endCall} className="w-20 h-20 rounded-2xl bg-destructive flex items-center justify-center shadow-lg hover:bg-destructive/80 transition-all">
                    <PhoneOff className="w-8 h-8 text-white rotate-[135deg]" />
                  </button>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      )}

      {/* Media Preview Modal */}
      {previewMedia && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300" onClick={() => setPreviewMedia(null)}>
          <div className="relative max-w-5xl w-full h-full flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <DialogHeader className="sr-only">
               <DialogTitle>Media Node Preview</DialogTitle>
               <DialogDescription>Full scale transmission data.</DialogDescription>
            </DialogHeader>
            {previewMedia.type === 'image' ? (
              <img src={previewMedia.data} className="max-w-full max-h-full object-contain rounded-xl shadow-2xl" alt="Preview" />
            ) : (
              <video src={previewMedia.data} controls autoPlay className="max-w-full max-h-full rounded-xl shadow-2xl" />
            )}
            <button onClick={() => setPreviewMedia(null)} className="absolute top-4 right-4 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* Cluster Creation Modal */}
      <Dialog open={isCreatingGroup} onOpenChange={setIsCreatingGroup}>
        <DialogContent className="bg-[#0a0c10] border-white/10 text-white rounded-3xl p-8 max-w-md z-[120]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-headline font-bold mb-4">Initialize Cluster</DialogTitle>
            <DialogDescription>Set up a new encrypted group for decentralized collaboration.</DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            <div className="space-y-2"><Label className="text-white/40 uppercase text-[10px] tracking-widest font-bold">Cluster ID</Label><Input value={newGroupData.name} onChange={e => setNewGroupData(p => ({...p, name: e.target.value}))} placeholder="Alpha_Force" className="bg-white/5 border-white/10" /></div>
            <div className="space-y-2"><Label className="text-white/40 uppercase text-[10px] tracking-widest font-bold">Description</Label><Input value={newGroupData.description} onChange={e => setNewGroupData(p => ({...p, description: e.target.value}))} placeholder="Secure channel for mission objectives." className="bg-white/5 border-white/10" /></div>
            <div className="space-y-4">
               <Label className="text-white/40 uppercase text-[10px] tracking-widest font-bold">Sync Members</Label>
               <div className="max-h-40 overflow-y-auto space-y-2 pr-2">
                 {allUsers.map(u => (
                   <div key={u.uid} className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
                      <div className="flex items-center gap-3"><Avatar className="w-8 h-8"><AvatarImage src={u.profilePhoto} /></Avatar><span className="text-sm font-bold">{u.username}</span></div>
                      <Checkbox checked={newGroupData.members.includes(u.uid)} onCheckedChange={checked => {
                        const members = checked ? [...newGroupData.members, u.uid] : newGroupData.members.filter(id => id !== u.uid)
                        setNewGroupData(p => ({...p, members}))
                      }} />
                   </div>
                 ))}
               </div>
            </div>
          </div>
          <DialogFooter className="mt-8"><NeonButton onClick={handleCreateGroup} className="w-full">Activate Cluster</NeonButton></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cluster Info Modal */}
      <Dialog open={showGroupInfo} onOpenChange={setShowGroupInfo}>
        <DialogContent className="bg-[#0a0c10] border-white/10 text-white rounded-3xl p-0 overflow-hidden max-w-lg z-[120]">
          <DialogHeader className="sr-only">
            <DialogTitle>Cluster Metadata</DialogTitle>
            <DialogDescription>View cluster node parameters and manage operatives.</DialogDescription>
          </DialogHeader>
          {activeEntity && (
            <div className="flex flex-col h-[80vh]">
              <div className="relative h-48">
                <Image src={activeEntity.photo} alt="Group" fill className="object-cover opacity-40 grayscale" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0c10] to-transparent" />
                <div className="absolute bottom-6 left-8 flex items-end gap-4">
                  <Avatar className="w-24 h-24 border-4 border-[#0a0c10] ring-2 ring-primary/40"><AvatarImage src={activeEntity.photo} /></Avatar>
                  <div className="mb-2"><h3 className="text-2xl font-headline font-bold">{activeEntity.name}</h3><p className="text-xs text-white/40 italic">{activeEntity.description}</p></div>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-8 space-y-8">
                <div>
                  <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mb-4">Cluster Operatives</h4>
                  <div className="space-y-3">
                    {Object.keys(activeEntity?.members || {}).map(uid => {
                      const u = allUsers.find(user => user.uid === uid) || (uid === user.uid ? currentUserData : null)
                      if (!u) return null
                      const isAdmin = activeEntity.admins?.[uid]
                      return (
                        <div key={uid} className="flex items-center justify-between group/member">
                          <div className="flex items-center gap-3">
                            <Avatar className="w-10 h-10"><AvatarImage src={u.profilePhoto} /></Avatar>
                            <div><p className="text-sm font-bold">{u.username}</p>{isAdmin && <Badge className="text-[8px] bg-primary/20 text-primary border-primary/40 h-4 mt-0.5">ADMIN</Badge>}</div>
                          </div>
                          {activeEntity.admins?.[user.uid] && uid !== user.uid && (
                            <DropdownMenu>
                              <DropdownMenuTrigger><MoreVertical className="w-4 h-4 text-white/20 hover:text-white" /></DropdownMenuTrigger>
                              <DropdownMenuContent className="bg-[#050608] border-white/10">
                                <DropdownMenuItem onClick={() => handleGroupAction('kick', uid)} className="text-destructive">Remove Node</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleGroupAction('promote', uid)}>Promote Admin</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
                <div className="pt-4 border-t border-white/5 space-y-4">
                  <NeonButton variant="ghost" onClick={() => handleGroupAction('leave')} className="w-full text-destructive border-destructive/20 hover:bg-destructive/10">Sever Cluster Link</NeonButton>
                  {activeEntity.admins?.[user.uid] && <button onClick={() => handleGroupAction('delete')} className="w-full text-center text-xs text-destructive/40 hover:text-destructive underline font-bold uppercase tracking-widest">Terminate Cluster Node</button>}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
