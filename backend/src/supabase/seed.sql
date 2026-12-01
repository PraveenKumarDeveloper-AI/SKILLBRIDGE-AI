-- ============================================================================
-- SKILLBRIDGE AI - Seed Data: Questions, Answer Keys & Learning Resources
-- Run this after schema.sql in the Supabase SQL Editor.
-- ============================================================================

-- Clear existing seed items safely only if re-seeding an empty assessment bank
-- (Uses fixed deterministic UUIDs so it is idempotent with ON CONFLICT DO UPDATE)

-- ----------------------------------------------------------------------------
-- TECHNICAL QUESTIONS (10 questions across 4 technical skill domains)
-- ----------------------------------------------------------------------------
insert into public.questions (id, category, skill_tag, question_type, difficulty, prompt, options, max_points, display_order, is_active)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'technical',
    'Data Structures & Algorithms',
    'single_choice',
    'beginner',
    'Which data structure provides O(1) average time complexity for key-value lookups and insertions?',
    '[{"id":"a","text":"Linked List"},{"id":"b","text":"Hash Table"},{"id":"c","text":"Binary Search Tree"},{"id":"d","text":"Stack"}]'::jsonb,
    10, 1, true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'technical',
    'Data Structures & Algorithms',
    'single_choice',
    'intermediate',
    'What is the worst-case time complexity of binary search on a sorted array of N elements?',
    '[{"id":"a","text":"O(1)"},{"id":"b","text":"O(N)"},{"id":"c","text":"O(log N)"},{"id":"d","text":"O(N log N)"}]'::jsonb,
    10, 2, true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'technical',
    'Data Structures & Algorithms',
    'short_answer',
    'intermediate',
    'Briefly explain when you would use Breadth-First Search (BFS) instead of Depth-First Search (DFS) on a graph.',
    '[]'::jsonb,
    10, 3, true
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'technical',
    'Databases & SQL',
    'single_choice',
    'beginner',
    'In SQL, which clause filters aggregated groups after GROUP BY has been applied?',
    '[{"id":"a","text":"WHERE"},{"id":"b","text":"HAVING"},{"id":"c","text":"ORDER BY"},{"id":"d","text":"DISTINCT"}]'::jsonb,
    10, 4, true
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'technical',
    'Databases & SQL',
    'single_choice',
    'intermediate',
    'Why do relational databases use B-Tree indexes on frequently queried columns?',
    '[{"id":"a","text":"To encrypt table rows automatically"},{"id":"b","text":"To speed up SELECT lookups and range queries without full table scans"},{"id":"c","text":"To remove all foreign key constraints"},{"id":"d","text":"To double storage compression"}]'::jsonb,
    10, 5, true
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    'technical',
    'Web Engineering',
    'single_choice',
    'beginner',
    'Which HTTP status code indicates that a request succeeded and a new resource was created on the server?',
    '[{"id":"a","text":"200 OK"},{"id":"b","text":"201 Created"},{"id":"c","text":"304 Not Modified"},{"id":"d","text":"401 Unauthorized"}]'::jsonb,
    10, 6, true
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    'technical',
    'Web Engineering',
    'single_choice',
    'intermediate',
    'In React, what is the primary purpose of the dependency array in useEffect?',
    '[{"id":"a","text":"To style components with CSS"},{"id":"b","text":"To control when the effect re-runs based on changed values"},{"id":"c","text":"To persist data directly into PostgreSQL"},{"id":"d","text":"To replace TypeScript type checking"}]'::jsonb,
    10, 7, true
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    'technical',
    'Web Engineering',
    'short_answer',
    'intermediate',
    'Explain what Row Level Security (RLS) or authorization middleware prevents in a multi-user web application.',
    '[]'::jsonb,
    10, 8, true
  ),
  (
    '11111111-1111-4111-8111-111111111109',
    'technical',
    'Cloud & System Design',
    'single_choice',
    'intermediate',
    'Which architectural component distributes incoming user traffic across multiple backend servers to improve availability?',
    '[{"id":"a","text":"Load Balancer"},{"id":"b","text":"Compiler"},{"id":"c","text":"CSS Preprocessor"},{"id":"d","text":"Local Storage"}]'::jsonb,
    10, 9, true
  ),
  (
    '11111111-1111-4111-8111-111111111110',
    'technical',
    'Cloud & System Design',
    'single_choice',
    'advanced',
    'Why are webhooks preferred over continuous client polling for event-driven integrations like sending notifications?',
    '[{"id":"a","text":"Webhooks require manual user refresh every minute"},{"id":"b","text":"Webhooks push payloads immediately when an event happens, reducing wasted requests and latency"},{"id":"c","text":"Webhooks bypass HTTPS encryption"},{"id":"d","text":"Polling cannot use JSON"}]'::jsonb,
    10, 10, true
  ),

