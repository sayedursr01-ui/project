
"use client"

import { useState } from 'react'
import { NeonButton } from '@/components/ui/neon-button'
import { GlassCard } from '@/components/chat/GlassCard'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MessageSquare, Mail, Lock, User, Github, Chrome, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true)

  return (
    <div className="min-h-screen relative flex items-center justify-center p-6 overflow-hidden">
      {/* Background Gradients */}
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
          
          <form className="space-y-6">
            {!isLogin && (
              <div className="space-y-2">
                <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Display Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input 
                    placeholder="Cipher" 
                    className="bg-white/[0.03] border-white/5 pl-10 focus:border-primary/50 focus:ring-primary/20 transition-all h-12"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Protocol Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input 
                  type="email" 
                  placeholder="name@aether.net" 
                  className="bg-white/[0.03] border-white/5 pl-10 focus:border-primary/50 focus:ring-primary/20 transition-all h-12"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-white/60 text-xs font-headline uppercase tracking-widest pl-1">Pass-Key</Label>
                {isLogin && <Link href="#" className="text-[10px] text-primary hover:underline">Lost Protocol?</Link>}
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <Input 
                  type="password" 
                  placeholder="••••••••" 
                  className="bg-white/[0.03] border-white/5 pl-10 focus:border-primary/50 focus:ring-primary/20 transition-all h-12"
                />
              </div>
            </div>

            <Link href="/dashboard" className="block">
              <NeonButton className="w-full h-12 font-headline font-bold text-base" variant={isLogin ? 'purple' : 'cyan'}>
                {isLogin ? 'Log In' : 'Sign Up'}
              </NeonButton>
            </Link>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-medium"><span className="bg-[#050608] px-4 text-white/30">Trusted Hubs</span></div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <button type="button" className="flex items-center justify-center gap-2 h-10 rounded-lg border border-white/5 bg-white/[0.02] hover:bg-white/5 transition-colors text-xs text-white/60">
                <Github className="w-4 h-4" /> Github
              </button>
              <button type="button" className="flex items-center justify-center gap-2 h-10 rounded-lg border border-white/5 bg-white/[0.02] hover:bg-white/5 transition-colors text-xs text-white/60">
                <Chrome className="w-4 h-4" /> Google
              </button>
            </div>
          </form>
        </GlassCard>

        <p className="mt-8 text-center text-sm text-white/30">
          {isLogin ? "New to the protocol? " : "Already connected? "}
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-primary hover:underline font-medium"
          >
            {isLogin ? "Initialize Node" : "Access Uplink"}
          </button>
        </p>
      </div>
    </div>
  )
}
