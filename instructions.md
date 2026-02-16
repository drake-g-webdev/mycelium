# OCW Hive — MIT OpenCourseWare Social Learning Platform

## Project Vision

Build a platform that transforms MIT OpenCourseWare into a structured, trackable, social learning experience. Users can form private "Hives" (learning cohorts) to work through courses together, with auto-generated quizzes, progress tracking, and Clubhouse-style audio rooms for discussion.

---

## Core Features

### 1. Course Engine (MIT OCW Integration)

**Goal:** Programmatically ingest MIT OCW courses and structure them for tracking.

- Scrape/parse MIT OCW course pages (they provide structured data via their API and downloadable archives)
- Extract: syllabus, lecture videos, readings, assignments, exams
- Normalize into a consistent course structure:
  - `Course → Modules → Lessons → Resources`
- Store course metadata in database
- Generate interactive quizzes from:
  - Existing OCW exam PDFs (parse questions)
  - Lecture transcripts (AI-generated comprehension questions)
  - Reading materials (key concept checks)

**Data Sources:**
- MIT OCW API: https://ocw.mit.edu/api/v0/
- Course archives (ZIP downloads with structured content)
- YouTube API for lecture video metadata

### 2. Progress Tracking System

**Goal:** Let users track their journey through courses.

- Mark lessons/modules complete
- Track time spent per resource
- Quiz scores and attempts
- Visual progress dashboard (progress bars, streaks, completion %)
- Spaced repetition reminders for review
- Certificate generation on course completion

### 3. Hives (Private Learning Cohorts)

**Goal:** Create intimate group learning environments.

- Create private Hive with invite link/code
- Hive dashboard showing:
  - All members and their progress
  - Shared course(s) the Hive is working through
  - Leaderboard (optional/toggleable)
  - Group milestones and celebrations
- Hive chat (persistent text discussion)
- Shared notes and highlights
- Accountability features:
  - Weekly goals
  - Check-in reminders
  - "Study buddy" pairing within Hive

### 4. Audio Rooms (Clubhouse-style)

**Goal:** Real-time voice discussions for deeper learning.

- Create scheduled or spontaneous audio rooms
- Room types:
  - **Study Session** — work through material together
  - **Discussion** — debate concepts from a lesson
  - **Office Hours** — Q&A format
  - **Guest Speaker** — invite someone knowledgeable
- Minimal UI: speaker icons, raise hand, mute controls
- Optional recording for Hive members who missed it
- Integration with course content (pin current lesson being discussed)

### 5. Interactive Exams & Assessments

**Goal:** Test comprehension with auto-generated and curated quizzes.

- Question types:
  - Multiple choice
  - Short answer (AI-graded with feedback)
  - Problem sets (for STEM courses)
- Quiz modes:
  - Solo practice
  - Timed exam simulation
  - Group quiz (Hive competes together)
- Pull from OCW's actual exams when available
- AI-generated questions from lecture transcripts
- Explanations and links back to source material

---

## Technical Architecture

### Frontend
```
Framework: Next.js 14 (App Router)
Styling: Tailwind CSS + shadcn/ui
State: Zustand or React Query
Real-time: Socket.io client
Audio: LiveKit or Daily.co SDK
```

### Backend
```
Runtime: Node.js with Express or Next.js API routes
Database: PostgreSQL (Supabase or Railway)
ORM: Prisma
Auth: NextAuth.js or Clerk
File Storage: AWS S3 or Cloudflare R2
Search: Meilisearch (for course content)
```

### Real-time & Audio
```
WebSockets: Socket.io
Audio Rooms: LiveKit (open source) or Daily.co
```

### AI/ML Layer
```
Quiz Generation: Claude API
Transcript Processing: Whisper (if processing videos)
PDF Parsing: pdf-parse or Claude vision
```

### Infrastructure
```
Hosting: Vercel (frontend) + Railway/Render (backend)
Database: Supabase or PlanetScale
CDN: Cloudflare
```

---

## Database Schema (Simplified)

