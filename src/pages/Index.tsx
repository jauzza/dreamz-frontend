import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Upload, MessageSquare, Calendar, BarChart3, Settings, FolderOpen, Package, Shield, LogOut, Bot, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { VideoUploadFlow } from "@/components/dashboard/VideoUploadFlow";
import { Announcements } from "@/components/dashboard/Announcements";
import { ScheduledPosts } from "@/components/dashboard/ScheduledPosts";
import { Stats } from "@/components/dashboard/Stats";
import { DashboardSettings } from "@/components/dashboard/DashboardSettings";
import { ChannelAssignment } from "@/components/dashboard/ChannelAssignment";
import { VideoBundler } from "@/components/dashboard/VideoBundler";
import { ModerationPanel } from "@/components/dashboard/ModerationPanel";
import { EmbedBuilder } from "@/components/dashboard/EmbedBuilder";
import { DreamzLogo } from "@/components/dashboard/DreamzLogo";
import BulkDM from "@/components/dashboard/BulkDM";

interface Guild {
  id: string;
  name: string;
  icon: string;
  permissions: number;
}

const Index = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("upload");
  const [selectedGuild, setSelectedGuild] = useState<string>("");
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [botStatus, setBotStatus] = useState<{ status: string; botName?: string; botAvatar?: string } | null>(null);

  // Fetch user's guilds
  useEffect(() => {
    if (user) {
      fetchGuilds();
    }
  }, [user]);

  // Fetch bot status when guild changes
  useEffect(() => {
    if (selectedGuild) {
      fetchBotStatus();
    }
  }, [selectedGuild]);

  const fetchGuilds = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/guilds', {
        credentials: 'include'
      });
      if (response.ok) {
        const guildsData = await response.json();
        setGuilds(guildsData);
        if (guildsData.length > 0 && !selectedGuild) {
          setSelectedGuild(guildsData[0].id);
        }
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch guilds",
        variant: "destructive",
      });
    }
  };

  const fetchBotStatus = async () => {
    if (!selectedGuild) return;
    
    try {
      const response = await fetch(`http://localhost:3001/api/bot/status/${selectedGuild}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const status = await response.json();
        setBotStatus(status);
      }
    } catch (error) {
      setBotStatus({ status: 'not_created' });
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const getGuildIcon = (guild: Guild) => {
    if (guild.icon) {
      return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png`;
    }
    return null;
  };

  const tabs = [
    { id: "embed", label: "Embed Builder", icon: MessageSquare },
    { id: "upload", label: "Upload Video", icon: Upload },
    { id: "bulkdm", label: "Bulk DM", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-dreamz-border bg-dreamz-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <DreamzLogo />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-dreamz-rose to-dreamz-purple bg-clip-text text-transparent">
                  Dreamz Dashboard
                </h1>
                <p className="text-sm text-muted-foreground">Discord Bot Admin Panel</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Guild Selection */}
              {guilds.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Server:</span>
                  <Select value={selectedGuild} onValueChange={setSelectedGuild}>
                    <SelectTrigger className="w-48 bg-dreamz-surface border-dreamz-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-dreamz-card border-dreamz-border">
                      {guilds.map((guild) => (
                        <SelectItem key={guild.id} value={guild.id}>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={getGuildIcon(guild) || ''} />
                              <AvatarFallback>{guild.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span>{guild.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Bot Status */}
              {botStatus && (
                <Badge variant={botStatus.status === 'online' ? 'default' : 'secondary'}>
                  <Bot className="h-3 w-3 mr-1" />
                  {botStatus.status === 'online' ? 'Bot Online' : 'Bot Offline'}
                </Badge>
              )}

              {/* User Info */}
              {user && (
                <div className="flex items-center gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={`https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`} />
                    <AvatarFallback>{user.username.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">{user.username}</span>
                  <Button onClick={handleLogout} variant="ghost" size="sm">
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        {!selectedGuild ? (
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold mb-4">No Servers Available</h2>
            <p className="text-muted-foreground">
              You need admin permissions in at least one Discord server to use this dashboard.
            </p>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-9 bg-dreamz-card border border-dreamz-border rounded-lg p-1">
              <TabsTrigger 
                value="upload" 
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <Upload className="h-4 w-4" />
                Video Upload
              </TabsTrigger>
              <TabsTrigger 
                value="bundler"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <Package className="h-4 w-4" />
                Bundler
              </TabsTrigger>
              <TabsTrigger 
                value="announcements"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <MessageSquare className="h-4 w-4" />
                Announce
              </TabsTrigger>
              <TabsTrigger 
                value="scheduled"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <Calendar className="h-4 w-4" />
                Scheduled
              </TabsTrigger>
              <TabsTrigger 
                value="stats"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <BarChart3 className="h-4 w-4" />
                Stats
              </TabsTrigger>
              <TabsTrigger 
                value="channels"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <FolderOpen className="h-4 w-4" />
                Channels
              </TabsTrigger>
              <TabsTrigger 
                value="moderation"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <Shield className="h-4 w-4" />
                Moderation
              </TabsTrigger>
              <TabsTrigger 
                value="embeds"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <MessageSquare className="h-4 w-4" />
                Embeds
              </TabsTrigger>
              <TabsTrigger 
                value="bulkdm"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <Users className="h-4 w-4" />
                Bulk DM
              </TabsTrigger>
              <TabsTrigger 
                value="settings"
                className="flex items-center gap-2 data-[state=active]:bg-dreamz-surface data-[state=active]:text-dreamz-rose text-xs"
              >
                <Settings className="h-4 w-4" />
                Settings
              </TabsTrigger>
            </TabsList>

            <div className="mt-8">
              <TabsContent value="upload" className="space-y-6">
                <VideoUploadFlow guildId={selectedGuild} />
              </TabsContent>
              
              <TabsContent value="bundler" className="space-y-6">
                <VideoBundler />
              </TabsContent>
              
              <TabsContent value="announcements" className="space-y-6">
                <Announcements />
              </TabsContent>
              
              <TabsContent value="scheduled" className="space-y-6">
                <ScheduledPosts />
              </TabsContent>
              
              <TabsContent value="stats" className="space-y-6">
                <Stats />
              </TabsContent>
              
              <TabsContent value="channels" className="space-y-6">
                <ChannelAssignment />
              </TabsContent>
              
              <TabsContent value="moderation" className="space-y-6">
                <ModerationPanel />
              </TabsContent>
              
              <TabsContent value="embeds" className="space-y-6">
                <EmbedBuilder guildId={selectedGuild} />
              </TabsContent>
              
              <TabsContent value="bulkdm" className="space-y-6">
                <BulkDM guildId={selectedGuild} />
              </TabsContent>

              <TabsContent value="settings" className="space-y-6">
                <DashboardSettings guildId={selectedGuild} botStatus={botStatus} />
              </TabsContent>
            </div>
          </Tabs>
        )}
      </div>
    </div>
  );
};

export default Index;