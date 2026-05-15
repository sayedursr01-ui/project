'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useFirebase, useUser } from '@/firebase';
import { ref, onValue, update, set, get } from 'firebase/database';
import { signOut } from 'firebase/auth';
import { GlassCard } from '@/components/chat/GlassCard';
import { NeonButton } from '@/components/ui/neon-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowLeft, 
  User, 
  Palette, 
  Shield, 
  Bell, 
  LogOut, 
  Camera, 
  Loader2, 
  Check, 
  Moon, 
  Sun,
  Monitor,
  Volume2
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NEON_COLORS = [
  { name: 'Purple', value: 'purple', class: 'bg-primary' },
  { name: 'Cyan', value: 'cyan', class: 'bg-[#00f2ff]' },
  { name: 'Blue', value: 'blue', class: 'bg-[#0070f3]' },
  { name: 'Pink', value: 'pink', class: 'bg-[#ff0099]' },
];

export default function SettingsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useUser();
  const { db, auth } = useFirebase();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [settings, setSettings] = useState<any>({
    theme: 'purple',
    darkMode: true,
    notifications: { sounds: true, browser: true },
    privacy: { showStatus: true, showLastSeen: true }
  });

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    bio: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || !db) return;

    const userRef = ref(db, `users/${user.uid}`);
    const settingsRef = ref(db, `settings/${user.uid}`);

    onValue(userRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setUserData(data);
        setFormData({
          name: data.name || '',
          username: data.username || '',
          bio: data.bio || ''
        });
      }
    });

    onValue(settingsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setSettings(data);
    });
  }, [user, db]);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !db) return;
    setLoading(true);

    try {
      // Check if username is changed and unique
      if (formData.username.toLowerCase() !== userData?.username?.toLowerCase()) {
        const usernameRef = ref(db, `usernames/${formData.username.toLowerCase()}`);
        const snapshot = await get(usernameRef);
        if (snapshot.exists()) {
          toast({ variant: "destructive", title: "Username Taken", description: "This node ID is already registered." });
          setLoading(false);
          return;
        }
        // Remove old username, set new
        if (userData?.username) {
          await set(ref(db, `usernames/${userData.username.toLowerCase()}`), null);
        }
        await set(ref(db, `usernames/${formData.username.toLowerCase()}`), user.uid);
      }

      await update(ref(db, `users/${user.uid}`), {
        name: formData.name,
        username: formData.username,
        bio: formData.bio
      });

      toast({ title: "Profile Synced", description: "Global identity parameters updated." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Transmission Error", description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !db) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      await update(ref(db, `users/${user.uid}`), { profilePhoto: base64 });
      toast({ title: "Avatar Transmitted", description: "Visual signature updated." });
    };
    reader.readAsDataURL(file);
  };

  const updateSetting = (path: string, value: any) => {
    if (!user || !db) return;
    const updates: any = {};
    updates[`settings/${user.uid}/${path}`] = value;
    update(ref(db), updates);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/auth');
    } catch (e) {
      console.error(e);
    }
  };

  if (authLoading || !userData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden p-6 md:p-12">
      {/* Background Glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-4xl mx-auto relative z-10">
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => router.push('/dashboard')}
              className="p-3 rounded-2xl glass hover:bg-white/10 text-white/40 transition-all"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-4xl font-headline font-bold text-white tracking-tight">Node Settings</h1>
              <p className="text-white/40 text-sm mt-1 uppercase tracking-widest font-bold">Uplink Configuration Protocol</p>
            </div>
          </div>
          <NeonButton variant="ghost" onClick={handleLogout} className="text-destructive border-destructive/20">
            <LogOut className="w-4 h-4 mr-2" /> Sever Link
          </NeonButton>
        </div>

        <Tabs defaultValue="profile" className="w-full flex flex-col md:flex-row gap-8">
          <TabsList className="flex flex-col h-auto bg-white/5 border border-white/10 p-2 rounded-3xl w-full md:w-64 gap-2">
            <TabsTrigger value="profile" className="w-full justify-start gap-3 py-3 px-4 rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
              <User className="w-4 h-4" /> Profile
            </TabsTrigger>
            <TabsTrigger value="appearance" className="w-full justify-start gap-3 py-3 px-4 rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
              <Palette className="w-4 h-4" /> Appearance
            </TabsTrigger>
            <TabsTrigger value="privacy" className="w-full justify-start gap-3 py-3 px-4 rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
              <Shield className="w-4 h-4" /> Privacy
            </TabsTrigger>
            <TabsTrigger value="system" className="w-full justify-start gap-3 py-3 px-4 rounded-2xl data-[state=active]:bg-primary data-[state=active]:text-white transition-all">
              <Bell className="w-4 h-4" /> System
            </TabsTrigger>
          </TabsList>

          <div className="flex-1">
            <TabsContent value="profile" className="mt-0">
              <GlassCard className="border-white/5 shadow-2xl p-8 space-y-8">
                <div className="flex flex-col items-center gap-6">
                  <div className="relative group">
                    <Avatar className="w-32 h-32 border-4 border-primary/20 shadow-2xl">
                      <AvatarImage src={userData?.profilePhoto} />
                      <AvatarFallback className="text-2xl bg-primary/10">{userData?.username?.[0]}</AvatarFallback>
                    </Avatar>
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Camera className="w-8 h-8 text-white" />
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                  </div>
                  <div className="text-center">
                    <h3 className="text-xl font-bold text-white">{userData?.name}</h3>
                    <p className="text-primary text-xs font-mono uppercase tracking-widest mt-1">ID: {userData?.uid?.substring(0, 12)}...</p>
                  </div>
                </div>

                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label className="text-white/40 uppercase text-[10px] tracking-widest font-bold ml-1">Legal Identity</Label>
                      <Input 
                        value={formData.name} 
                        onChange={e => setFormData(p => ({...p, name: e.target.value}))}
                        className="bg-white/5 border-white/10 h-12"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-white/40 uppercase text-[10px] tracking-widest font-bold ml-1">Node ID (Username)</Label>
                      <Input 
                        value={formData.username} 
                        onChange={e => setFormData(p => ({...p, username: e.target.value}))}
                        className="bg-white/5 border-white/10 h-12"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-white/40 uppercase text-[10px] tracking-widest font-bold ml-1">Transmission Bio</Label>
                    <textarea 
                      value={formData.bio} 
                      onChange={e => setFormData(p => ({...p, bio: e.target.value}))}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 h-32 text-sm text-white focus:outline-none focus:border-primary/50 transition-all resize-none"
                    />
                  </div>
                  <NeonButton type="submit" disabled={loading} className="w-full h-12">
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Sync Changes"}
                  </NeonButton>
                </form>
              </GlassCard>
            </TabsContent>

            <TabsContent value="appearance" className="mt-0">
              <GlassCard className="border-white/5 shadow-2xl p-8 space-y-10">
                <div className="space-y-6">
                  <h3 className="text-lg font-bold text-white">Neon Color Protocol</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {NEON_COLORS.map(color => (
                      <button
                        key={color.value}
                        onClick={() => updateSetting('theme', color.value)}
                        className={cn(
                          "relative p-4 rounded-2xl border transition-all flex flex-col items-center gap-3",
                          settings.theme === color.value ? "border-primary bg-primary/10" : "border-white/5 bg-white/[0.02] hover:bg-white/5"
                        )}
                      >
                        <div className={cn("w-10 h-10 rounded-full shadow-lg", color.class)} />
                        <span className="text-xs font-bold text-white/60">{color.name}</span>
                        {settings.theme === color.value && <div className="absolute top-2 right-2 w-4 h-4 bg-primary rounded-full flex items-center justify-center"><Check className="w-2 h-2 text-white" /></div>}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5 space-y-6">
                  <h3 className="text-lg font-bold text-white">Visual Mode</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => updateSetting('darkMode', true)}
                      className={cn(
                        "p-6 rounded-2xl border transition-all flex items-center gap-4",
                        settings.darkMode ? "border-primary bg-primary/10" : "border-white/5 bg-white/[0.02]"
                      )}
                    >
                      <Moon className="w-6 h-6 text-primary" />
                      <div className="text-left">
                        <p className="text-sm font-bold text-white">Dark Aether</p>
                        <p className="text-[10px] text-white/40">Power saving enabled</p>
                      </div>
                    </button>
                    <button
                      onClick={() => updateSetting('darkMode', false)}
                      className={cn(
                        "p-6 rounded-2xl border transition-all flex items-center gap-4",
                        !settings.darkMode ? "border-primary bg-primary/10" : "border-white/5 bg-white/[0.02]"
                      )}
                    >
                      <Sun className="w-6 h-6 text-yellow-500" />
                      <div className="text-left">
                        <p className="text-sm font-bold text-white">Light Protocol</p>
                        <p className="text-[10px] text-white/40">Maximum visibility</p>
                      </div>
                    </button>
                  </div>
                </div>
              </GlassCard>
            </TabsContent>

            <TabsContent value="privacy" className="mt-0">
              <GlassCard className="border-white/5 shadow-2xl p-8 space-y-8">
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500"><Monitor className="w-5 h-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-white">Online Visibility</p>
                        <p className="text-[10px] text-white/40">Broadcast presence to the network</p>
                      </div>
                    </div>
                    <Switch 
                      checked={settings.privacy?.showStatus} 
                      onCheckedChange={checked => updateSetting('privacy/showStatus', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary"><Shield className="w-5 h-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-white">Last Seen Protocol</p>
                        <p className="text-[10px] text-white/40">Allow others to track your last activity</p>
                      </div>
                    </div>
                    <Switch 
                      checked={settings.privacy?.showLastSeen} 
                      onCheckedChange={checked => updateSetting('privacy/showLastSeen', checked)}
                    />
                  </div>
                </div>
              </GlassCard>
            </TabsContent>

            <TabsContent value="system" className="mt-0">
              <GlassCard className="border-white/5 shadow-2xl p-8 space-y-8">
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent"><Volume2 className="w-5 h-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-white">Audio Transmissions</p>
                        <p className="text-[10px] text-white/40">Sound alerts for new signals</p>
                      </div>
                    </div>
                    <Switch 
                      checked={settings.notifications?.sounds} 
                      onCheckedChange={checked => updateSetting('notifications/sounds', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary"><Monitor className="w-5 h-5" /></div>
                      <div>
                        <p className="text-sm font-bold text-white">Neural Links (Browser)</p>
                        <p className="text-[10px] text-white/40">Push notifications for desktop uplink</p>
                      </div>
                    </div>
                    <Switch 
                      checked={settings.notifications?.browser} 
                      onCheckedChange={checked => updateSetting('notifications/browser', checked)}
                    />
                  </div>
                </div>
              </GlassCard>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}