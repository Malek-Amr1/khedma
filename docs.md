# Khedma - Documentation

**Course:** Network and Web Programming (CNC111) - E-JUST - Phase 1

## 0. Project description
Khedma is a peer-tutoring website for E-JUST students. A student who did not understand a lecture posts a help request, another student who did understand it accepts the request and explains it (free or paid), they chat, and the learner rates the tutor afterwards.

**Technologies:** HTML5, CSS3, JavaScript (front-end) - Node.js + Express (back-end) - SQLite (database, built into Node.js).

### How to run
1. Install Node.js 22.13 or newer (the LTS version from https://nodejs.org), then restart the computer so it is found.
2. In the project folder run `npm install` (only the first time).
3. Run `npm start`. The database and sample data are created automatically on the first start.
4. Open **http://localhost:3000** in the browser (do not double-click the HTML files).

Test accounts: `admin@ejust.edu.eg` / `admin123` and `ahmed@ejust.edu.eg`, `mariam@ejust.edu.eg`, `omar@ejust.edu.eg`, `nour@ejust.edu.eg` / `student123`.
To reset the database to the sample data run `npm run init`.

## 0.1 Stakeholders
| Stakeholder | Role | Interest in the system |
|---|---|---|
| Learner (E-JUST student) | Primary user | Gets help with a lecture he or she did not understand |
| Tutor (E-JUST student) | Primary user | Helps others, builds a good rating, may earn a small fee |
| Administrator | Primary user | Keeps the site safe: blocks users, deletes bad requests, reads reports |
| E-JUST University / instructors | Secondary | Students support each other; academic performance improves |
| Development team (students) and TA | Secondary | Build, maintain, and grade the project |

## 1. Functional requirements
- FR1: A user can register with an email ending in `@ejust.edu.eg`, a name, and a password.
- FR2: A user can log in and log out; blocked users cannot log in.
- FR3: A logged-in student can post a help request (course, lecture title, description, budget, preferred time). Budget 0 means free.
- FR4: Anyone can view open requests and filter them by course and by price (free / paid).
- FR5: A student can open the request details and press "I'll explain" to become the tutor (not on their own request).
- FR6: The learner and the tutor of a request can chat; the page checks for new messages every 3 seconds.
- FR7: The learner can mark the session as completed and mark it as paid (status only, no real payment).
- FR8: After completion the learner can rate the tutor from 1 to 5 stars with an optional comment (once per session).
- FR9: A user has a profile with the courses they can explain and their average rating.
- FR10: A user can see their current and past sessions, as learner and as tutor.
- FR11: The admin can list users, block / unblock a user, delete a request, and see reports (users, requests, completed sessions).

## 2. Non-functional requirements
- **Performance:** pages load quickly (plain HTML/CSS/JS, small SQLite database); chat polling every 3 seconds.
- **Security:** passwords hashed with bcrypt; parameterized SQL queries; sessions; admin routes protected on the server; text is escaped before it is shown (against script injection); input validated on front-end and back-end.
- **Usability:** consistent navbar and footer, friendly error and empty-list messages, responsive layout for mobile and desktop (media query at 700px).
- **Reliability:** the database is created automatically on the first start; server errors are returned as clear JSON messages.
- **Compatibility:** only standard HTML5, CSS3, and JavaScript (no framework, no vendor-only features); works in current Chrome, Firefox, Edge, and Safari. CSS uses Flexbox, Grid, and CSS variables, which all of them support.
- **Maintainability:** one JS file per page, one route file per topic, CSS variables in `:root`, comments on every file and function.

## 3. UML diagrams (Mermaid)

### 3.1 Use case diagram
Mermaid has no dedicated use case diagram, so actors and use cases are drawn as a flowchart.
```mermaid
flowchart LR
  Visitor([Visitor])
  Student([Student: learner or tutor])
  Admin([Admin])
  subgraph Khedma
    UC1(Register / Log in)
    UC2(Browse and filter requests)
    UC3(Post a request)
    UC4(Accept a request)
    UC5(Chat)
    UC6(Complete session / mark paid)
    UC7(Rate tutor)
    UC8(Edit profile courses)
    UC9(Block users, delete requests, view reports)
  end
  Visitor --> UC1
  Visitor --> UC2
  Student --> UC3
  Student --> UC4
  Student --> UC5
  Student --> UC6
  Student --> UC7
  Student --> UC8
  Admin --> UC9
```

### 3.2 ER diagram (database)
```mermaid
erDiagram
  USERS ||--o{ REQUESTS : "asks (learner)"
  USERS ||--o{ REQUESTS : "explains (tutor)"
  COURSES ||--o{ REQUESTS : "is about"
  USERS ||--o{ TUTOR_COURSES : "can explain"
  COURSES ||--o{ TUTOR_COURSES : "is explained by"
  REQUESTS ||--o{ MESSAGES : has
  USERS ||--o{ MESSAGES : sends
  REQUESTS ||--o| RATINGS : "gets one"
  USERS {
    int id PK
    text name
    text email
    text password_hash
    int is_admin
    int is_blocked
    text created_at
  }
  COURSES {
    int id PK
    text name
    text code
  }
  TUTOR_COURSES {
    int user_id FK
    int course_id FK
  }
  REQUESTS {
    int id PK
    int learner_id FK
    int tutor_id FK
    int course_id FK
    text lecture_title
    text description
    real budget
    text preferred_time
    text status
    int is_paid
    text created_at
  }
  MESSAGES {
    int id PK
    int request_id FK
    int sender_id FK
    text text
    text created_at
  }
  RATINGS {
    int id PK
    int request_id FK
    int tutor_id FK
    int learner_id FK
    int stars
    text comment
    text created_at
  }
```

### 3.3 Sequence diagram: tutor accepts a request and chats with the learner
```mermaid
sequenceDiagram
  actor Tutor
  participant Browser
  participant Server as Express server
  participant DB as SQLite
  actor Learner
  Tutor->>Browser: Open request details, click "I'll explain"
  Browser->>Server: POST /api/requests/:id/accept
  Server->>DB: UPDATE requests SET tutor_id, status = accepted
  DB-->>Server: 1 row changed
  Server-->>Browser: Accepted
  Browser->>Tutor: Go to chat.html
  Tutor->>Browser: Type a message
  Browser->>Server: POST /api/chat/:id/messages
  Server->>DB: INSERT INTO messages
  loop every 3 seconds
    Browser->>Server: GET /api/chat/:id/messages?after=lastId
    Server->>DB: SELECT newer messages
    DB-->>Server: messages
    Server-->>Browser: messages
  end
  Learner->>Browser: Open chat, read and reply
```
