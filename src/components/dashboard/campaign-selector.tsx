"use client";

import { useState, useEffect } from "react";
import { Plus, FolderOpen } from "lucide-react";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type CampaignSelectorProps = {
  value: string;
  onChange: (campaign: string) => void;
  userId: string;
};

// Common campaign templates
const DEFAULT_CAMPAIGNS = [
  "Professor Outreach",
  "Startup Internships",
  "Industry Networking",
  "Research Opportunities",
  "Job Applications"
];

export function CampaignSelector({ value, onChange, userId }: CampaignSelectorProps) {
  const [campaigns, setCampaigns] = useState<string[]>(DEFAULT_CAMPAIGNS);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCampaignName, setNewCampaignName] = useState("");

  // Load user's campaigns from localStorage
  useEffect(() => {
    if (typeof window !== "undefined" && userId) {
      const saved = localStorage.getItem(`campaigns-${userId}`);
      if (saved) {
        try {
          const userCampaigns = JSON.parse(saved);
          // Merge with defaults, ensuring no duplicates
          const merged = Array.from(new Set([...DEFAULT_CAMPAIGNS, ...userCampaigns]));
          setCampaigns(merged);
        } catch (e) {
          console.error("Failed to parse campaigns:", e);
        }
      }
    }
  }, [userId]);

  const handleCreateCampaign = () => {
    if (!newCampaignName.trim()) return;

    const trimmedName = newCampaignName.trim();
    
    // Check if campaign already exists
    if (campaigns.includes(trimmedName)) {
      onChange(trimmedName);
      setIsDialogOpen(false);
      setNewCampaignName("");
      return;
    }

    // Add new campaign
    const updatedCampaigns = [...campaigns, trimmedName];
    setCampaigns(updatedCampaigns);
    
    // Save to localStorage
    if (typeof window !== "undefined" && userId) {
      const userCampaigns = updatedCampaigns.filter(c => !DEFAULT_CAMPAIGNS.includes(c));
      localStorage.setItem(`campaigns-${userId}`, JSON.stringify(userCampaigns));
    }

    onChange(trimmedName);
    setIsDialogOpen(false);
    setNewCampaignName("");
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="campaign">Campaign / Folder</Label>
      <div className="flex gap-2">
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id="campaign" className="flex-1">
            <SelectValue placeholder="Select a campaign">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4" />
                <span>{value || "Select a campaign"}</span>
              </div>
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {campaigns.map((campaign) => (
              <SelectItem key={campaign} value={campaign}>
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4" />
                  <span>{campaign}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" size="icon">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Campaign</DialogTitle>
              <DialogDescription>
                Give your campaign a name to organize your outreach runs.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="campaign-name">Campaign Name</Label>
                <Input
                  id="campaign-name"
                  placeholder="e.g., PhD Research Positions"
                  value={newCampaignName}
                  onChange={(e) => setNewCampaignName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCreateCampaign();
                    }
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateCampaign}>Create Campaign</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <p className="text-xs text-muted-foreground">
        Organize your outreach runs into campaigns or folders
      </p>
    </div>
  );
}

