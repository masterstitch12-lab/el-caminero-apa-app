El Caminero APA Pool Team Management & Strategy App


Core Instructions & Feature Specification








🎱 Project Overview


Application Name: El Caminero Pool Team Management & Strategy App
Team: El Caminero — McAllen/RGV, TX
League: Rio Grande Valley APA
Match Night: Every Thursday @ 7:30 at Eddy's Tavern
Divisions: 8-Ball and 9-Ball


Primary Purpose


A private team portal and strategy tool that complements official APA stats tracking by adding intelligent lineup suggestions, performance visualization, and player development resources, Also We need this app to connect in real time to all the stats from  https://league.poolplayers.com/ 








🎯 Core Functionality (3 Pillars)


1. Lineup Suggestion Engine (Priority: HIGHEST)


The captain's primary tool for Thursday match night decisions.

Key Requirements:

Input: Opponent roster with player names and skill levels



Output: Multiple valid lineup combinations respecting the 23-point APA cap



For Each Suggestion, Show:



Recommended player matchups (our player vs. their player)



Win probability based on skill level differences and historical win %



Strategic notes (e.g., "put our SL7 against their SL7 for neutral matchup")



Player availability status


Smart Features:

Captain can lock in certain players; engine regenerates around them



Mark players as available/unavailable before generating suggestions



Separate logic for 8-Ball and 9-Ball modes



Respect APA win requirements by skill level (see APA Rules below)









2. Stats Dashboard (Priority: HIGH)


Real-time performance tracking and trend analysis.

Dashboard Components:

Team Overview: Standings, team win %, top performers



Individual Player Profiles: SL, W/L, Win %, PPM, PA with trend lines



Head-to-Head Comparison: Compare any two players side-by-side



Performance Charts: Trends over time (per session/season)



Hot/Cold Streaks: Visual indicators for momentum



Skill Advancement Tracking: Highlight players close to APA promotion thresholds



Filter Options: Switch between 8-Ball and 9-Ball stats


Data Points Per Player:

APA Member ID



Skill Level (separate for 8-Ball and 9-Ball)



Matches Played (W/P format: wins/participation)



Win Percentage



Points Per Match (PPM)



Participation % (PA)



Performance notes/trends









3. Learning Hub (Priority: MEDIUM — Phase 2)


Curated YouTube training videos mapped to skill gaps.

Features:

Video Assignment: Admin assigns videos to individual players or team-wide



Video Categories: Break shots, Defense/Safety, Position play, Mental game, 8-Ball strategy, 9-Ball strategy, Skill-level-specific tips



Tracking: Players mark videos as watched and leave notes



Team Playlists: "Watch Together" collection for Thursday pre-match warmup



Smart Recommendations: Auto-suggest categories based on weakest stats (e.g., low PA % → position play; low Win % → defense/safety)



YouTube Integration: Embed videos by URL or search via YouTube Data API v3









📋 APA Rules Context (CRITICAL for Lineup Logic)


8-Ball Rules


Team Size: 5 players per match night



Skill Levels: SL2–SL7



Team Cap: Combined SL of 5 players cannot exceed 23 points



Win Requirements by Skill Level:



SL2: 2 wins minimum



SL3: 3 wins minimum



SL4: 4 wins minimum



SL5: 5 wins minimum



SL6: 6 wins minimum



SL7: 7 wins minimum



Match Format: Head-to-head races; players play until one reaches their SL-based win threshold



9-Ball Rules


Team Size: 5 players per match night



Skill Levels: SL1–SL9



Team Cap: Combined SL of 5 players cannot exceed 23 points



Scoring: Points-Per-Match (PPM) system — players earn points per inning



Advancement: Skill level advancement based on cumulative performance thresholds (APA official)



Win Requirements: Vary by SL; tracked via PPM metric



Note: The lineup engine MUST validate that suggested lineups respect the 23-point cap and understand win requirements. This is the foundation of legitimate APA strategy.








👥 Current Roster Data


8-Ball Roster (Summer 2026 — Division: McAllen Thursday APA 8-Ball (041))


Player






APA ID




SL




Matches (W/P)




Win %




PPM




PA




Javier Cubaque






78502126




4




1/1




100%




2.00




66.67%




Gerardo Higareda






78502159




4




1/1




100%




3.00




100%




Francisco Aldape






78504002




6




0/0




0%




0




0%




Olegario Zarazua






