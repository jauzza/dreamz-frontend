import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Bot, Plus, Settings, CheckCircle2, XCircle } from "lucide-react";

interface BotSetupProps {
  guildId: string;
  botStatus: { status: string; botName?: string; botAvatar?: string } | null;
  onBotCreated: () => void;
}

export const BotSetup = ({ guildId, botStatus, onBotCreated }: BotSetupProps) => {
  const { toast } = useToast();
  const [botToken, setBotToken] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [showSetup, setShowSetup] = useState(false);

  const handleCreateBot = async () => {
    if (!botToken.trim()) {
      toast({
        title: "Error",
        description: "Please enter a bot token",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsCreating(true);
      const response = await fetch('http://localhost:3001/api/bot/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          guildId,
          botToken: botToken.trim()
        }),
      });

      if (response.ok) {
        toast({
          title: "Success!",
          description: "Bot created successfully!",
        });
        setBotToken("");
        setShowSetup(false);
        onBotCreated();
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.error || "Failed to create bot",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create bot. Please check your token and try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  if (botStatus?.status === 'online') {
    return (
      <Card className="bg-dreamz-card border-dreamz-border">
        <CardHeader>
          <CardTitle className="text-dreamz-rose flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            Bot Online
          </CardTitle>
          <CardDescription>
            Your bot is running and ready to use
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Badge variant="default" className="bg-green-500/20 text-green-400">
              <Bot className="h-3 w-3 mr-1" />
              Online
            </Badge>
            <div>
              <p className="font-medium">{botStatus.botName || 'Dreamz Bot'}</p>
              <p className="text-sm text-muted-foreground">Guild ID: {guildId}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-dreamz-card border-dreamz-border">
      <CardHeader>
        <CardTitle className="text-dreamz-rose flex items-center gap-2">
          <Bot className="h-5 w-5" />
          Bot Setup
        </CardTitle>
        <CardDescription>
          Create a Discord bot for this server
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!showSetup ? (
          <div className="text-center py-6">
            <XCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No Bot Found</h3>
            <p className="text-muted-foreground mb-4">
              You need to create a bot for this server to use the dashboard features.
            </p>
            <Button onClick={() => setShowSetup(true)} variant="dreamz">
              <Plus className="h-4 w-4 mr-2" />
              Create Bot
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="bot-token">Bot Token</Label>
              <Textarea
                id="bot-token"
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                placeholder="Enter your Discord bot token..."
                className="bg-dreamz-surface border-dreamz-border"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Get your bot token from the{" "}
                <a 
                  href="https://discord.com/developers/applications" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-dreamz-rose hover:underline"
                >
                  Discord Developer Portal
                </a>
              </p>
            </div>

            <div className="flex gap-2">
              <Button 
                onClick={handleCreateBot} 
                variant="dreamz" 
                disabled={isCreating || !botToken.trim()}
                className="flex-1"
              >
                {isCreating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Bot
                  </>
                )}
              </Button>
              <Button 
                onClick={() => setShowSetup(false)} 
                variant="outline" 
                className="border-dreamz-border"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 