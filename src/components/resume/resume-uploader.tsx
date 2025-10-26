"use client";

import { useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";

import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

// Set up the worker for PDF.js
if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
}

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

type ResumeInfo = {
  emailTemplate?: string;
  name?: string;
  email?: string;
};

export function ResumeUploader({ onParsed }: ResumeUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [resumeUploaded, setResumeUploaded] = useState(false);
  const [extractedText, setExtractedText] = useState<string>("");
  const [extracting, setExtracting] = useState(false);
  const [resumeInfo, setResumeInfo] = useState<ResumeInfo | null>(null);
  const [analyzingWithClaude, setAnalyzingWithClaude] = useState(false);
  const { toast } = useToast();
  const { user, loading: authLoading } = useFirebaseUser();

  const extractTextFromPDF = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = "";
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(" ");
      fullText += pageText + "\n\n";
    }
    
    return fullText.trim();
  };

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

      setResumeUploaded(true);
      
      toast({ 
        title: "Resume uploaded", 
        description: "Extracting text from your resume..."
      });

      // Extract text from the PDF
      setExtracting(true);
      try {
        const text = await extractTextFromPDF(file);
        setExtractedText(text);
        
        toast({ 
          title: "Text extracted", 
          description: `Successfully extracted ${text.length} characters. Analyzing with Claude AI...`
        });
        
        // Analyze with Claude AI
        setAnalyzingWithClaude(true);
        try {
          const analyzeResponse = await fetch("/api/analyze-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ resumeText: text })
          });

                  if (analyzeResponse.ok) {
                    const analyzeData = (await analyzeResponse.json()) as { info?: ResumeInfo };
                    const info = analyzeData.info ?? {};
                    setResumeInfo(info);

                    toast({
                      title: "Email template generated!",
                      description: "Claude has created a professional introduction email for you."
                    });

                    onParsed?.({
                      url,
                      name: info.name,
                      email: info.email,
                      emailDraft: info.emailTemplate,
                      summary: text.substring(0, 200)
                    });
          } else {
            console.error("Claude analysis failed", analyzeResponse.status);
            toast({
              title: "Analysis incomplete",
              description: "Text extracted but couldn't analyze with AI.",
              variant: "destructive"
            });
          }
        } catch (error) {
          console.error("Failed to analyze with Claude", error);
          toast({
            title: "Analysis incomplete",
            description: "Text extracted but couldn't analyze with AI.",
            variant: "destructive"
          });
        } finally {
          setAnalyzingWithClaude(false);
        }
      } catch (error) {
        console.error("Failed to extract text from PDF", error);
        toast({
          title: "Extraction failed",
          description: "Could not extract text from PDF, but the file was uploaded successfully.",
          variant: "destructive"
        });
      } finally {
        setExtracting(false);
      }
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Input ref={fileInputRef} type="file" accept={ACCEPTED_FILES.join(",")} disabled={uploading || authLoading || extracting || analyzingWithClaude} />
        <Button type="button" disabled={uploading || authLoading || extracting || analyzingWithClaude} onClick={handleUpload}>
          {uploading ? "Uploading…" : extracting ? "Extracting text…" : analyzingWithClaude ? "Analyzing with AI…" : "Upload résumé"}
        </Button>
        {resumeUploaded && !extracting && !analyzingWithClaude && (
          <p className="text-sm text-green-600">✓ Resume uploaded successfully!</p>
        )}
      </div>

      {resumeInfo?.emailTemplate && (
        <div className="flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-blue-900">📧 Generated Email Template</h3>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(resumeInfo.emailTemplate || "");
                toast({ title: "Copied!", description: "Email template copied to clipboard" });
              }}
            >
              Copy
            </Button>
          </div>
          {resumeInfo.name && resumeInfo.email && (
            <div className="text-xs text-blue-700 flex gap-4">
              <span><strong>From:</strong> {resumeInfo.name}</span>
              <span><strong>Email:</strong> {resumeInfo.email}</span>
            </div>
          )}
          <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded bg-white p-4 text-sm leading-relaxed text-gray-800 shadow-sm">
            {resumeInfo.emailTemplate}
          </div>
        </div>
      )}

    </div>
  );
}
