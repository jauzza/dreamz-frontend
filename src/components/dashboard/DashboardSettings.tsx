import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Settings, Shield, Palette, Bot, Hash, Plus, Crown } from "lucide-react";
import { BotSetup } from "./BotSetup";

interface DashboardSettingsProps {
  guildId: string;
  botStatus: { status: string; botName?: string; botAvatar?: string } | null;
}

const mockChannels = [
  { id: 1, name: "#general", enabled: true, description: "General discussion" },
  { id: 2, name: "#videos", enabled: true, description: "Video content" },
  { id: 3, name: "#vip-content", enabled: true, description: "VIP exclusive content" },
  { id: 4, name: "#announcements", enabled: false, description: "Server announcements" },
  { id: 5, name: "#news", enabled: false, description: "News and updates" },
];

export const DashboardSettings = ({ guildId, botStatus }: DashboardSettingsProps) => {
  const [channels, setChannels] = useState(mockChannels);
  const [isConnected, setIsConnected] = useState(botStatus?.status === 'online');

  const toggleChannel = (channelId: number) => {
    setChannels(channels.map(channel => 
      channel.id === channelId 
        ? { ...channel, enabled: !channel.enabled }
        : channel
    ));
  };

  const handleBotCreated = () => {
    // This will be called when bot is created successfully
    setIsConnected(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Settings</h2>
        <p className="text-muted-foreground mt-2">Configure your Discord bot and dashboard preferences</p>
      </div>

      {/* Bot Setup */}
      <BotSetup 
        guildId={guildId} 
        botStatus={botStatus} 
        onBotCreated={handleBotCreated}
      />

      {/* Discord Profile-Style Card */}
      {botStatus?.status === 'online' && (
        <Card className="bg-gradient-to-br from-discord-dark to-discord-darker border-discord-blurple/20 shadow-premium">
          <CardContent className="p-0">
            {/* Header Banner */}
            <div className="h-24 bg-gradient-discord rounded-t-lg relative">
              <div className="absolute -bottom-6 left-6">
                <div className="w-20 h-20 rounded-full bg-dreamz-card border-4 border-discord-dark flex items-center justify-center">
                  <Bot className="h-10 w-10 text-discord-blurple" />
                </div>
              </div>
            </div>
            
            {/* Profile Content */}
            <div className="pt-8 p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-2xl font-bold text-foreground">{botStatus.botName || 'Dreamz Bot'}</h2>
                    <Badge className="bg-discord-boost/20 text-purple-400 border-discord-boost/30">
                      <Crown className="h-3 w-3 mr-1" />
                      PREMIUM
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">Guild ID: {guildId}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-discord-green' : 'bg-discord-red'}`}></div>
                    <span className="text-sm text-muted-foreground">
                      {isConnected ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
                <Button variant="dreamz" size="sm">
                  Edit Profile
                </Button>
              </div>

              <Separator className="bg-discord-darker mb-4" />

              {/* About Section */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2 uppercase tracking-wide">About</h3>
                  <p className="text-sm text-muted-foreground">
                    Advanced Discord bot for content management and community engagement. Specialized in video distribution and automated moderation.
                  </p>
                </div>

                {/* Member Since */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2 uppercase tracking-wide">Member Since</h3>
                  <p className="text-sm text-muted-foreground">January 15, 2024</p>
                </div>

                {/* Roles */}
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2 uppercase tracking-wide">Roles</h3>
                  <div className="flex flex-wrap gap-2">
                    <Badge className="bg-discord-blurple/20 text-blue-400">Bot</Badge>
                    <Badge className="bg-discord-boost/20 text-purple-400">Administrator</Badge>
                    <Badge className="bg-discord-green/20 text-green-400">Content Manager</Badge>
                    <Badge className="bg-discord-yellow/20 text-yellow-400">Moderator</Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Channel Management */}
      <Card className="bg-dreamz-card border-dreamz-border">
        <CardHeader>
          <CardTitle className="text-dreamz-rose flex items-center gap-2">
            <Hash className="h-5 w-5" />
            Channel Management
          </CardTitle>
          <CardDescription>Configure which channels the bot can access and manage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {channels.map((channel) => (
              <div key={channel.id} className="flex items-center justify-between p-3 rounded-lg bg-dreamz-surface border border-dreamz-border">
                <div>
                  <p className="font-medium text-foreground">{channel.name}</p>
                  <p className="text-sm text-muted-foreground">{channel.description}</p>
                </div>
                <Switch
                  checked={channel.enabled}
                  onCheckedChange={() => toggleChannel(channel.id)}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Bot Configuration */}
      <Card className="bg-dreamz-card border-dreamz-border">
        <CardHeader>
          <CardTitle className="text-dreamz-purple flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Bot Configuration
          </CardTitle>
          <CardDescription>Customize bot behavior and settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="bot-prefix">Command Prefix</Label>
              <Input
                id="bot-prefix"
                defaultValue="!"
                className="bg-dreamz-surface border-dreamz-border"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bot-status">Status Message</Label>
              <Input
                id="bot-status"
                defaultValue="Dreamz Dashboard"
                className="bg-dreamz-surface border-dreamz-border"
              />
            </div>
          </div>
          
          <Separator className="bg-dreamz-border" />
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Auto-respond to mentions</p>
                <p className="text-sm text-muted-foreground">Bot will respond when mentioned</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Log all actions</p>
                <p className="text-sm text-muted-foreground">Keep detailed logs of bot activities</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Auto-moderation</p>
                <p className="text-sm text-muted-foreground">Enable automatic content moderation</p>
              </div>
              <Switch />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card className="bg-dreamz-card border-dreamz-border">
        <CardHeader>
          <CardTitle className="text-dreamz-rose flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security Settings
          </CardTitle>
          <CardDescription>Configure security and permissions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Require admin permissions</p>
              <p className="text-sm text-muted-foreground">Only admins can use bot commands</p>
            </div>
            <Switch defaultChecked />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Rate limiting</p>
              <p className="text-sm text-muted-foreground">Prevent spam and abuse</p>
            </div>
            <Switch defaultChecked />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Audit logging</p>
              <p className="text-sm text-muted-foreground">Log all administrative actions</p>
            </div>
            <Switch defaultChecked />
          </div>
        </CardContent>
      </Card>
    </div>
  );
};