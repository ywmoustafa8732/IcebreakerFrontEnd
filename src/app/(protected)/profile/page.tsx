"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

import { AppShell } from "@/components/core/app-shell";
import { OnboardingWalkthrough } from "@/components/onboarding/onboarding-walkthrough";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseDb, getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

type UserProfile = {
  name?: string;
  email?: string;
  bio?: string;
  school?: string;
  major?: string;
  interests?: string[];
  skills?: string[];
  profilePicUrl?: string;
  resumeUrl?: string;
};

export default function ProfilePage() {
  const { user } = useFirebaseUser();
  const router = useRouter();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  
  const [profile, setProfile] = useState<UserProfile>({});
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [school, setSchool] = useState("");
  const [major, setMajor] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  
  const [interestInput, setInterestInput] = useState("");
  const [skillInput, setSkillInput] = useState("");

  const [profilePicFile, setProfilePicFile] = useState<File | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [profilePicUrl, setProfilePicUrl] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);

  // Load user profile from Firestore
  useEffect(() => {
    if (!user) {
      router.replace("/intro");
      return;
    }

    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const db = getFirebaseDb();
      const userDoc = await getDoc(doc(db, "users", user.uid));

      if (userDoc.exists()) {
        const data = userDoc.data() as UserProfile;
        setProfile(data);
        setName(data.name || "");
        setBio(data.bio || "");
        setSchool(data.school || "");
        setMajor(data.major || "");
        setInterests(data.interests || []);
        setSkills(data.skills || []);
        setProfilePicUrl(data.profilePicUrl || null);
        setResumeUrl(data.resumeUrl || null);
      } else {
        // Create profile document if it doesn't exist
        const initialData: UserProfile = {
          name: user.displayName || "",
          email: user.email || "",
          bio: "",
          school: "",
          major: "",
          interests: [],
          skills: [],
        };
        await setDoc(doc(db, "users", user.uid), initialData);
        setProfile(initialData);
        setName(initialData.name);
      }
    } catch (error) {
      console.error("Failed to load profile:", error);
      toast({
        title: "Failed to load profile",
        description: "Please try refreshing the page.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const db = getFirebaseDb();
      const storage = getFirebaseStorage();

      // Upload profile picture if changed
      let newProfilePicUrl = profilePicUrl;
      if (profilePicFile) {
        const profilePicRef = ref(storage, `users/${user.uid}/profile-pic-${Date.now()}.jpg`);
        await uploadBytes(profilePicRef, profilePicFile);
        newProfilePicUrl = await getDownloadURL(profilePicRef);
        setProfilePicUrl(newProfilePicUrl);
      }

      // Upload resume if changed
      let newResumeUrl = resumeUrl;
      if (resumeFile) {
        const resumeRef = ref(storage, `users/${user.uid}/resume-${Date.now()}.pdf`);
        await uploadBytes(resumeRef, resumeFile);
        newResumeUrl = await getDownloadURL(resumeRef);
        setResumeUrl(newResumeUrl);
      }

      // Update Firestore document
      await updateDoc(doc(db, "users", user.uid), {
        name,
        bio,
        school,
        major,
        interests,
        skills,
        profilePicUrl: newProfilePicUrl,
        resumeUrl: newResumeUrl
      });

      toast({
        title: "Profile updated!",
        description: "Your changes have been saved successfully."
      });

      setEditing(false);
      setProfilePicFile(null);
      setResumeFile(null);
    } catch (error) {
      console.error("Failed to save profile:", error);
      toast({
        title: "Failed to save profile",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const addInterest = () => {
    if (interestInput.trim() && !interests.includes(interestInput.trim())) {
      setInterests([...interests, interestInput.trim()]);
      setInterestInput("");
    }
  };

  const removeInterest = (interest: string) => {
    setInterests(interests.filter(i => i !== interest));
  };

  const addSkill = () => {
    if (skillInput.trim() && !skills.includes(skillInput.trim())) {
      setSkills([...skills, skillInput.trim()]);
      setSkillInput("");
    }
  };

  const removeSkill = (skill: string) => {
    setSkills(skills.filter(s => s !== skill));
  };

  if (loading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <OnboardingWalkthrough />
      <div className="container max-w-6xl py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">My Profile</h1>
          <p className="text-muted-foreground">Manage your profile information and preferences</p>
        </div>

        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
          {/* Left Column: Profile Summary */}
          <Card className="border-border bg-card">
            <CardHeader className="text-center">
              <div className="mx-auto mb-4 relative">
                {profilePicUrl ? (
                  <img
                    src={profilePicUrl}
                    alt="Profile"
                    className="w-32 h-32 rounded-full object-cover border-4 border-primary/20"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-4xl font-bold border-4 border-primary/20">
                    {name.substring(0, 2).toUpperCase() || "IB"}
                  </div>
                )}
                {editing && (
                  <label className="absolute bottom-0 right-0 cursor-pointer">
                    <div className="bg-primary text-primary-foreground rounded-full p-2 hover:bg-primary/90 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setProfilePicFile(e.target.files?.[0] || null)}
                    />
                  </label>
                )}
              </div>
              <CardTitle className="text-xl">{name || "No name set"}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{user?.email}</p>
            </CardHeader>
          </Card>

          {/* Right Column: Editable Info */}
          <Card className="border-border bg-card">
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Profile Information</CardTitle>
              {!editing && (
                <Button variant="outline" onClick={() => setEditing(true)}>
                  Edit Profile
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Full Name</label>
                {editing ? (
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                  />
                ) : (
                  <p className="text-sm text-foreground">{name || "Not set"}</p>
                )}
              </div>

              {/* Email (read-only) */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Email</label>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>

              {/* Bio */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Bio / About Me</label>
                {editing ? (
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us about yourself..."
                    rows={4}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                  />
                ) : (
                  <p className="text-sm text-foreground whitespace-pre-wrap">{bio || "No bio added yet"}</p>
                )}
              </div>

              {/* School */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">School / University</label>
                {editing ? (
                  <Input
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="e.g., Stanford University"
                  />
                ) : (
                  <p className="text-sm text-foreground">{school || "Not set"}</p>
                )}
              </div>

              {/* Major */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Major / Field of Study</label>
                {editing ? (
                  <Input
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    placeholder="e.g., Computer Science"
                  />
                ) : (
                  <p className="text-sm text-foreground">{major || "Not set"}</p>
                )}
              </div>

              {/* Research Interests */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Research Interests</label>
                {interests.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {interests.map((interest, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
                      >
                        {interest}
                        {editing && (
                          <button
                            type="button"
                            onClick={() => removeInterest(interest)}
                            className="hover:text-primary/70"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                {editing && (
                  <div className="flex gap-2">
                    <Input
                      value={interestInput}
                      onChange={(e) => setInterestInput(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addInterest()}
                      placeholder="Add an interest..."
                      className="flex-1"
                    />
                    <Button type="button" variant="outline" onClick={addInterest} size="sm">
                      Add
                    </Button>
                  </div>
                )}
              </div>

              {/* Skills */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Skills</label>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-secondary/10 text-secondary-foreground border border-secondary/20"
                      >
                        {skill}
                        {editing && (
                          <button
                            type="button"
                            onClick={() => removeSkill(skill)}
                            className="hover:text-secondary-foreground/70"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                {editing && (
                  <div className="flex gap-2">
                    <Input
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && addSkill()}
                      placeholder="Add a skill..."
                      className="flex-1"
                    />
                    <Button type="button" variant="outline" onClick={addSkill} size="sm">
                      Add
                    </Button>
                  </div>
                )}
              </div>

              {/* Resume Upload */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Resume</label>
                {resumeUrl ? (
                  <div className="flex items-center gap-2">
                    <a
                      href={resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary hover:underline"
                    >
                      View Current Resume
                    </a>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No resume uploaded</p>
                )}
                {editing && (
                  <div>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                      className="text-sm"
                    />
                    {resumeFile && (
                      <p className="text-xs text-muted-foreground mt-1">Selected: {resumeFile.name}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {editing && (
                <div className="flex gap-3 pt-4 border-t border-border">
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditing(false);
                      setProfilePicFile(null);
                      setResumeFile(null);
                    }}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}