-- ----------------------------------------------------------------------------
-- NON-TECHNICAL QUESTIONS (8 questions across 4 soft-skill domains)
-- ----------------------------------------------------------------------------
  (
    '22222222-2222-4222-8222-222222222201',
    'non_technical',
    'Problem Solving',
    'single_choice',
    'beginner',
    'You encounter an unfamiliar production bug two hours before a project demo. What is the most effective first step?',
    '[{"id":"a","text":"Rewrite the entire module from scratch immediately"},{"id":"b","text":"Reproduce the issue reliably, inspect error logs, and isolate the failing component"},{"id":"c","text":"Hide the feature and avoid mentioning it"},{"id":"d","text":"Ask someone else to solve it without sharing context"}]'::jsonb,
    10, 11, true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'non_technical',
    'Problem Solving',
    'single_choice',
    'intermediate',
    'When faced with a large, ambiguous engineering assignment, which strategy leads to the best outcome?',
    '[{"id":"a","text":"Decompose the problem into smaller milestones, clarify assumptions early, and validate incrementally"},{"id":"b","text":"Start coding the UI animations before understanding requirements"},{"id":"c","text":"Wait until the final day to integrate everything"},{"id":"d","text":"Skip edge cases to finish faster"}]'::jsonb,
    10, 12, true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'non_technical',
    'Communication',
    'single_choice',
    'beginner',
    'When presenting technical findings to a non-technical stakeholder, what should you emphasize?',
    '[{"id":"a","text":"Low-level compiler flags and memory addresses"},{"id":"b","text":"User impact, key trade-offs, clear outcomes, and next steps in plain language"},{"id":"c","text":"Every line of source code you wrote"},{"id":"d","text":"Internal team disagreements"}]'::jsonb,
    10, 13, true
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'non_technical',
    'Communication',
    'short_answer',
    'intermediate',
    'How would you write a concise status update to your project mentor when a task is blocked by an external dependency?',
    '[]'::jsonb,
    10, 14, true
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    'non_technical',
    'Teamwork & Leadership',
    'single_choice',
    'beginner',
    'A teammate disagrees with your architecture choice during a sprint review. How should you respond?',
    '[{"id":"a","text":"Dismiss their feedback because you wrote the initial draft"},{"id":"b","text":"Listen objectively, compare pros/cons against project requirements, and align on data-backed trade-offs"},{"id":"c","text":"Escalate immediately without discussing"},{"id":"d","text":"Change the architecture silently without telling the team"}]'::jsonb,
    10, 15, true
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    'non_technical',
    'Teamwork & Leadership',
    'single_choice',
    'intermediate',
    'What is the hallmark of constructive code review feedback?',
    '[{"id":"a","text":"Focusing on the code, explaining why a change helps, and suggesting clear alternatives"},{"id":"b","text":"Leaving one-word comments like \"bad\""},{"id":"c","text":"Approving everything without reading"},{"id":"d","text":"Criticizing the author personally"}]'::jsonb,
    10, 16, true
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    'non_technical',
    'Time Management & Adaptability',
    'single_choice',
    'beginner',
    'You have three coursework deadlines and an internship interview in the same week. Which approach is best?',
    '[{"id":"a","text":"Work randomly on whichever feels easiest"},{"id":"b","text":"Prioritize by impact and deadline, block focused time slots, and communicate early if scope adjustment is needed"},{"id":"c","text":"Pull all-nighters for every task without planning"},{"id":"d","text":"Ignore the interview preparation"}]'::jsonb,
    10, 17, true
  ),
  (
    '22222222-2222-4222-8222-222222222208',
    'non_technical',
    'Time Management & Adaptability',
    'single_choice',
    'intermediate',
    'Requirements change mid-semester on a capstone project. How does an adaptable student team respond?',
    '[{"id":"a","text":"Abandon documentation and panic"},{"id":"b","text":"Re-evaluate scope, update priorities, reuse modular work, and adapt the delivery plan"},{"id":"c","text":"Refuse the updated requirements completely"},{"id":"d","text":"Delete the repository and restart from zero"}]'::jsonb,
    10, 18, true
  )
on conflict (id) do update set
  category = excluded.category,
  skill_tag = excluded.skill_tag,
  question_type = excluded.question_type,
  difficulty = excluded.difficulty,
  prompt = excluded.prompt,
  options = excluded.options,
  max_points = excluded.max_points,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

