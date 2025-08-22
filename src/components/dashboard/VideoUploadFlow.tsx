import { useState, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { 
  Upload, 
  X, 
  Package, 
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  FileVideo,
  Clock,
  Send,
  Filter,
  Layers
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface VideoFile {
  id: string;
  name: string;
  size: number;
  file: File;
  uploaded: boolean;
  uploadProgress: number;
  backendFilename?: string; // Store the filename from backend
  uploadOrder: number; // Track upload order for numbering
}

interface Post {
  id: string;
  title: string;
  description: string;
  videos: VideoFile[];
  channels: string[];
  totalSize: number;
  saved: boolean;
  postingMethod: 'bot' | 'user'; // Choose between bot or user account posting
}

interface Channel {
  id: string;
  name: string;
}

const API_BASE = 'http://localhost:3001/api';

export const VideoUploadFlow = ({ guildId }: { guildId: string }) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<'upload' | 'select' | 'create' | 'summary'>('upload');
  const [uploadedVideos, setUploadedVideos] = useState<VideoFile[]>([]);
  const [selectedVideos, setSelectedVideos] = useState<VideoFile[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Batch filtering state
  const [currentBatch, setCurrentBatch] = useState<number>(1);
  const [showBatchFilter, setShowBatchFilter] = useState(false);

  // Current post being created
  const [currentPost, setCurrentPost] = useState<{
    title: string;
    description: string;
    channels: string[];
    postingMethod: 'bot' | 'user';
  }>({
    title: '',
    description: '',
    channels: [],
    postingMethod: 'bot' // Default to bot posting
  });

  const maxVideos = 10;
  const maxSize = 500 * 1024 * 1024; // 500MB

  // Fetch channels when component mounts
  useEffect(() => {
    fetchChannels();
  }, [guildId]);

  const fetchChannels = async () => {
    if (!guildId) return;
    try {
      setLoadingChannels(true);
      const res = await fetch(`${API_BASE}/channels/${guildId}?type=media`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setChannels(data);
        else setChannels([]);
      } else {
        setChannels([]);
      }
    } catch {
      setChannels([]);
    } finally {
      setLoadingChannels(false);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    handleFiles(files);
  };

  const handleFiles = async (files: File[]) => {
    const videoFiles = files.filter(file => 
      file.type.startsWith('video/') && 
      ['video/mp4', 'video/mov', 'video/webm'].includes(file.type)
    );

    if (videoFiles.length === 0) {
      toast({
        title: "No video files",
        description: "Please select valid video files (MP4, MOV, WEBM)",
        variant: "destructive",
      });
      return;
    }

    const newVideos: VideoFile[] = videoFiles.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      name: file.name,
      size: file.size,
      file,
      uploaded: false,
      uploadProgress: 0,
      uploadOrder: uploadedVideos.length + index + 1 // Sequential numbering
    }));

    setUploadedVideos(prev => [...prev, ...newVideos]);
    setIsUploading(true);
    
    try {
      // Actually upload files to backend
      for (const video of newVideos) {
        await uploadVideo(video);
      }

      toast({
        title: "Upload complete",
        description: `${videoFiles.length} video files uploaded successfully`,
      });
    } catch (error) {
      toast({
        title: "Upload error",
        description: "Some files failed to upload. Check the list below.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const uploadVideo = async (video: VideoFile) => {
    try {
      const formData = new FormData();
      formData.append('videos', video.file);

      const response = await fetch(`${API_BASE}/upload-videos`, {
        method: 'POST',
        credentials: 'include',
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        const uploadedFile = result.files[0]; // Get the uploaded file info
        
        setUploadedVideos(prev => prev.map(v => 
          v.id === video.id ? { 
            ...v, 
            uploaded: true, 
            uploadProgress: 100,
            backendFilename: uploadedFile.filename 
          } : v
        ));
        console.log(`✅ Video uploaded: ${video.name} as ${uploadedFile.filename}`);
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      console.error(`❌ Failed to upload ${video.name}:`, error);
      setUploadedVideos(prev => prev.map(v => 
        v.id === video.id ? { ...v, uploadProgress: -1 } : v
      ));
      
      toast({
        title: "Upload failed",
        description: `Failed to upload ${video.name}`,
        variant: "destructive",
      });
    }
  };



  const removeVideo = (videoId: string) => {
    setUploadedVideos(prev => prev.filter(v => v.id !== videoId));
    setSelectedVideos(prev => prev.filter(v => v.id !== videoId));
  };

  const toggleVideoSelection = (video: VideoFile) => {
    if (selectedVideos.find(v => v.id === video.id)) {
      setSelectedVideos(prev => prev.filter(v => v.id !== video.id));
    } else {
      // Check if adding this video would exceed limits
      const newTotalSize = selectedVideos.reduce((acc, v) => acc + v.size, 0) + video.size;
      const newCount = selectedVideos.length + 1;
      
      if (newCount > maxVideos) {
        toast({
          title: "Too many videos",
          description: `You can only select up to ${maxVideos} videos per post`,
          variant: "destructive",
        });
        return;
      }
      
      if (newTotalSize > maxSize) {
        toast({
          title: "File size too large",
          description: `Total size would exceed ${(maxSize / (1024 * 1024)).toFixed(0)}MB limit`,
          variant: "destructive",
        });
        return;
      }
      
      setSelectedVideos(prev => [...prev, video]);
    }
  };

  // Batch selection functions
  const selectBatch = (batchNumber: number) => {
    const startIndex = (batchNumber - 1) * 10;
    const endIndex = Math.min(startIndex + 10, uploadedVideos.length);
    const batchVideos = uploadedVideos.slice(startIndex, endIndex);
    
    // Check if adding this batch would exceed limits
    const newTotalSize = selectedVideos.reduce((acc, v) => acc + v.size, 0) + 
                        batchVideos.reduce((acc, v) => acc + v.size, 0);
    const newCount = selectedVideos.length + batchVideos.length;
    
    if (newCount > maxVideos) {
      toast({
        title: "Too many videos",
        description: `Adding this batch would exceed the ${maxVideos} video limit`,
        variant: "destructive",
      });
      return;
    }
    
    if (newTotalSize > maxSize) {
      toast({
        title: "File size too large",
        description: `Adding this batch would exceed the ${(maxSize / (1024 * 1024)).toFixed(0)}MB limit`,
        variant: "destructive",
      });
      return;
    }
    
    // Add batch videos (avoiding duplicates)
    const newSelectedVideos = [...selectedVideos];
    batchVideos.forEach(video => {
      if (!newSelectedVideos.find(v => v.id === video.id)) {
        newSelectedVideos.push(video);
      }
    });
    
    setSelectedVideos(newSelectedVideos);
    
    toast({
      title: "Batch selected",
      description: `Added ${batchVideos.length} videos from batch ${batchNumber}`,
    });
  };

  const deselectBatch = (batchNumber: number) => {
    const startIndex = (batchNumber - 1) * 10;
    const endIndex = Math.min(startIndex + 10, uploadedVideos.length);
    const batchVideos = uploadedVideos.slice(startIndex, endIndex);
    
    setSelectedVideos(prev => prev.filter(v => !batchVideos.find(bv => bv.id === v.id)));
    
    toast({
      title: "Batch deselected",
      description: `Removed ${batchVideos.length} videos from batch ${batchNumber}`,
    });
  };

  const isBatchSelected = (batchNumber: number) => {
    const startIndex = (batchNumber - 1) * 10;
    const endIndex = Math.min(startIndex + 10, uploadedVideos.length);
    const batchVideos = uploadedVideos.slice(startIndex, endIndex);
    return batchVideos.every(video => selectedVideos.find(v => v.id === video.id));
  };

  const isBatchPartiallySelected = (batchNumber: number) => {
    const startIndex = (batchNumber - 1) * 10;
    const endIndex = Math.min(startIndex + 10, uploadedVideos.length);
    const batchVideos = uploadedVideos.slice(startIndex, endIndex);
    const selectedInBatch = batchVideos.filter(video => selectedVideos.find(v => v.id === video.id));
    return selectedInBatch.length > 0 && selectedInBatch.length < batchVideos.length;
  };

  const getBatchVideos = (batchNumber: number) => {
    const startIndex = (batchNumber - 1) * 10;
    const endIndex = Math.min(startIndex + 10, uploadedVideos.length);
    return uploadedVideos.slice(startIndex, endIndex);
  };

  const totalBatches = Math.ceil(uploadedVideos.length / 10);

  const canProceedToSelection = uploadedVideos.length > 0;
  const canProceedToCreation = selectedVideos.length > 0;
  const totalSelectedSize = selectedVideos.reduce((acc, v) => acc + v.size, 0);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const createPost = () => {
    if (currentPost.channels.length === 0) {
      toast({
        title: "Missing information",
        description: "Please select at least one channel",
        variant: "destructive",
      });
      return;
    }

    const newPost: Post = {
      id: Date.now().toString(),
      title: currentPost.title.trim() || `Post ${Date.now()}`,
      description: currentPost.description,
      videos: selectedVideos,
      channels: currentPost.channels,
      totalSize: totalSelectedSize,
      saved: false,
      postingMethod: currentPost.postingMethod
    };

    setPosts(prev => [...prev, newPost]);
    
    // Reset current post form
    setCurrentPost({
      title: '',
      description: '',
      channels: [],
      postingMethod: 'bot' // Reset to default
    });
    
    // Clear selection
    setSelectedVideos([]);
    
    toast({
      title: "Post created",
      description: "Post has been created and saved",
    });
  };

  const saveAndContinue = () => {
    createPost();
    // Stay on the same step to create more posts
  };

  const saveAndFinish = () => {
    createPost();
    setCurrentStep('summary');
  };

  const sendPost = async (postId: string) => {
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    try {
      // Prepare video data for the API
      const videoData = post.videos.map(video => ({
        filename: video.backendFilename || video.file.name,
        originalName: video.name,
        size: video.size
      }));

      const response = await fetch(`${API_BASE}/post-videos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: post.title,
          description: post.description,
          videos: videoData,
          channels: post.channels,
          guildId: guildId,
          postingMethod: post.postingMethod
        })
      });

      if (response.ok) {
        const result = await response.json();
        
        // Mark post as sent
        setPosts(prev => prev.map(p => 
          p.id === postId ? { ...p, saved: true } : p
        ));
        
        toast({
          title: "Post sent successfully",
          description: `Posted to ${result.summary.successfulPosts}/${result.summary.totalChannels} channels`,
        });
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send post');
      }
    } catch (error) {
      console.error('Error sending post:', error);
      toast({
        title: "Error",
        description: `Failed to send post: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  const sendAllPosts = async () => {
    const unsentPosts = posts.filter(p => !p.saved);
    if (unsentPosts.length === 0) return;

    try {
      // Send all posts
      for (const post of unsentPosts) {
        await sendPost(post.id);
      }
      
      toast({
        title: "All posts sent",
        description: `${unsentPosts.length} posts have been sent to Discord`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send some posts",
        variant: "destructive",
      });
    }
  };

  // Step 1: Upload Videos
  if (currentStep === 'upload') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Upload Videos</h2>
                      <p className="text-muted-foreground mt-2">Upload unlimited videos (several GB total)</p>
        </div>

        <Card className="bg-dreamz-card border-dreamz-border">
          <CardHeader>
            <CardTitle className="text-dreamz-rose flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Video Upload
            </CardTitle>
            <CardDescription>
              Drag and drop video files or click to browse. Supports MP4, MOV, and WEBM formats.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
                dragActive
                  ? "border-dreamz-rose bg-dreamz-rose/10"
                  : "border-dreamz-border hover:border-dreamz-rose/50"
              } ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {isUploading ? (
                <div className="space-y-4">
                  <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-dreamz-rose mx-auto"></div>
                  <p className="text-xl font-medium text-foreground mb-3">
                    Uploading Videos...
                  </p>
                  <p className="text-muted-foreground">
                    Please wait while your videos are being uploaded
                  </p>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-16 w-16 text-muted-foreground mb-6" />
                  <p className="text-xl font-medium text-foreground mb-3">
                    Drop your videos here or click to browse
                  </p>
                  <p className="text-muted-foreground mb-6">
                    Upload unlimited videos • Several GB total size supported
                  </p>
                  <Input
                    type="file"
                    multiple
                    accept="video/*"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="video-upload"
                  />
                  <Button variant="dreamz" size="lg" asChild>
                    <label htmlFor="video-upload">
                      Choose Video Files
                    </label>
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upload Progress */}
        {uploadedVideos.length > 0 && (
          <Card className="bg-dreamz-card border-dreamz-border">
            <CardHeader>
              <CardTitle className="text-dreamz-purple flex items-center gap-2">
                <FileVideo className="h-5 w-5" />
                Upload Progress ({uploadedVideos.length} videos)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {uploadedVideos.map((video) => (
                  <div key={video.id} className="flex items-center gap-3 p-3 rounded-lg bg-dreamz-surface">
                    <FileVideo className="h-5 w-5 text-dreamz-rose" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs bg-dreamz-purple/20 text-dreamz-purple border-dreamz-purple/30">
                            #{video.uploadOrder}
                          </Badge>
                          <p className="font-medium text-foreground">{video.name}</p>
                        </div>
                        <span className="text-sm text-muted-foreground">{formatFileSize(video.size)}</span>
                      </div>
                      <Progress 
                        value={video.uploadProgress === -1 ? 0 : video.uploadProgress} 
                        className={`h-2 ${video.uploadProgress === -1 ? 'bg-red-200' : ''}`} 
                      />
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs text-muted-foreground">
                          {video.uploaded ? 'Uploaded' : video.uploadProgress === -1 ? 'Failed' : 'Uploading...'}
                        </span>
                        <Button
                          onClick={() => removeVideo(video.id)}
                          variant="ghost"
                          size="sm"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end">
          <Button
            onClick={() => setCurrentStep('select')}
            disabled={!canProceedToSelection || isUploading}
            variant="dreamz"
            size="lg"
          >
            {isUploading ? 'Uploading...' : 'Next: Select Videos'}
            {!isUploading && <ArrowRight className="h-4 w-4 ml-2" />}
          </Button>
        </div>
      </div>
    );
  }

  // Step 2: Select Videos for Post
  if (currentStep === 'select') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Select Videos</h2>
            <p className="text-muted-foreground mt-2">
              Choose up to 10 videos or 500MB total for your post
            </p>
          </div>
          <Button
            onClick={() => setCurrentStep('upload')}
            variant="outline"
            className="border-dreamz-border"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Upload
          </Button>
        </div>

        {/* Batch Filter Controls */}
        <Card className="bg-dreamz-card border-dreamz-border">
          <CardHeader>
            <CardTitle className="text-dreamz-purple flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Batch Selection
            </CardTitle>
            <CardDescription>
              Videos are numbered sequentially and grouped in batches of 10 for easy selection
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-4">
              <Button
                onClick={() => setShowBatchFilter(!showBatchFilter)}
                variant="outline"
                className="border-dreamz-border"
              >
                <Layers className="h-4 w-4 mr-2" />
                {showBatchFilter ? 'Hide' : 'Show'} Batch Controls
              </Button>
              
              {showBatchFilter && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Go to batch:</span>
                  <Select value={currentBatch.toString()} onValueChange={(value) => setCurrentBatch(parseInt(value))}>
                    <SelectTrigger className="w-24 bg-dreamz-surface border-dreamz-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-dreamz-card border-dreamz-border">
                      {Array.from({ length: totalBatches }, (_, i) => i + 1).map(batchNum => (
                        <SelectItem key={batchNum} value={batchNum.toString()}>
                          Batch {batchNum}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {showBatchFilter && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                {Array.from({ length: totalBatches }, (_, i) => {
                  const batchNum = i + 1;
                  const batchVideos = getBatchVideos(batchNum);
                  const isSelected = isBatchSelected(batchNum);
                  const isPartiallySelected = isBatchPartiallySelected(batchNum);
                  
                  return (
                    <Button
                      key={batchNum}
                      onClick={() => isSelected ? deselectBatch(batchNum) : selectBatch(batchNum)}
                      variant={isSelected ? "dreamz" : isPartiallySelected ? "outline" : "ghost"}
                      className={`justify-between ${
                        isPartiallySelected ? 'border-dreamz-rose/50 bg-dreamz-rose/10' : ''
                      }`}
                      size="sm"
                    >
                      <span>Batch {batchNum}</span>
                      <Badge variant="secondary" className="ml-2">
                        {batchVideos.length}
                      </Badge>
                    </Button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Video Selection */}
          <div className="lg:col-span-2">
            <Card className="bg-dreamz-card border-dreamz-border">
              <CardHeader>
                <CardTitle className="text-dreamz-rose flex items-center gap-2">
                  <FileVideo className="h-5 w-5" />
                  Available Videos ({uploadedVideos.length})
                </CardTitle>
                <CardDescription>
                  Select videos for your post (max {maxVideos} videos, {formatFileSize(maxSize)} total)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {uploadedVideos.map((video, index) => {
                    const batchNumber = Math.ceil((index + 1) / 10);
                    const isInCurrentBatch = Math.ceil((index + 1) / 10) === currentBatch;
                    
                    return (
                      <div 
                        key={video.id}
                        className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                          selectedVideos.find(v => v.id === video.id)
                            ? 'bg-dreamz-rose/10 border-dreamz-rose/30' 
                            : 'bg-dreamz-surface border-dreamz-border hover:border-dreamz-border/60'
                        } ${!showBatchFilter || isInCurrentBatch ? '' : 'opacity-50'}`}
                      >
                        <Checkbox
                          checked={!!selectedVideos.find(v => v.id === video.id)}
                          onCheckedChange={() => toggleVideoSelection(video)}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs bg-dreamz-purple/20 text-dreamz-purple border-dreamz-purple/30">
                              #{video.uploadOrder}
                            </Badge>
                            <Badge variant="outline" className="text-xs bg-dreamz-rose/20 text-dreamz-rose border-dreamz-rose/30">
                              Batch {batchNumber}
                            </Badge>
                            <p className="font-medium text-foreground">{video.name}</p>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                            <span>{formatFileSize(video.size)}</span>
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Selection Summary */}
          <div>
            <Card className="bg-dreamz-card border-dreamz-border">
              <CardHeader>
                <CardTitle className="text-dreamz-purple flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Selection Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Selected Videos:</span>
                    <span className={selectedVideos.length > maxVideos ? 'text-red-400' : 'text-foreground'}>
                      {selectedVideos.length} / {maxVideos}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Size:</span>
                      <span className={totalSelectedSize > maxSize ? 'text-red-400' : 'text-foreground'}>
                        {formatFileSize(totalSelectedSize)}
                      </span>
                    </div>
                    <Progress 
                      value={(totalSelectedSize / maxSize) * 100}
                      className="h-2"
                    />
                    <p className="text-xs text-muted-foreground">
                      Limit: {formatFileSize(maxSize)}
                    </p>
                  </div>
                </div>

                {selectedVideos.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">Selected:</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {selectedVideos.map((video) => (
                        <div key={video.id} className="flex items-center justify-between text-xs p-2 rounded bg-dreamz-surface">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs bg-dreamz-purple/20 text-dreamz-purple border-dreamz-purple/30">
                              #{video.uploadOrder}
                            </Badge>
                            <span className="truncate flex-1">{video.name}</span>
                          </div>
                          <span className="text-muted-foreground ml-2">{formatFileSize(video.size)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedVideos.length > 0 && (
                  <Button
                    onClick={() => setCurrentStep('create')}
                    className="w-full"
                    variant="dreamz"
                  >
                    Next: Create Post
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Step 3: Create Post
  if (currentStep === 'create') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Create Post</h2>
            <p className="text-muted-foreground mt-2">
              Configure your post details and target channels
            </p>
          </div>
          <Button
            onClick={() => setCurrentStep('select')}
            variant="outline"
            className="border-dreamz-border"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Selection
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Post Details */}
          <Card className="bg-dreamz-card border-dreamz-border">
            <CardHeader>
              <CardTitle className="text-dreamz-rose">Post Details</CardTitle>
              <CardDescription>Set the title and description for your post</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="post-title">Title</Label>
                <Input
                  id="post-title"
                  value={currentPost.title}
                  onChange={(e) => setCurrentPost(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter post title"
                  className="bg-dreamz-surface border-dreamz-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="post-description">Description</Label>
                <Textarea
                  id="post-description"
                  value={currentPost.description}
                  onChange={(e) => setCurrentPost(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Enter post description"
                  className="bg-dreamz-surface border-dreamz-border min-h-[100px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="posting-method">Posting Method</Label>
                <Select 
                  value={currentPost.postingMethod}
                  onValueChange={(value: 'bot' | 'user') => setCurrentPost(prev => ({ ...prev, postingMethod: value }))}
                >
                  <SelectTrigger className="bg-dreamz-surface border-dreamz-border">
                    <SelectValue placeholder="Choose posting method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bot">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span>Bot Account (25MB limit)</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="user">
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span>Your Account (500MB Nitro limit)</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                {currentPost.postingMethod === 'user' && (
                  <p className="text-sm text-muted-foreground">
                    💎 Using your Discord Nitro account allows larger file uploads
                  </p>
                )}
                {currentPost.postingMethod === 'bot' && (
                  <p className="text-sm text-muted-foreground">
                    🤖 Bot posting has a 25MB limit but works reliably
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Channel Selection */}
          <Card className="bg-dreamz-card border-dreamz-border">
            <CardHeader>
              <CardTitle className="text-dreamz-rose">Target Channels</CardTitle>
              <CardDescription>Select where to post your content</CardDescription>
            </CardHeader>
            <CardContent>
              <Select 
                value="" 
                onValueChange={(channelId) => {
                  if (!currentPost.channels.includes(channelId)) {
                    setCurrentPost(prev => ({
                      ...prev,
                      channels: [...prev.channels, channelId]
                    }));
                  }
                }}
              >
                <SelectTrigger className="bg-dreamz-surface border-dreamz-border">
                  <SelectValue placeholder={loadingChannels ? 'Loading channels...' : 'Add a channel'} />
                </SelectTrigger>
                <SelectContent className="bg-dreamz-card border-dreamz-border max-h-64">
                  {loadingChannels ? (
                    <div className="p-3 text-sm text-muted-foreground">Loading...</div>
                  ) : channels.length === 0 ? (
                    <div className="p-3 text-sm text-muted-foreground">No media channels found.</div>
                  ) : (
                    channels
                      .filter(ch => !currentPost.channels.includes(ch.id))
                      .map((ch) => (
                        <SelectItem key={ch.id} value={ch.id}>#{ch.name}</SelectItem>
                      ))
                  )}
                </SelectContent>
              </Select>

              {currentPost.channels.length > 0 && (
                <div className="mt-4 space-y-2">
                  <Label>Selected Channels:</Label>
                  <div className="space-y-2">
                    {currentPost.channels.map((channelId) => {
                      const channel = channels.find(ch => ch.id === channelId);
                      return channel ? (
                        <div key={channelId} className="flex items-center justify-between p-2 rounded bg-dreamz-surface">
                          <span className="text-sm">#{channel.name}</span>
                          <Button
                            onClick={() => setCurrentPost(prev => ({
                              ...prev,
                              channels: prev.channels.filter(id => id !== channelId)
                            }))}
                            variant="ghost"
                            size="sm"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Post Summary */}
        <Card className="bg-dreamz-card border-dreamz-border">
          <CardHeader>
            <CardTitle className="text-dreamz-purple">Post Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-3 rounded bg-dreamz-surface">
                <p className="text-sm text-muted-foreground">Videos</p>
                <p className="text-lg font-semibold">{selectedVideos.length}</p>
              </div>
              <div className="p-3 rounded bg-dreamz-surface">
                <p className="text-sm text-muted-foreground">Total Size</p>
                <p className="text-lg font-semibold">{formatFileSize(totalSelectedSize)}</p>
              </div>
              <div className="p-3 rounded bg-dreamz-surface">
                <p className="text-sm text-muted-foreground">Channels</p>
                <p className="text-lg font-semibold">{currentPost.channels.length}</p>
              </div>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={saveAndContinue}
                variant="outline"
                className="border-dreamz-border flex-1"
                disabled={currentPost.channels.length === 0}
              >
                Save & Create Another
              </Button>
              <Button
                onClick={saveAndFinish}
                variant="dreamz"
                className="flex-1"
                disabled={currentPost.channels.length === 0}
              >
                Save & Continue
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Step 4: Summary and Actions
  if (currentStep === 'summary') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Post Summary</h2>
            <p className="text-muted-foreground mt-2">
              Review and manage all your created posts
            </p>
          </div>
          <Button
            onClick={() => setCurrentStep('create')}
            variant="outline"
            className="border-dreamz-border"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Create More Posts
          </Button>
        </div>

        {/* Posts Overview */}
        <div className="grid gap-6">
          {posts.map((post, index) => (
            <Card key={post.id} className="bg-dreamz-card border-dreamz-border">
              <CardHeader>
                <CardTitle className="text-dreamz-rose flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  {post.title || `Post #${index + 1}`}
                </CardTitle>
                <CardDescription>
                  {post.videos.length} videos • {formatFileSize(post.totalSize)} • {post.channels.length} channels
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {post.description && (
                  <p className="text-muted-foreground">{post.description}</p>
                )}
                
                <div className="flex items-center gap-4">
                  <Badge variant="outline" className="bg-dreamz-surface">
                    {post.videos.length} videos
                  </Badge>
                  <Badge variant="outline" className="bg-dreamz-surface">
                    {formatFileSize(post.totalSize)}
                  </Badge>
                  <Badge variant="outline" className="bg-dreamz-surface">
                    {post.channels.length} channels
                  </Badge>
                  <Badge 
                    variant="outline" 
                    className={post.postingMethod === 'user' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}
                  >
                    {post.postingMethod === 'user' ? '💎 Your Account' : '🤖 Bot'}
                  </Badge>
                  {post.saved && (
                    <Badge className="bg-green-500/20 text-green-400">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Sent
                    </Badge>
                  )}
                </div>

                <div className="flex gap-2">
                  {!post.saved && (
                    <Button
                      onClick={() => sendPost(post.id)}
                      variant="dreamz"
                      size="sm"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send Now
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-dreamz-border"
                  >
                    <Clock className="h-4 w-4 mr-2" />
                    Schedule
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-dreamz-border"
                  >
                    Archive
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Bulk Actions */}
        {posts.length > 0 && (
          <Card className="bg-gradient-to-br from-dreamz-rose/10 to-dreamz-purple/10 border-dreamz-border">
            <CardContent className="p-6">
              <div className="text-center space-y-4">
                <h3 className="text-xl font-bold text-foreground">
                  {posts.length} Post{posts.length !== 1 ? 's' : ''} Ready
                </h3>
                <p className="text-muted-foreground">
                  Choose how to handle your posts
                </p>
                <div className="flex gap-4 justify-center">
                  <Button
                    onClick={sendAllPosts}
                    variant="dreamz"
                    size="lg"
                    disabled={posts.every(p => p.saved)}
                  >
                    <Send className="h-5 w-5 mr-2" />
                    Send All
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-dreamz-border"
                  >
                    <Clock className="h-5 w-5 mr-2" />
                    Schedule All
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-dreamz-border"
                  >
                    Archive All
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return null;
}; 