78504471




5




0/1




0%




1.00




33.33%




Miguel Lopez






78502349




7




0/1




0%




0




0%




Jose Cantu






78504600




3




1/1




100%




3.00




100%




Eduardo Andaverde






78503554




4




0/0




0%




0




0%




Fabian Rivas






78504652




—




0/0




0%




0




0%







9-Ball Roster (Spring 2026 — Division: McAllen Thursday APA 9-Ball (241))


Player






APA ID




SL




Matches (W/P)




Win %




PPM




PA




Gerardo Higareda






78502159




3




8/12




66.67%




12.17




60.83%




Ramiro Montemayor












3




0/0






















Valerie Ledezma






78504637




1




0/1






















Francisco Ruiz












6






















51.11%




Olegario Zarazua






78504471




5




10/15




66.67%




11.53




57.67%




Jose Castillo






78504027




6




6/9




66.67%




11.89




59.44%




Miguel Lopez






78502349




7




7/9




77.78%




12.67




63.33%




Jose Cantu






78504600




2




1/6




16.67%




5.83




29.17%













🛠️ Feature Requirements (Detailed)


Feature 1: Lineup Suggestion Engine

User Flow:

Captain selects game type (8-Ball or 9-Ball)



Captain inputs opponent roster (player names + SL)



Captain marks available players for the week



Captain (optionally) locks in certain players



App generates 3–5 valid lineup combinations



For each lineup:



Display the 5-player team with combined SL



Show recommended matchups vs. opponent



Calculate win probability for each matchup (based on SL difference + historical win %)



Provide strategic notes



Show if lineup is valid (within 23-point cap)


Algorithm Requirements:

Constraint Satisfaction: All lineups must respect 23-point SL cap



Win Probability Calculation:



Higher SL player has advantage against lower SL



Apply historical win % as modifier



Factor in recent form (hot/cold streaks)



Strategic Recommendations:



Suggest matchups that maximize team's chances



Identify mismatches (e.g., "our SL7 vs. their SL2 = likely win")



Flag balanced matchups ("neutral game")



Consider bench depth and player availability


UI/UX:

Clean, easy-to-use on mobile (captain at bar on match night)



Show opponent roster input form with quick-add options



Display suggested lineups in card format



Allow captain to "lock" a player and regenerate



Show availability toggle for each player









Feature 2: Stats Dashboard

Team Overview Page:

Current division standing (manually entered or fetched if API available)



Season record (W-L)



Team win % (average across all players)



Top 3 performers (by win % or PPM)



Recent match results summary (last 5 matches)


Individual Player Profile:

Player name, photo (optional), APA ID



Dual skill level display (8-Ball SL and 9-Ball SL separately)



Statistics table:



Matches Played (W/P)



Win %



PPM (9-Ball) or similar metric



PA (Participation %)



Trend indicator (↑ improving, ↓ declining, → stable)



Performance chart (line graph showing W/L or PPM over time)



Notes field (private captain notes: "recovering from injury", "strong break shot", etc.)



"Close to Promotion" badge if player meets advancement thresholds


Head-to-Head Comparison:

Select two players



Side-by-side stat comparison



Historical matchup record (if tracked)



Trend comparison


Filters:

Toggle between 8-Ball and 9-Ball



Date range (this season, last 10 matches, custom)



Active/inactive players









Feature 3: Player Management (Full CRUD)

Add New Player:

Name (required)



APA Member ID (required)



8-Ball Skill Level (optional)



9-Ball Skill Level (optional)



Contact info (phone/email, optional)



Profile photo (optional upload)



Notes field


Edit Existing Player:

Update skill level when APA reclassifies them



Correct name/contact info



Update stats manually after Thursday matches



Edit notes


Player Status:

Active / Inactive toggle (soft delete — preserves history)



Reactivate inactive players



Mark as "available this week" or "unavailable"


Manual Stats Update:

Post-match update form with fields for:



Matches Played (wins)



Participation (P)



Win %



PPM



PA



Match notes (e.g., "strong break, lost on defense")


Player Notes:

Private captain notes



Character limit: 500 words



Examples: "recovering from injury", "only available bi-weekly", "strong break shot, weak on defense"









Feature 4: Match Schedule & History

Match Tracker:

Weekly schedule (every Thursday)



Upcoming opponent info:



Team name



Division standing (if available)



Their roster (if known)



