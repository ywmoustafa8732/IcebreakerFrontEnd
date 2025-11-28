"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { getFirebaseStorage } from "@/lib/firebase-client";
import { useFirebaseUser } from "@/providers/firebase-user-provider";

// Dynamically import pdfjs-dist only on the client side
let pdfjsLib: typeof import("pdfjs-dist") | null = null;

if (typeof window !== "undefined") {
  import("pdfjs-dist").then((module) => {
    pdfjsLib = module;
    module.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
  });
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
    body?: string;
    professorName?: string;
    professorTitle?: string;
    professorResearch?: string;
    professorEmail?: string;
    professorUrl?: string;
    resumeUrl?: string;
  }) => void;
};

type ResumeInfo = {
  emailTemplate?: string;
  subject?: string;
  body?: string;
  name?: string;
  email?: string;
  professorName?: string;
  professorTitle?: string;
  professorResearch?: string;
  professorEmail?: string;
  professorUrl?: string;
  recipientType?: string;
  wordCount?: number;
  resumeUrl?: string;
};

export function ResumeUploader({ onParsed }: ResumeUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [resumeUploaded, setResumeUploaded] = useState(false);
  const [extractedText, setExtractedText] = useState<string>("");
  const [extracting, setExtracting] = useState(false);
  const [resumeInfo, setResumeInfo] = useState<ResumeInfo | null>(null);
  const [analyzingWithAI, setAnalyzingWithAI] = useState(false);
  const [cachedResume, setCachedResume] = useState<any>(null);
  const [loadingCache, setLoadingCache] = useState(false);
  const [showUploadNew, setShowUploadNew] = useState(false);
  const [cacheChecked, setCacheChecked] = useState(false);
  const [targetGroup, setTargetGroup] = useState<string>("");
  const [emailPurpose, setEmailPurpose] = useState<string>("");
  const { toast } = useToast();
  const { user, loading: authLoading } = useFirebaseUser();

  // Function to load cached resume
  const loadCachedResume = useCallback(async () => {
    if (!user) {
      console.log("[ResumeUploader] No user, skipping cache load");
      return;
    }
    
    setLoadingCache(true);
    setCacheChecked(false);
    console.log("[ResumeUploader] Loading cached resume for user:", user.uid);
    
    try {
      const response = await fetch(`/api/resumes?userId=${user.uid}`);
      console.log("[ResumeUploader] Cache response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("[ResumeUploader] Cache data:", data);
        
        if (data.hasResume && data.resume) {
          setCachedResume(data.resume);
          setShowUploadNew(false); // Make sure to show the cached resume
          console.log("[ResumeUploader] ✓ Cached resume loaded:", data.resume.name);
          // Automatically use the cached resume if it exists (like old version)
          if (!cacheChecked && data.resume.resumeText) {
            // Auto-use the cached resume after state is set
            setTimeout(async () => {
              if (data.resume.resumeText) {
                setAnalyzingWithAI(true);
                try {
                  const analyzeResponse = await fetch("/api/analyze-resume", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ 
                      resumeText: data.resume.resumeText,
                      userId: user?.uid,
                      targetGroup: targetGroup || undefined,
                      emailPurpose: emailPurpose || undefined
                    })
                  });

                  if (analyzeResponse.ok) {
                    const analyzeData = (await analyzeResponse.json()) as { info?: ResumeInfo };
                    const info = analyzeData.info ?? {};
                    setResumeInfo(info);

                    onParsed?.({
                      url: data.resume.fileUrl,
                      name: info.name || data.resume.name,
                      email: info.email || data.resume.email || user?.email || "",
                      emailDraft: info.body || info.emailTemplate,
                      subject: info.subject,
                      body: info.body,
                      summary: data.resume.resumeText.substring(0, 200),
                      professorName: info.professorName,
                      professorTitle: info.professorTitle,
                      professorResearch: info.professorResearch,
                      professorEmail: info.professorEmail,
                      professorUrl: info.professorUrl
                    });

                    setResumeUploaded(true);
                  }
                } catch (error) {
                  console.error("Failed to auto-use cached resume", error);
                } finally {
                  setAnalyzingWithAI(false);
                }
              }
            }, 1000);
          }
          // Only show toast on initial load, not on refresh
          if (!cacheChecked) {
            toast({
              title: "Previous resume found",
              description: "Using your previous resume automatically."
            });
          }
        } else {
          console.log("[ResumeUploader] No cached resume found");
          setCachedResume(null);
          setShowUploadNew(true);
        }
      } else {
        const errorData = await response.json();
        console.error("[ResumeUploader] Failed to load cache:", errorData);
        setShowUploadNew(true);
      }
    } catch (error) {
      console.error("[ResumeUploader] Failed to load cached resume:", error);
      setShowUploadNew(true);
    } finally {
      setLoadingCache(false);
      setCacheChecked(true);
    }
  }, [user, toast, cacheChecked]);

  // Check for cached resume on mount
  useEffect(() => {
    if (user && !cacheChecked) {
      loadCachedResume();
    }
  }, [user, cacheChecked, loadCachedResume]);

  const useCachedResume = async () => {
    if (!cachedResume) return;

    setAnalyzingWithAI(true);
    try {
      // Analyze the cached resume text again to get a fresh email template
      const analyzeResponse = await fetch("/api/analyze-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          resumeText: cachedResume.resumeText,
          userId: user?.uid,
          targetGroup: targetGroup || undefined,
          emailPurpose: emailPurpose || undefined
        })
      });

      if (analyzeResponse.ok) {
        const analyzeData = (await analyzeResponse.json()) as { info?: ResumeInfo };
        const info = analyzeData.info ?? {};
        setResumeInfo(info);

        toast({
          title: "Email template generated!",
          description: "Using your cached resume with a fresh email template."
        });

        onParsed?.({
          url: cachedResume.fileUrl,
          name: info.name || cachedResume.name,
          email: info.email || cachedResume.email,
          emailDraft: info.body || info.emailTemplate,
          subject: info.subject,
          body: info.body,
          summary: cachedResume.resumeText.substring(0, 200),
          professorName: info.professorName,
          professorTitle: info.professorTitle,
          professorResearch: info.professorResearch,
          professorEmail: info.professorEmail,
          professorUrl: info.professorUrl
        });

        // Update last used timestamp
        await fetch("/api/resumes", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            userId: user?.uid, 
            resumeId: cachedResume.id 
          })
        });

        setResumeUploaded(true);
      } else {
        const errorData = await analyzeResponse.json();
        console.error("AI analysis failed", analyzeResponse.status, errorData);
        toast({
          title: "Analysis failed",
          description: errorData.details || "Couldn't analyze cached resume. Please try uploading a new one.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Failed to use cached resume", error);
      toast({
        title: "Error",
        description: "Failed to use cached resume. Please upload a new one.",
        variant: "destructive"
      });
    } finally {
      setAnalyzingWithAI(false);
    }
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    // Wait for pdfjs to load if it hasn't already
    if (!pdfjsLib) {
      const module = await import("pdfjs-dist");
      pdfjsLib = module;
      module.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
    }
    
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
      toast({ title: "No file selected", description: "Choose a resume to upload.", variant: "destructive" });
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
        description: "You need to be signed in before uploading a resume.",
        variant: "destructive"
      });
      return;
    }

    // Verify user is authenticated
    if (!user.uid) {
      toast({
        title: "Authentication error",
        description: "Please sign in again to upload your resume.",
        variant: "destructive"
      });
      return;
    }

    // Reset all states before starting upload
    setResumeInfo(null);
    setResumeUploaded(false);
    setExtractedText("");
    setUploading(true);
    setExtracting(false);
    setAnalyzingWithAI(false);

    try {
      // Extract text FIRST (doesn't require Storage)
      setExtracting(true);
      let text = "";
      try {
        console.log("[ResumeUploader] Extracting text from PDF...");
        text = await extractTextFromPDF(file);
        setExtractedText(text);
        console.log("[ResumeUploader] ✓ Extracted text, length:", text.length);
      } catch (extractError) {
        console.error("[ResumeUploader] Failed to extract text from PDF", extractError);
        toast({
          title: "Extraction failed",
          description: "Could not extract text from PDF. Please try a different file.",
          variant: "destructive"
        });
        setExtracting(false);
        setUploading(false);
        return;
      } finally {
        setExtracting(false);
      }

      // Try to upload to Storage (non-blocking - we can save without it)
      let url = "";
      let storageUploadSucceeded = false;
      
      try {
      console.log("[ResumeUploader] Attempting Storage upload for user:", user.uid, "file:", file.name);
      console.log("[ResumeUploader] User authenticated:", !!user, "UID:", user.uid);
      
      const storage = getFirebaseStorage();
      if (!storage) {
        console.warn("[ResumeUploader] Firebase Storage not initialized, skipping file upload");
      } else {
        const sanitizedName = file.name.replace(/\s+/g, "-");
        const filePath = `users/${user.uid}/resumes/${Date.now()}-${sanitizedName}`;
        console.log("[ResumeUploader] Upload path:", filePath);
        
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
            (snapshot) => {
              const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
              console.log(`[ResumeUploader] Upload progress: ${progress.toFixed(0)}%`);
            },
            (error) => {
              console.error("[ResumeUploader] Storage upload error (non-critical):", {
                code: error.code,
                message: error.message
              });
              reject(error);
            },
            () => {
              console.log("[ResumeUploader] ✓ Storage upload completed successfully");
              resolve();
            }
          );
        });
        
        url = await getDownloadURL(fileRef);
        storageUploadSucceeded = true;
        console.log("[ResumeUploader] ✓ Got download URL:", url);
      }
    } catch (storageError) {
      // Storage upload failed, but we'll continue anyway
      console.warn("[ResumeUploader] Storage upload failed (non-critical), continuing with text save:", storageError);
      // Don't show error to user - we can still save the resume text
    }

      // Step 2: Save resume to Firestore (this is the critical step)
      toast({ 
        title: storageUploadSucceeded ? "Resume uploaded!" : "Saving resume...", 
        description: "Saving your resume..."
      });

      // Step 2: Save resume to Firestore (this deletes old resumes and saves new one)
      try {
        console.log("[ResumeUploader] Saving resume to cache for user:", user.uid);
        const cacheResponse = await fetch("/api/resumes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user.uid,
            resumeText: text || "", // Save text even if empty
            fileUrl: url,
            fileName: file.name,
            name: "", // Will be filled by AI analysis if needed
            email: user.email || "",
            analyzedData: {}
          })
        });
        
        if (cacheResponse.ok) {
          const cacheData = await cacheResponse.json();
          console.log("[ResumeUploader] ✓ Resume saved successfully:", cacheData.resumeId);
          
          // Update cached resume state immediately
          setCachedResume(cacheData.resume);
          setResumeUploaded(true);
          setShowUploadNew(false);
          
          // Only show storage error if save succeeded but storage failed
          if (!storageUploadSucceeded) {
            console.log("[ResumeUploader] Resume saved but Storage upload failed - this is OK, text is saved");
            // Don't show error - the resume is saved successfully
          }
          
          toast({
            title: "Resume saved!",
            description: storageUploadSucceeded 
              ? "Your resume has been saved. Generating email template..."
              : "Your resume text has been saved. Generating email template..."
          });
        } else {
          const errorData = await cacheResponse.json();
          console.error("[ResumeUploader] Failed to save resume:", errorData);
          throw new Error(errorData.details || "Failed to save resume");
        }
      } catch (saveError) {
        console.error("[ResumeUploader] Error saving resume:", saveError);
        // Only show error if save failed - if storage failed but save succeeded, don't show error
        toast({
          title: "Save failed",
          description: saveError instanceof Error ? saveError.message : "Failed to save resume. Please try again.",
          variant: "destructive"
        });
        setUploading(false);
        return; // Stop here if save fails
      }

      // Step 3: Analyze with AI (optional - can be done later)
      if (text) {
        setAnalyzingWithAI(true);
        try {
          const analyzeResponse = await fetch("/api/analyze-resume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              resumeText: text,
              userId: user.uid,
              targetGroup: targetGroup || undefined,
              emailPurpose: emailPurpose || undefined
            })
          });

          if (analyzeResponse.ok) {
            const analyzeData = (await analyzeResponse.json()) as { info?: ResumeInfo };
            const info = analyzeData.info ?? {};
            setResumeInfo(info);

            toast({
              title: "Email template generated!",
              description: "AI has created a professional introduction email for you."
            });

            onParsed?.({
              url,
              resumeUrl: url,
              name: info.name,
              email: info.email,
              emailDraft: info.body || info.emailTemplate,
              subject: info.subject,
              body: info.body,
              summary: text.substring(0, 200),
              professorName: info.professorName,
              professorTitle: info.professorTitle,
              professorResearch: info.professorResearch,
              professorEmail: info.professorEmail,
              professorUrl: info.professorUrl
            });

            // Update the saved resume with analyzed data
            try {
              await fetch("/api/resumes", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  userId: user.uid,
                  resumeText: text,
                  fileUrl: url,
                  fileName: file.name,
                  name: info.name,
                  email: info.email || user.email || "",
                  analyzedData: info
                })
              });
              // Reload cache to get updated resume
              await loadCachedResume();
            } catch (updateError) {
              console.error("[ResumeUploader] Failed to update resume with analyzed data:", updateError);
              // Non-critical - resume is already saved
            }
          } else {
            const errorData = await analyzeResponse.json();
            console.error("[ResumeUploader] AI analysis failed:", analyzeResponse.status, errorData);
            toast({
              title: "Analysis incomplete",
              description: errorData.details || "Resume saved but couldn't analyze with AI. You can try again later.",
              variant: "destructive"
            });
          }
        } catch (analyzeError) {
          console.error("[ResumeUploader] Failed to analyze with AI", analyzeError);
          toast({
            title: "Analysis incomplete",
            description: "Resume saved but couldn't analyze with AI. You can try again later.",
            variant: "destructive"
          });
        } finally {
          setAnalyzingWithAI(false);
        }
      }
    } catch (error) {
      // This catch block should only be hit if something critical failed
      // (like text extraction or Firestore save)
      console.error("[ResumeUploader] Critical error during resume processing:", error);
      
      // Only show error if it's not a storage error (storage errors are handled above)
      if (error instanceof Error && !error.message.includes("storage/")) {
        let errorMessage = "Something went wrong while processing your resume.";
        
        if (error.message.includes("quota-exceeded")) {
          errorMessage = "Storage quota exceeded. Please contact support.";
        } else if (error.message.includes("unauthenticated")) {
          errorMessage = "Please sign in to upload your resume.";
        } else {
          errorMessage = error.message || "Unknown error occurred.";
        }
        
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive"
        });
      }
      // If it's a storage error and we got here, it means save also failed
      // which is already handled in the save block above
    } finally {
      setUploading(false);
      setExtracting(false);
      setAnalyzingWithAI(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {loadingCache && (
        <div className="rounded-lg border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm p-6 text-sm">
          <div className="flex items-center gap-3 text-blue-400">
            <div className="animate-spin h-5 w-5 border-2 border-blue-400 border-t-transparent rounded-full"></div>
            Loading your previous resume...
          </div>
        </div>
      )}

      {/* Target Group and Email Purpose */}
      {!resumeInfo && (cachedResume || showUploadNew || (!cachedResume && !loadingCache && cacheChecked)) && (
        <div className="rounded-lg border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-blue-500/10 backdrop-blur-sm p-6 space-y-4 hover:border-purple-500/50 transition-all">
          <div className="space-y-2">
            <label htmlFor="targetGroup" className="flex items-center gap-2 text-sm font-semibold text-purple-400">
              <span className="text-lg">🎯</span>
              Who do you want to email?
            </label>
            <Input
              id="targetGroup"
              type="text"
              placeholder="e.g., IB Bankers at Goldman Sachs, CS Professors at Stanford, Tech Recruiters at Meta"
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value)}
              className="bg-black/50 border-purple-500/30 text-white placeholder:text-gray-500 focus:border-purple-500 focus:ring-purple-500/50"
              disabled={uploading || extracting || analyzingWithAI}
            />
            <p className="text-xs text-purple-300/80">
              Describe your target audience (e.g., investment bankers, professors, engineers, VCs)
            </p>
          </div>
          
          <div className="space-y-2">
            <label htmlFor="emailPurpose" className="flex items-center gap-2 text-sm font-semibold text-blue-400">
              <span className="text-lg">✉️</span>
              What's the purpose of your email?
            </label>
            <textarea
              id="emailPurpose"
              rows={3}
              placeholder="e.g., I want to set up a coffee chat to learn about their career path, I want to express interest in research opportunities, I want to inquire about internship positions"
              value={emailPurpose}
              onChange={(e) => setEmailPurpose(e.target.value)}
              className="w-full bg-black/50 border border-blue-500/30 rounded-md px-3 py-2 text-white placeholder:text-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 resize-none"
              disabled={uploading || extracting || analyzingWithAI}
            />
            <p className="text-xs text-blue-300/80">
              Describe what you want to achieve with this email. The AI will craft the message based on your specific goal.
            </p>
          </div>
        </div>
      )}

      {/* Always show cached resume info if it exists */}
      {cachedResume && !showUploadNew && (
        <div className="rounded-lg border border-green-500/30 bg-gradient-to-br from-green-500/10 to-blue-500/10 backdrop-blur-sm p-6 glow-blue">
          <div className="flex items-start justify-between mb-3">
            <h3 className="text-sm font-semibold text-green-400 flex items-center gap-2">
              <span className="text-lg">✓</span>
              Previous Resume Found
            </h3>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
              onClick={loadCachedResume}
              disabled={loadingCache}
            >
              🔄 Refresh
            </Button>
          </div>
          <p className="text-sm text-white mb-2">
            <strong>{cachedResume.name || "Previous resume"}</strong>
            {cachedResume.email && <span className="text-gray-400"> ({cachedResume.email})</span>}
          </p>
          <p className="text-xs text-gray-400 mb-2">
            <span className="text-yellow-400">📅</span> Uploaded: {new Date(cachedResume.uploadedAt).toLocaleDateString()}
          </p>
          <p className="text-xs text-gray-400 mb-4">
            <span className="text-purple-400">📄</span> File: {cachedResume.fileName || "resume.pdf"}
          </p>
          {!resumeInfo && (
            <div className="flex gap-3">
              <Button
                type="button"
                size="sm"
                disabled={analyzingWithAI || uploading || extracting}
                onClick={useCachedResume}
                className="gradient-blue-purple hover:opacity-90 text-white border-0 flex-1"
              >
                {analyzingWithAI ? "Generating template..." : "Use this resume"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowUploadNew(true);
                  setResumeInfo(null); // Reset resume info so upload section shows
                  setResumeUploaded(false); // Reset upload state
                }}
                className="border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/10 hover:text-yellow-300"
              >
                Upload new resume
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Show manual check button if no cache found */}
      {!loadingCache && !cachedResume && cacheChecked && !showUploadNew && (
        <div className="rounded-lg border border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 to-purple-500/10 backdrop-blur-sm p-6 glow-yellow">
          <p className="text-sm text-yellow-400 mb-4 flex items-center gap-2">
            <span className="text-lg">📤</span>
            No previously uploaded resume found. Upload one to get started!
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setShowUploadNew(true);
              setResumeInfo(null); // Reset resume info
              setResumeUploaded(false); // Reset upload state
            }}
            className="gradient-purple-yellow hover:opacity-90 text-white border-0"
          >
            Upload Resume
          </Button>
        </div>
      )}

      {/* Upload section */}
      {(showUploadNew || (!cachedResume && !loadingCache && cacheChecked)) && (
        <div className="rounded-lg border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm p-6 space-y-3">
          <label className="block text-sm font-semibold text-blue-400 mb-2 flex items-center gap-2">
            <span className="text-lg">📎</span>
            Upload Resume
          </label>
          <Input 
            ref={fileInputRef} 
            type="file" 
            accept={ACCEPTED_FILES.join(",")} 
            disabled={uploading || authLoading || extracting || analyzingWithAI}
            className="bg-black/50 border-blue-500/30 text-white file:text-blue-400 file:bg-blue-500/20 file:border-0 file:rounded-md file:px-3 file:py-1 file:mr-4 hover:border-blue-500/50"
          />
          <Button 
            type="button" 
            disabled={uploading || authLoading || extracting || analyzingWithAI} 
            onClick={handleUpload}
            className="w-full gradient-blue-purple hover:opacity-90 text-white border-0 glow-blue"
          >
            {uploading ? "Uploading…" : extracting ? "Extracting text…" : analyzingWithAI ? "Analyzing with AI…" : "Upload resume"}
          </Button>
        </div>
      )}

      {/* Show progress indicators */}
      {(uploading || extracting || analyzingWithAI) && (
        <div className="rounded-lg border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-purple-500/10 backdrop-blur-sm p-6 glow-blue">
          <div className="flex items-center gap-4">
            <div className="animate-spin h-6 w-6 border-3 border-blue-400 border-t-transparent rounded-full"></div>
            <div className="text-sm text-blue-300 font-medium">
              {uploading && "📤 Uploading resume..."}
              {extracting && "📄 Extracting text from PDF..."}
              {analyzingWithAI && "🤖 Generating personalized email template with AI..."}
            </div>
          </div>
        </div>
      )}

      {/* Success message after upload */}
      {resumeUploaded && !extracting && !analyzingWithAI && !resumeInfo && (
        <p className="text-sm text-green-400 flex items-center gap-2">
          <span className="text-lg">✓</span> 
          Resume processed successfully!
        </p>
      )}

      {(resumeInfo?.subject || resumeInfo?.body || resumeInfo?.emailTemplate) && (
        <div className="flex flex-col gap-4 rounded-lg border border-green-500/30 bg-gradient-to-br from-green-500/10 to-blue-500/10 backdrop-blur-sm p-6 glow-blue">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-green-400 flex items-center gap-2">
                <span className="text-xl">📧</span>
                Generated Email Template
              </h3>
              {resumeInfo.recipientType && (
                <span className="text-xs px-2 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {resumeInfo.recipientType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </span>
              )}
              {resumeInfo.wordCount && (
                <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  {resumeInfo.wordCount} words
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => {
                  const fullEmail = resumeInfo.subject && resumeInfo.body
                    ? `Subject: ${resumeInfo.subject}\n\n${resumeInfo.body}`
                    : resumeInfo.emailTemplate || "";
                  navigator.clipboard.writeText(fullEmail);
                  toast({ title: "Copied!", description: "Email template copied to clipboard" });
                }}
                className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10 hover:text-blue-300"
              >
                📋 Copy
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setResumeInfo(null);
                  setResumeUploaded(false);
                  toast({ title: "Ready for new template", description: "Generate another email template" });
                }}
                className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:text-purple-300"
              >
                🔄 Generate New
              </Button>
            </div>
          </div>
          {resumeInfo.name && resumeInfo.email && (
            <div className="text-xs text-gray-300 flex gap-4 bg-black/30 rounded-md p-3">
              <span><strong className="text-blue-400">From:</strong> {resumeInfo.name}</span>
              <span><strong className="text-purple-400">Email:</strong> {resumeInfo.email}</span>
            </div>
          )}
          {resumeInfo.professorName && (
            <div className="rounded-lg border border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 to-green-500/10 p-4 text-sm">
              <div className="font-semibold text-yellow-400 mb-2 flex items-center gap-2">
                <span className="text-lg">🎯</span>
                Targeted Recipient
              </div>
              <div className="text-gray-200 space-y-1">
                <div><strong className="text-white">{resumeInfo.professorName}</strong></div>
                {resumeInfo.professorTitle && <div className="text-xs text-gray-400">{resumeInfo.professorTitle}</div>}
                {resumeInfo.professorResearch && (
                  <div className="text-xs mt-2 italic text-purple-300">Research: {resumeInfo.professorResearch}</div>
                )}
                {resumeInfo.subject && (
                  <div className="mt-3 text-xs bg-black/30 rounded-md p-2">
                    <span className="font-medium text-blue-400">Subject:</span>{" "}
                    <span className="text-white">{resumeInfo.subject}</span>
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-lg bg-black/40 border border-gray-700/50 p-5 text-sm leading-relaxed text-gray-200 shadow-inner">
            {resumeInfo.body || resumeInfo.emailTemplate}
          </div>
        </div>
      )}

    </div>
  );
}
