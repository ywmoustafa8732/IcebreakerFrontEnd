"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/40">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6">
        <Link 
          href="/" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </nav>
      
      <div className="mx-auto w-full max-w-4xl px-6 pb-16">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold tracking-tight mb-4">Privacy Policy</h1>
          <p className="text-muted-foreground">Last updated: {new Date().toLocaleDateString()}</p>
        </header>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. Introduction</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                IceBreaker ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our automated academic outreach service.
              </p>
              <p>
                By using IceBreaker, you agree to the collection and use of information in accordance with this policy.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Information We Collect</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <div>
                <h3 className="text-foreground font-semibold mb-2">2.1 Personal Information</h3>
                <p>We collect information that you provide directly to us, including:</p>
                <ul className="list-disc list-inside mt-2 space-y-1 ml-4">
                  <li>Name and email address (via Google authentication)</li>
                  <li>Resume content and files you upload</li>
                  <li>Subscription and billing information (processed securely through Stripe)</li>
                </ul>
              </div>
              <div>
                <h3 className="text-foreground font-semibold mb-2">2.2 Usage Information</h3>
                <p>We automatically collect certain information when you use our service:</p>
                <ul className="list-disc list-inside mt-2 space-y-1 ml-4">
                  <li>Email generation and sending activity</li>
                  <li>Feature usage and preferences</li>
                  <li>Technical data including IP address, browser type, and device information</li>
                </ul>
              </div>
              <div>
                <h3 className="text-foreground font-semibold mb-2">2.3 Gmail Integration</h3>
                <p>
                  When you connect your Gmail account, we access only the permissions necessary to send emails on your behalf. We do not read, store, or access your existing emails or inbox contents.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. How We Use Your Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>We use the information we collect to:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Provide, maintain, and improve our services</li>
                <li>Process your resume and generate personalized outreach emails</li>
                <li>Send emails on your behalf via your connected Gmail account</li>
                <li>Process payments and manage subscriptions</li>
                <li>Communicate with you about your account and our services</li>
                <li>Detect, prevent, and address technical issues</li>
                <li>Enforce our terms of service and usage limits</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>4. Data Storage and Security</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                Your data is stored securely using Firebase (Google Cloud Platform). We implement appropriate technical and organizational measures to protect your personal information, including:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Encryption of data in transit and at rest</li>
                <li>Secure authentication via Google OAuth</li>
                <li>Regular security assessments and updates</li>
                <li>Access controls and authentication requirements</li>
              </ul>
              <p>
                However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>5. Data Sharing and Disclosure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li><strong>Service Providers:</strong> We use trusted third-party services (Firebase, Stripe, OpenAI/Anthropic) that help us operate our service, subject to confidentiality obligations</li>
                <li><strong>Legal Requirements:</strong> We may disclose information if required by law or to protect our rights and safety</li>
                <li><strong>Business Transfers:</strong> In the event of a merger, acquisition, or sale of assets, user information may be transferred</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>6. Your Rights and Choices</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>You have the right to:</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>Access and review your personal information</li>
                <li>Update or correct your information through your account settings</li>
                <li>Delete your account and associated data</li>
                <li>Disconnect your Gmail integration at any time</li>
                <li>Opt out of marketing communications</li>
                <li>Request a copy of your data</li>
              </ul>
              <p>
                To exercise these rights, please contact us or use the account management features in your settings.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>7. Cookies and Tracking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                We use cookies and similar tracking technologies to maintain your session, remember your preferences, and analyze service usage. You can control cookies through your browser settings, though this may affect service functionality.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>8. Children's Privacy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                Our service is not intended for individuals under the age of 18. We do not knowingly collect personal information from children. If you become aware that a child has provided us with personal information, please contact us.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>9. International Data Transfers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                Your information may be transferred to and processed in countries other than your country of residence. We ensure appropriate safeguards are in place to protect your data in accordance with this Privacy Policy.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>10. Changes to This Privacy Policy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date. You are advised to review this Privacy Policy periodically.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>11. Contact Us</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-muted-foreground">
              <p>
                If you have any questions about this Privacy Policy or our data practices, please contact us through your account settings or reach out to our support team.
              </p>
            </CardContent>
          </Card>
        </div>

        <footer className="mt-16 border-t border-border pt-6 text-center text-sm text-muted-foreground space-y-2">
          <p>&copy; {new Date().getFullYear()} IceBreaker. All rights reserved.</p>
          <p>
            <Link href="/" className="hover:text-foreground">Home</Link>
            {" · "}
            <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
          </p>
        </footer>
      </div>
    </div>
  );
}

