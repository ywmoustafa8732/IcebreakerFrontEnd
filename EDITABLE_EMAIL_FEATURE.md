# Editable Email Feature - Step 3

## Overview
Users can now directly edit the AI-generated email in Step 3 (Review phase) of the new run form, giving them full control over the final message before sending.

## Feature Details

### What Changed
**Step 3: Review & Edit Email** (previously "Review Generated Email")

The email review step now includes:
- **Editable Subject Line** - Text input field for direct editing
- **Editable Email Body** - Large textarea for full email editing
- **Real-time Updates** - Changes are saved in the component state immediately
- **Visual Feedback** - Clear labels and hints that content is editable

### User Experience

#### Before
- Step 3 displayed the email in read-only format
- Users could only view, not modify
- Had to go back to Step 2 and regenerate to get different content

#### After
- Step 3 shows editable inputs for both subject and body
- Users can modify any part of the email directly
- Changes persist when navigating to Step 4
- Edited content is saved to Firestore when the run is created

### UI Components

**Subject Line Editor**
- Single-line text input
- Font styling matches display view
- Full width layout
- Clear labeling: "Subject Line"

**Email Body Editor**
- Multi-line textarea (16 rows, resizable)
- Monospace font for better readability
- Syntax: `font-mono` class
- Full width with proper padding
- Focus ring on interaction
- Scrollable for long emails

### Technical Implementation

**File Modified**: `src/components/dashboard/new-run-form.tsx`

**State Management**:
```typescript
// Subject line editing
onChange={(e) => setCandidate(prev => prev ? { 
  ...prev, 
  subject: e.target.value 
} : null)}

// Email body editing
onChange={(e) => {
  const newBody = e.target.value;
  setCandidate(prev => prev ? { 
    ...prev, 
    emailDraft: newBody,
    body: newBody 
  } : null);
}}
```

**Data Flow**:
1. AI generates email → `candidate.emailDraft` and `candidate.subject` populated
2. User views Step 3 → Inputs show current values
3. User edits content → `setCandidate` updates state in real-time
4. User proceeds to Step 4 → Edited content preserved
5. User saves run → Edited content sent to Firestore via POST `/api/templates`

### Benefits

1. **User Control**: Full editing power over AI-generated content
2. **Time Saving**: Make quick tweaks without regenerating
3. **Personalization**: Add custom touches to automated emails
4. **Error Correction**: Fix any AI mistakes or awkward phrasing
5. **Flexibility**: Adapt template to specific situations

### Styling Details

**Textarea Styling**:
```css
className="mt-2 w-full rounded-lg border border-border bg-background p-4 
          text-sm text-foreground font-mono resize-y 
          focus:ring-2 focus:ring-primary focus:border-primary"
```

**Features**:
- Rounded corners for modern look
- Border follows theme colors
- Background matches application theme
- Proper padding for readability
- Monospace font for email formatting
- Vertically resizable (`resize-y`)
- Focus states with ring and border highlights

### User Workflow

**Complete Flow**:
1. **Step 1**: Upload resume
2. **Step 2**: Define target audience and purpose
   - AI generates personalized email
3. **Step 3**: Review & Edit Email
   - View AI-generated content
   - **Edit subject line directly**
   - **Edit email body directly**
   - See recipient details
4. **Step 4**: Select campaign and launch
   - Edited content saved to database

### Edge Cases Handled

1. **Empty Content**: Placeholder text guides users
2. **Long Emails**: Textarea is scrollable and resizable
3. **State Preservation**: Edits persist when navigating back/forward
4. **Null Safety**: Checks for `candidate` existence before rendering

### Accessibility

- Proper `<label>` elements with `htmlFor` attributes
- Clear visual focus indicators
- Sufficient color contrast
- Helper text for guidance
- Keyboard navigation support

### Future Enhancements

Potential improvements:
- Rich text editor for formatting (bold, italic, links)
- Spell check and grammar suggestions
- Email preview mode (toggle between edit and preview)
- Undo/redo functionality
- Character/word count display
- Templates library for quick insertions
- AI-powered refinement suggestions

## Testing Recommendations

1. **Edit Subject**: Change subject line and verify it saves
2. **Edit Body**: Modify email body and confirm changes persist
3. **Navigation**: Go back to Step 2 and forward to Step 3 - edits should remain
4. **Save to Firestore**: Complete the flow and check database has edited content
5. **Long Content**: Test with very long emails (scroll/resize behavior)
6. **Special Characters**: Test with emojis, line breaks, special formatting
7. **Empty Fields**: Clear content and try to proceed (validation if needed)

## User Feedback Expected

Users should appreciate:
- Direct control over email content
- No need to regenerate for small tweaks
- Clear indication that fields are editable
- Smooth editing experience with proper focus/styling

