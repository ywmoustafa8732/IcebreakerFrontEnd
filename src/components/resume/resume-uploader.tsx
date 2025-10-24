"use client";

import { useRef, useState } from "react";

import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

const ACCEPTED_FILES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];

type ResumeUploaderProps = {
  onParsed?: (data: {
    name?: string;
    email?: string;
    summary?: string;
    url: string;
    emailDraft?: string | null;
    subject?: string;
  }) => void;
};

export function ResumeUploader({ onParsed }: ResumeUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const { user, loading: authLoading } = useFirebaseUser();

  const handleUpload = async () => {
    const file = fileInputRef.current?.files?.[0];

    if (!file) {
      toast({ title: "No file selected", description: "Choose a résumé to upload.", variant: "destructive" });
      return;
    }

    if (!ACCEPTED_FILES.includes(file.type)) {
      toast({
        title: "Unsupported file",
        description: "Upload a PDF or Word document.",
        variant: "destructive"
      });
      return;
    }

    if (!user) {
      toast({
        title: "Sign in required",
        description: "You need to be signed in before uploading a résumé.",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);

    try {
      const storage = getFirebaseStorage();
      const sanitizedName = file.name.replace(/\s+/g, "-");
      const filePath = `users/${user.uid}/resumes/${Date.now()}-${sanitizedName}`;
      const fileRef = ref(storage, filePath);
      const uploadTask = uploadBytesResumable(fileRef, file, {
        contentType: file.type,
        customMetadata: {
          userId: user.uid,
          originalFileName: file.name,
          uploadedAt: new Date().toISOString()
        }
      });
      await new Promise<void>((resolve, reject) => {
        uploadTask.on(
          "state_changed",
          undefined,
          (error) => reject(error),
          () => resolve()
        );
      });
      const url = await getDownloadURL(fileRef);
      const response = await fetch("/api/templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.uid, storagePath: filePath })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Template generation failed", response.status, errorText);
        throw new Error(errorText || "Template generation failed");
      }

      const data = (await response.json()) as { template?: { subject?: string; body?: string; summary?: string } };
      const template = data.template ?? {};

      toast({ title: "Resume uploaded", description: template.subject ? `Generated template: ${template.subject}` : "Template ready" });
      onParsed?.({
        url,
        summary: template.summary ?? undefined,
        emailDraft: template.body ?? undefined,
        subject: template.subject ?? undefined
      });
    } catch (error) {
      console.error("Failed to upload resume", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Something went wrong while uploading the résumé.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Input ref={fileInputRef} type="file" accept={ACCEPTED_FILES.join(",")} disabled={uploading || authLoading} />
      <Button type="button" disabled={uploading || authLoading} onClick={handleUpload}>
        {uploading ? "Uploading…" : "Upload résumé"}
      </Button>
    </div>
  );
}
