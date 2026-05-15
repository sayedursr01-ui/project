
"use client"

import { useState, useEffect } from 'react'
import { NeonButton } from '@/components/ui/neon-button'
import { GlassCard } from '@/components/chat/GlassCard'
import { Sparkles, ArrowRight, MessageSquare, Zap, Shield, Cpu, Github, Twitter, Chrome } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

export default function LandingPage() {
  const [showSplash, setShowSplash] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const timer = setTimeout(() => setShowSplash(false), 2500)
    return () => clearTimeout(timer)
  }, [])

  if (!mounted) return null

  if (showSplash) {
    return (
      <div className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center overflow-hidden">
        {/* Animated background particles simulation */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          {[...Array(20)].map((_, i) => (
            <div 
              key={i} 
              className="absolute bg-primary rounded-full blur-3xl animate-pulse"
              style={{
                width: Math.random() * 300 + 100 + 'px',
                height: Math.random() * 300 + 100 + 'px',
                left: Math.random() * 100 + '%',
                top: Math.random() * 100 + '%',
                animationDelay: i * 0.2 + 's'
              }}
            />
          ))}
        </div>
        
        <div className="relative z-10 flex flex-col items-center gap-6 animate-fade-in">
          <div className="relative group">
            <div className="absolute inset-0 bg-primary blur-3xl opacity-50 group-hover:opacity-100 transition-opacity duration-1000" />
            <div className="relative w-24 h-24 rounded-3xl bg-primary flex items-center justify-center glass neon-glow-purple border-primary/50 overflow-hidden">
              <MessageSquare className="w-12 h-12 text-white animate-pulse-neon" />
            </div>
          </div>
          <h1 className="text-5xl font-headline font-bold tracking-tighter text-white neon-text-glow">
            AETHER<span className="text-accent">CHAT</span>
          </h1>
          <div className="h-1 w-48 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-accent animate-[loading_2.5s_ease-in-out]" style={{ width: '100%' }} />
          </div>
          <p className="text-white/40 text-sm font-light tracking-[0.2em] uppercase">Initializing secure uplink...</p>
        </div>

        <style jsx>{`
          @keyframes loading {
            0% { width: 0%; transform: translateX(-100%); }
            100% { width: 100%; transform: translateX(0); }
          }
        `}</style>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-background">
      {/* Dynamic Background Elements */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Navbar */}
      <nav className="relative z-50 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center glass border-primary/30">
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-headline font-bold text-white tracking-tight">AetherChat</span>
        </div>
        
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-white/60">
          <Link href="#" className="hover:text-primary transition-colors">Platform</Link>
          <Link href="#" className="hover:text-primary transition-colors">Network</Link>
          <Link href="#" className="hover:text-primary transition-colors">Security</Link>
          <Link href="#" className="hover:text-primary transition-colors">Pricing</Link>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/auth">
            <NeonButton variant="ghost" size="sm">Log In</NeonButton>
          </Link>
          <Link href="/auth">
            <NeonButton variant="purple" size="sm">Get Access</NeonButton>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex flex-col items-center pt-24 pb-32 px-6 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border-white/5 text-xs font-medium text-primary-foreground mb-8 animate-fade-in">
          <Sparkles className="w-3 h-3 text-primary" />
          <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">V4.0 Beta Now Live</span>
        </div>

        <h1 className="text-6xl md:text-8xl font-headline font-extrabold tracking-tight text-white mb-8 animate-fade-in leading-[1.1]">
          Quantum-Secure <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-secondary">Messaging</span> Protocol
        </h1>

        <p className="max-w-2xl text-lg text-white/50 mb-12 animate-fade-in [animation-delay:200ms]">
          Experience absolute privacy with our decentralized end-to-end encrypted platform. 
          Built for the next era of digital interaction with zero latency.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 items-center animate-fade-in [animation-delay:400ms]">
          <Link href="/dashboard">
            <NeonButton size="lg" className="h-14 px-10 group">
              Launch Dashboard <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </NeonButton>
          </Link>
          <NeonButton variant="ghost" size="lg" className="h-14 px-10">
            View Protocol Docs
          </NeonButton>
        </div>

        {/* Dashboard Preview Section */}
        <div className="mt-24 w-full relative animate-fade-in [animation-delay:600ms]">
          <div className="absolute inset-0 bg-primary/20 blur-[150px] -z-10" />
          <GlassCard className="max-w-5xl mx-auto p-2 border-white/10 bg-black/40 shadow-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5">
              <div className="w-3 h-3 rounded-full bg-destructive/50" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
              <div className="w-3 h-3 rounded-full bg-green-500/50" />
              <div className="ml-4 flex-1 h-6 rounded-md bg-white/5 flex items-center px-3 text-[10px] text-white/30">
                https://aetherchat.app/network/v4-uplink
              </div>
            </div>
            <div className="relative aspect-video rounded-xl overflow-hidden">
              <Image 
                src="https://picsum.photos/seed/aether/1200/800" 
                alt="AetherChat Interface"
                fill
                className="object-cover opacity-60 grayscale hover:grayscale-0 transition-all duration-700"
                data-ai-hint="futuristic interface"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="glass p-8 rounded-2xl flex flex-col items-center gap-4 border-white/20">
                   <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center animate-pulse">
                     <Cpu className="w-8 h-8 text-primary" />
                   </div>
                   <p className="text-white/80 font-headline font-bold">Encrypted Node Preview</p>
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 w-full text-left">
           <GlassCard hoverEffect className="group">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-headline font-bold text-white mb-2">Zero-Knowledge</h3>
              <p className="text-sm text-white/40">We can't read your messages, and neither can anyone else. Privacy by design, not by choice.</p>
           </GlassCard>
           
           <GlassCard hoverEffect className="group">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mb-6 group-hover:bg-accent/20 transition-colors">
                <Zap className="w-6 h-6 text-accent" />
              </div>
              <h3 className="text-xl font-headline font-bold text-white mb-2">Instant Sync</h3>
              <p className="text-sm text-white/40">Ultra-low latency delivery powered by our proprietary global mesh network architecture.</p>
           </GlassCard>

           <GlassCard hoverEffect className="group">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center mb-6 group-hover:bg-secondary/20 transition-colors">
                <MessageSquare className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-xl font-headline font-bold text-white mb-2">Modular UI</h3>
              <p className="text-sm text-white/40">Highly customizable workspace that adapts to your workflow with glassmorphic widgets.</p>
           </GlassCard>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 pt-20 pb-12 px-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-12 mb-20">
          <div className="col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center glass border-primary/30">
                <MessageSquare className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-headline font-bold text-white tracking-tight">AetherChat</span>
            </div>
            <p className="text-sm text-white/40 max-w-xs mb-8">
              Architecting the next standard for secure global communication in the decentralized web.
            </p>
            <div className="flex items-center gap-4">
              <Link href="#" className="w-10 h-10 rounded-full glass border-white/5 flex items-center justify-center text-white/60 hover:text-primary hover:border-primary/20 transition-all">
                <Twitter className="w-4 h-4" />
              </Link>
              <Link href="#" className="w-10 h-10 rounded-full glass border-white/5 flex items-center justify-center text-white/60 hover:text-primary hover:border-primary/20 transition-all">
                <Github className="w-4 h-4" />
              </Link>
              <Link href="#" className="w-10 h-10 rounded-full glass border-white/5 flex items-center justify-center text-white/60 hover:text-primary hover:border-primary/20 transition-all">
                <Chrome className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div>
            <h4 className="text-white font-medium mb-6">Platform</h4>
            <ul className="space-y-4 text-sm text-white/40">
              <li><Link href="#" className="hover:text-white transition-colors">Features</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Security</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Network</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-medium mb-6">Company</h4>
            <ul className="space-y-4 text-sm text-white/40">
              <li><Link href="#" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Media Kit</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Careers</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-medium mb-6">Legal</h4>
            <ul className="space-y-4 text-sm text-white/40">
              <li><Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Protocol Audit</Link></li>
            </ul>
          </div>
        </div>
        <div className="text-xs text-white/20 text-center">
          © 2026 Aether Protocol Labs. All rights reserved. Encrypted with 4096-bit AES.
        </div>
      </footer>
    </div>
  )
}