Location (Eddy's Tavern)



Match result logging:



Date, opponent, game type (8-Ball or 9-Ball)



Our lineup (5 players)



Final score (team W-L)



Individual player results



Match notes (strategy observations, player performance)



View past matches with results









Feature 5: Learning Hub (Phase 2 — Lower Priority)

Video Management:

Admin upload/assign YouTube videos to players or team



Video metadata: Title, category, skill level (SL range it applies to)



Categories: Break shots, Defense/Safety, Position play, Mental game, 8-Ball strategy, 9-Ball strategy, Skill-level-specific tips


Player Learning Interface:

"Assigned Videos" section on player profile



Mark videos as "watched" with optional notes



"Recommended Videos" based on weakness detection (e.g., low PA % → position play videos)


Team Playlists:

"Weekly Warmup" playlist (pre-match videos)



Theme-based playlists (e.g., "9-Ball Basics", "Advanced Defense")


Smart Recommendations:

If player's PA % is low → recommend position play videos



If player's Win % is low → recommend defense/safety videos



If player is within SL range → recommend skill-level-specific tips









🎨 Design & UX Requirements


Visual Design:


Theme: Dark mode with billiards aesthetic



Color Palette:



Primary: Dark green (felt-inspired) #0B4E3F or similar



Accent: Gold/brass #D4AF37



Text: White/light gray on dark backgrounds



Secondary: Pool table felt textures (subtle)



Typography: Modern, clean fonts (e.g., Inter, Poppins)



Branding: APA Rio Grande Valley logo, El Caminero (02) team identity



Layout & Navigation:


Mobile-First: Designed for portrait phone use at the bar



Navigation Menu:



Dashboard



Lineup Builder



Players (roster management)



Match Log



Learning Hub (Phase 2)



Responsive: Work seamlessly on slow bar WiFi, fast load times



Accessibility: High contrast, readable fonts, touch-friendly buttons



Performance:


Fast page load (target: <2 sec on 4G)



Lightweight assets



Works offline or with spotty connection (local caching if possible)



Simple, focused UI — no unnecessary animations









🛠️ Technology Stack


Frontend:


Framework: React or Next.js



Styling: Tailwind CSS (easy theming, responsive)



Charts: Recharts or Chart.js (performance visualization)



State Management: React Context or Zustand (simple, lightweight)



Backend:


Option A (Recommended for MVP): Next.js API routes (full-stack in one framework)



Option B: Node.js + Express (if separate frontend/backend preferred)



Database:


Option A (MVP): SQLite (simple, local, no server setup)



Option B (Growth): Supabase (PostgreSQL with real-time features, free tier adequate)



Schema: Players, Rosters, Matches, Stats, Videos, Lineups (suggested)



Authentication:


Simple PIN or password login (no complex OAuth)



Role-based access: Captain (admin) vs. Player (view-only)



Session storage for bar/mobile use



API Integration:


YouTube Data API v3: For video embedding/search (Learning Hub, Phase 2)



APA Official API (if available): Fetch real-time standings/stats (optional enhancement)



Hosting:


Recommended: Vercel (free tier sufficient, integrates with Next.js)



Alternative: Netlify (frontend) + Supabase (backend)



Domain: Custom domain for team (e.g., elcaminero.app)









🔐 Access Control & Roles


Captain (Admin):


Full read/write access



Edit rosters and player data



Input opponent info



Generate lineups



Log match results



Assign training videos



View all stats and history



Player (Member):


View-only: team stats, performance dashboard, assigned lineups



Mark training videos as watched



Leave notes on videos



Cannot edit rosters, opponent data, or other players' stats



Session Management:


Simple PIN login



Session persistence for Thursday match nights (prevent re-login)



Logout on browser close or after X minutes of inactivity









📊 Database Schema Overview


Players Table:


id (PK)



name



apa_id (unique)



skill_level_8ball



skill_level_9ball



phone



email



photo_url



notes



status (active/inactive)



created_at, updated_at



Rosters Table:


id (PK)



game_type (8-ball / 9-ball)



season



player_id (FK)



created_at



Stats Table:


id (PK)



player_id (FK)



game_type



matches_played_wins



matches_played_total



win_percentage



ppm (points per match)



pa (participation %)



updated_at



Matches Table:


id (PK)



date



opponent_team



game_type



our_lineup (JSON: [player_ids])



our_score



opponent_score



notes



created_at



Suggested_Lineups Table:


id (PK)



match_id (FK, optional)



lineup (JSON: [player_ids])



combined_sl



vs_opponent_lineup (JSON, optional)



win_probability



strategic_notes



created_at



Videos Table (Phase 2):


id (PK)



title



url



category



skill_level_min



skill_level_max



assigned_to (player_id or null for team-wide)



created_at



Video_Progress Table (Phase 2):


id (PK)



video_id (FK)



player_id (FK)



watched (boolean)



notes



updated_at









🎯 MVP Roadmap


Phase 1 (MVP — Weeks 1–2):


Goal: Working lineup builder + roster management + basic stats


Deliverables:


Roster page with full CRUD for players



Add/edit/deactivate players



Separate 8-Ball and 9-Ball skill levels



Manual stats updates



Lineup Suggestion Engine



Input opponent roster



Generate valid lineups (respect 23-point cap)



Show recommended matchups



Display win probability (basic calculation)



Stats Dashboard



Team overview (record, top performers)



Individual player profiles (stats + notes)



Simple line charts for trends



Non-negotiable Requirements:


APA 23-point rule logic is correct



Mobile-friendly UI



Fast performance



Phase 2 (Enhancement — Weeks 3–4):


Goal: Learning Hub + advanced analytics


Deliverables:


Learning Hub



Video assignment to players



"Watched" tracking



Recommended videos based on weaknesses



Team playlist



Advanced Features



Head-to-head player comparison



Hot/cold streak detection



Skill advancement tracking



Match schedule & history logging









🚨 Critical Success Factors


APA Rule Logic: The 23-point cap and win requirements MUST be accurate. Test thoroughly.



Lineup Engine Usability: Captain must understand suggestions at a glance. Keep explanations clear and concise.



Mobile Performance: The app will be used on a phone at a noisy bar. No lag, clear fonts, large touch targets.



Data Flexibility: Captain needs to manually update stats post-match. Make the update flow frictionless.



Team Branding: Make the captain feel proud to use this on match night. Polish the design.









📌 Important Reminders


Not a Replacement: This app complements official APA tracking, not replaces it. Captain manually feeds stats into the app.



Roster Fluidity: Players change weekly. Make roster management dead simple.



Captain-Centric: All features should assume the captain is the primary user, not the individual players.



Simplicity First: No unnecessary features or complexity. Every feature must serve a strategic purpose.



Dual Format: A player's 8-Ball and 9-Ball stats/SLs are independent. Always allow separate tracking.









🎱 Example Use Cases


Use Case 1: Thursday Before Match Night


Captain opens app on phone



Inputs opponent roster (5 names + SLs)



Marks available players (e.g., Fabian is sick)



Clicks "Generate Lineups"



Sees 3 suggested lineups with matchups and win probabilities



Locks in Miguel Lopez (SL7)



App regenerates around Miguel



Captain sees matchups and decides: "I'll go with Lineup 2 — strong SL-to-SL balance"



Enters the bar with strategy



Use Case 2: Post-Match Stats Update


Match ends; El Caminero won 3 matches, lost 2



Captain logs into app at home (or in car after)



Updates stats for each player who played:



Javier: 1 match, 1 win (100%)



Gerardo: 1 match, 1 win (100%)



Miguel: 1 match, 0 wins (0%)



etc.



Adds match notes: "Javier's break was on point. Miguel struggled on defense."



App recalculates season stats, trends, identifies any SL advancement progress



Use Case 3: Player Skill Analysis


Captain opens player profile for Jose Cantu (8-Ball SL3)



Sees recent stats: 1 win, 1 participation, 100% win rate (but small sample)



Sees PA is 100% (showing up consistently)



Checks notes: "strong defensive player, slower pace"



Decides to put Jose in a position where defense matters



Later, captain notes that Jose's PA is dropping (only 2 of last 3 weeks played)



Captain edits Jose's profile to add note: "Checking in — seems less available"









🔄 Iteration & Feedback Loop


After MVP launch:


Captain uses app for 2–3 weeks



Gather feedback on UX, missing features, pain points



Prioritize quick wins (UI tweaks, performance)



Plan Phase 2 enhancements (advanced analytics, learning hub, match scheduling)



Explore APA API integration for automated standings/stats









Version: 1.0
Last Updated: June 2026
Owner: Claude Code (Development) + Miguel Lopez (Masterstitch, Domain Expert)

