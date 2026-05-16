
"use client"

import { useState, useEffect } from 'react'
import { NeonButton } from '@/components/ui/neon-button'
import { GlassCard } from '@/components/chat/GlassCard'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MessageSquare, Mail, Lock, User, Github, Chrome, ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useFirebase, useUser } from '@/firebase'
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail
} from 'firebase/auth'
import { ref, set, get, serverTimestamp } from 'firebase/database'
import { useToast } from '@/hooks/use-toast'

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const [resetLoading, setResetLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  
  const router = useRouter()
  const { auth, db } = useFirebase()
  const { user, loading: authLoading } = useUser()
  const { toast } = useToast()

  // Redirect if already logged in
  useEffect(() => {
    if (user && !authLoading) {
      router.push('/dashboard')
    }
  }, [user, authLoading, router])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const validateSignup = async () => {
    if (!formData.name || !formData.username || !formData.email || !formData.password) {
      toast({ variant: "destructive", title: "Required Fields", description: "Please fill in all protocol parameters." })
      return false
    }
    if (formData.username.length < 3) {
      toast({ variant: "destructive", title: "Invalid Node ID", description: "Username must be at least 3 characters." })
      return false
    }
    if (formData.password.length < 6) {
      toast({ variant: "destructive", title: "Weak Pass-Key", description: "Password must be at least 6 characters." })
      return false
    }
    if (formData.password !== formData.confirmPassword) {
      toast({ variant: "destructive", title: "Mismatched Keys", description: "Passwords do not match." })
      return false
    }

    // Check for duplicate username in RTDB
    const usernameRef = ref(db, `usernames/${formData.username.toLowerCase()}`)
    const snapshot = await get(usernameRef)
    if (snapshot.exists()) {
      toast({ variant: "destructive", title: "Node ID Taken", description: "This username is already initialized in the Aether." })
      return false
    }

    return true
  }

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (isLogin) {
        if (!formData.email || !formData.password) {
          toast({ variant: "destructive", title: "Missing Credentials", description: "Please enter your protocol address and pass-key." })
          setLoading(false)
          return
        }
        await signInWithEmailAndPassword(auth, formData.email, formData.password)
        toast({ title: "Uplink Established", description: "Authentication protocol successful." })
        router.push('/dashboard')
      } else {
        const isValid = await validateSignup()
        if (!isValid) {
          setLoading(false)
          return
        }

        const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password)
        const newUser = userCredential.user

        await updateProfile(newUser, { displayName: formData.name })

        const userData = {
          uid: newUser.uid,
          name: formData.name,
          username: formData.username,
          email: formData.email,
          profilePhoto: `https://picsum.photos/seed/${newUser.uid}/200`,
          bio: "Initializing node bio...",
          onlineStatus: 'online',
          lastSeen: serverTimestamp(),
          createdAt: serverTimestamp()
        }

        await set(ref(db, `users/${newUser.uid}`), userData)
        await set(ref(db, `usernames/${formData.username.toLowerCase()}`), newUser.uid)

        toast({ title: "Node Initialized", description: "Your presence is now recorded in the decentralized network." })
        router.push('/dashboard')
      }
    } catch (error: any) {
      console.error(error)
      let errorMessage = "An unexpected error occurred during the transmission."
      
      if (error.code === 'auth/unauthorized-domain') {
        errorMessage = "This domain is not authorized. Go to Firebase Console > Authentication > Settings and add this URL to 'Authorized Domains'."
      } else if (error.code === 'auth/email-already-in-use') {
        errorMessage = "This protocol address is already registered."
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = "Invalid protocol address format."
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        errorMessage = "Invalid access credentials. Please verify your pass-key."
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = "Too many failed attempts. Protocol locked temporarily."
      }

      toast({ variant: "destructive", title: "Protocol Error", description: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setLoading(true)
    const provider = new GoogleAuthProvider()
    try {
      const result = await signInWithPopup(auth, provider)
      const user = result.user

      // Check if user exists in DB
      const userRef = ref(db, `users/${user.uid}`)
      const snapshot = await get(userRef)

      if (!snapshot.exists()) {
        const baseUsername = (user.displayName || user.email?.split('@')[0] || 'User').replace(/\s+/g, '').toLowerCase()
        const userData = {
          uid: user.uid,
          name: user.displayName || 'Anonymous Node',
          username: baseUsername,
          email: user.email,
          profilePhoto: user.photoURL || `https://picsum.photos/seed/${user.uid}/200`,
          bio: "Initializing node bio...",
          onlineStatus: 'online',
          lastSeen: serverTimestamp(),
          createdAt: serverTimestamp()
        }
        await set(ref(db, `users/${user.uid}`), userData)
        await set(ref(db, `usernames/${baseUsername}`), user.uid)
      } else {
        // Just update online status for existing users
        await set(ref(db, `users/${user.uid}/onlineStatus`), 'online')
        await set(ref(db, `users/${user.uid}/lastSeen`), serverTimestamp())
      }

      toast({ title: "Google Uplink Active", description: "Successfully synced with Google identity." })
      router.push('/dashboard')
    } catch (error: any) {
      console.error(error)
      let errorMessage = error.message
      if (error.code === 'auth/unauthorized-domain') {
        errorMessage = "Unauthorized domain. Add this URL to Firebase Console > Auth > Settings > Authorized Domains."
      }
      toast({ variant: "destructive", title: "Provider Error", description: errorMessage })
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!formData.email) {
      toast({ variant: "destructive", title: "Target Missing", description: "Please enter your protocol address (email) first." })
      return
    }
    setResetLoading(true)
    try {
      await sendPasswordResetEmail(auth, formData.email)
      toast({ title: "Transmission Sent", description: "Password recovery link has been beamed to your address." })
    } catch (error: any) {
      toast({ variant: "destructive", title: "Link Error", description: error.message })
    } finally {
      setResetLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-6 overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[20%] left-[20%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[150px] animate-pulse" />
        <div className="absolute bottom-[20%] right-[20%] w-[50%] h-[50%] bg-accent/10 rounded-full blur-[150px] animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      <Link href="/" className="absolute top-8 left-8 text-white/40 hover:text-white transition-colors flex items-center gap-2 group">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span className="text-sm font-medium">Return Home</span>
      </Link>

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        <div className="flex flex-col items-center gap-4 mb-10">
          <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center glass border-primary/40 shadow-2xl">
            <MessageSquare className="w-8 h-8 text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-3xl font-headline font-bold text-white tracking-tight">
              {isLogin ? 'Access Uplink' : 'Initialize Node'}
            </h1>
            <p className="text-white/40 text-sm mt-1">
              {isLogin ? 'Secure your session in the Aether' : 'Join the decentralized network protocol'}
            </p>
          </div>
        </div>

        <GlassCard className="border-white/10 shadow-2xl overflow-hidden relative group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-secondary opacity-50" />
          
          <form className="space-y-4" onSubmit={handleAuth}>
            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Legal Identity</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                    <Input 
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="John Doe" 
                      className="bg-white/[0.03] border-white/5 pl-10 h-12 text-white"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Display Name (Node ID)</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                    <Input 
                      name="username"
                      value={formData.username}
                      onChange={handleInputChange}
                      placeholder="Cipher" 
                      className="bg-white/[0.03] border-white/5 pl-10 h-12 text-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Protocol Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input 
                  name="email"
                  type="email" 
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="name@aether.net" 
                  className="bg-white/[0.03] border-white/5 pl-10 h-12 text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Pass-Key</Label>
                {isLogin && (
                  <button 
                    type="button" 
                    onClick={handleForgotPassword}
                    disabled={resetLoading}
                    className="text-[10px] text-primary hover:underline disabled:opacity-50"
                  >
                    {resetLoading ? 'Resetting...' : 'Lost Protocol?'}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input 
                  name="password"
                  type="password" 
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="••••••••" 
                  className="bg-white/[0.03] border-white/5 pl-10 h-12 text-white"
                />
              </div>
            </div>

            {!isLogin && (
              <div className="space-y-2">
                <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Verify Pass-Key</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input 
                    name="confirmPassword"
                    type="password" 
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="••••••••" 
                    className="bg-white/[0.03] border-white/5 pl-10 h-12 text-white"
                  />
                </div>
              </div>
            )}

            <NeonButton 
              type="submit"
              disabled={loading}
              className="w-full h-12 font-headline font-bold text-base mt-4" 
              variant={isLogin ? 'purple' : 'cyan'}
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isLogin ? 'Log In' : 'Sign Up')}
            </NeonButton>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-medium"><span className="bg-[#050608] px-4 text-white/30">Trusted Hubs</span></div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button 
                type="button" 
                className="flex items-center justify-center gap-2 h-10 rounded-lg border border-white/5 bg-white/[0.02] hover:bg-white/5 transition-colors text-xs text-white/60"
              >
                <Github className="w-4 h-4" /> Github
              </button>
              <button 
                type="button" 
                onClick={handleGoogleSignIn}
                className="flex items-center justify-center gap-2 h-10 rounded-lg border border-white/5 bg-white/[0.02] hover:bg-white/5 transition-colors text-xs text-white/60"
              >
                <Chrome className="w-4 h-4" /> Google
              </button>
            </div>
          </form>
        </GlassCard>

        <p className="mt-8 text-center text-sm text-white/30">
          {isLogin ? "New to the protocol? " : "Already connected? "}
          <button 
            onClick={() => {
              setIsLogin(!isLogin)
              setFormData({ name: '', username: '', email: '', password: '', confirmPassword: '' })
            }}
            className="text-primary hover:underline font-medium"
          >
            {isLogin ? "Initialize Node" : "Access Uplink"}
          </button>
        </p>
      </div>
    </div>
  )
}