-- ----------------------------------------------------------------------------
-- ANSWER KEYS & SCORING RULES
-- ----------------------------------------------------------------------------
insert into public.question_answer_keys (question_id, correct_option, scoring_keywords, explanation)
values
  ('11111111-1111-4111-8111-111111111101', 'b', '[]'::jsonb, 'Hash tables use a hash function to map keys to buckets, achieving O(1) average lookup and insertion.'),
  ('11111111-1111-4111-8111-111111111102', 'c', '[]'::jsonb, 'Binary search halves the search interval at each step, resulting in O(log N) worst-case complexity.'),
  ('11111111-1111-4111-8111-111111111103', null, '[{"keyword":"shortest","weight":2},{"keyword":"level","weight":2},{"keyword":"unweighted","weight":1},{"keyword":"queue","weight":1},{"keyword":"nearest","weight":1}]'::jsonb, 'BFS explores neighbors level by level using a queue, making it ideal for finding the shortest path in unweighted graphs or nearest nodes.'),
  ('11111111-1111-4111-8111-111111111104', 'b', '[]'::jsonb, 'WHERE filters rows before grouping, whereas HAVING filters grouped rows after GROUP BY.'),
  ('11111111-1111-4111-8111-111111111105', 'b', '[]'::jsonb, 'B-Tree indexes maintain sorted key pointers so queries can locate matching rows and ranges rapidly without scanning every row.'),
  ('11111111-1111-4111-8111-111111111106', 'b', '[]'::jsonb, 'HTTP 201 Created confirms that a request succeeded and resulted in one or more new resources being created.'),
  ('11111111-1111-4111-8111-111111111107', 'b', '[]'::jsonb, 'The dependency array tells React which reactive values the effect depends on so it re-runs only when those dependencies change.'),
  ('11111111-1111-4111-8111-111111111108', null, '[{"keyword":"unauthorized","weight":2},{"keyword":"access","weight":2},{"keyword":"own","weight":1},{"keyword":"user","weight":1},{"keyword":"data","weight":1},{"keyword":"privacy","weight":1}]'::jsonb, 'RLS and authorization checks prevent unauthorized users from reading, modifying, or deleting another user''s private data.'),
  ('11111111-1111-4111-8111-111111111109', 'a', '[]'::jsonb, 'A Load Balancer distributes incoming requests across healthy backend instances for high availability and scalability.'),
  ('11111111-1111-4111-8111-111111111110', 'b', '[]'::jsonb, 'Webhooks deliver event data in real time when an action completes, avoiding unnecessary repeated polling traffic.'),
  ('22222222-2222-4222-8222-222222222201', 'b', '[]'::jsonb, 'Reproducing the bug and inspecting logs isolates the root cause quickly and prevents risky last-minute rewrites.'),
  ('22222222-2222-4222-8222-222222222202', 'a', '[]'::jsonb, 'Breaking ambiguous work into clear milestones and clarifying assumptions early minimizes rework.'),
  ('22222222-2222-4222-8222-222222222203', 'b', '[]'::jsonb, 'Non-technical stakeholders need clear impact, trade-offs, outcomes, and next steps rather than low-level syntax details.'),
  ('22222222-2222-4222-8222-222222222204', null, '[{"keyword":"blocker","weight":2},{"keyword":"impact","weight":2},{"keyword":"next","weight":1},{"keyword":"workaround","weight":1},{"keyword":"eta","weight":1},{"keyword":"help","weight":1}]'::jsonb, 'An effective blocked update clearly states what is completed, the exact blocker, its impact on timeline, any workaround, and what help or ETA is needed.'),
  ('22222222-2222-4222-8222-222222222205', 'b', '[]'::jsonb, 'Objective evaluation of trade-offs against project requirements builds team alignment and better technical decisions.'),
  ('22222222-2222-4222-8222-222222222206', 'a', '[]'::jsonb, 'Constructive reviews focus on the code, explain rationale clearly, and offer actionable improvements.'),
  ('22222222-2222-4222-8222-222222222207', 'b', '[]'::jsonb, 'Prioritizing by urgency/impact, time-blocking, and proactive communication prevents missed deadlines.'),
  ('22222222-2222-4222-8222-222222222208', 'b', '[]'::jsonb, 'Adaptable teams re-scope calmly, protect modular work already built, and realign milestones with stakeholders.')
on conflict (question_id) do update set
  correct_option = excluded.correct_option,
  scoring_keywords = excluded.scoring_keywords,
  explanation = excluded.explanation;

