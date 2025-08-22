import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Send, Users, Target, MessageSquare, AlertTriangle, CheckCircle } from "lucide-react";

interface Role {
  id: string;
  name: string;
  color: number;
}

interface User {
  id: string;
  username: string;
  avatar: string;
  roles: string[];
}

interface BulkDMProps {
  guildId: string;
}

const BulkDM: React.FC<BulkDMProps> = ({ guildId }) => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [includeNoRoles, setIncludeNoRoles] = useState(true); // Default to true for targeting no-role users
  const [message, setMessage] = useState(`🔥 Limited-Time Offer Just for You, {mention}! 🔥

For this week only, unlock Dreamer-tier benefits with the Desires subscription for just $4.99! 😱

What's Included:

• Full access to all exclusive content drops.
• Request content from your favorite OnlyFans creators — just drop their page URL, and we'll handle the rest. ✅
• Early previews of upcoming content before anyone else.

This is a limited-time offer to get you started with premium access at a fraction of the price. Don't miss out on this opportunity to elevate your experience with us.

👉 Ready to unlock everything? Click the buttons below to access exclusive content and claim your discount!

Looking forward to seeing you enjoy all the exclusive content we have to offer! ✨`);
  const [subject, setSubject] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTarget, setCurrentTarget] = useState('');
  const [stats, setStats] = useState({ total: 0, sent: 0, failed: 0 });
  const { toast } = useToast();

  // Quick message templates
  const quickTemplates = [
    {
      name: "Welcome Message",
      subject: "Welcome to Dreamz Server",
      message: "Welcome to the server! We're glad to have you here."
    },
    {
      name: "Server Rules",
      subject: "Server Rules & Guidelines",
      message: "Please make sure to read our server rules and guidelines."
    },
    {
      name: "🔥 Desires Promo (50% Off)",
      subject: "🔥 Limited-Time Offer - 50% Off Desires!",
      message: `🔥 Limited-Time Offer Just for You, {mention}! 🔥

For this week only, unlock Dreamer-tier benefits with the Desires subscription for just $4.99! 😱

What's Included:

• Full access to all exclusive content drops.
• Request content from your favorite OnlyFans creators — just drop their page URL, and we'll handle the rest. ✅
• Early previews of upcoming content before anyone else.

This is a limited-time offer to get you started with premium access at a fraction of the price. Don't miss out on this opportunity to elevate your experience with us.

👉 Ready to unlock everything? Click the buttons below to access exclusive content and claim your discount!

Looking forward to seeing you enjoy all the exclusive content we have to offer! ✨`
    }
  ];

  useEffect(() => {
    fetchRoles();
    fetchUsers();
  }, [guildId]);

  const fetchRoles = async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/roles/${guildId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const rolesData = await response.json();
        setRoles(rolesData);
      }
    } catch (error) {
      console.error('Failed to fetch roles:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch(`http://localhost:3001/api/users/${guildId}`, {
        credentials: 'include'
      });
      if (response.ok) {
        const usersData = await response.json();
        setUsers(usersData);
      }
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const getTargetUsers = () => {
    if (!users || users.length === 0) return [];
    
    let targetUsers = users;

    // Filter by selected roles
    if (selectedRoles.length > 0) {
      targetUsers = targetUsers.filter(user => 
        selectedRoles.some(roleId => user.roles.includes(roleId))
      );
    }

    // Filter by no roles
    if (includeNoRoles) {
      targetUsers = targetUsers.filter(user => user.roles.length === 0);
    }

    return targetUsers;
  };

  const getTargetCount = () => {
    return getTargetUsers().length;
  };

  const applyTemplate = (template: typeof quickTemplates[0]) => {
    setSubject(template.subject);
    setMessage(template.message);
  };

  const sendBulkDM = async () => {
    if (!guildId || !message.trim()) return;
    
    setIsLoading(true);
    setStats({ sent: 0, failed: 0, total: targetCount });
    
    const targetUsers = getTargetUsers();
    let sent = 0;
    let failed = 0;
    
    for (const user of targetUsers) {
      try {
        setProgress((sent + failed) / targetCount * 100);
        
        const response = await fetch('http://localhost:3001/api/send-dm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            userId: user.id,
            guildId,
            subject: subject || 'Message from Dreamz Server',
            message
          })
        });
        
        if (response.status === 401) {
          // Try to refresh session
          try {
            const refreshResponse = await fetch('http://localhost:3001/api/auth/refresh', {
              method: 'POST',
              credentials: 'include'
            });
            
            if (refreshResponse.ok) {
              // Retry the DM send
              const retryResponse = await fetch('http://localhost:3001/api/send-dm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                  userId: user.id,
                  guildId,
                  subject: subject || 'Message from Dreamz Server',
                  message
                })
              });
              
              if (retryResponse.ok) {
                const result = await retryResponse.json();
                if (result.success) {
                  sent++;
                  setStats({ sent, failed, total: targetCount });
                } else {
                  failed++;
                  setStats({ sent, failed, total: targetCount });
                }
              } else {
                failed++;
                setStats({ sent, failed, total: targetCount });
              }
            } else {
              // Session refresh failed, user needs to login again
              toast({
                title: "Authentication Error",
                description: "Please log in again to continue",
                variant: "destructive"
              });
              setIsLoading(false);
              return;
            }
          } catch (refreshError) {
            failed++;
            setStats({ sent, failed, total: targetCount });
          }
        } else if (response.ok) {
          const result = await response.json();
          if (result.success) {
            sent++;
            setStats({ sent, failed, total: targetCount });
          } else {
            failed++;
            setStats({ sent, failed, total: targetCount });
            
            // Show detailed error for failed DM
            toast({
              title: `DM Failed to ${user.username}`,
              description: result.suggestion || result.details || "Unknown error",
              variant: "destructive"
            });
          }
        } else {
          failed++;
          setStats({ sent, failed, total: targetCount });
          
          // Try to get error details
          try {
            const errorData = await response.json();
            toast({
              title: `DM Failed to ${user.username}`,
              description: errorData.suggestion || errorData.details || `HTTP ${response.status}`,
              variant: "destructive"
            });
          } catch {
            toast({
              title: `DM Failed to ${user.username}`,
              description: `HTTP ${response.status} error`,
              variant: "destructive"
            });
          }
        }
        
        // Rate limiting delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error('Error sending DM:', error);
        failed++;
        setStats({ sent, failed, total: targetCount });
      }
    }
    
    setIsLoading(false);
    setProgress(100);
    
    toast({
      title: "Bulk DM Complete",
      description: `Sent: ${sent}, Failed: ${failed}`,
      variant: sent > 0 ? "default" : "destructive"
    });
  };

  const targetUsers = getTargetUsers();
  const targetCount = getTargetCount();

  return (
    <div className="space-y-6 text-foreground">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Bulk DM Campaign</h2>
          <p className="text-muted-foreground">
            Mass message users to convert them to subscriptions
          </p>
        </div>
        <Badge variant="secondary" className="text-sm">
          <Users className="w-4 h-4 mr-2" />
          {targetCount} users targeted
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Targeting Options */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center text-card-foreground">
              <Target className="w-5 h-5 mr-2" />
              Target Audience
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Select which users to message based on roles
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Role Selection */}
            <div className="space-y-3">
              <Label className="text-foreground">Select Roles to Target</Label>
              {roles && roles.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {roles.map((role) => (
                    <div key={role.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={role.id}
                        checked={selectedRoles.includes(role.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedRoles([...selectedRoles, role.id]);
                          } else {
                            setSelectedRoles(selectedRoles.filter(id => id !== role.id));
                          }
                        }}
                      />
                      <Label htmlFor={role.id} className="text-sm text-foreground">
                        <div 
                          className="w-3 h-3 rounded-full mr-2 inline-block"
                          style={{ 
                            backgroundColor: role.color 
                              ? `#${role.color.toString(16).padStart(6, '0')}` 
                              : '#99AAB5' // Default Discord gray color
                          }}
                        />
                        {role.name}
                      </Label>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 bg-muted rounded-lg text-center text-sm text-muted-foreground">
                  Loading roles...
                </div>
              )}
            </div>

            {/* No Roles Option */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="no-roles"
                checked={includeNoRoles}
                onCheckedChange={(checked) => setIncludeNoRoles(checked as boolean)}
              />
              <Label htmlFor="no-roles" className="text-foreground">Include users with no roles</Label>
            </div>

            {/* Target Summary */}
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-sm text-muted-foreground">
                <strong className="text-foreground">Targeting:</strong>
                {selectedRoles.length > 0 && (
                  <span className="ml-2">
                    Users with roles: {selectedRoles.map(id => 
                      roles.find(r => r.id === id)?.name || 'Unknown Role'
                    ).join(', ')}
                  </span>
                )}
                {includeNoRoles && (
                  <span className="ml-2">
                    {selectedRoles.length > 0 ? ' + ' : ''}Users with no roles
                  </span>
                )}
                {selectedRoles.length === 0 && !includeNoRoles && (
                  <span className="ml-2">All users</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Message Creation */}
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="flex items-center text-card-foreground">
              <MessageSquare className="w-5 h-5 mr-2" />
              Message Content
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Create your conversion message
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Quick Templates */}
            <div className="space-y-2">
              <Label className="text-foreground">Quick Templates</Label>
              <div className="grid grid-cols-1 gap-2">
                {quickTemplates.map((template, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    size="sm"
                    onClick={() => applyTemplate(template)}
                    className="justify-start text-left h-auto p-3 text-foreground border-border hover:bg-accent"
                  >
                    <div>
                      <div className="font-medium">{template.name}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2">
                        {template.subject}
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div className="space-y-2">
              <Label htmlFor="subject" className="text-foreground">Subject Line</Label>
              <Input
                id="subject"
                placeholder="Enter subject line..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="bg-background border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>

            {/* Message */}
            <div className="space-y-2">
              <Label htmlFor="message" className="text-foreground">Message Content</Label>
              <Textarea
                id="message"
                placeholder="Enter your conversion message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={8}
                className="resize-none bg-background border-border text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaign Stats & Send */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-card-foreground">Campaign Summary</CardTitle>
          <CardDescription className="text-muted-foreground">
            Review and send your bulk DM campaign
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{targetCount}</div>
              <div className="text-sm text-muted-foreground">Users Targeted</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">{stats.sent}</div>
              <div className="text-sm text-muted-foreground">Messages Sent</div>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
              <div className="text-sm text-muted-foreground">Failed</div>
            </div>
          </div>

          {/* Progress Bar */}
          {isLoading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-foreground">
                <span>Sending to: {currentTarget}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          {/* Send Button */}
          <div className="flex gap-3">
            <Button
              onClick={sendBulkDM}
              disabled={isLoading || targetCount === 0 || !message.trim()}
              className="flex-1 bg-dreamz-rose hover:bg-dreamz-rose/90 text-white"
              size="lg"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Sending Messages... ({stats.sent}/{stats.total})
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send to {targetCount} Users
                </>
              )}
            </Button>
            
            <Button
              onClick={async () => {
                try {
                  const response = await fetch('http://localhost:3001/api/test-dm', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    body: JSON.stringify({
                      userId: users.find(u => u.username === 'jauzza')?.id || users[0]?.id,
                      guildId
                    })
                  });
                  
                  const result = await response.json();
                  if (result.success) {
                    toast({
                      title: "Test DM Sent!",
                      description: `Check your DMs for a test message from the bot.`,
                      variant: "default"
                    });
                  } else {
                    toast({
                      title: "Test DM Failed",
                      description: result.error || "Could not send test DM",
                      variant: "destructive"
                    });
                  }
                } catch (error) {
                  toast({
                    title: "Test Failed",
                    description: "Error testing DM functionality",
                    variant: "destructive"
                  });
                }
              }}
              variant="outline"
              size="lg"
              className="border-border text-foreground hover:bg-accent"
            >
              🧪 Test DM
            </Button>
          </div>

          {/* Warning */}
          <div className="flex items-start space-x-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-yellow-800">
              <strong>Important:</strong> This will send {targetCount} private messages. 
              Make sure your message is compelling and includes a clear call-to-action. 
              Discord has rate limits, so messages are sent with delays.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default BulkDM; 