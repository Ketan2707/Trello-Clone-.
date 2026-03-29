*Trello Clone

A simple Trello-like task management application where users can create boards, lists, and cards, and manage tasks with drag-and-drop functionality.


----Tech Stack
Frontend: Next.js, React
Styling: Tailwind CSS
Backend / Database: Supabase
Drag & Drop: @dnd-kit


----Setup Instructions
1.Clone the repository
-git clone <your-repo-link>
-cd trello-clone
2.Install dependencies
-npm install
3.Setup environment variables
-Copy .env.example to .env.local
-Add your Supabase credentials:
-NEXT_PUBLIC_SUPABASE_URL=https://ulujeaknrqmyenmjabvf.supabase.co
-NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVsdWplYWtucnFteWVubWphYnZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2MjMyMDgsImV4cCI6MjA5MDE5OTIwOH0.x7eB8SEAEvBCxrJqEzA4RXlEOiEsJMJpeklG7ut4QVA
4.Run the project
-npm run dev
5.Open in browser:
-http://localhost:3000


----Features
->Create and manage boards
->Add, edit, and delete lists
->Add, edit, and delete cards
->Drag and drop cards and lists
->Clean and responsive UI


----Assumptions
->User authentication is not implemented or is basic
->Data is stored using Supabase
->Project is intended for learning/demo purposes
->No advanced permissions or multi-user collaboration