-- ----------------------------------------------------------------------------
-- LEARNING RESOURCES & ROADMAP STEPS
-- ----------------------------------------------------------------------------
insert into public.learning_resources (id, skill_tag, category, title, provider, resource_type, difficulty, estimated_hours, url, description, steps)
values
  (
    '33333333-3333-4333-8333-333333333301',
    'Data Structures & Algorithms',
    'technical',
    'Algorithms & Data Structures Foundations',
    'NeetCode / MIT OpenCourseWare',
    'course',
    'beginner',
    12.0,
    'https://neetcode.io/roadmap',
    'Master arrays, hash maps, binary search, trees, and graph traversal (BFS/DFS) with structured practice.',
    '["Review Big-O time & space complexity fundamentals","Implement Hash Map and Binary Search exercises","Practice 5 BFS and DFS graph traversal problems","Complete a timed 45-minute DSA mock set"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'Databases & SQL',
    'technical',
    'PostgreSQL & Relational Query Mastery',
    'PostgreSQL Tutorial / Mode SQL',
    'course',
    'beginner',
    8.0,
    'https://www.postgresql.org/docs/current/tutorial.html',
    'Learn joins, GROUP BY/HAVING aggregations, B-Tree indexing, and query execution plans.',
    '["Practice multi-table JOINs and GROUP BY + HAVING queries","Create indexes and inspect EXPLAIN ANALYZE plans","Design normalized tables with foreign keys","Write RLS policies for user-scoped tables"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'Web Engineering',
    'technical',
    'Modern React, TypeScript & Secure APIs',
    'React Docs / MDN Web Docs',
    'project',
    'intermediate',
    10.0,
    'https://react.dev/learn',
    'Build type-safe React applications with hooks, REST/HTTP semantics, and secure authentication flows.',
    '["Review HTTP status codes and REST API contracts","Build custom React hooks with clean useEffect dependencies","Implement protected routes and form validation","Audit client-server authorization boundaries"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'Cloud & System Design',
    'technical',
    'System Design & Event-Driven Webhooks',
    'System Design Primer',
    'article',
    'advanced',
    9.0,
    'https://github.com/donnemartin/system-design-primer',
    'Understand load balancing, caching, horizontal scaling, and event-driven webhook pipelines.',
    '["Study load balancing, reverse proxies, and caching patterns","Design an event-driven webhook architecture vs polling","Document failure retries and idempotency keys","Diagram a scalable student portal architecture"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    'Problem Solving',
    'non_technical',
    'Structured Debugging & Root-Cause Analysis',
    'MIT Missing Semester',
    'practice',
    'beginner',
    4.5,
    'https://missing.csail.mit.edu/',
    'Learn systematic issue reproduction, log analysis, and breaking complex problems into verifiable milestones.',
    '["Practice reproducing bugs with minimal test cases","Write a 5-step debugging checklist for projects","Break an ambiguous feature spec into small milestones"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    'Communication',
    'non_technical',
    'Technical Writing & Stakeholder Updates',
    'Google Technical Writing',
    'course',
    'beginner',
    4.0,
    'https://developers.google.com/tech-writing',
    'Communicate architecture trade-offs, concise blocker updates, and project impact clearly.',
    '["Complete Google Technical Writing One summary","Draft a concise blocker status update template","Present a 3-minute project demo summary without jargon"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333307',
    'Teamwork & Leadership',
    'non_technical',
    'Collaborative Engineering & Code Reviews',
    'Atlassian Team Playbook',
    'article',
    'intermediate',
    3.5,
    'https://www.atlassian.com/team-playbook',
    'Master constructive code reviews, healthy technical disagreement resolution, and team alignment.',
    '["Apply the Situation-Behavior-Impact feedback model in code reviews","Facilitate a 15-minute sprint alignment check-in","Document team architecture decisions (ADRs)"]'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333308',
    'Time Management & Adaptability',
    'non_technical',
    'Agile Prioritization & Academic Sprint Planning',
    'Coursera / MindTools',
    'practice',
    'beginner',
    3.0,
    'https://www.mindtools.com/a5ey022/time-management',
    'Balance multiple deadlines using priority matrices, time-blocking, and calm re-scoping under change.',
    '["Create a weekly priority matrix for coursework and projects","Practice 50-minute deep-work time blocks for 5 days","Create a scope-adjustment checklist for changing requirements"]'::jsonb
  )
on conflict (id) do update set
  skill_tag = excluded.skill_tag,
  category = excluded.category,
  title = excluded.title,
  provider = excluded.provider,
  resource_type = excluded.resource_type,
  difficulty = excluded.difficulty,
  estimated_hours = excluded.estimated_hours,
  url = excluded.url,
  description = excluded.description,
  steps = excluded.steps;