```prisma
model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String
  avatarUrl     String?
  createdAt     DateTime @default(now())
  
  progress      Progress[]
  hiveMemberships HiveMember[]
  quizAttempts  QuizAttempt[]
}

model Course {
  id            String   @id @default(cuid())
  ocwId         String   @unique  // MIT OCW identifier
  title         String
  description   String
  department    String
  imageUrl      String?
  sourceUrl     String
  
  modules       Module[]
  hives         Hive[]
}

model Module {
  id            String   @id @default(cuid())
  courseId      String
  course        Course   @relation(fields: [courseId], references: [id])
  title         String
  orderIndex    Int
  
  lessons       Lesson[]
}

model Lesson {
  id            String   @id @default(cuid())
  moduleId      String
  module        Module   @relation(fields: [moduleId], references: [id])
  title         String
  orderIndex    Int
  
  resources     Resource[]
  quizzes       Quiz[]
  progress      Progress[]
}

model Resource {
  id            String   @id @default(cuid())
  lessonId      String
  lesson        Lesson   @relation(fields: [lessonId], references: [id])
  type          ResourceType  // VIDEO, PDF, READING, ASSIGNMENT
  title         String
  url           String
  content       String?  // Extracted text for search/quiz gen
}

model Hive {
  id            String   @id @default(cuid())
  name          String
  inviteCode    String   @unique
  createdAt     DateTime @default(now())
  
  courseId      String
  course        Course   @relation(fields: [courseId], references: [id])
  
  members       HiveMember[]
  audioRooms    AudioRoom[]
  messages      HiveMessage[]
}

model HiveMember {
  id            String   @id @default(cuid())
  userId        String
  user          User     @relation(fields: [userId], references: [id])
  hiveId        String
  hive          Hive     @relation(fields: [hiveId], references: [id])
  role          HiveRole @default(MEMBER)  // ADMIN, MEMBER
  joinedAt      DateTime @default(now())
}

model Progress {
  id            String   @id @default(cuid())
  userId        String
  user          User     @relation(fields: [userId], references: [id])
  lessonId      String
  lesson        Lesson   @relation(fields: [lessonId], references: [id])
  completed     Boolean  @default(false)
  completedAt   DateTime?
  timeSpent     Int      @default(0)  // seconds
}

model Quiz {
  id            String   @id @default(cuid())
  lessonId      String
  lesson        Lesson   @relation(fields: [lessonId], references: [id])
  title         String
  questions     Json     // Array of question objects
  
  attempts      QuizAttempt[]
}

model QuizAttempt {
  id            String   @id @default(cuid())
  userId        String
  user          User     @relation(fields: [userId], references: [id])
  quizId        String
  quiz          Quiz     @relation(fields: [quizId], references: [id])
  score         Float
  answers       Json
  completedAt   DateTime @default(now())
}

model AudioRoom {
  id            String   @id @default(cuid())
  hiveId        String
  hive          Hive     @relation(fields: [hiveId], references: [id])
  title         String
  type          RoomType // STUDY, DISCUSSION, OFFICE_HOURS
  isLive        Boolean  @default(false)
  scheduledFor  DateTime?
  createdAt     DateTime @default(now())
}

enum ResourceType {
  VIDEO
  PDF
  READING
  ASSIGNMENT
  EXAM
}

enum HiveRole {
  ADMIN
  MEMBER
}

enum RoomType {
  STUDY
  DISCUSSION
  OFFICE_HOURS
  GUEST
}
```

---

## Implementation Phases

### Phase 1: Foundation (Week 1-2)
- [ ] Set up Next.js project with Tailwind + shadcn/ui
- [ ] Configure database (Supabase/PostgreSQL) + Prisma
- [ ] Implement authentication (NextAuth or Clerk)
- [ ] Build basic user profile system
- [ ] Create MIT OCW scraper/parser
  - Start with 5-10 popular courses
  - Extract and store course structure

### Phase 2: Course Experience (Week 3-4)
- [ ] Course browsing and search
- [ ] Course detail pages with module/lesson structure
- [ ] Resource viewer (videos, PDFs, readings)
- [ ] Progress tracking (mark complete, time tracking)
- [ ] Personal dashboard with progress overview

### Phase 3: Quiz System (Week 5-6)
- [ ] Quiz data model and storage
- [ ] Parse existing OCW exams into quiz format
- [ ] Build quiz-taking UI
- [ ] Implement scoring and feedback
- [ ] Add Claude API integration for generating questions from content

### Phase 4: Hives (Week 7-8)
- [ ] Hive creation and invite system
- [ ] Hive dashboard with member list
- [ ] Group progress visualization
- [ ] Hive chat (real-time messaging)
- [ ] Shared notes feature

### Phase 5: Audio Rooms (Week 9-10)
- [ ] Integrate LiveKit or Daily.co
- [ ] Room creation and scheduling UI
- [ ] Basic audio room functionality (join, mute, leave)
- [ ] Room types and moderation tools
- [ ] Optional recording feature

### Phase 6: Polish & Launch (Week 11-12)
- [ ] Mobile responsiveness
- [ ] Performance optimization
- [ ] Notification system
- [ ] Onboarding flow
- [ ] Landing page
- [ ] Beta testing with friend group

---

## Key API Endpoints

