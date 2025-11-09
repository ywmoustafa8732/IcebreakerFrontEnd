"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseUser } from "@/providers/firebase-user-provider";
import type { ProfileFormData, EducationLevel, UserProfile } from "@/types/profile";
import { Upload, X } from "lucide-react";

const EDUCATION_LEVELS: { value: EducationLevel; label: string }[] = [
  { value: "high_school", label: "High School" },
  { value: "undergraduate", label: "Undergraduate" },
  { value: "graduate", label: "Graduate Student" },
  { value: "postdoc", label: "Postdoctoral Researcher" },
  { value: "other", label: "Other" }
];

type ProfileFormProps = {
  onComplete?: () => void;
  disabled?: boolean;
};

export function ProfileForm({ onComplete, disabled = false }: ProfileFormProps) {
  const { user } = useFirebaseUser();
  const { toast } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fetchingProfile, setFetchingProfile] = useState(true);
  
  const [formData, setFormData] = useState<ProfileFormData>({
    name: "",
    currentSchool: "",
    educationLevel: "undergraduate",
    graduationYear: new Date().getFullYear(),
    highSchool: "",
    researchInterests: "",
    researchDescription: "",
    isPublic: true
  });

  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [uploadingPicture, setUploadingPicture] = useState(false);

  // Fetch existing profile
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) return;
      
      setFetchingProfile(true);
      try {
        const response = await fetch(`/api/profile?userId=${user.uid}`);
        if (response.ok) {
          const data = await response.json();
          if (data.profile) {
            const profile: UserProfile = data.profile;
            setFormData({
              name: profile.name,
              currentSchool: profile.currentSchool,
              educationLevel: profile.educationLevel,
              graduationYear: profile.graduationYear,
              highSchool: profile.highSchool || "",
              researchInterests: profile.researchInterests.join(", "),
              researchDescription: profile.researchDescription || "",
              isPublic: profile.isPublic !== undefined ? profile.isPublic : true
            });
            setProfilePicture(profile.profilePictureUrl || null);
          }
        }
      } catch (error) {
        console.error("Failed to fetch profile:", error);
      } finally {
        setFetchingProfile(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handlePictureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || disabled) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file",
        description: "Please upload an image file",
        variant: "destructive"
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 5MB",
        variant: "destructive"
      });
      return;
    }

    setUploadingPicture(true);

    try {
      const uploadFormData = new FormData();
      uploadFormData.append("userId", user.uid);
      uploadFormData.append("file", file);

      const response = await fetch("/api/profile/picture", {
        method: "POST",
        body: uploadFormData
      });

      if (response.ok) {
        const data = await response.json();
        setProfilePicture(data.url);
        toast({
          title: "Profile picture updated",
          description: "Your profile picture has been uploaded successfully",
        });
      } else {
        const error = await response.json();
        throw new Error(error.details || "Failed to upload picture");
      }
    } catch (error) {
      console.error("Error uploading picture:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleRemovePicture = async () => {
    if (!user || disabled) return;

    try {
      const response = await fetch("/api/profile/picture", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid })
      });

      if (response.ok) {
        setProfilePicture(null);
        toast({
          title: "Picture removed",
          description: "Your profile picture has been removed",
        });
      }
    } catch (error) {
      console.error("Error removing picture:", error);
      toast({
        title: "Failed to remove picture",
        description: "Please try again",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || disabled) {
      toast({
        title: "Not authenticated",
        description: disabled
          ? "Profile recovery is required before you can save changes."
          : "Please sign in to save your profile",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.uid,
          ...formData
        })
      });

      if (response.ok) {
        toast({
          title: "Profile saved",
          description: "Your profile has been updated successfully",
        });
        if (onComplete) {
          onComplete();
        } else {
          router.push(`/profile/${user.uid}`);
        }
      } else {
        const error = await response.json();
        throw new Error(error.details || "Failed to save profile");
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      toast({
        title: "Failed to save profile",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (fetchingProfile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading Profile...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Profile</CardTitle>
        <CardDescription>
          Tell us about yourself to personalize your outreach experience
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <fieldset disabled={disabled} className="space-y-6">
          {/* Profile Picture */}
          <div className="space-y-2">
            <Label>Profile Picture</Label>
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                <AvatarImage src={profilePicture || undefined} alt={formData.name} />
                <AvatarFallback className="text-lg">
                  {formData.name.split(" ").map(n => n[0]).join("").toUpperCase() || "??"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingPicture}
                    onClick={() => document.getElementById("picture-upload")?.click()}
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {uploadingPicture ? "Uploading..." : "Upload"}
                  </Button>
                  {profilePicture && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleRemovePicture}
                    >
                      <X className="w-4 h-4 mr-2" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  JPG, PNG or GIF, max 5MB
                </p>
              </div>
              <input
                id="picture-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePictureUpload}
              />
            </div>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Full Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="John Doe"
              required
            />
          </div>

          {/* Current School */}
          <div className="space-y-2">
            <Label htmlFor="currentSchool">Current School/University *</Label>
            <Input
              id="currentSchool"
              value={formData.currentSchool}
              onChange={(e) => setFormData({ ...formData, currentSchool: e.target.value })}
              placeholder="Stanford University"
              required
            />
          </div>

          {/* Education Level */}
          <div className="space-y-2">
            <Label htmlFor="educationLevel">Education Level *</Label>
            <Select
              value={formData.educationLevel}
              onValueChange={(value: EducationLevel) => setFormData({ ...formData, educationLevel: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EDUCATION_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Graduation Year */}
          <div className="space-y-2">
            <Label htmlFor="graduationYear">Expected/Actual Graduation Year *</Label>
            <Input
              id="graduationYear"
              type="number"
              value={formData.graduationYear}
              onChange={(e) => setFormData({ ...formData, graduationYear: parseInt(e.target.value) })}
              min={1950}
              max={new Date().getFullYear() + 10}
              required
            />
          </div>

          {/* High School (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="highSchool">High School (Optional)</Label>
            <Input
              id="highSchool"
              value={formData.highSchool}
              onChange={(e) => setFormData({ ...formData, highSchool: e.target.value })}
              placeholder="Lincoln High School"
            />
          </div>

          {/* Research Interests */}
          <div className="space-y-2">
            <Label htmlFor="researchInterests">Research Interests *</Label>
            <Input
              id="researchInterests"
              value={formData.researchInterests}
              onChange={(e) => setFormData({ ...formData, researchInterests: e.target.value })}
              placeholder="Machine Learning, Computer Vision, AI Safety"
              required
            />
            <p className="text-sm text-muted-foreground">
              Separate multiple interests with commas
            </p>
          </div>

          {/* Research Description (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="researchDescription">Research Description (Optional)</Label>
            <Textarea
              id="researchDescription"
              value={formData.researchDescription}
              onChange={(e) => setFormData({ ...formData, researchDescription: e.target.value })}
              placeholder="Briefly describe your research experience or interests..."
              rows={4}
            />
          </div>

          {/* Make Profile Public */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="isPublic">Make profile discoverable</Label>
              <p className="text-sm text-muted-foreground">
                Allow other users to find and connect with you
              </p>
            </div>
            <Switch
              id="isPublic"
              checked={formData.isPublic}
              onCheckedChange={(checked) => setFormData({ ...formData, isPublic: checked })}
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-4">
            <Button type="submit" disabled={loading || disabled} className="flex-1">
              {loading ? "Saving..." : disabled ? "Complete recovery first" : "Save Profile"}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => router.push(`/profile/${user?.uid}`)}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

