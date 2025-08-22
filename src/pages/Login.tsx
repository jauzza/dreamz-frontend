import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DreamzLogo } from "@/components/dashboard/DreamzLogo";
import { MessageCircle } from "lucide-react";

const Login = () => {
  const handleDiscordLogin = () => {
    window.location.href = 'http://localhost:3001/auth/discord';
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <Card className="w-full max-w-md bg-dreamz-card border-dreamz-border">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <DreamzLogo />
          </div>
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-dreamz-rose to-dreamz-purple bg-clip-text text-transparent">
            Welcome to Dreamz Dashboard
          </CardTitle>
          <CardDescription>
            Connect your Discord account to manage your bot
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button 
            onClick={handleDiscordLogin}
            className="w-full bg-discord-blurple hover:bg-discord-blurple/90 text-white"
            size="lg"
          >
            <MessageCircle className="h-5 w-5 mr-2" />
            Continue with Discord
          </Button>
          
          <div className="text-center text-sm text-muted-foreground">
            <p>You'll be redirected to Discord to authorize the application</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login; 