```
Authentication:
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

Courses:
GET    /api/courses                    # List/search courses
GET    /api/courses/:id                # Course details
GET    /api/courses/:id/modules        # Course structure
POST   /api/courses/import             # Trigger OCW import (admin)

Progress:
GET    /api/progress                   # User's overall progress
POST   /api/progress/lesson/:id        # Mark lesson progress
GET    /api/progress/course/:id        # Progress for specific course

Quizzes:
GET    /api/lessons/:id/quizzes        # Quizzes for a lesson
POST   /api/quizzes/:id/attempt        # Submit quiz attempt
GET    /api/quizzes/:id/results        # Get attempt results

Hives:
POST   /api/hives                      # Create hive
GET    /api/hives                      # User's hives
GET    /api/hives/:id                  # Hive details
POST   /api/hives/:id/join             # Join via invite code
GET    /api/hives/:id/progress         # Group progress
POST   /api/hives/:id/messages         # Send message
GET    /api/hives/:id/messages         # Get messages

Audio Rooms:
POST   /api/hives/:id/rooms            # Create room
GET    /api/hives/:id/rooms            # List rooms
POST   /api/rooms/:id/join             # Get join token
POST   /api/rooms/:id/end              # End room
```

---

## MIT OCW Scraper Approach

```javascript
// Pseudo-code for OCW course ingestion

async function importCourse(ocwCourseUrl) {
  // 1. Fetch course metadata from OCW API
  const metadata = await fetchOCWMetadata(ocwCourseUrl);
  
  // 2. Download course archive if available
  const archive = await downloadCourseArchive(metadata.archiveUrl);
  
  // 3. Parse course structure
  const structure = await parseCourseStructure(archive);
  // Returns: { modules: [{ title, lessons: [{ title, resources }] }] }
  
  // 4. Extract text content from PDFs/transcripts for quiz generation
  for (const resource of allResources) {
    if (resource.type === 'PDF') {
      resource.extractedText = await extractPDFText(resource.file);
    }
    if (resource.type === 'VIDEO' && resource.transcript) {
      resource.extractedText = resource.transcript;
    }
  }
  
  // 5. Store in database
  await prisma.course.create({
    data: {
      ocwId: metadata.id,
      title: metadata.title,
      // ... etc
      modules: { create: structure.modules }
    }
  });
  
  // 6. Generate initial quizzes using Claude
  await generateQuizzesForCourse(courseId);
}
```

---

## Quiz Generation Prompt (for Claude API)

```
You are creating quiz questions for an MIT OpenCourseWare lesson.

Course: {courseName}
Lesson: {lessonTitle}
Content: {extractedContent}

Generate 5 quiz questions that test understanding of the key concepts.

For each question, provide:
1. The question text
2. Four multiple choice options (A, B, C, D)
3. The correct answer
4. A brief explanation of why that answer is correct
5. A reference to where in the content this concept appears

Format as JSON:
{
  "questions": [
    {
      "text": "...",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctAnswer": "A",
      "explanation": "...",
      "reference": "..."
    }
  ]
}

Focus on conceptual understanding rather than trivia.
Vary difficulty: 2 easy, 2 medium, 1 challenging.
```

---

## Environment Variables Needed

```env
# Database
DATABASE_URL=

# Auth
NEXTAUTH_SECRET=
NEXTAUTH_URL=

# MIT OCW (if API key required)
OCW_API_KEY=

# Claude API (for quiz generation)
ANTHROPIC_API_KEY=

# Audio (LiveKit)
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
LIVEKIT_URL=

# Storage
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_S3_BUCKET=

# Optional
YOUTUBE_API_KEY=
```

---

## Getting Started Commands

```bash
# Create the project
npx create-next-app@latest ocw-hive --typescript --tailwind --app

# Navigate and install dependencies
cd ocw-hive
npm install prisma @prisma/client next-auth socket.io socket.io-client
npm install @anthropic-ai/sdk livekit-client
npm install lucide-react class-variance-authority clsx tailwind-merge
npx shadcn-ui@latest init

# Set up Prisma
npx prisma init
# (Add schema above to prisma/schema.prisma)
npx prisma db push

# Run development server
npm run dev
```

---

## Notes & Considerations

### Legal
- MIT OCW content is under Creative Commons (CC BY-NC-SA) — free to use non-commercially with attribution
- Always link back to original OCW source
- Don't redistribute raw video files; embed or link to OCW/YouTube

### Scalability
- Start with a curated set of popular courses (CS, Math, Physics, Economics)
- Let users request courses to be added
- Cache extracted content to avoid repeated processing

### Monetization Ideas (Future)
- Free tier: Join Hives, track progress, basic quizzes
- Premium: Create Hives, advanced analytics, AI tutor chat, certificates
- Never charge for access to the actual MIT content (honor OCW mission)

---

## Success Metrics

- **Engagement:** Daily active users, time spent learning
- **Completion:** % of users who finish courses they start
- **Social:** Hives created, audio room hours, messages sent
- **Learning:** Quiz scores improvement over time

---

*This spec is your blueprint. Start with Phase 1, get the foundation solid, and iterate. The magic is in the social layer — the Hives and audio rooms are what will make this special. Good luck! 🐝*